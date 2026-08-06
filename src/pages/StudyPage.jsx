import { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import { useParams, useSearchParams, useNavigate, Link } from 'react-router-dom'
import {
  DECKS_BY_ID, KINDS, SECTIONS, loadDeckItems, loadChunkItems, chunkAt, POS_LABEL
} from '../decks.js'
import {
  buildSession, buildFullTest, buildFiltered, startedDecks,
  cardStage, itemState, getCard, rateCard, stateMatches, STATE_LABELS, isStarred
} from '../srs.js'
import { useStore } from '../store.jsx'
import { FACES, MASTERED_ROW } from '../components/CardFaces.jsx'
import { StarIcon } from '../components/Icons.jsx'
import SessionComplete from '../components/SessionComplete.jsx'

const THRESHOLD = 80 // px 이상 밀면 채점
const FLY_MS = 240 // 채점 확정 후 카드가 날아가는 시간. rate-buttons 전환과도 맞춰 둔다

/** 여러 덱의 항목을 {deckId, kind, item} 목록으로 편다. */
async function entriesOf(decks) {
  const loaded = await Promise.all(decks.map(async d => {
    const items = await loadDeckItems(d.id)
    return items.map(item => ({ deckId: d.id, kind: d.kind, item }))
  }))
  return loaded.flat()
}

/**
 * 주소만 보고 학습 대상을 만든다. 새로고침해도 같은 세션이 다시 만들어지도록
 * 목록에서 넘어온 조건도 상태가 아니라 쿼리에 담는다.
 */
async function resolveSession(scope, deckId, chunk, params, state) {
  if (scope === 'chunk') {
    const deck = DECKS_BY_ID[deckId]
    const c = deck && chunkAt(deck, chunk)
    if (!c) return { entries: [], title: '', missing: true }
    const items = await loadChunkItems(deckId, c.from, c.to)
    // 묶음은 진도를 나가는 단위라 기한과 상관없이 40장을 순서대로 훑는다.
    // 간격 반복 복습은 메인 위의 "오늘 복습" 띠가 맡는다.
    return {
      entries: items.map(item => ({ deckId, kind: deck.kind, item })),
      title: `${deck.title} · ${c.from}–${c.to}`,
      backTo: `/deck/${deckId}`
    }
  }

  if (scope === 'today') {
    const decks = startedDecks(state, SECTIONS.flatMap(s => s.decks).filter(d => !d.disabled))
    const entries = await entriesOf(decks)
    return { entries: buildSession(entries, state), title: '오늘 복습' }
  }

  if (scope === 'deck') {
    const deck = DECKS_BY_ID[deckId]
    if (!deck || deck.disabled) return { entries: [], title: '', missing: true }
    const entries = await entriesOf([deck])
    const all = params.get('mode') === 'all'
    return {
      entries: all ? buildFullTest(entries) : buildSession(entries, state),
      title: `${KINDS[deck.kind].sublabel} · ${deck.title}`,
      backTo: `/deck/${deckId}`
    }
  }

  // 목록에서 넘어온 경우: kind + (선택) 덱 + 상태 필터
  const kind = params.get('kind')
  const only = params.get('deck')
  const want = params.get('state')
  const section = SECTIONS.find(s => s.kind === kind)
  if (!section) return { entries: [], title: '', missing: true }

  const wantPos = params.get('pos')
  const onlyStar = params.get('star') === '1'
  const decks = only ? section.decks.filter(d => d.id === only) : section.decks.filter(d => !d.disabled)
  let entries = await entriesOf(decks)
  if (wantPos) entries = entries.filter(e => e.item.pos === wantPos)
  if (onlyStar) entries = entries.filter(e => isStarred(state, e.deckId, e.item.num))

  const filtered = want
    ? buildFiltered(entries, state, card => stateMatches(want, itemState(card)))
    : buildFullTest(entries)

  const parts = [KINDS[kind].sublabel]
  if (onlyStar) parts.push('별표')
  if (wantPos) parts.push(POS_LABEL[wantPos])
  if (want) parts.push(want === 'know' ? '안다' : STATE_LABELS[want])
  return {
    entries: filtered,
    title: parts.join(' · '),
    backTo: `/list/${kind}`
  }
}

export default function StudyPage({ scope }) {
  const { deckId, chunk } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { state, rate, toggleStar } = useStore()

  const [session, setSession] = useState(null) // { entries, title, backTo }
  const [queue, setQueue] = useState([])
  const [log, setLog] = useState(null)
  const [flipped, setFlipped] = useState(false)
  const [dx, setDx] = useState(0)
  const [snap, setSnap] = useState(false) // 문턱 못 넘고 놓았을 때 제자리로 되돌리는 중
  const [flying, setFlying] = useState(null) // 'know' | 'dontknow' | null — 채점 확정 후 날아가는 중

  const dragging = useRef(false)
  const startX = useRef(0)
  const cardRef = useRef(null)
  const flyTimer = useRef(null)
  // 세션은 진입 시점의 상태로 한 번만 만든다. 채점할 때마다 다시 만들면 큐가 흔들린다.
  const stateRef = useRef(state)

  useEffect(() => {
    let alive = true
    setSession(null)
    resolveSession(scope, deckId, chunk, params, stateRef.current).then(s => {
      if (!alive) return
      setSession(s)
      setQueue(s.entries)
      setLog({ know: 0, dontKnow: 0, seen: new Set(), mastered: [] })
    })
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope, deckId, chunk, params.toString()])

  const current = queue[0]

  useEffect(() => {
    setFlipped(false)
    setDx(0)
    setSnap(false)
    setFlying(null)
  }, [current?.deckId, current?.item?.num])

  useEffect(() => () => clearTimeout(flyTimer.current), [])

  // 채점을 실제로 저장·집계하고 큐를 넘긴다. 화면 전환은 commitRate가 이 앞에 붙인다.
  const applyRate = useCallback(grade => {
    const entry = queue[0]
    if (!entry) return
    const prev = getCard(stateRef.current, entry.deckId, entry.item.num)
    const prevStage = cardStage(prev)
    const nextCard = rateCard(prev, grade)

    rate(entry.deckId, entry.item.num, grade)
    // 같은 세션에서 이 카드를 다시 만날 수 있으므로 로컬 사본도 함께 진행시킨다
    stateRef.current = {
      ...stateRef.current,
      decks: {
        ...stateRef.current.decks,
        [entry.deckId]: { ...(stateRef.current.decks[entry.deckId] || {}), [entry.item.num]: nextCard }
      }
    }

    setLog(l => {
      const seen = new Set(l.seen).add(`${entry.deckId}:${entry.item.num}`)
      const becameMastered =
        grade && prevStage !== 'mastered' && cardStage(nextCard) === 'mastered'
      return {
        know: l.know + (grade ? 1 : 0),
        dontKnow: l.dontKnow + (grade ? 0 : 1),
        seen,
        mastered: becameMastered ? [...l.mastered, entry] : l.mastered
      }
    })

    setQueue(q => {
      const rest = q.slice(1)
      // "모른다"는 세션 맨 뒤에 다시 배치
      return grade ? rest : [...rest, entry]
    })
  }, [queue, rate])

  /**
   * 채점을 화면에 확정한다. 카드가 날아가는 동안(FLY_MS) 실제 집계는 미루고,
   * 그 사이 중복 입력은 막는다. 스와이프로 문턱을 넘겼을 때도, 버튼을 눌렀을 때도
   * 여기를 거쳐야 날아가는 모습이 같아진다.
   */
  const commitRate = useCallback(grade => {
    if (flying) return
    setSnap(false)
    setFlying(grade ? 'know' : 'dontknow')
    clearTimeout(flyTimer.current)
    flyTimer.current = setTimeout(() => {
      applyRate(grade)
    }, FLY_MS)
  }, [flying, applyRate])

  useEffect(() => {
    const onKey = e => {
      if (flying) return
      if (e.code === 'Space') {
        e.preventDefault()
        setFlipped(f => !f)
      } else if (flipped && e.code === 'ArrowRight') {
        commitRate(true)
      } else if (flipped && e.code === 'ArrowLeft') {
        commitRate(false)
      } else if (e.code === 'Escape') {
        navigate(session?.backTo || '/')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [flipped, flying, commitRate, navigate, session])

  const onPointerDown = e => {
    if (!flipped || flying) return
    setSnap(false)
    dragging.current = true
    startX.current = e.clientX
    cardRef.current?.setPointerCapture?.(e.pointerId)
  }
  const onPointerMove = e => {
    if (!dragging.current) return
    setDx(e.clientX - startX.current)
  }
  const onPointerUp = () => {
    if (!dragging.current) return
    dragging.current = false
    if (dx > THRESHOLD) commitRate(true)
    else if (dx < -THRESHOLD) commitRate(false)
    else {
      // 문턱을 못 넘고 놓았다 — 제자리로 튕겨 돌아간다
      setSnap(true)
      setDx(0)
    }
  }

  const total = useMemo(
    () => (log ? log.seen.size + queue.length : queue.length),
    [log, queue.length]
  )

  if (!session) {
    return (
      <div className="screen center-screen">
        <p className="muted-note">불러오는 중…</p>
      </div>
    )
  }

  if (session.missing) {
    return (
      <div className="screen center-screen">
        <p className="muted-note">없는 학습 대상입니다.</p>
        <Link className="btn btn-primary" to="/">메인으로</Link>
      </div>
    )
  }

  if (session.entries.length === 0) {
    return (
      <div className="screen center-screen">
        <p className="muted-note">지금 학습할 카드가 없습니다.</p>
        <Link className="btn btn-primary" to={session.backTo || '/'}>돌아가기</Link>
      </div>
    )
  }

  if (queue.length === 0 && log) {
    return (
      <SessionComplete
        log={log}
        onHome={() => navigate(session.backTo || '/')}
        renderMastered={entry => MASTERED_ROW[entry.kind](entry.item)}
      />
    )
  }

  const faces = FACES[current.kind]
  const deck = DECKS_BY_ID[current.deckId]
  const done = total - queue.length
  const starred = isStarred(state, current.deckId, current.item.num)
  const dragClass = dx > THRESHOLD ? 'drag-know' : dx < -THRESHOLD ? 'drag-dontknow' : ''

  return (
    <div className="screen study-screen">
      <header className="study-header">
        <button
          className="btn-ghost"
          onClick={() => navigate(session.backTo || '/')}
          aria-label="세션 종료"
        >✕</button>
        <div className="study-progress">
          <div className="study-progress-bar" style={{ width: `${(done / total) * 100}%` }} />
        </div>
        <span className="study-count">{queue.length}장 남음</span>
        <button
          className={`btn-star ${starred ? 'on' : ''}`}
          onClick={() => toggleStar(current.deckId, current.item.num)}
          aria-pressed={starred}
          aria-label={starred ? '별표 해제' : '별표'}
        >
          <StarIcon size={20} filled={starred} />
        </button>
      </header>

      <div
        ref={cardRef}
        className={[
          'card', dragClass,
          snap && 'snap-back',
          flying && `fly-${flying}`
        ].filter(Boolean).join(' ')}
        // 날아가는 중에는 클래스가 정하는 목표 위치로 트랜지션시켜야 하므로
        // 인라인 transform(드래그용)을 비운다 — 인라인 스타일이 있으면 항상 클래스보다 우선한다
        style={flying ? undefined : { transform: `translateX(${dx}px) rotate(${dx / 30}deg)` }}
        onClick={() => { if (!flying && Math.abs(dx) < 5) setFlipped(f => !f) }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {/* key가 바뀌면 새 DOM이 마운트되며 애니메이션이 자동으로 처음부터 재생된다 —
            타이머 없이 "뒤집히는" 순간마다 매번 다시 트리거된다 */}
        <div className="card-face-anim" key={flipped ? 'back' : 'front'}>
          {flipped ? faces.back(current.item, deck) : faces.front(current.item, deck)}
        </div>
      </div>

      <div className="rate-buttons">
        {flipped ? (
          <>
            <button className="btn btn-dontknow" disabled={!!flying} onClick={() => commitRate(false)}>모른다</button>
            <button className="btn btn-know" disabled={!!flying} onClick={() => commitRate(true)}>안다</button>
          </>
        ) : (
          <button className="btn btn-flip" onClick={() => setFlipped(true)}>뒤집기</button>
        )}
      </div>
    </div>
  )
}
