import { useState, useRef, useEffect, useCallback } from 'react'

const THRESHOLD = 80 // px 이상 밀면 채점

export default function Study({ radical, remaining, total, onRate, onExit }) {
  const [flipped, setFlipped] = useState(false)
  const [dx, setDx] = useState(0)
  const dragging = useRef(false)
  const startX = useRef(0)
  const cardRef = useRef(null)

  // 카드가 바뀌면 앞면으로 리셋
  useEffect(() => {
    setFlipped(false)
    setDx(0)
  }, [radical.num])

  const rate = useCallback(grade => {
    setDx(0)
    onRate(radical, grade)
  }, [radical, onRate])

  // 키보드: Space = 뒤집기, ←/→ = 채점
  useEffect(() => {
    const onKey = e => {
      if (e.code === 'Space') {
        e.preventDefault()
        setFlipped(f => !f)
      } else if (flipped && e.code === 'ArrowRight') {
        rate(true)
      } else if (flipped && e.code === 'ArrowLeft') {
        rate(false)
      } else if (e.code === 'Escape') {
        onExit()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [flipped, rate, onExit])

  const onPointerDown = e => {
    if (!flipped) return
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
    if (dx > THRESHOLD) rate(true)
    else if (dx < -THRESHOLD) rate(false)
    else setDx(0)
  }

  const dragClass = dx > THRESHOLD ? 'drag-know' : dx < -THRESHOLD ? 'drag-dontknow' : ''
  const done = total - remaining

  return (
    <div className="screen study-screen">
      <header className="study-header">
        <button className="btn-ghost" onClick={onExit} aria-label="세션 종료">✕</button>
        <div className="study-progress">
          <div className="study-progress-bar" style={{ width: `${(done / total) * 100}%` }} />
        </div>
        <span className="study-count">{remaining}장 남음</span>
      </header>

      <div
        ref={cardRef}
        className={`card ${flipped ? 'flipped' : ''} ${dragClass}`}
        style={{ transform: `translateX(${dx}px) rotate(${dx / 30}deg)` }}
        onClick={() => { if (Math.abs(dx) < 5) setFlipped(f => !f) }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {!flipped ? (
          <div className="card-face card-front">
            <div className="card-meta">
              <span>No.{radical.num}</span>
              <span>{radical.strokes}획</span>
            </div>
            <div className="card-glyph">{radical.char}</div>
            <div className="card-hint">
              <span className="chip chip-static">{radical.category}</span>
              <span className="chip chip-static">{radical.position}</span>
            </div>
            <p className="card-tap">탭해서 뒤집기</p>
          </div>
        ) : (
          <div className="card-face card-back">
            <div className="card-glyph-sm">{radical.char}</div>
            <div className="card-names">
              <p className="jp-name">{radical.jpName}</p>
              <p className="kr-name">{radical.krName}</p>
            </div>
            {radical.variants.length > 0 && (
              <div className="card-variants">
                {radical.variants.map(v => (
                  <span key={v.char} className="variant">
                    {radical.char} → <b>{v.char}</b> {v.jpName}
                  </span>
                ))}
              </div>
            )}
            {radical.examples.length > 0 ? (
              <ul className="card-examples">
                {radical.examples.map(ex => (
                  <li key={ex.kanji}>
                    <span className="ex-kanji">{ex.kanji}</span>
                    <span className="ex-reading">{ex.reading}</span>
                    <span className="ex-meaning">{ex.meaning}</span>
                  </li>
                ))}
              </ul>
            ) : (
              radical.note && <p className="card-note">{radical.note}</p>
            )}
            <p className="card-tap">← 모른다 · 안다 →</p>
          </div>
        )}
      </div>

      <div className="rate-buttons">
        {flipped ? (
          <>
            <button className="btn btn-dontknow" onClick={() => rate(false)}>모른다</button>
            <button className="btn btn-know" onClick={() => rate(true)}>안다</button>
          </>
        ) : (
          <button className="btn btn-flip" onClick={() => setFlipped(true)}>뒤집기</button>
        )}
      </div>
    </div>
  )
}
