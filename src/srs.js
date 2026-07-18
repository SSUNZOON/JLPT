// Simplified SM-2 spaced repetition engine + localStorage persistence
const DAY_MS = 24 * 60 * 60 * 1000
const NEW_PER_SESSION = 15
const MAX_INTERVAL = 365

export function loadState(storageKey) {
  try {
    const raw = localStorage.getItem(storageKey)
    if (raw) {
      const s = JSON.parse(raw)
      return { cards: s.cards || {}, log: s.log || {} }
    }
  } catch {
    // corrupted state falls through to a fresh start
  }
  return { cards: {}, log: {} }
}

export function saveState(storageKey, state) {
  localStorage.setItem(storageKey, JSON.stringify(state))
}

export function todayKey(d = new Date()) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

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

export function isUnknown(card) {
  return !!card && card.lapses > 0 && card.reps === 0
}

function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// 전체 테스트: SRS 기한과 무관하게 대상 부수 전체를 무작위 순서로 훑는다
export function buildFullTest(radicals) {
  return shuffle(radicals)
}

// 세션 구성: 기한 지난 복습 카드(오래된 순) + 새 카드 최대 15장
export function buildSession(radicals, cards, now = Date.now()) {
  const due = []
  const fresh = []
  for (const r of radicals) {
    const c = cards[r.num]
    if (!c || (c.reps === 0 && c.lapses === 0)) fresh.push(r)
    else if (c.due <= now) due.push(r)
  }
  due.sort((a, b) => cards[a.num].due - cards[b.num].due)
  return [...due, ...fresh.slice(0, NEW_PER_SESSION)]
}

export function sessionCounts(radicals, cards, now = Date.now()) {
  let due = 0
  let fresh = 0
  let unknown = 0
  for (const r of radicals) {
    const c = cards[r.num]
    if (!c || (c.reps === 0 && c.lapses === 0)) fresh += 1
    else {
      if (c.due <= now) due += 1
      if (isUnknown(c)) unknown += 1
    }
  }
  return { due, fresh: Math.min(fresh, NEW_PER_SESSION), unknown }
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
