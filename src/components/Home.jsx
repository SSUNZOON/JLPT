import { useMemo } from 'react'
import Heatmap from './Heatmap.jsx'
import { sessionCounts, cardStage, streakDays } from '../srs.js'

const STAGE_LABELS = {
  new: '새 카드',
  learning: '학습 중',
  familiar: '익숙함',
  mastered: '마스터'
}

export default function Home({
  radicals, filtered, state, filters, setFilters, strokeBuckets, onStart, onStartUnknown, onStartFullTest
}) {
  const counts = sessionCounts(filtered, state.cards)
  const streak = streakDays(state.log)

  const stages = useMemo(() => {
    const s = { new: 0, learning: 0, familiar: 0, mastered: 0 }
    for (const r of radicals) s[cardStage(state.cards[r.num])] += 1
    return s
  }, [radicals, state.cards])

  const categories = useMemo(
    () => [...new Set(radicals.map(r => r.category))],
    [radicals]
  )

  const masteredPct = Math.round((stages.mastered / radicals.length) * 100)

  return (
    <div className="screen home-screen">
      <header className="home-header">
        <h1 className="app-title">部首 214</h1>
        {streak > 0 && <span className="streak">🔥 {streak}일 연속</span>}
      </header>

      <section className="summary-cards">
        <div className="summary-card">
          <span className="summary-num">{counts.due}</span>
          <span className="summary-label">오늘 복습</span>
        </div>
        <div className="summary-card">
          <span className="summary-num">{counts.fresh}</span>
          <span className="summary-label">새 카드</span>
        </div>
        <div className="summary-card">
          <span className="summary-num accent">{counts.unknown}</span>
          <span className="summary-label">모르는 부수</span>
        </div>
      </section>

      <section className="actions">
        <button
          className="btn btn-primary"
          onClick={onStart}
          disabled={counts.due + counts.fresh === 0}
        >
          오늘의 세션 시작 ({counts.due + counts.fresh}장)
        </button>
        <button
          className="btn btn-secondary"
          onClick={onStartUnknown}
          disabled={counts.unknown === 0}
        >
          모르는 부수만 복습
        </button>
        <button
          className="btn btn-secondary"
          onClick={onStartFullTest}
          disabled={filtered.length === 0}
        >
          전체 부수 테스트 ({filtered.length}장)
        </button>
      </section>

      <section className="filters">
        <h2 className="section-title">필터 <small>({filtered.length}/{radicals.length})</small></h2>
        <div className="chip-row">
          <button
            className={`chip ${filters.freq ? 'active' : ''}`}
            onClick={() => setFilters(f => ({ ...f, freq: !f.freq }))}
          >
            고빈도만
          </button>
        </div>
        <div className="chip-row">
          {strokeBuckets.map(b => (
            <button
              key={b.id}
              className={`chip ${filters.strokes === b.id ? 'active' : ''}`}
              onClick={() =>
                setFilters(f => ({ ...f, strokes: f.strokes === b.id ? null : b.id }))
              }
            >
              {b.label}
            </button>
          ))}
        </div>
        <div className="chip-row chip-scroll">
          {categories.map(c => (
            <button
              key={c}
              className={`chip ${filters.category === c ? 'active' : ''}`}
              onClick={() =>
                setFilters(f => ({ ...f, category: f.category === c ? null : c }))
              }
            >
              {c}
            </button>
          ))}
        </div>
      </section>

      <section className="stats">
        <h2 className="section-title">진도</h2>
        <div className="progress-gauge">
          <div className="progress-bar" style={{ width: `${masteredPct}%` }} />
        </div>
        <p className="progress-label">
          마스터 {stages.mastered} / {radicals.length} ({masteredPct}%)
        </p>
        <div className="stage-grid">
          {Object.entries(STAGE_LABELS).map(([key, label]) => (
            <div key={key} className={`stage stage-${key}`}>
              <span className="stage-num">{stages[key]}</span>
              <span className="stage-label">{label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="stats">
        <h2 className="section-title">최근 12주 학습</h2>
        <Heatmap log={state.log} />
      </section>
    </div>
  )
}
