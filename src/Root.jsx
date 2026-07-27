import { useState } from 'react'
import RadicalApp from './App.jsx'
import KanjiApp from './KanjiApp.jsx'
import VocabApp from './VocabApp.jsx'

export default function Root() {
  const [mode, setMode] = useState('radical') // radical | kanji | vocab

  return (
    <div className="root">
      <nav className="mode-tabs">
        <button
          className={`mode-tab ${mode === 'radical' ? 'active' : ''}`}
          onClick={() => setMode('radical')}
        >
          部首
        </button>
        <button
          className={`mode-tab ${mode === 'kanji' ? 'active' : ''}`}
          onClick={() => setMode('kanji')}
        >
          漢字
        </button>
        <button
          className={`mode-tab ${mode === 'vocab' ? 'active' : ''}`}
          onClick={() => setMode('vocab')}
        >
          単語
        </button>
      </nav>
      {mode === 'radical' ? <RadicalApp /> : mode === 'kanji' ? <KanjiApp /> : <VocabApp />}
    </div>
  )
}
