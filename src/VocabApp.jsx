import { useState } from 'react'
import n5 from './data/vocab-n5.json'
import n4 from './data/vocab-n4.json'
import n3 from './data/vocab-n3.json'
import n2 from './data/vocab-n2.json'
import VocabHome from './components/VocabHome.jsx'
import VocabStudy from './components/VocabStudy.jsx'
import SessionComplete from './components/SessionComplete.jsx'
import { useLearner } from './useLearner.js'

// 급수 파일이 늘어나면 여기에 추가한다 (예: 1: n1 ...)
const LEVEL_FILES = { 5: n5, 4: n4, 3: n3, 2: n2 }

// num은 급수별 파일 안에서만 유일하므로, 급수*10000 + num으로 전체 앱에서 유일한 SRS 키를 만든다
const VOCAB = Object.values(LEVEL_FILES).flatMap(f =>
  f.단어목록.map(w => ({ ...w, wnum: w.num, num: w.level * 10000 + w.num }))
)

const LEVELS = [...new Set(VOCAB.map(w => w.level))].sort((a, b) => b - a)

export default function VocabApp() {
  const [filters, setFilters] = useState({ level: null })

  const filtered = VOCAB.filter(w => !filters.level || w.level === filters.level)

  const learner = useLearner(VOCAB, filtered, 'vocab-srs-v2')
  const { state, view, setView, queue, sessionLog, startSession, startFullTest, startUnknownSession, handleRate } = learner

  if (view === 'study' && queue.length > 0) {
    return (
      <VocabStudy
        vocab={queue[0]}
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
        masteredTitle="새로 마스터한 단어 ✨"
        renderMastered={w => (
          <>
            <span className="ex-word">{w.word}</span>
            <span className="ex-reading">{w.reading}</span>
            <span className="ex-meaning">{w.meaning}</span>
          </>
        )}
      />
    )
  }

  return (
    <VocabHome
      vocabList={VOCAB}
      filtered={filtered}
      state={state}
      filters={filters}
      setFilters={setFilters}
      levels={LEVELS}
      onStart={startSession}
      onStartUnknown={startUnknownSession}
      onStartFullTest={startFullTest}
    />
  )
}
