import { todayKey } from '../srs.js'

// GitHub 스타일 잔디: 최근 12주(열) × 7일(행)
export default function Heatmap({ log }) {
  const today = new Date()
  // 이번 주 토요일(주 끝)까지 채워지도록 그리드 끝을 맞춘다
  const end = new Date(today)
  end.setDate(end.getDate() + (6 - end.getDay()))

  const weeks = []
  for (let w = 11; w >= 0; w--) {
    const days = []
    for (let d = 0; d < 7; d++) {
      const date = new Date(end)
      date.setDate(end.getDate() - w * 7 - (6 - d))
      const key = todayKey(date)
      const count = log[key] || 0
      const future = date > today
      let level = 0
      if (count > 0) level = count < 5 ? 1 : count < 15 ? 2 : count < 30 ? 3 : 4
      days.push({ key, count, level, future })
    }
    weeks.push(days)
  }

  return (
    <div className="heatmap" role="img" aria-label="최근 12주 학습 히트맵">
      {weeks.map((days, i) => (
        <div key={i} className="heatmap-col">
          {days.map(d => (
            <div
              key={d.key}
              className={`heatmap-cell ${d.future ? 'future' : `level-${d.level}`}`}
              title={`${d.key}: ${d.count}장`}
            />
          ))}
        </div>
      ))}
    </div>
  )
}
