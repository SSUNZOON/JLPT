import { useState, useCallback } from 'react'
import data from './data/radicals.json'
import Home from './components/Home.jsx'
import Study from './components/Study.jsx'
import SessionComplete from './components/SessionComplete.jsx'
import {
  loadState, saveState, rateCard, buildSession, isUnknown, todayKey, cardStage
} from './srs.js'

const RADICALS = data.radicals

const STROKE_BUCKETS = [
  { id: '1-2', label: '1–2획', test: s => s <= 2 },
  { id: '3', label: '3획', test: s => s === 3 },
  { id: '4', label: '4획', test: s => s === 4 },
  { id: '5', label: '5획', test: s => s === 5 },
  { id: '6', label: '6획', test: s => s === 6 },
  { id: '7+', label: '7획+', test: s => s >= 7 }
]

export default function App() {
  const [state, setState] = useState(loadState)
  const [view, setView] = useState('home') // home | study | done
  const [queue, setQueue] = useState([])
  const [sessionLog, setSessionLog] = useState(null)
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

  const persist = useCallback(next => {
    setState(next)
    saveState(next)
  }, [])

  const startSession = () => {
    const q = buildSession(filtered, state.cards)
    if (q.length === 0) return
    setQueue(q)
    setSessionLog({ know: 0, dontKnow: 0, seen: new Set(), mastered: [] })
    setView('study')
  }

  const startUnknownSession = () => {
    const q = RADICALS.filter(r => isUnknown(state.cards[r.num]))
    if (q.length === 0) return
    setQueue(q)
    setSessionLog({ know: 0, dontKnow: 0, seen: new Set(), mastered: [] })
    setView('study')
  }

  const handleRate = (radical, grade) => {
    const prev = state.cards[radical.num]
    const prevStage = cardStage(prev)
    const next = rateCard(prev, grade)
    const key = todayKey()
    const newState = {
      cards: { ...state.cards, [radical.num]: next },
      log: { ...state.log, [key]: (state.log[key] || 0) + 1 }
    }
    persist(newState)

    setSessionLog(sl => {
      const seen = new Set(sl.seen).add(radical.num)
      const mastered =
        grade && prevStage !== 'mastered' && cardStage(next) === 'mastered'
          ? [...sl.mastered, radical]
          : sl.mastered
      return {
        know: sl.know + (grade ? 1 : 0),
        dontKnow: sl.dontKnow + (grade ? 0 : 1),
        seen, mastered
      }
    })

    setQueue(q => {
      const rest = q.slice(1)
      // "모른다"는 세션 맨 뒤에 다시 배치
      const nextQ = grade ? rest : [...rest, radical]
      if (nextQ.length === 0) setView('done')
      return nextQ
    })
  }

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
    />
  )
}
