// 카드 앞/뒷면. 학습 화면은 한 벌이고 종류별로 이 렌더러만 갈아 끼운다.
import { POS_LABEL } from '../decks.js'

function Front({ meta, glyph, glyphClass = '', hint }) {
  return (
    <div className="card-face card-front">
      <div className="card-meta">{meta}</div>
      <div className={glyphClass || 'card-glyph'}>{glyph}</div>
      {hint}
      <p className="card-tap">탭해서 뒤집기</p>
    </div>
  )
}

export const FACES = {
  vocab: {
    front: (w, deck) => (
      <Front
        meta={<><span>{deck.title}</span><span>No.{w.num}</span></>}
        glyph={w.word}
        glyphClass={`card-glyph-word ${w.word.length > 5 ? 'card-glyph-word-long' : ''}`}
      />
    ),
    back: w => (
      <div className="card-face card-back">
        <div className="card-glyph-word-sm">{w.word}</div>
        <div className="card-names">
          <p className="jp-name">{w.reading}</p>
          <p className="kr-name">{w.meaning}</p>
          {w.pos && w.pos !== 'noun' && (
            <span className="pos-tag">{POS_LABEL[w.pos]}</span>
          )}
        </div>
        {w.examples && (
          <ul className="vocab-examples">
            {w.examples.map((ex, i) => (
              <li key={i} className="vocab-example">
                <span className="vocab-example-jp">{ex.jp}</span>
                <span className="vocab-example-reading">{ex.reading}</span>
                <span className="vocab-example-kr">{ex.kr}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="card-tap">← 모른다 · 안다 →</p>
      </div>
    )
  },

  kanji: {
    front: k => (
      <Front
        meta={<><span>No.{k.num}</span><span>{k.grade}학년</span></>}
        glyph={k.char}
      />
    ),
    back: k => (
      <div className="card-face card-back">
        <div className="card-glyph-sm">{k.char}</div>
        <div className="card-names">
          {k.kunyomi && <p className="jp-name">훈 {k.kunyomi.replace(/。/g, '')}</p>}
          {k.onyomi && <p className="jp-name">음 {k.onyomi}</p>}
          <p className="kr-name">{k.meaning}</p>
        </div>
        <p className="card-tap">← 모른다 · 안다 →</p>
      </div>
    )
  },

  radical: {
    front: r => (
      <Front
        meta={<><span>No.{r.num}</span><span>{r.strokes}획</span></>}
        glyph={r.char}
        hint={
          <div className="card-hint">
            <span className="chip chip-static">{r.category}</span>
            <span className="chip chip-static">{r.position}</span>
          </div>
        }
      />
    ),
    back: r => (
      <div className="card-face card-back">
        <div className="card-glyph-sm">{r.char}</div>
        <div className="card-names">
          <p className="jp-name">{r.jpName}</p>
          <p className="kr-name">{r.krName}</p>
        </div>
        {r.variants.length > 0 && (
          <div className="card-variants">
            {r.variants.map(v => (
              <span key={v.char} className="variant">
                {r.char} → <b>{v.char}</b> {v.jpName}
              </span>
            ))}
          </div>
        )}
        {r.examples.length > 0
          ? (
            <ul className="card-examples">
              {r.examples.map(ex => (
                <li key={ex.kanji}>
                  <span className="ex-kanji">{ex.kanji}</span>
                  <span className="ex-reading">{ex.reading}</span>
                  <span className="ex-meaning">{ex.meaning}</span>
                </li>
              ))}
            </ul>
          )
          : r.note && <p className="card-note">{r.note}</p>}
        <p className="card-tap">← 모른다 · 안다 →</p>
      </div>
    )
  }
}

/** 세션 완료 화면의 "새로 마스터한 것" 줄 */
export const MASTERED_ROW = {
  vocab: w => (
    <>
      <span className="ex-word">{w.word}</span>
      <span className="ex-reading">{w.reading}</span>
      <span className="ex-meaning">{w.meaning}</span>
    </>
  ),
  kanji: k => (
    <>
      <span className="ex-kanji">{k.char}</span>
      <span className="ex-reading">{k.kunyomi || k.onyomi}</span>
      <span className="ex-meaning">{k.meaning}</span>
    </>
  ),
  radical: r => (
    <>
      <span className="ex-kanji">{r.char}</span>
      <span className="ex-reading">{r.jpName}</span>
      <span className="ex-meaning">{r.krName}</span>
    </>
  )
}
