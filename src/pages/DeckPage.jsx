import { useState, useEffect, useMemo } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { DECKS_BY_ID, KINDS, CHUNK_SIZE, chunksOf, loadDeckItems } from '../decks.js'
import { deckStats, statsForNums } from '../srs.js'
import { useStore } from '../store.jsx'

export default function DeckPage() {
  const { deckId } = useParams()
  const navigate = useNavigate()
  const { state } = useStore()
  const [items, setItems] = useState(null)

  const deck = DECKS_BY_ID[deckId]

  useEffect(() => {
    let alive = true
    setItems(null)
    if (!deck) return
    loadDeckItems(deckId).then(list => {
      if (alive) setItems([...list].sort((a, b) => a.num - b.num))
    })
    return () => { alive = false }
  }, [deckId, deck])

  const chunks = useMemo(() => {
    if (!deck || !items) return []
    return chunksOf(deck).map(c => {
      const slice = items.slice(c.from - 1, c.to)
      return { ...c, nums: slice.map(i => i.num), stats: statsForNums(state, deckId, slice.map(i => i.num)) }
    })
  }, [deck, items, state, deckId])

  if (!deck) {
    return (
      <div className="screen center-screen">
        <p className="muted-note">없는 덱입니다.</p>
        <Link className="btn btn-primary" to="/">메인으로</Link>
      </div>
    )
  }

  const kind = KINDS[deck.kind]
  const total = deckStats(state, deck)

  return (
    <div className="screen list-screen">
      <header className="list-header">
        <Link className="btn-ghost" to="/" aria-label="메인으로">←</Link>
        <div className="list-title">
          <h1>{deck.title} <small>{kind.sublabel}</small></h1>
          <span className="list-count">{deck.size.toLocaleString('ko')}개</span>
        </div>
      </header>

      <div className="deck-summary">
        <div className="progress-gauge">
          <div className="progress-bar" style={{ width: `${total.masteredPct}%` }} />
        </div>
        <p className="progress-label">
          마스터 {total.by.mastered} / {deck.size} ({total.masteredPct}%)
          {total.due > 0 && <> · 복습 대기 <b className="due-em">{total.due}</b></>}
        </p>
      </div>

      <div className="actions">
        <button
          className="btn btn-primary"
          onClick={() => navigate(`/study/deck/${deckId}`)}
        >
          오늘 분량 학습
        </button>
        <Link className="btn btn-secondary" to={`/list/${deck.kind}?deck=${deckId}`}>
          목록에서 보기
        </Link>
      </div>

      {chunks.length > 0 && (
        <section className="chunk-section">
          <div className="main-section-head">
            <h2 className="main-section-title">{CHUNK_SIZE}개씩 묶음</h2>
            <span className="main-section-count">{chunks.length}묶음</span>
          </div>

          <div className="chunk-grid">
            {chunks.map(c => (
              <Link
                key={c.index}
                className={`chunk ${c.stats.donePct === 100 ? 'done' : ''}`}
                to={`/study/chunk/${deckId}/${c.index}`}
              >
                <span className="chunk-range">{c.from}–{c.to}</span>
                <span className="chunk-bar">
                  <i className="chunk-bar-done" style={{ width: `${c.stats.donePct}%` }} />
                  <i className="chunk-bar-mastered" style={{ width: `${c.stats.masteredPct}%` }} />
                </span>
                <span className="chunk-meta">
                  {c.stats.by.none === 0
                    ? <b className="chunk-clear">완료</b>
                    : <>{c.stats.total - c.stats.by.none}/{c.stats.total}</>}
                  {c.stats.by.dontknow > 0 && <em className="chunk-bad"> ✕{c.stats.by.dontknow}</em>}
                  {c.stats.due > 0 && <em className="chunk-due"> ↻{c.stats.due}</em>}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {items === null && <p className="muted-note">불러오는 중…</p>}
    </div>
  )
}
