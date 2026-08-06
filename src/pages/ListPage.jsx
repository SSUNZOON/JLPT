import { useState, useEffect, useMemo, useRef } from 'react'
import { useParams, useSearchParams, Link, useNavigate } from 'react-router-dom'
import { SECTIONS, KINDS, loadKindItems, deckIdFor, kanaKey, POS, POS_LABEL } from '../decks.js'
import { itemState, STATE_LABELS, getCard, stateMatches, isStarred } from '../srs.js'
import { useStore } from '../store.jsx'
import { StarIcon } from '../components/Icons.jsx'

const FIRST_PAINT = 60

const STATE_FILTERS = [
  { id: null, label: '전체' },
  { id: 'dontknow', label: '모른다' },
  { id: 'know', label: '안다' },
  { id: 'none', label: '미학습' }
]

// 오십음 10행. 4,958개를 사전순으로 늘어놓기만 하면 찾을 수가 없다.
const KANA_ROWS = [
  ['あ', 'あいうえお'], ['か', 'かきくけこがぎぐげご'], ['さ', 'さしすせそざじずぜぞ'],
  ['た', 'たちつてとだぢづでど'], ['な', 'なにぬねの'],
  ['は', 'はひふへほばびぶべぼぱぴぷぺぽ'], ['ま', 'まみむめも'],
  ['や', 'やゆよ'], ['ら', 'らりるれろ'], ['わ', 'わをん']
]

function kanaRowOf(reading) {
  const c = kanaKey(reading)[0] || ''
  const row = KANA_ROWS.find(([, set]) => set.includes(c))
  return row ? row[0] : '他'
}

