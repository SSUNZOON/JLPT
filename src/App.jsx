import { Routes, Route, Navigate } from 'react-router-dom'
import { StoreProvider } from './store.jsx'
import Main from './pages/Main.jsx'
import ListPage from './pages/ListPage.jsx'
import StudyPage from './pages/StudyPage.jsx'
import SearchPage from './pages/SearchPage.jsx'
import GrammarPage from './pages/GrammarPage.jsx'
import DeckPage from './pages/DeckPage.jsx'

export default function App() {
  return (
    <StoreProvider>
      <Routes>
        <Route path="/" element={<Main />} />
        <Route path="/list/:kind" element={<ListPage />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/grammar/verb" element={<GrammarPage />} />
        <Route path="/grammar/verb/:topic" element={<GrammarPage />} />
        <Route path="/deck/:deckId" element={<DeckPage />} />
        <Route path="/study/today" element={<StudyPage scope="today" />} />
        <Route path="/study/chunk/:deckId/:chunk" element={<StudyPage scope="chunk" />} />
        <Route path="/study/deck/:deckId" element={<StudyPage scope="deck" />} />
        <Route path="/study/list" element={<StudyPage scope="list" />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </StoreProvider>
  )
}
