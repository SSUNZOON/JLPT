import { useMemo } from 'react'
import Heatmap from './Heatmap.jsx'
import { sessionCounts, cardStage, streakDays } from '../srs.js'

const STAGE_LABELS = {
  new: '새 카드',
  learning: '학습 중',
  familiar: '익숙함',
  mastered: '마스터'
}

export default function VocabHome({
  vocabList, filtered, state, filters, setFilters, levels, onStart, onStartUnknown, onStartFullTest
}) {
  const counts = sessionCounts(filtered, state.cards)
  const streak = streakDays(state.log)

  const stages = useMemo(() => {
    const s = { new: 0, learning: 0, familiar: 0, mastered: 0 }
    for (const w of vocabList) s[cardStage(state.cards[w.num])] += 1
    return s
  }, [vocabList, state.cards])

  const masteredPct = Math.round((stages.mastered / vocabList.length) * 100)

  return (
    <div className="screen home-screen">
      <header className="home-header">
        <h1 className="app-title">JLPT 単語</h1>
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
          <span className="summary-label">모르는 단어</span>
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
          모르는 단어만 복습
        </button>
        <button
          className="btn btn-secondary"
          onClick={onStartFullTest}
          disabled={filtered.length === 0}
        >
          전체 단어 테스트 ({filtered.length}장)
        </button>
      </section>

      <section className="filters">
        <h2 className="section-title">급수 필터 <small>({filtered.length}/{vocabList.length})</small></h2>
        <div className="chip-row">
          {levels.map(l => (
            <button
              key={l}
              className={`chip ${filters.level === l ? 'active' : ''}`}
              onClick={() => setFilters(f => ({ ...f, level: f.level === l ? null : l }))}
            >
              N{l}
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
          마스터 {stages.mastered} / {vocabList.length} ({masteredPct}%)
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
