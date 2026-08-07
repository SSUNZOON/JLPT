// SM-2 기반 간격 반복 엔진 + localStorage 저장
//
// 저장 구조(v3)는 덱 하나당 카드 묶음 하나, 학습 기록(log)은 앱 전체에 하나다.
// v2는 부수/한자/단어가 키 3개로 갈라져 있어 연속 학습일과 히트맵이 각각
// 따로 계산됐다. 매일 공부해도 어느 화면에서도 실제 연속일이 안 나왔다.

const DAY_MS = 24 * 60 * 60 * 1000
const MAX_INTERVAL = 365
const DEFAULT_NEW_PER_DAY = 15

const KEY = 'srs-v3'
const V2_KEYS = ['radical-srs-v2', 'kanji-srs-v2', 'vocab-srs-v2']

/* ---------------- 카드 ---------------- */

function newCard() {
  return { ease: 2.5, interval: 0, reps: 0, lapses: 0, due: 0 }
}

// grade: true = "안다", false = "모른다"
export function rateCard(card, grade, now = Date.now()) {
  const c = card ? { ...card } : newCard()
  if (grade) {
    c.reps += 1
    c.interval = c.reps === 1 ? 1 : Math.min(Math.round(c.interval * c.ease) || 1, MAX_INTERVAL)
    c.due = now + c.interval * DAY_MS
  } else {
    c.reps = 0
    c.interval = 0
    c.lapses += 1
    c.ease = Math.max(1.3, Math.round((c.ease - 0.2) * 100) / 100)
    c.due = now + 10 * 60 * 1000
  }
  return c
}

// 진도 단계: new / learning(<7일) / familiar(7~29일) / mastered(30일+)
export function cardStage(card) {
  if (!card || (card.reps === 0 && card.lapses === 0)) return 'new'
  if (card.interval >= 30) return 'mastered'
  if (card.interval >= 7) return 'familiar'
  return 'learning'
}

// "모른다"를 누르면 reps가 0으로 되돌아가므로, 저장된 값만으로 마지막 선택을 알 수 있다.
export function isUnknown(card) {
  return !!card && card.lapses > 0 && card.reps === 0
}

/**
 * 목록에 표시할 상태 5종.
 * none(미학습) · dontknow(모른다) · learning(안다·학습 중) · familiar(익숙) · mastered(마스터)
 */
export function itemState(card) {
  if (!card || (card.reps === 0 && card.lapses === 0)) return 'none'
  if (isUnknown(card)) return 'dontknow'
  return cardStage(card)
}

/** 상태 필터. "안다"는 학습 중·익숙·마스터를 함께 묶는다. */
export function stateMatches(want, st) {
  if (!want) return true
  if (want === 'know') return st === 'learning' || st === 'familiar' || st === 'mastered'
  return st === want
}

export const STATE_LABELS = {
  none: '미학습',
  dontknow: '모른다',
  learning: '안다 · 학습 중',
  familiar: '익숙',
  mastered: '마스터'
}

/* ---------------- 날짜 ---------------- */

export function todayKey(d = new Date()) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function streakDays(log, now = new Date()) {
  let streak = 0
  const d = new Date(now)
  // 오늘 안 했으면 어제부터 세기 시작 (오늘은 아직 기회가 있음)
  if (!log[todayKey(d)]) d.setDate(d.getDate() - 1)
  while (log[todayKey(d)]) {
    streak += 1
    d.setDate(d.getDate() - 1)
  }
  return streak
}

/* ---------------- v2 → v3 이관 ---------------- */

// 한자는 num이 학년별로 완전히 연속이다.
const KANJI_RANGES = [
  [1, 80, 'kanji-g1'], [81, 240, 'kanji-g2'], [241, 440, 'kanji-g3'],
  [441, 642, 'kanji-g4'], [643, 835, 'kanji-g5'], [836, 1026, 'kanji-g6']
]

// 부수는 강희자전 순서라 획수가 대체로 연속이지만 131·199번이 예외라 구간이 12개다.
const RADICAL_RANGES = [
  [1, 6, 'radical-s1'], [7, 29, 'radical-s2'], [30, 60, 'radical-s3'],
  [61, 94, 'radical-s4'], [95, 117, 'radical-s5'], [118, 130, 'radical-s6'],
  [131, 131, 'radical-s7'], [132, 146, 'radical-s6'], [147, 166, 'radical-s7'],
  [167, 198, 'radical-s8p'], [199, 199, 'radical-s7'], [200, 214, 'radical-s8p']
]

