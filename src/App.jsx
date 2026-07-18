import data from './data/radicals.json'
import Home from './components/Home.jsx'
import Study from './components/Study.jsx'
import SessionComplete from './components/SessionComplete.jsx'
import { useLearner } from './useLearner.js'
import { useState } from 'react'

const RADICALS = data.radicals

const STROKE_BUCKETS = [
  { id: '1-2', label: '1–2획', test: s => s <= 2 },
  { id: '3', label: '3획', test: s => s === 3 },
  { id: '4', label: '4획', test: s => s === 4 },
  { id: '5', label: '5획', test: s => s === 5 },
  { id: '6', label: '6획', test: s => s === 6 },
  { id: '7+', label: '7획+', test: s => s >= 7 }
]

export default function RadicalApp() {
  const [filters, setFilters] = useState({ freq: false, strokes: null, category: null })

  const filtered = RADICALS.filter(r => {
    if (filters.freq && !r.freq) return false
    if (filters.strokes) {
      const b = STROKE_BUCKETS.find(b => b.id === filters.strokes)
      if (b && !b.test(r.strokes)) return false
    }
    if (filters.category && r.category !== filters.category) return false
    return true
  })

  const learner = useLearner(RADICALS, filtered, 'radical-srs-v2')
  const { state, view, setView, queue, sessionLog, startSession, startFullTest, startUnknownSession, handleRate } = learner

  if (view === 'study' && queue.length > 0) {
    return (
      <Study
        radical={queue[0]}
        remaining={queue.length}
        total={sessionLog ? sessionLog.seen.size + queue.length : queue.length}
        onRate={handleRate}
        onExit={() => setView('home')}
      />
    )
  }

  if (view === 'done' && sessionLog) {
    return <SessionComplete log={sessionLog} onHome={() => setView('home')} />
  }

  return (
    <Home
      radicals={RADICALS}
      filtered={filtered}
      state={state}
      filters={filters}
      setFilters={setFilters}
      strokeBuckets={STROKE_BUCKETS}
      onStart={startSession}
      onStartUnknown={startUnknownSession}
      onStartFullTest={startFullTest}
    />
  )
}
