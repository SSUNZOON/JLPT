import { Link, useNavigate } from 'react-router-dom'
import { SECTIONS, KINDS, activeDecks } from '../decks.js'
import { deckStats, totalStats, streakDays } from '../srs.js'
import { useStore } from '../store.jsx'
import Heatmap from '../components/Heatmap.jsx'

function DeckChip({ deck, stats }) {
  if (deck.disabled) {
    return (
      <span className="deck-chip deck-chip-off" aria-disabled="true">
        <span className="deck-chip-name">{deck.title}</span>
        <span className="deck-chip-count">{deck.note}</span>
        <span className="deck-chip-bar" />
      </span>
    )
  }
  return (
    <Link className="deck-chip" to={`/study/deck/${deck.id}`}>
      <span className="deck-chip-name">{deck.title}</span>
      <span className="deck-chip-count">
        {deck.size.toLocaleString('ko')}
        {stats.due > 0 && <b className="deck-chip-due"> · {stats.due}</b>}
      </span>
      <span className="deck-chip-bar">
        <i style={{ width: `${stats.masteredPct}%` }} />
      </span>
    </Link>
  )
}

export default function Main() {
  const { state } = useStore()
  const navigate = useNavigate()
  const streak = streakDays(state.log)
  const totals = totalStats(state, activeDecks)

  return (
    <div className="screen main-screen">
      <header className="main-bar">
        <h1 className="main-title">日本語</h1>
        <div className="main-bar-right">
          {streak > 0 && <span className="streak">🔥 {streak}일</span>}
          <Link className="btn-icon" to="/search" aria-label="검색">🔍</Link>
        </div>
      </header>

      <button
        className={`today-band ${totals.todayCount === 0 ? 'today-band-empty' : ''}`}
        onClick={() => navigate('/study/today')}
        disabled={totals.todayCount === 0}
      >
        <span className="today-text">
          {totals.todayCount > 0 ? (
            <>
              오늘 복습 <b>{totals.due}</b>
              {totals.fresh > 0 && <> · 새 카드 <b>{totals.fresh}</b></>}
            </>
          ) : totals.started === 0 ? (
            <>아래에서 시작할 급수를 골라 주세요</>
          ) : (
            <>오늘 복습할 카드가 없습니다 👏</>
          )}
        </span>
        {totals.todayCount > 0 && <span className="today-go">이어서 →</span>}
      </button>

      {SECTIONS.map(section => {
        const kind = KINDS[section.kind]
        return (
          <section className="main-section" key={section.kind}>
            <div className="main-section-head">
              <h2 className="main-section-title">
                {kind.label} <small>{kind.sublabel}</small>
              </h2>
              <span className="main-section-count">{section.total.toLocaleString('ko')}</span>
            </div>

            <div className="deck-chips">
              {section.decks.map(deck => (
                <DeckChip key={deck.id} deck={deck} stats={deckStats(state, deck)} />
              ))}
            </div>

            <Link className="list-link" to={`/list/${section.kind}`}>
              <span>{kind.sublabel} 목록 · {section.kind === 'vocab' ? '사전순' : section.kind === 'kanji' ? '학년순' : '획순'}</span>
              <span className="list-link-count">{section.total.toLocaleString('ko')} →</span>
            </Link>
          </section>
        )
      })}

      <section className="main-section">
        <div className="main-section-head">
          <h2 className="main-section-title">최근 12주 학습</h2>
        </div>
        <Heatmap log={state.log} />
      </section>
    </div>
  )
}