export default function ListPage() {
  const { kind } = useParams()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const { state, correct, toggleStar } = useStore()

  // 어느 종류의 항목인지 함께 들고 있어야 한다. 종류를 바꾼 직후 한 번은
  // 새 kind + 이전 items 조합으로 렌더되어 엉뚱한 덱 id가 만들어진다.
  const [loaded, setLoaded] = useState({ kind: null, items: null })
  const [open, setOpen] = useState(null) // 펼친 항목 key
  // 4,958줄을 한 번에 그리면 첫 화면이 몇 초 늦는다. 한 화면치를 먼저 그리고 나머지를 채운다.
  const [budget, setBudget] = useState(FIRST_PAINT)
  const rowRefs = useRef({})

  const section = SECTIONS.find(s => s.kind === kind)
  const wantState = params.get('state')
  const wantDeck = params.get('deck')
  const wantPos = params.get('pos')
  const onlyStar = params.get('star') === '1'
  const query = params.get('q') || ''

  const items = loaded.kind === kind ? loaded.items : null

  useEffect(() => {
    if (!section) return
    let alive = true
    loadKindItems(kind).then(list => { if (alive) setLoaded({ kind, items: list }) })
    return () => { alive = false }
  }, [kind, section])

  const rows = useMemo(() => {
    if (!items || !section) return []
    const kindCfg = KINDS[kind]
    const q = query.trim().toLowerCase()

    return items
      .map(item => {
        const deckId = deckIdFor(kind, item)
        return {
          item,
          deckId,
          state: itemState(getCard(state, deckId, item.num)),
          star: isStarred(state, deckId, item.num)
        }
      })
      .filter(r => (!wantDeck || r.deckId === wantDeck) && stateMatches(wantState, r.state))
      .filter(r => !wantPos || r.item.pos === wantPos)
      .filter(r => !onlyStar || r.star)
      .filter(r => {
        if (!q) return true
        const cfg = KINDS[kind]
        return (
          String(cfg.glyph(r.item)).toLowerCase().includes(q) ||
          String(cfg.reading(r.item)).toLowerCase().includes(q) ||
          String(cfg.meaning(r.item)).toLowerCase().includes(q)
        )
      })
      .sort((a, b) => kindCfg.sort(a.item, b.item))
  }, [items, section, kind, state, wantDeck, wantState, wantPos, onlyStar, query])

  // 품사 칩에 붙일 개수. 급수·상태 필터가 걸린 상태에서 센다
  const posCounts = useMemo(() => {
    if (kind !== 'vocab' || !items) return null
    const base = items.filter(item => {
      const deckId = deckIdFor(kind, item)
      return (!wantDeck || deckId === wantDeck) &&
        stateMatches(wantState, itemState(getCard(state, deckId, item.num)))
    })
    const c = {}
    for (const item of base) c[item.pos] = (c[item.pos] || 0) + 1
    return c
  }, [kind, items, state, wantDeck, wantState])

  // 조건이 바뀌면 다시 한 화면치부터
  useEffect(() => { setBudget(FIRST_PAINT) }, [kind, wantDeck, wantState, wantPos, onlyStar, query])

  useEffect(() => {
    if (budget >= rows.length) return
    // requestAnimationFrame은 탭이 화면에 없으면 안 돌아 목록이 잘린 채 남는다
    const id = setTimeout(() => setBudget(rows.length), 0)
    return () => clearTimeout(id)
  }, [budget, rows.length])

  const setParam = (key, value) => {
    const next = new URLSearchParams(params)
    if (value == null) next.delete(key)
    else next.set(key, value)
    setParams(next, { replace: true })
    scrollToTop()
  }

  /**
   * 필터를 바꾸면 화면 아래쪽에 있던 채로 결과가 확 줄어, 브라우저가 그 자리에
   * 맞춰 스크롤을 clamp해버려 새 결과의 중간·끝에 떨어진다. 명시적으로 맨 위로 올린다.
   * (뒤로가기는 이 함수를 거치지 않으므로 브라우저 자체 스크롤 복원이 그대로 살아 있다)
   *
   * smooth 스크롤은 목록이 다시 그려지며 레이아웃이 흔들리는 도중이라 애니메이션이
   * 중간에 끊기고 엉뚱한 위치에 멈춘다. 즉시 이동시키고, 다음 두 프레임에도 한 번씩
   * 더 눌러 리스트가 완전히 다시 그려진 뒤의 clamp까지 확실히 덮는다.
   */
  const scrollToTop = () => {
    window.scrollTo(0, 0)
    requestAnimationFrame(() => {
      window.scrollTo(0, 0)
      requestAnimationFrame(() => window.scrollTo(0, 0))
    })
  }

  if (!section) {
    return (
      <div className="screen center-screen">
        <p className="muted-note">없는 목록입니다.</p>
        <Link className="btn btn-primary" to="/">메인으로</Link>
      </div>
    )
  }

  const cfg = KINDS[kind]
  const sortLabel = kind === 'vocab' ? '사전순' : kind === 'kanji' ? '학년순' : '획순'

  const studyHref = () => {
    const p = new URLSearchParams({ kind })
    if (wantDeck) p.set('deck', wantDeck)
    if (wantState) p.set('state', wantState)
    if (wantPos) p.set('pos', wantPos)
    if (onlyStar) p.set('star', '1')
    return `/study/list?${p}`
  }

  return (
    <div className="screen list-screen">
      <header className="list-header">
        <Link className="btn-ghost" to="/" aria-label="메인으로">←</Link>
        <div className="list-title">
          <h1>{cfg.label} <small>{cfg.sublabel} · {sortLabel}</small></h1>
          <span className="list-count">{rows.length.toLocaleString('ko')}개</span>
        </div>
      </header>

      <input
        className="list-search"
        type="search"
        placeholder={`${cfg.sublabel} 검색 — 글자 · 읽기 · 뜻`}
        value={query}
        onChange={e => setParam('q', e.target.value || null)}
      />

      <div className="chip-row chip-scroll">
        {/* 아래 상태 줄에도 "전체"가 있어서, 여기는 무엇의 전체인지 밝힌다 */}
        <button
          className={`chip ${!wantDeck ? 'active' : ''}`}
          onClick={() => setParam('deck', null)}
        >{kind === 'vocab' ? '전체 급수' : kind === 'kanji' ? '전체 학년' : '전체 획수'}</button>
        {section.decks.filter(d => !d.disabled).map(d => (
          <button
            key={d.id}
            className={`chip ${wantDeck === d.id ? 'active' : ''}`}
            onClick={() => setParam('deck', wantDeck === d.id ? null : d.id)}
          >{d.title}</button>
        ))}
      </div>

      {kind === 'vocab' && posCounts && (
        <div className="chip-row chip-scroll">
          <button
            className={`chip ${!wantPos ? 'active' : ''}`}
            onClick={() => setParam('pos', null)}
          >전체 품사</button>
          {POS.filter(p => posCounts[p.id]).map(p => (
            <button
              key={p.id}
              className={`chip ${wantPos === p.id ? 'active' : ''}`}
              onClick={() => setParam('pos', wantPos === p.id ? null : p.id)}
            >
              {p.label} <small>{posCounts[p.id]}</small>
            </button>
          ))}
        </div>
      )}

      <div className="chip-row">
        {STATE_FILTERS.map(f => (
          <button
            key={f.id || 'all'}
            className={`chip chip-state ${wantState === f.id || (!wantState && !f.id) ? 'active' : ''}`}
            onClick={() => setParam('state', f.id)}
          >
            {f.id && <i className={`sdot sdot-${f.id}`} />}
            {f.label}
          </button>
        ))}
        <button
          className={`chip chip-state ${onlyStar ? 'active' : ''}`}
          onClick={() => setParam('star', onlyStar ? null : '1')}
          aria-pressed={onlyStar}
        >
          <StarIcon size={13} filled={onlyStar} />
          별표
        </button>
      </div>

      {(wantState || wantPos || onlyStar) && rows.length > 0 && (
        <button className="btn btn-primary" onClick={() => navigate(studyHref())}>
          이 목록만 학습 ({rows.length.toLocaleString('ko')}장)
        </button>
      )}

      {items === null && <p className="muted-note">불러오는 중…</p>}

      {items !== null && rows.length === 0 && (
        <p className="muted-note">해당하는 항목이 없습니다.</p>
      )}

      {kind === 'vocab' && !query && rows.length > 40 && (
        <nav className="kana-index" aria-label="가나 행">
          {KANA_ROWS.map(([row]) => (
            <button
              key={row}
              onClick={() => {
                const hit = rows.find(r => kanaRowOf(r.item.reading) === row)
                if (hit) rowRefs.current[`${hit.deckId}:${hit.item.num}`]?.scrollIntoView({ block: 'center' })
              }}
            >{row}</button>
          ))}
        </nav>
      )}

      <ul className="item-list">
        {rows.slice(0, budget).map(r => {
          const key = `${r.deckId}:${r.item.num}`
          const isOpen = open === key
          return (
            <li key={key} ref={el => { rowRefs.current[key] = el }}>
              <button
                className={`item-row ${isOpen ? 'open' : ''}`}
                onClick={() => setOpen(isOpen ? null : key)}
                aria-expanded={isOpen}
              >
                <i className={`sdot sdot-${r.state}`} title={STATE_LABELS[r.state]} />
                <span className="item-glyph">{cfg.glyph(r.item)}</span>
                <span className="item-reading">{cfg.reading(r.item)}</span>
                <span className="item-meaning">{cfg.meaning(r.item)}</span>
              </button>

              {isOpen && (
                <div className="item-detail">
                  <div className="item-detail-head">
                    <span className="item-detail-state">
                      {STATE_LABELS[r.state]}
                      {kind === 'vocab' && r.item.pos && <> · {POS_LABEL[r.item.pos]}</>}
                    </span>
                    <button
                      className={`btn-star ${r.star ? 'on' : ''}`}
                      onClick={() => toggleStar(r.deckId, r.item.num)}
                      aria-pressed={r.star}
                      aria-label={r.star ? '별표 해제' : '별표'}
                    >
                      <StarIcon size={18} filled={r.star} />
                    </button>
                  </div>

                  {/* 학습 중에 잘못 누른 것을 여기서 바로 고친다 */}
                  <div className="state-switch" role="group" aria-label="안다 · 모른다 바꾸기">
                    <button
                      className={r.state === 'dontknow' ? 'on dontknow' : ''}
                      onClick={() => correct(r.deckId, r.item.num, false)}
                    >모른다</button>
                    <button
                      className={['learning', 'familiar', 'mastered'].includes(r.state) ? 'on know' : ''}
                      onClick={() => correct(r.deckId, r.item.num, true)}
                    >안다</button>
                    <button
                      className={r.state === 'none' ? 'on' : ''}
                      onClick={() => correct(r.deckId, r.item.num, null)}
                    >미학습</button>
                  </div>
                  {kind === 'vocab' && r.item.examples?.map((ex, i) => (
                    <div key={i} className="vocab-example">
                      <span className="vocab-example-jp">{ex.jp}</span>
                      <span className="vocab-example-reading">{ex.reading}</span>
                      <span className="vocab-example-kr">{ex.kr}</span>
                    </div>
                  ))}
                  {kind === 'radical' && r.item.examples?.length > 0 && (
                    <ul className="card-examples">
                      {r.item.examples.map(ex => (
                        <li key={ex.kanji}>
                          <span className="ex-kanji">{ex.kanji}</span>
                          <span className="ex-reading">{ex.reading}</span>
                          <span className="ex-meaning">{ex.meaning}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {kind === 'kanji' && (
                    <span className="item-detail-note">{r.item.grade}학년 · No.{r.item.num}</span>
                  )}
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
