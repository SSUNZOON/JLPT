import { createContext, useContext, useState, useCallback } from 'react'
import { loadState, saveState, applyRating } from './srs.js'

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

  return (
    <StoreCtx.Provider value={{ state, rate, update }}>
      {children}
    </StoreCtx.Provider>
  )
}

export function useStore() {
  const ctx = useContext(StoreCtx)
  if (!ctx) throw new Error('useStore는 StoreProvider 안에서만 쓸 수 있다')
  return ctx
}
