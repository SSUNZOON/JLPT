import { useState, useRef, useEffect, useCallback } from 'react'

const THRESHOLD = 80 // px 이상 밀면 채점

export default function VocabStudy({ vocab, remaining, total, onRate, onExit }) {
  const [flipped, setFlipped] = useState(false)
  const [dx, setDx] = useState(0)
  const dragging = useRef(false)
  const startX = useRef(0)
  const cardRef = useRef(null)

  useEffect(() => {
    setFlipped(false)
    setDx(0)
  }, [vocab.num])

  const rate = useCallback(grade => {
    setDx(0)
    onRate(vocab, grade)
  }, [vocab, onRate])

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
  const wordLenClass = vocab.word.length > 5 ? 'card-glyph-word-long' : ''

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
              <span>N{vocab.level}</span>
              <span>No.{vocab.wnum}</span>
            </div>
            <div className={`card-glyph-word ${wordLenClass}`}>{vocab.word}</div>
            <p className="card-tap">탭해서 뒤집기</p>
          </div>
        ) : (
          <div className="card-face card-back">
            <div className="card-glyph-word-sm">{vocab.word}</div>
            <div className="card-names">
              <p className="jp-name">{vocab.reading}</p>
              <p className="kr-name">{vocab.meaning}</p>
            </div>
            {vocab.examples && (
              <ul className="vocab-examples">
                {vocab.examples.map((ex, i) => (
                  <li key={i} className="vocab-example">
                    <span className="vocab-example-jp">{ex.jp}</span>
                    <span className="vocab-example-reading">{ex.reading}</span>
                    <span className="vocab-example-kr">{ex.kr}</span>
                  </li>
                ))}
              </ul>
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
