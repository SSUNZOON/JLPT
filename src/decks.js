// 덱 레지스트리
//
// 덱은 "학습 진입점"이자 SRS 저장 단위다. 한 항목은 정확히 한 덱에만 속한다
// (단어=급수, 한자=학년, 부수=획수). 덕분에 메인 화면은 항목 데이터를 전혀
// 불러오지 않고도 덱별 진도를 셀 수 있다 — 진도는 저장된 카드 수에서 나오고,
// 전체 개수는 아래 size 상수에서 나온다.
//
// 데이터 JSON은 덱에 들어갈 때 처음 불러온다(lazy). 단어 4파일이 2.5MB라
// 메인에서 이걸 정적으로 import 하면 첫 로딩이 그만큼 느려진다.

/**
 * 오십음 정렬용 키.
 * 읽기에 「～(に) ついて」처럼 물결표·괄호가 붙은 항목이 있는데, 그대로 비교하면
 * 이것들이 あ보다 앞으로 몰려 사전 맨 앞이 기호로 가득 찬다. 실제 발음만 남긴다.
 */
export function kanaKey(reading) {
  const s = String(reading)
    .replace(/[（(][^）)]*[）)]/g, '')       // 괄호와 그 안쪽
    .replace(/[～〜・=＝\s]/g, '')            // 물결표·중점·공백
    .replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60)) // 가타카나 → 히라가나
  return s || String(reading)
}

/**
 * 품사. scripts/classify-pos.mjs 가 단어 JSON에 pos를 넣는다.
 * 목록에서 이 순서대로 칩이 나오고, 동사·형용사는 활용 갈래까지 나눈다.
 */
export const POS = [
  { id: 'godan', label: '5단동사', group: '동사' },
  { id: 'ichidan', label: '1단동사', group: '동사' },
  { id: 'suru', label: 'する동사', group: '동사' },
  { id: 'irregular', label: '불규칙동사', group: '동사' },
  { id: 'iadj', label: 'い형용사', group: '형용사' },
  { id: 'naadj', label: 'な형용사', group: '형용사' },
  { id: 'adverb', label: '부사', group: '기타' },
  { id: 'noun', label: '명사', group: '기타' },
  { id: 'other', label: '표현', group: '기타' }
]

export const POS_LABEL = Object.fromEntries(POS.map(p => [p.id, p.label]))

export const KINDS = {
  vocab: {
    label: '単語',
    sublabel: '단어',
    // 오십음(가나)순. 히라가나·가타카나가 섞여 있어도 같은 음으로 묶인다
    sort: (a, b) =>
      kanaKey(a.reading).localeCompare(kanaKey(b.reading), 'ja') ||
      a.word.localeCompare(b.word, 'ja'),
    glyph: w => w.word,
    reading: w => w.reading,
    meaning: w => w.meaning
  },
  kanji: {
    label: '漢字',
    sublabel: '한자',
    sort: (a, b) => a.num - b.num, // 학년 → 배당 순 (num이 이미 그 순서)
    glyph: k => k.char,
    reading: k => [k.kunyomi && `훈 ${k.kunyomi.replace(/。/g, '')}`, k.onyomi && `음 ${k.onyomi}`]
      .filter(Boolean).join(' · '),
    meaning: k => k.meaning
  },
  radical: {
    label: '部首',
    sublabel: '부수',
    sort: (a, b) => a.num - b.num, // 강희자전 순 = 획수 → 번호 순
    glyph: r => r.char,
    reading: r => r.jpName,
    meaning: r => r.krName
  }
}

// 데이터셋 로더. 같은 kind의 여러 덱이 한 파일을 공유하므로 한 번만 받아 캐시한다.
const cache = {}
const loaders = {
  'vocab-n5': () => import('./data/vocab-n5.json').then(m => m.default.단어목록),
  'vocab-n4': () => import('./data/vocab-n4.json').then(m => m.default.단어목록),
  'vocab-n3': () => import('./data/vocab-n3.json').then(m => m.default.단어목록),
  'vocab-n2': () => import('./data/vocab-n2.json').then(m => m.default.단어목록),
  kanji: () => import('./data/kanji.json').then(m => m.default.한자목록),
  radical: () => import('./data/radicals.json').then(m => m.default.radicals)
}

function loadSource(sourceId) {
  if (!cache[sourceId]) cache[sourceId] = loaders[sourceId]()
  return cache[sourceId]
}

// 부수 획수 → 덱. 1~7획은 개별, 8획 이상은 하나로 묶는다.
// (8획 이상이 전부 합쳐 47개뿐이고 14획·17획은 각 1개라 따로 두면 화면만 길어진다)
export function strokeBucket(strokes) {
  return strokes <= 7 ? String(strokes) : '8p'
}

