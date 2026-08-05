export default function SessionComplete({ log, onHome, renderMastered }) {
  const total = log.know + log.dontKnow
  const knowPct = total > 0 ? Math.round((log.know / total) * 100) : 0

  return (
    <div className="screen done-screen">
      <h1 className="done-title">세션 완료 🎉</h1>

      <div className="summary-cards">
        <div className="summary-card">
          <span className="summary-num">{log.seen.size}</span>
          <span className="summary-label">학습한 카드</span>
        </div>
        <div className="summary-card">
          <span className="summary-num know">{log.know}</span>
          <span className="summary-label">안다</span>
        </div>
        <div className="summary-card">
          <span className="summary-num accent">{log.dontKnow}</span>
          <span className="summary-label">모른다</span>
        </div>
      </div>

      <div className="progress-gauge">
        <div className="progress-bar know-bar" style={{ width: `${knowPct}%` }} />
      </div>
      <p className="progress-label">정답률 {knowPct}%</p>

      {log.mastered.length > 0 && (
        <section className="mastered-list">
          <h2 className="section-title">새로 마스터 ✨</h2>
          <ul>
            {log.mastered.map(entry => (
              <li key={`${entry.deckId}:${entry.item.num}`}>{renderMastered(entry)}</li>
            ))}
          </ul>
        </section>
      )}

      <button className="btn btn-primary" onClick={onHome}>돌아가기</button>
    </div>
  )
}
