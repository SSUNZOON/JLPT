// 동사 활용기. 5단·1단·불규칙의 보통체/정중체 8꼴을 만든다.
// 사용: node scripts/conjugate.mjs [단어…]   (없으면 자체 검증)

const A_ROW = { う: 'わ', く: 'か', ぐ: 'が', す: 'さ', つ: 'た', ぬ: 'な', ぶ: 'ば', む: 'ま', る: 'ら' }
const I_ROW = { う: 'い', く: 'き', ぐ: 'ぎ', す: 'し', つ: 'ち', ぬ: 'に', ぶ: 'び', む: 'み', る: 'り' }

// 과거형(음편). 어미마다 た가 붙는 모양이 다르다.
const TA = {
  う: 'った', つ: 'った', る: 'った',
  ぬ: 'んだ', ぶ: 'んだ', む: 'んだ',
  く: 'いた', ぐ: 'いだ', す: 'した'
}

const IRREGULAR = {
  する: { plain: ['する', 'しない', 'した', 'しなかった'], polite: ['します', 'しません', 'しました', 'しませんでした'] },
  くる: { plain: ['くる', 'こない', 'きた', 'こなかった'], polite: ['きます', 'きません', 'きました', 'きませんでした'] }
}

/** 어간(마지막 가나를 뗀 부분) */
const stem = s => s.slice(0, -1)

/**
 * @param {string} word 표기 (書く)
 * @param {string} reading 읽기 (かく)
 * @param {'godan'|'ichidan'|'irregular'|'suru'} kind
 * @returns {{plain:string[], polite:string[], plainKana:string[], politeKana:string[]}}
 */
export function conjugate(word, reading, kind) {
  // ── 불규칙 ──────────────────────────────────────────────
  if (kind === 'irregular' || kind === 'suru') {
    const base = reading.endsWith('くる') ? 'くる' : 'する'
    const irr = IRREGULAR[base]
    // 来る·する 자체면 표기도 통째로 바뀐다. 勉強する류는 앞부분을 그대로 두고 する만 활용
    const headWord = word.slice(0, word.length - (word.endsWith('来る') ? 2 : base === 'する' && word.endsWith('する') ? 2 : 0))
    const headKana = reading.slice(0, reading.length - 2)
    const isKuru = base === 'くる'

    const kanjiOf = (form, kana) => {
      if (isKuru && word.includes('来')) return word.replace('来る', '来') + kana.slice(1) // 来ます·来ない …
      return headWord + form
    }
    return {
      plain: irr.plain.map(f => kanjiOf(f, f)),
      polite: irr.polite.map(f => kanjiOf(f, f)),
      plainKana: irr.plain.map(f => headKana + f),
      politeKana: irr.polite.map(f => headKana + f)
    }
  }

  // ── 1단 ────────────────────────────────────────────────
  if (kind === 'ichidan') {
    const w = stem(word)   // 食べ
    const k = stem(reading) // たべ
    return {
      plain: [word, w + 'ない', w + 'た', w + 'なかった'],
      polite: [w + 'ます', w + 'ません', w + 'ました', w + 'ませんでした'],
      plainKana: [reading, k + 'ない', k + 'た', k + 'なかった'],
      politeKana: [k + 'ます', k + 'ません', k + 'ました', k + 'ませんでした']
    }
  }

  // ── 5단 ────────────────────────────────────────────────
  const end = reading.slice(-1)
  const w = stem(word)
  const k = stem(reading)

  // ある의 부정은 あらない가 아니라 ない다
  const isAru = reading === 'ある'
  // 行く만 た형이 いた가 아니라 った다
  const ta = (reading === 'いく' || word === '行く') ? 'った' : TA[end]

  const neg = isAru ? '' : A_ROW[end] + 'ない'
  const negPast = isAru ? '' : A_ROW[end] + 'なかった'

  return {
    plain: [
      word,
      isAru ? 'ない' : w + neg,
      w + ta,
      isAru ? 'なかった' : w + negPast
    ],
    polite: [
      w + I_ROW[end] + 'ます',
      w + I_ROW[end] + 'ません',
      w + I_ROW[end] + 'ました',
      w + I_ROW[end] + 'ませんでした'
    ],
    plainKana: [
      reading,
      isAru ? 'ない' : k + neg,
      k + ta,
      isAru ? 'なかった' : k + negPast
    ],
    politeKana: [
      k + I_ROW[end] + 'ます',
      k + I_ROW[end] + 'ません',
      k + I_ROW[end] + 'ました',
      k + I_ROW[end] + 'ませんでした'
    ]
  }
}

