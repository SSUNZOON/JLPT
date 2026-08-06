// 동사 활용. scripts/conjugate.mjs 와 같은 규칙이며 그쪽에 자체 검증이 있다.

const A_ROW = { う: 'わ', く: 'か', ぐ: 'が', す: 'さ', つ: 'た', ぬ: 'な', ぶ: 'ば', む: 'ま', る: 'ら' }
const I_ROW = { う: 'い', く: 'き', ぐ: 'ぎ', す: 'し', つ: 'ち', ぬ: 'に', ぶ: 'び', む: 'み', る: 'り' }

// 과거형(음편). 5단동사는 어미마다 た가 붙는 모양이 다르다 — 여기가 제일 잘 틀린다.
const TA = {
  う: 'った', つ: 'った', る: 'った',
  ぬ: 'んだ', ぶ: 'んだ', む: 'んだ',
  く: 'いた', ぐ: 'いだ', す: 'した'
}

export const ONBIN_GROUPS = [
  { ends: 'う · つ · る', suffix: 'った', sample: '会う → 会った' },
  { ends: 'ぬ · ぶ · む', suffix: 'んだ', sample: '飲む → 飲んだ' },
  { ends: 'く', suffix: 'いた', sample: '書く → 書いた' },
  { ends: 'ぐ', suffix: 'いだ', sample: '泳ぐ → 泳いだ' },
  { ends: 'す', suffix: 'した', sample: '話す → 話した' }
]

export const FORMS = ['현재 긍정', '현재 부정', '과거 긍정', '과거 부정']

const IRREGULAR = {
  する: { plain: ['する', 'しない', 'した', 'しなかった'], polite: ['します', 'しません', 'しました', 'しませんでした'] },
  くる: { plain: ['くる', 'こない', 'きた', 'こなかった'], polite: ['きます', 'きません', 'きました', 'きませんでした'] }
}

const stem = s => s.slice(0, -1)

/** 표기·읽기를 함께 활용시킨다. 바뀌는 부분은 언제나 뒤쪽 가나라서 같은 규칙이 통한다. */
export function conjugate(word, reading, kind) {
  if (kind === 'irregular' || kind === 'suru') {
    const base = reading.endsWith('くる') ? 'くる' : 'する'
    const irr = IRREGULAR[base]
    const headKana = reading.slice(0, reading.length - 2)
    const headWord = word.slice(0, word.length - 2)
    const useKanji = base === 'くる' && word.includes('来')

    const build = forms => forms.map(f =>
      useKanji ? '来' + f.slice(1) : headWord + f
    )
    return {
      plain: build(irr.plain),
      polite: build(irr.polite),
      plainKana: irr.plain.map(f => headKana + f),
      politeKana: irr.polite.map(f => headKana + f)
    }
  }

  if (kind === 'ichidan') {
    const w = stem(word)
    const k = stem(reading)
    return {
      plain: [word, w + 'ない', w + 'た', w + 'なかった'],
      polite: [w + 'ます', w + 'ません', w + 'ました', w + 'ませんでした'],
      plainKana: [reading, k + 'ない', k + 'た', k + 'なかった'],
      politeKana: [k + 'ます', k + 'ません', k + 'ました', k + 'ませんでした']
    }
  }

  const end = reading.slice(-1)
  const w = stem(word)
  const k = stem(reading)
  const isAru = reading === 'ある'
  // 行く만 た형이 いた가 아니라 った다
  const ta = (reading === 'いく' || word === '行く') ? 'った' : TA[end]

  return {
    plain: [
      word,
      isAru ? 'ない' : w + A_ROW[end] + 'ない',
      w + ta,
      isAru ? 'なかった' : w + A_ROW[end] + 'なかった'
    ],
    polite: [
      w + I_ROW[end] + 'ます', w + I_ROW[end] + 'ません',
      w + I_ROW[end] + 'ました', w + I_ROW[end] + 'ませんでした'
    ],
    plainKana: [
      reading,
      isAru ? 'ない' : k + A_ROW[end] + 'ない',
      k + ta,
      isAru ? 'なかった' : k + A_ROW[end] + 'なかった'
    ],
    politeKana: [
      k + I_ROW[end] + 'ます', k + I_ROW[end] + 'ません',
      k + I_ROW[end] + 'ました', k + I_ROW[end] + 'ませんでした'
    ]
  }
}

export const VERB_TYPES = [
  {
    id: 'godan',
    label: '5단동사',
    aka: '1그룹 · う동사',
    rule: '어미 う단을 あ단(부정) · い단(정중)으로 바꾼다. 과거형만 어미별로 모양이 갈린다.',
    picks: ['会う', '待つ', '帰る', '飲む', '書く', '泳ぐ', '話す', '行く']
  },
  {
    id: 'ichidan',
    label: '1단동사',
    aka: '2그룹 · る동사',
    rule: 'る만 떼고 붙인다. 예외가 없어 제일 쉽다.',
    picks: ['食べる', '見る', '出る', '着る', '開ける']
  },
  {
    id: 'irregular',
    label: '불규칙동사',
    aka: '3그룹',
    rule: 'する와 来る 둘뿐이다. 来る는 읽기가 く → き → こ 로 바뀌는 데 주의.',
    picks: ['する', '来る']
  }
]
