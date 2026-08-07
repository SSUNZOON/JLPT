import { useState } from 'react'
import { Link } from 'react-router-dom'
import { SECTIONS, KINDS, activeDecks } from '../decks.js'
import { deckStats, totalStats, streakDays, resetDeck, resetAll } from '../srs.js'
import { useStore } from '../store.jsx'

export default function SettingsPage() {
  const { state, update } = useStore()
  // 무엇을 초기화할지 "무장"만 해 둔 상태. 실수로 한 번에 지워지지 않게
  // 버튼 텍스트를 바꾸는 대신 취소/초기화 두 버튼을 따로 보여준다.
  const [armed, setArmed] = useState(null) // deckId | 'all' | null

  const streak = streakDays(state.log)
  const totals = totalStats(state, activeDecks)
  const studiedDays = Object.keys(state.log).length

  const doResetDeck = deckId => {
    update(s => resetDeck(s, deckId))
    setArmed(null)
  }
  const doResetAll = () => {
    update(s => resetAll(s))
    setArmed(null)
  }

  return (
    <div className="screen list-screen">
      <header className="list-header">
        <Link className="btn-ghost" to="/" aria-label="메인으로">←</Link>
        <div className="list-title">
          <h1>설정</h1>
        </div>
      </header>

      <section className="main-section">
        <div className="main-section-head">
          <h2 className="main-section-title">지금까지</h2>
        </div>
        <div className="summary-cards">
          <div className="summary-card">
            <span className="summary-num">{totals.mastered.toLocaleString('ko')}</span>
            <span className="summary-label">마스터</span>
          </div>
          <div className="summary-card">
            <span className="summary-num">{streak}</span>
            <span className="summary-label">연속 일수</span>
          </div>
          <div className="summary-card">
            <span className="summary-num">{studiedDays}</span>
            <span className="summary-label">학습한 날</span>
          </div>
        </div>
      </section>

      <section className="main-section">
        <div className="main-section-head">
          <h2 className="main-section-title">덱별 초기화</h2>
        </div>
        <p className="muted-note">
          그 덱의 안다·모른다 기록과 진도만 지웁니다. 별표와 다른 덱, 연속 일수는 그대로입니다.
        </p>

        <div className="reset-list">
          {SECTIONS.map(section => {
            const decks = section.decks.filter(d => !d.disabled)
            const kind = KINDS[section.kind]
            return (
              <div className="reset-group" key={section.kind}>
                <h3 className="reset-group-title">{kind.label} <small>{kind.sublabel}</small></h3>
                {decks.map(deck => {
                  const s = deckStats(state, deck)
                  const isArmed = armed === deck.id
                  return (
                    <div className="reset-row" key={deck.id}>
                      <div className="reset-row-info">
                        <span className="reset-row-name">{deck.title}</span>
                        <span className="reset-row-meta">
                          {s.seen === 0 ? '아직 학습 안 함' : `${s.seen}/${deck.size} 학습 · 마스터 ${s.by.mastered}`}
                        </span>
                      </div>
                      {isArmed ? (
                        <div className="reset-confirm">
                          <button className="btn-sm btn-sm-ghost" onClick={() => setArmed(null)}>취소</button>
                          <button className="btn-sm btn-sm-danger" onClick={() => doResetDeck(deck.id)}>초기화</button>
                        </div>
                      ) : (
                        <button
                          className="btn-sm btn-sm-outline"
                          disabled={s.seen === 0}
                          onClick={() => setArmed(deck.id)}
                        >초기화</button>
                      )}
                    </div>
                  )
                })}
              </div>
            )
          })}
        </div>
      </section>

      <section className="main-section">
        <div className="main-section-head">
          <h2 className="main-section-title">전체 초기화</h2>
        </div>
        <p className="muted-note">
          모든 덱의 안다·모른다 기록과 진도, 연속 일수·히트맵이 전부 사라집니다.
          별표는 남습니다. <strong>되돌릴 수 없습니다.</strong>
        </p>
        {armed === 'all' ? (
          <div className="reset-confirm reset-confirm-wide">
            <button className="btn btn-secondary" onClick={() => setArmed(null)}>취소</button>
            <button className="btn btn-danger" onClick={doResetAll}>예, 전부 초기화합니다</button>
          </div>
        ) : (
          <button
            className="btn btn-danger-outline"
            disabled={totals.mastered === 0 && studiedDays === 0}
            onClick={() => setArmed('all')}
          >모든 학습 기록 초기화</button>
        )}
      </section>
    </div>
  )
}
