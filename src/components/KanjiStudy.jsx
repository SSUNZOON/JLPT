import { useState, useRef, useEffect, useCallback } from 'react'

const THRESHOLD = 80 // px 이상 밀면 채점

export default function KanjiStudy({ kanji, remaining, total, onRate, onExit }) {
  const [flipped, setFlipped] = useState(false)
  const [dx, setDx] = useState(0)
  const dragging = useRef(false)
  const startX = useRef(0)
  const cardRef = useRef(null)

  useEffect(() => {
    setFlipped(false)
    setDx(0)
  }, [kanji.num])

  const rate = useCallback(grade => {
    setDx(0)
    onRate(kanji, grade)
  }, [kanji, onRate])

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
              <span>No.{kanji.num}</span>
              <span>{kanji.grade}학년</span>
            </div>
            <div className="card-glyph">{kanji.char}</div>
            <p className="card-tap">탭해서 뒤집기</p>
          </div>
        ) : (
          <div className="card-face card-back">
            <div className="card-glyph-sm">{kanji.char}</div>
            <div className="card-names">
              {kanji.kunyomi && <p className="jp-name">훈 {kanji.kunyomi.replace(/。/g, '')}</p>}
              {kanji.onyomi && <p className="jp-name">음 {kanji.onyomi}</p>}
              <p className="kr-name">{kanji.meaning}</p>
            </div>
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
