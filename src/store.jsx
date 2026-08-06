import { createContext, useContext, useState, useCallback } from 'react'
import {
  loadState, saveState, applyRating, applyCorrection, clearCard,
  toggleStar as toggleStarIn
} from './srs.js'

const StoreCtx = createContext(null)

export function StoreProvider({ children }) {
  // loadState가 v2 → v3 이관까지 처리한다
  const [state, setState] = useState(loadState)

  const rate = useCallback((deckId, num, grade) => {
    setState(s => {
      const next = applyRating(s, deckId, num, grade)
      saveState(next)
      return next
    })
  }, [])

  const update = useCallback(fn => {
    setState(s => {
      const next = fn(s)
      saveState(next)
      return next
    })
  }, [])

  /** 목록에서 안다/모른다를 고쳐 잡는다. null이면 미학습으로 되돌린다 */
  const correct = useCallback((deckId, num, grade) => {
    update(s => grade === null ? clearCard(s, deckId, num) : applyCorrection(s, deckId, num, grade))
  }, [update])

  const toggleStar = useCallback((deckId, num) => {
    update(s => toggleStarIn(s, deckId, num))
  }, [update])

  return (
    <StoreCtx.Provider value={{ state, rate, update, correct, toggleStar }}>
      {children}
    </StoreCtx.Provider>
  )
}

export function useStore() {
  const ctx = useContext(StoreCtx)
  if (!ctx) throw new Error('useStore는 StoreProvider 안에서만 쓸 수 있다')
  return ctx
}