/** 항목이 속한 덱 id. 항목 데이터만 있으면 계산된다. */
export function deckIdFor(kind, item) {
  if (kind === 'vocab') return `vocab-n${item.level}`
  if (kind === 'kanji') return `kanji-g${item.grade}`
  return `radical-s${strokeBucket(item.strokes)}`
}

function deck(id, kind, sourceId, title, size, belongs, extra = {}) {
  return { id, kind, sourceId, title, size, belongs, ...extra }
}

const VOCAB_DECKS = [
  deck('vocab-n5', 'vocab', 'vocab-n5', 'N5', 714, () => true),
  deck('vocab-n4', 'vocab', 'vocab-n4', 'N4', 668, () => true),
  deck('vocab-n3', 'vocab', 'vocab-n3', 'N3', 1784, () => true),
  deck('vocab-n2', 'vocab', 'vocab-n2', 'N2', 1792, () => true),
  // 데이터가 아직 없다. 자리를 비워 두면 나중에 레이아웃이 흔들리므로 비활성으로 둔다.
  deck('vocab-n1', 'vocab', null, 'N1', 0, () => false, { disabled: true, note: '준비 중' })
]

const KANJI_SIZES = { 1: 80, 2: 160, 3: 200, 4: 202, 5: 193, 6: 191 }
const KANJI_DECKS = [1, 2, 3, 4, 5, 6].map(g =>
  deck(`kanji-g${g}`, 'kanji', 'kanji', `${g}학년`, KANJI_SIZES[g], k => k.grade === g)
)

const RADICAL_SIZES = { 1: 6, 2: 23, 3: 31, 4: 34, 5: 23, 6: 28, 7: 22, '8p': 47 }
const RADICAL_DECKS = [1, 2, 3, 4, 5, 6, 7, '8p'].map(s =>
  deck(
    `radical-s${s}`, 'radical', 'radical',
    s === '8p' ? '8획+' : `${s}획`,
    RADICAL_SIZES[s],
    r => strokeBucket(r.strokes) === String(s)
  )
)

export const DECKS = [...VOCAB_DECKS, ...KANJI_DECKS, ...RADICAL_DECKS]

export const DECKS_BY_ID = Object.fromEntries(DECKS.map(d => [d.id, d]))

/** 메인 화면 세로 순서: 단어 → 한자 → 부수 */
export const SECTIONS = [
  { kind: 'vocab', decks: VOCAB_DECKS, total: 4958 },
  { kind: 'kanji', decks: KANJI_DECKS, total: 1026 },
  { kind: 'radical', decks: RADICAL_DECKS, total: 214 }
]

export const activeDecks = DECKS.filter(d => !d.disabled)

/**
 * 묶음. 한 덱이 크면 40개씩 끊어 진도 단위로 쓴다.
 * 덱(=SRS 저장 단위)은 그대로 두고 번호 범위로만 나눠서, 저장 구조를 건드리지 않는다.
 */
export const CHUNK_SIZE = 40

export function chunksOf(deck) {
  if (!deck || deck.disabled || deck.size <= CHUNK_SIZE) return []
  const out = []
  for (let from = 1; from <= deck.size; from += CHUNK_SIZE) {
    const to = Math.min(from + CHUNK_SIZE - 1, deck.size)
    out.push({ index: out.length + 1, from, to, size: to - from + 1 })
  }
  return out
}

export function chunkAt(deck, index) {
  return chunksOf(deck).find(c => c.index === Number(index)) || null
}

/** 덱 안에서 번호가 이 범위인 항목만 */
export async function loadChunkItems(deckId, from, to) {
  const items = await loadDeckItems(deckId)
  // 부수·한자는 덱 안에서도 num이 전역 번호라 순서 기준으로 자른다
  const sorted = [...items].sort((a, b) => a.num - b.num)
  return sorted.slice(from - 1, to)
}

/** 한 덱의 항목 배열. 같은 kind의 다른 덱과 데이터 파일을 공유한다. */
export async function loadDeckItems(deckId) {
  const d = DECKS_BY_ID[deckId]
  if (!d || d.disabled) return []
  const all = await loadSource(d.sourceId)
  return all.filter(d.belongs)
}

/** 한 kind의 전체 항목(목록 화면용). 단어는 4개 파일을 모두 받아 합친다. */
export async function loadKindItems(kind) {
  if (kind !== 'vocab') return loadSource(kind)
  const levels = await Promise.all(
    ['vocab-n5', 'vocab-n4', 'vocab-n3', 'vocab-n2'].map(loadSource)
  )
  return levels.flat()
}
