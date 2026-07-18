import { useState } from 'react'
import kanjiData from './data/kanji.json'
import KanjiHome from './components/KanjiHome.jsx'
import KanjiStudy from './components/KanjiStudy.jsx'
import SessionComplete from './components/SessionComplete.jsx'
import { useLearner } from './useLearner.js'

const KANJI = kanjiData.한자목록

export default function KanjiApp() {
  const [filters, setFilters] = useState({ grade: null })

  const filtered = KANJI.filter(k => !filters.grade || k.grade === filters.grade)

  const learner = useLearner(KANJI, filtered, 'kanji-srs-v2')
  const { state, view, setView, queue, sessionLog, startSession, startFullTest, startUnknownSession, handleRate } = learner

  if (view === 'study' && queue.length > 0) {
    return (
      <KanjiStudy
        kanji={queue[0]}
        remaining={queue.length}
        total={sessionLog ? sessionLog.seen.size + queue.length : queue.length}
        onRate={handleRate}
        onExit={() => setView('home')}
      />
    )
  }

  if (view === 'done' && sessionLog) {
    return (
      <SessionComplete
        log={sessionLog}
        onHome={() => setView('home')}
        masteredTitle="새로 마스터한 한자 ✨"
        renderMastered={k => (
          <>
            <span className="ex-kanji">{k.char}</span>
            <span className="ex-reading">{k.kunyomi || k.onyomi}</span>
            <span className="ex-meaning">{k.meaning}</span>
          </>
        )}
      />
    )
  }

  return (
    <KanjiHome
      kanjiList={KANJI}
      filtered={filtered}
      state={state}
      filters={filters}
      setFilters={setFilters}
      onStart={startSession}
      onStartUnknown={startUnknownSession}
      onStartFullTest={startFullTest}
    />
  )
}