function inRanges(ranges, num) {
  for (const [from, to, deckId] of ranges) {
    if (num >= from && num <= to) return { deckId, num }
  }
  return null
}

function mapV2Card(v2Key, num) {
  if (v2Key === 'kanji-srs-v2') return inRanges(KANJI_RANGES, num)
  if (v2Key === 'radical-srs-v2') return inRanges(RADICAL_RANGES, num)
  // 단어는 급수별 num이 겹쳐서 level*10000 + num 으로 저장돼 있었다
  const level = Math.floor(num / 10000)
  const itemNum = num % 10000
  if (level < 1 || level > 5 || itemNum < 1) return null
  return { deckId: `vocab-n${level}`, num: itemNum }
}

function readJSON(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null')
  } catch {
    return null
  }
}

/** v2 키 3개를 v3 한 덩어리로 합친다. 옮길 게 없으면 null. */
export function migrateFromV2() {
  const decks = {}
  const log = {}
  let found = false

  for (const v2Key of V2_KEYS) {
    const old = readJSON(v2Key)
    if (!old) continue
    found = true

    for (const [numStr, card] of Object.entries(old.cards || {})) {
      const mapped = mapV2Card(v2Key, Number(numStr))
      if (!mapped) continue
      if (!decks[mapped.deckId]) decks[mapped.deckId] = {}
      decks[mapped.deckId][mapped.num] = card
    }
    // 같은 날짜는 세 덱의 학습량을 더한다
    for (const [date, n] of Object.entries(old.log || {})) {
      log[date] = (log[date] || 0) + n
    }
  }

  return found ? { decks, log } : null
}

/* ---------------- 상태 ---------------- */

function emptyState() {
  return { decks: {}, log: {}, starred: {}, settings: { newPerDay: DEFAULT_NEW_PER_DAY } }
}

function normalize(s) {
  return {
    decks: s.decks || {},
    log: s.log || {},
    starred: s.starred || {},
    settings: { newPerDay: DEFAULT_NEW_PER_DAY, ...(s.settings || {}) }
  }
}

export function loadState() {
  const saved = readJSON(KEY)
  if (saved) return normalize(saved)

  // v3가 없을 때만 이관한다. v2 키는 한 버전 동안 지우지 않고 남겨 둔다.
  const migrated = migrateFromV2()
  if (migrated) {
    const state = normalize(migrated)
    saveState(state)
    return state
  }
  return emptyState()
}

export function saveState(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // 저장 공간이 꽉 찼을 때 학습이 멈추지는 않게 한다
  }
}

export function cardsOf(state, deckId) {
  return state.decks[deckId] || {}
}

export function getCard(state, deckId, num) {
  return cardsOf(state, deckId)[num]
}

/* ---------------- 별표 ---------------- */

export const starKey = (deckId, num) => `${deckId}:${num}`

export function isStarred(state, deckId, num) {
  return !!state.starred[starKey(deckId, num)]
}

export function toggleStar(state, deckId, num) {
  const key = starKey(deckId, num)
  const starred = { ...state.starred }
  if (starred[key]) delete starred[key]
  else starred[key] = true
  return { ...state, starred }
}

export function starredCount(state) {
  return Object.keys(state.starred).length
}

/**
 * 목록에서 안다/모른다를 고쳐 잡는다.
 * 학습 세션이 아니므로 그날의 학습량(log)에는 넣지 않는다 — 히트맵과 연속일이
 * 실제로 카드를 넘긴 양을 뜻하도록 두기 위해서다.
 */
export function applyCorrection(state, deckId, num, grade, now = Date.now()) {
  const next = rateCard(getCard(state, deckId, num), grade, now)
  return {
    ...state,
    decks: {
      ...state.decks,
      [deckId]: { ...cardsOf(state, deckId), [num]: next }
    }
  }
}

/** 미학습으로 되돌린다 */
export function clearCard(state, deckId, num) {
  const deck = { ...cardsOf(state, deckId) }
  delete deck[num]
  return { ...state, decks: { ...state.decks, [deckId]: deck } }
}

/* ---------------- 초기화 ---------------- */

/**
 * 덱 하나의 안다/모른다·진도를 지운다.
 * log(그날 학습량)는 덱 단위가 아니라 앱 전체 집계라 건드리지 않는다 —
 * 목록에서 낱개로 고칠 때(applyCorrection)와 같은 원칙이다.
 */
export function resetDeck(state, deckId) {
  const decks = { ...state.decks }
  delete decks[deckId]
  return { ...state, decks }
}

/**
 * 모든 덱의 안다/모른다·진도와 학습 기록(연속일·히트맵)을 지운다.
 * 별표는 학습량이 아니라 사용자가 따로 골라 둔 목록이라 남겨 둔다.
 */
