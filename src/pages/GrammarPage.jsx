import { useState, useEffect, useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { loadKindItems } from '../decks.js'
import { conjugate, VERB_TYPES, FORMS, ONBIN_GROUPS } from '../grammar.js'

const POLITE_HEAD = ['～ます', '～ません', '～ました', '～ませんでした']
const PLAIN_HEAD = ['사전형', '～ない', '～た', '～なかった']

function ConjTable({ word, reading, meaning, kind }) {
  const c = useMemo(() => conjugate(word, reading, kind), [word, reading, kind])
  const [open, setOpen] = useState(false)

  return (
    <div className={`conj ${open ? 'open' : ''}`}>
      <button className="conj-head" onClick={() => setOpen(o => !o)} aria-expanded={open}>
        <span className="conj-word">{word}</span>
        <span className="conj-reading">{reading}</span>
        <span className="conj-meaning">{meaning}</span>
        <span className="conj-toggle">{open ? '−' : '+'}</span>
      </button>

      {open && (
        <div className="conj-body">
          {[
            { title: '보통체 · 반말', forms: c.plain, kana: c.plainKana, head: PLAIN_HEAD },
            { title: '정중체', forms: c.polite, kana: c.politeKana, head: POLITE_HEAD }
          ].map(block => (
            <div className="conj-block" key={block.title}>
              <h4>{block.title}</h4>
              <dl>
                {FORMS.map((label, i) => (
                  <div className="conj-row" key={label}>
                    <dt>
                      {label}
                      <small>{block.head[i]}</small>
                    </dt>
                    <dd>
                      <span className="conj-form">{block.forms[i]}</span>
                      {block.kana[i] !== block.forms[i] && (
                        <span className="conj-kana">{block.kana[i]}</span>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default function GrammarPage() {
  const { topic } = useParams()
  const [verbs, setVerbs] = useState(null)

  useEffect(() => {
    let alive = true
    loadKindItems('vocab').then(list => { if (alive) setVerbs(list) })
    return () => { alive = false }
  }, [])

  // 예시는 실제 학습 중인 단어에서 가져온다
  const byWord = useMemo(() => {
    const m = {}
    for (const w of verbs || []) if (!m[w.word]) m[w.word] = w
    return m
  }, [verbs])

  const focus = VERB_TYPES.find(t => t.id === topic)
  const types = focus ? [focus] : VERB_TYPES

  return (
    <div className="screen list-screen">
      <header className="list-header">
        <Link className="btn-ghost" to="/" aria-label="메인으로">←</Link>
        <div className="list-title">
          <h1>동사 활용 <small>보통체 · 정중체</small></h1>
        </div>
      </header>

      {!focus && (
        <div className="chip-row">
          {VERB_TYPES.map(t => (
            <Link key={t.id} className="chip" to={`/grammar/verb/${t.id}`}>{t.label}</Link>
          ))}
        </div>
      )}
      {focus && (
        <div className="chip-row">
          <Link className="chip" to="/grammar/verb">← 세 종류 모두</Link>
        </div>
      )}

      {verbs === null && <p className="muted-note">불러오는 중…</p>}

      {verbs && types.map(t => (
        <section className="grammar-section" key={t.id}>
          <div className="main-section-head">
            <h2 className="main-section-title">
              {t.label} <small>{t.aka}</small>
            </h2>
          </div>
          <p className="grammar-rule">{t.rule}</p>

          {t.id === 'godan' && (
            <div className="onbin">
              <h3>과거형은 어미에 따라 갈린다</h3>
              <ul>
                {ONBIN_GROUPS.map(g => (
                  <li key={g.suffix}>
                    <span className="onbin-ends">{g.ends}</span>
                    <span className="onbin-arrow">→</span>
                    <span className="onbin-suffix">{g.suffix}</span>
                    <span className="onbin-sample">{g.sample}</span>
                  </li>
                ))}
              </ul>
              <p className="grammar-note">
                行く만 예외다. 어미가 く인데도 <b>行いた</b>가 아니라 <b>行った</b>가 된다.
              </p>
            </div>
          )}

          <div className="conj-list">
            {t.picks.map(word => {
              const v = byWord[word]
              if (!v) return null
              return (
                <ConjTable
                  key={word}
                  word={v.word}
                  reading={v.reading}
                  meaning={v.meaning}
                  kind={t.id}
                />
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}
