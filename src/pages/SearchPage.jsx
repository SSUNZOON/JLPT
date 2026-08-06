import { useState, useEffect, useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { SECTIONS, KINDS, loadKindItems, deckIdFor, POS_LABEL } from '../decks.js'
import { itemState, STATE_LABELS, getCard, isStarred } from '../srs.js'
import { useStore } from '../store.jsx'
import { StarIcon } from '../components/Icons.jsx'

const PER_KIND = 30

export default function SearchPage() {
  const [params, setParams] = useSearchParams()
  const { state, correct, toggleStar } = useStore()
  const query = params.get('q') || ''
  const [data, setData] = useState(null)
  const [open, setOpen] = useState(null) // 펼친 항목 key

  // 6,198개 전체를 훑어야 하므로 실제로 검색할 때만 데이터를 받는다
  useEffect(() => {
    if (!query.trim() || data) return
    let alive = true
    Promise.all(SECTIONS.map(s => loadKindItems(s.kind))).then(lists => {
      if (alive) setData(Object.fromEntries(SECTIONS.map((s, i) => [s.kind, lists[i]])))
    })
    return () => { alive = false }
  }, [query, data])

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q || !data) return []
    return SECTIONS.map(section => {
      const cfg = KINDS[section.kind]
      const hits = data[section.kind].filter(item =>
        String(cfg.glyph(item)).toLowerCase().includes(q) ||
        String(cfg.reading(item)).toLowerCase().includes(q) ||
        String(cfg.meaning(item)).toLowerCase().includes(q)
      )
      return { section, cfg, hits }
    }).filter(r => r.hits.length > 0)
  }, [query, data])

  return (
    <div className="screen list-screen">
      <header className="list-header">
        <Link className="btn-ghost" to="/" aria-label="메인으로">←</Link>
        <div className="list-title">
          <h1>검색</h1>
          <span className="list-count">단어 · 한자 · 부수 6,198</span>
        </div>
      </header>

      <input
        className="list-search"
        type="search"
        autoFocus
        placeholder="글자 · 읽기 · 뜻으로 찾기"
        value={query}
        onChange={e => {
          const next = new URLSearchParams(params)
          if (e.target.value) next.set('q', e.target.value)
          else next.delete('q')
          setParams(next, { replace: true })
        }}
      />

      {!query.trim() && (
        <p className="muted-note">찾을 글자나 뜻을 입력해 주세요.</p>
      )}
      {query.trim() && !data && <p className="muted-note">불러오는 중…</p>}
      {query.trim() && data && results.length === 0 && (
        <p className="muted-note">결과가 없습니다.</p>
      )}

      {results.map(({ section, cfg, hits }) => (
        <section className="search-group" key={section.kind}>
          <div className="main-section-head">
            <h2 className="main-section-title">
              {cfg.label} <small>{cfg.sublabel}</small>
            </h2>
            <span className="main-section-count">{hits.length.toLocaleString('ko')}</span>
          </div>

          <ul className="item-list">
            {hits.slice(0, PER_KIND).map(item => {
              const deckId = deckIdFor(section.kind, item)
              const key = `${deckId}:${item.num}`
              const st = itemState(getCard(state, deckId, item.num))
              const star = isStarred(state, deckId, item.num)
              const isOpen = open === key

              return (
                <li key={key}>
                  <button
                    className={`item-row ${isOpen ? 'open' : ''}`}
                    onClick={() => setOpen(isOpen ? null : key)}
                    aria-expanded={isOpen}
                  >
                    <i className={`sdot sdot-${st}`} title={STATE_LABELS[st]} />
                    <span className="item-glyph">{cfg.glyph(item)}</span>
                    <span className="item-reading">{cfg.reading(item)}</span>
                    <span className="item-meaning">{cfg.meaning(item)}</span>
                  </button>

                  {isOpen && (
                    <div className="item-detail">
                      <div className="item-detail-head">
                        <span className="item-detail-state">
                          {STATE_LABELS[st]}
                          {section.kind === 'vocab' && item.pos && <> · {POS_LABEL[item.pos]}</>}
                        </span>
                        <button
                          className={`btn-star ${star ? 'on' : ''}`}
                          onClick={() => toggleStar(deckId, item.num)}
                          aria-pressed={star}
                          aria-label={star ? '별표 해제' : '별표'}
                        >
                          <StarIcon size={18} filled={star} />
                        </button>
                      </div>

                      <div className="state-switch" role="group" aria-label="안다 · 모른다 바꾸기">
                        <button
                          className={st === 'dontknow' ? 'on dontknow' : ''}
                          onClick={() => correct(deckId, item.num, false)}
                        >모른다</button>
                        <button
                          className={['learning', 'familiar', 'mastered'].includes(st) ? 'on know' : ''}
                          onClick={() => correct(deckId, item.num, true)}
                        >안다</button>
                        <button
                          className={st === 'none' ? 'on' : ''}
                          onClick={() => correct(deckId, item.num, null)}
                        >미학습</button>
                      </div>

                      {section.kind === 'vocab' && item.examples?.map((ex, i) => (
                        <div key={i} className="vocab-example">
                          <span className="vocab-example-jp">{ex.jp}</span>
                          <span className="vocab-example-reading">{ex.reading}</span>
                          <span className="vocab-example-kr">{ex.kr}</span>
                        </div>
                      ))}
                      {section.kind === 'radical' && item.examples?.length > 0 && (
                        <ul className="card-examples">
                          {item.examples.map(ex => (
                            <li key={ex.kanji}>
                              <span className="ex-kanji">{ex.kanji}</span>
                              <span className="ex-reading">{ex.reading}</span>
                              <span className="ex-meaning">{ex.meaning}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                      {section.kind === 'kanji' && (
                        <span className="item-detail-note">{item.grade}학년 · No.{item.num}</span>
                      )}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>

          {hits.length > PER_KIND && (
            <Link className="list-link" to={`/list/${section.kind}?q=${encodeURIComponent(query)}`}>
              <span>{cfg.sublabel} 목록에서 전부 보기</span>
              <span className="list-link-count">{hits.length.toLocaleString('ko')} →</span>
            </Link>
          )}
        </section>
      ))}
    </div>
  )
}
