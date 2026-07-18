import { useState, useCallback } from 'react'
import { loadState, saveState, rateCard, buildSession, buildFullTest, isUnknown, todayKey, cardStage } from './srs.js'

// 학습 세션(홈/학습/완료) 상태 전이를 담당하는 공용 훅. 부수·한자 두 학습 모드가 동일 로직을 공유한다.
export function useLearner(allItems, filtered, storageKey) {
  const [state, setState] = useState(() => loadState(storageKey))
  const [view, setView] = useState('home') // home | study | done
  const [queue, setQueue] = useState([])
  const [sessionLog, setSessionLog] = useState(null)

  const persist = useCallback(next => {
    setState(next)
    saveState(storageKey, next)
  }, [storageKey])

  const beginSession = q => {
    if (q.length === 0) return
    setQueue(q)
    setSessionLog({ know: 0, dontKnow: 0, seen: new Set(), mastered: [] })
    setView('study')
  }

  const startSession = () => beginSession(buildSession(filtered, state.cards))
  const startFullTest = () => beginSession(buildFullTest(filtered))
  const startUnknownSession = () => beginSession(allItems.filter(r => isUnknown(state.cards[r.num])))

  const handleRate = (item, grade) => {
    const prev = state.cards[item.num]
    const prevStage = cardStage(prev)
    const next = rateCard(prev, grade)
    const key = todayKey()
    persist({
      cards: { ...state.cards, [item.num]: next },
      log: { ...state.log, [key]: (state.log[key] || 0) + 1 }
    })

    setSessionLog(sl => {
      const seen = new Set(sl.seen).add(item.num)
      const mastered =
        grade && prevStage !== 'mastered' && cardStage(next) === 'mastered'
          ? [...sl.mastered, item]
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
      const nextQ = grade ? rest : [...rest, item]
      if (nextQ.length === 0) setView('done')
      return nextQ
    })
  }

  return {
    state, view, setView, queue, sessionLog,
    startSession, startFullTest, startUnknownSession, handleRate
  }
}