export function resetAll(state) {
  return { ...state, decks: {}, log: {} }
}

/** 채점 결과를 반영한 새 상태를 만든다. */
export function applyRating(state, deckId, num, grade, now = Date.now()) {
  const next = rateCard(getCard(state, deckId, num), grade, now)
  const key = todayKey(new Date(now))
  return {
    ...state,
    decks: {
      ...state.decks,
      [deckId]: { ...cardsOf(state, deckId), [num]: next }
    },
    log: { ...state.log, [key]: (state.log[key] || 0) + 1 }
  }
}

/* ---------------- 집계 ---------------- */

const ZERO = { none: 0, dontknow: 0, learning: 0, familiar: 0, mastered: 0 }

/**
 * 덱 진도. 항목 데이터 없이 저장된 카드와 덱 크기만으로 계산되므로
 * 메인 화면이 2.5MB짜리 단어 JSON을 불러오지 않아도 된다.
 */
export function deckStats(state, deck, now = Date.now()) {
  const cards = cardsOf(state, deck.id)
  const by = { ...ZERO }
  let due = 0
  let seen = 0

  for (const num in cards) {
    const c = cards[num]
    seen += 1
    by[itemState(c)] += 1
    if (c.due <= now) due += 1
  }

  const fresh = Math.max(0, deck.size - seen)
  by.none = fresh
  return {
    total: deck.size,
    seen,
    fresh,
    due,
    by,
    masteredPct: deck.size ? Math.round((by.mastered / deck.size) * 100) : 0
  }
}

/** 번호 묶음 하나의 진도. 40개 묶음 표시에 쓴다. */
export function statsForNums(state, deckId, nums, now = Date.now()) {
  const cards = cardsOf(state, deckId)
  const by = { ...ZERO }
  let due = 0
  for (const num of nums) {
    const c = cards[num]
    by[itemState(c)] += 1
    if (c && c.due <= now) due += 1
  }
  const total = nums.length
  return {
    total,
    due,
    by,
    donePct: total ? Math.round(((total - by.none) / total) * 100) : 0,
    masteredPct: total ? Math.round((by.mastered / total) * 100) : 0
  }
}

/**
 * 메인 상단 띠에 쓰는 전체 합계.
 * 새 카드는 덱마다 세지 않고 앱 전체에서 하루치(newPerDay)만 잡는다. 그리고
 * 이미 시작한 덱에서만 가져온다 — 손대지 않은 덱까지 끌어오면 "이어서"가 아니게 된다.
 */
export function totalStats(state, decks, now = Date.now()) {
  let due = 0
  let mastered = 0
  let total = 0
  let startedFresh = 0
  let started = 0

  for (const d of decks) {
    const s = deckStats(state, d, now)
    due += s.due
    mastered += s.by.mastered
    total += s.total
    if (s.seen > 0) {
      started += 1
      startedFresh += s.fresh
    }
  }

  const fresh = Math.min(startedFresh, state.settings.newPerDay)
  return { due, fresh, mastered, total, started, todayCount: due + fresh }
}

/** 이미 시작한 덱 목록. "이어서" 세션의 대상이다. */
export function startedDecks(state, decks, now = Date.now()) {
  return decks.filter(d => deckStats(state, d, now).seen > 0)
}

/* ---------------- 세션 구성 ---------------- */

function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/**
 * 기한 지난 복습 카드(오래된 순) + 새 카드 최대 newPerDay장.
 * 새 카드는 섞지 않는다 — 부수는 1획부터, 한자는 학년 배당 순으로 나오는 편이 낫다.
 */
export function buildSession(entries, state, now = Date.now(), newLimit = null) {
  const limit = newLimit ?? state.settings.newPerDay
  const due = []
  const fresh = []

  for (const e of entries) {
    const c = getCard(state, e.deckId, e.item.num)
    if (!c || (c.reps === 0 && c.lapses === 0)) fresh.push(e)
    else if (c.due <= now) due.push({ ...e, due: c.due })
  }
  due.sort((a, b) => a.due - b.due)
  return [...due, ...fresh.slice(0, limit)]
}

/** 상태로 걸러 세션을 만든다(목록 화면의 "이 목록만 학습"). */
export function buildFiltered(entries, state, predicate) {
  return shuffle(entries.filter(e => predicate(getCard(state, e.deckId, e.item.num))))
}

/** 기한과 무관하게 대상 전체를 무작위로 훑는다 */
export function buildFullTest(entries) {
  return shuffle(entries)
}