export const FORM_LABELS = {
  plain: ['현재 긍정', '현재 부정', '과거 긍정', '과거 부정'],
  polite: ['현재 긍정', '현재 부정', '과거 긍정', '과거 부정']
}

/* ---------------- 자체 검증 ---------------- */

const CASES = [
  // [표기, 읽기, 종류, 보통체 4꼴, 정중체 4꼴]
  ['会う', 'あう', 'godan', ['会う', '会わない', '会った', '会わなかった'], ['会います', '会いません', '会いました', '会いませんでした']],
  ['待つ', 'まつ', 'godan', ['待つ', '待たない', '待った', '待たなかった'], ['待ちます', '待ちません', '待ちました', '待ちませんでした']],
  ['帰る', 'かえる', 'godan', ['帰る', '帰らない', '帰った', '帰らなかった'], ['帰ります', '帰りません', '帰りました', '帰りませんでした']],
  ['死ぬ', 'しぬ', 'godan', ['死ぬ', '死なない', '死んだ', '死ななかった'], ['死にます', '死にません', '死にました', '死にませんでした']],
  ['遊ぶ', 'あそぶ', 'godan', ['遊ぶ', '遊ばない', '遊んだ', '遊ばなかった'], ['遊びます', '遊びません', '遊びました', '遊びませんでした']],
  ['飲む', 'のむ', 'godan', ['飲む', '飲まない', '飲んだ', '飲まなかった'], ['飲みます', '飲みません', '飲みました', '飲みませんでした']],
  ['書く', 'かく', 'godan', ['書く', '書かない', '書いた', '書かなかった'], ['書きます', '書きません', '書きました', '書きませんでした']],
  ['泳ぐ', 'およぐ', 'godan', ['泳ぐ', '泳がない', '泳いだ', '泳がなかった'], ['泳ぎます', '泳ぎません', '泳ぎました', '泳ぎませんでした']],
  ['話す', 'はなす', 'godan', ['話す', '話さない', '話した', '話さなかった'], ['話します', '話しません', '話しました', '話しませんでした']],
  ['行く', 'いく', 'godan', ['行く', '行かない', '行った', '行かなかった'], ['行きます', '行きません', '行きました', '行きませんでした']],
  ['食べる', 'たべる', 'ichidan', ['食べる', '食べない', '食べた', '食べなかった'], ['食べます', '食べません', '食べました', '食べませんでした']],
  ['見る', 'みる', 'ichidan', ['見る', '見ない', '見た', '見なかった'], ['見ます', '見ません', '見ました', '見ませんでした']],
  ['する', 'する', 'irregular', ['する', 'しない', 'した', 'しなかった'], ['します', 'しません', 'しました', 'しませんでした']],
  ['来る', 'くる', 'irregular', ['来る', '来ない', '来た', '来なかった'], ['来ます', '来ません', '来ました', '来ませんでした']]
]

const args = process.argv.slice(2)
if (args.length === 0) {
  let fail = 0
  for (const [w, r, kind, plain, polite] of CASES) {
    const got = conjugate(w, r, kind)
    for (let i = 0; i < 4; i++) {
      if (got.plain[i] !== plain[i]) { console.log(`FAIL ${w} 보통체[${i}]: ${got.plain[i]} ≠ ${plain[i]}`); fail++ }
      if (got.polite[i] !== polite[i]) { console.log(`FAIL ${w} 정중체[${i}]: ${got.polite[i]} ≠ ${polite[i]}`); fail++ }
    }
  }
  console.log(fail === 0 ? `검증 통과 — ${CASES.length}개 동사 × 8꼴 = ${CASES.length * 8}건` : `실패 ${fail}건`)
  process.exit(fail ? 1 : 0)
}
