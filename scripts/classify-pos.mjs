// 단어 JSON에 품사(pos)를 붙인다.
// 사용: node scripts/classify-pos.mjs [--write]
//
// 판별 축이 둘이다.
//  1) 한국어 뜻의 어미 — "~다"로 끝나면 활용하는 말(동사·형용사)이다. 일본어 표기만 보면
//     昼(ひる)·服(ふく)처럼 동사 어미로 끝나는 명사를 죄다 동사로 잡는데, 뜻 어미가 걸러 준다.
//  2) 일본어 "표기" — 동사의 종류를 가른다. 읽기로 가르면 안 된다.
//     かえる = 帰る(5단) + 変える(1단), きる = 切る(5단) + 着る(1단) 처럼
//     읽기가 같고 활용이 다른 짝이 있기 때문이다.
//     오쿠리가나가 두 자 이상이고 끝에서 두 번째가 い·え단이면 1단(食べる→べる),
//     「る」한 자뿐이면 기본적으로 5단(帰る·切る)이고, 見る·出る류만 예외로 1단이다.

import { readFileSync, writeFileSync } from 'node:fs'

export const POS_LABELS = {
  godan: '5단동사',
  ichidan: '1단동사',
  suru: 'する동사',
  irregular: '불규칙동사',
  iadj: 'い형용사',
  naadj: 'な형용사',
  adverb: '부사',
  noun: '명사',
  other: '기타'
}

const U_ROW = 'うくぐすつぬぶむる'
const IE_ROW = 'いきぎしじちぢにひびぴみりゐえけげせぜてでねへべぺめれゑ'

// 오쿠리가나가 「る」한 자뿐인데 1단인 동사. 표기로 구분하므로 帰る·切る와 섞이지 않는다.
// 뒤쪽 넷은 활용 모라가 한자 안에 들어가 있어 오쿠리가나만 봐서는 알 수 없다
// (落る=おちる, 心得る=こころえる, 引受る=ひきうける, 真似る=まねる).
const ICHIDAN_SHORT = new Set([
  '見る', '着る', '似る', '煮る', '寝る', '出る', '得る', '経る', '居る', '射る',
  '診る', '入れる', '干る', '鋳る',
  '落る', '心得る', '引受る', '真似る'
])

// 표기가 같아도 읽기가 다르면 활용이 달라지는 것. 居る는 いる면 1단, おる면 5단이다.
const GODAN_BY_READING = new Set(['居る|おる'])

// 가나로만 쓰는 동사 중 어미가 い·え단인데 5단인 것
const GODAN_KANA = new Set([
  'しゃべる', 'かじる', 'まじる', 'ちる', 'てる', 'しげる', 'すべる', 'にぎる',
  'よみがえる', 'ののしる', 'さえぎる', 'あざける', 'めいる', 'ふざける', 'いじる'
])

// 뜻이 「~음」으로 끝나면서 실제로 な형용사인 것. 발음·소음·마음처럼 그냥 명사인 경우가 더 많아
// 「~음」을 통째로 な형용사로 볼 수는 없다.
const NAADJ_EUM = new Set([
  '嫌', '大丈夫', '哀れ', '面倒', '器用', '余計', '無地', '意地悪', '手頃', '同様', '真面目'
])

// 뜻이 「~함」이지만 형용사가 아니라 그냥 명사인 것(한국어에서 함으로 끝나는 한자어)
const NOUN_HAM = new Set(['결함', '사물함', '명함', '위함'])

// 뜻이 「~다」로 끝나지만 일본어 어미는 활용 꼴이 아닌 것들. 전수로 처리한다.
const NOUN_DA = new Set(['海', '沖', 'より', 'おしゃべり'])          // 바다·앞바다·보다(조사)·수다
const NAADJ_DA = new Set(['真っ黒', '真っ青', '真っ白'])              // 새까맣다·새파랗다·새하얗다
const ADVERB_EXTRA = new Set(['必ずしも'])

// 읽기가 い로 끝나지만 い형용사가 아닌 것
const NOT_IADJ = new Set(['きれい', 'きらい', 'ゆうめい', 'とくい', 'ていねい', 'あいまい', 'よけい'])

const isKanji = ch => /[一-鿿々]/.test(ch)

/**
 * 뜻의 첫 어깨만 본다. "높다, 비싸다" → "높다"
 * 괄호를 먼저 걷어내야 한다. "있다 (사람·동물)"을 그냥 쪼개면 "있다 (사람"이 남아
 * 어미가 사라진다.
 */
const headGloss = m => String(m)
  .replace(/[（(][^）)]*[）)]/g, '')
  .split(/[,、]/)[0]
  .trim()

/** 활용에 쓰이는 실제 꼬리. "べんきょう (する)" 같은 표기를 정리한다. */
const cleanReading = r => String(r).replace(/[（(][^）)]*[）)]/g, '').replace(/[～〜・\s]/g, '')

/** 표기에서 마지막 한자 뒤에 붙은 가나 */
function okurigana(word) {
  const chars = [...word]
  for (let i = chars.length - 1; i >= 0; i--) {
    if (isKanji(chars[i])) return chars.slice(i + 1).join('')
  }
  return null // 한자가 없다
}

function verbKind(word, reading) {
  if (GODAN_BY_READING.has(`${word}|${reading}`)) return 'godan'
  const oku = okurigana(word)

  if (oku !== null && oku.length > 0) {
    if (!oku.endsWith('る')) return 'godan'          // 会う·話す·書く …
    if (oku.length >= 2) {
      // 食べる(べる) → べ가 え단 → 1단 / 帰る 계열은 여기 오지 않는다
      return IE_ROW.includes(oku[oku.length - 2]) ? 'ichidan' : 'godan'
    }
    return ICHIDAN_SHORT.has(word) ? 'ichidan' : 'godan' // 「る」한 자
  }

  // 가나로만 쓰는 동사
  if (!reading.endsWith('る')) return 'godan'
  if (GODAN_KANA.has(reading)) return 'godan'
  return IE_ROW.includes(reading.slice(-2, -1)) ? 'ichidan' : 'godan'
}

export function classify(word) {
  const gloss = headGloss(word.meaning)
  const raw = String(word.reading)
  const r = cleanReading(raw)
  const w = String(word.word)
  const last = r.slice(-1)

  // する동사: 읽기에 (する)가 붙어 있거나 표기가 する로 끝난다
  if (/[（(]\s*する\s*[）)]/.test(raw)) return 'suru'
  if (/する$/.test(w) && w.length > 2) return 'suru'
  if (w === '来る' || w === '為る' || w === 'する') return 'irregular'

  const conjugates = /다$/.test(gloss)
  // 일본어 어미가 활용 꼴이어야 동사·い형용사다. 이걸 안 보면 海(바다)·沖(앞바다)처럼
  // 한국어 뜻이 우연히 "다"로 끝나는 명사가 전부 딸려 들어온다.
  const verbEnding = U_ROW.includes(last)
  const adjEnding = last === 'い'

  if (conjugates && verbEnding) return verbKind(w, r)
  if (conjugates && adjEnding) return NOT_IADJ.has(r) ? 'naadj' : 'iadj'

  // 여기부터는 활용 꼴이 아니다. 인사·관용 표현을 먼저 걷어낸다
  // (通う "다니다"처럼 "니다"로 끝나는 동사는 위에서 이미 걸러졌다)
  if (/(습니다|십니다|셨습니다|겠습니다|드립니다|합니다|세요)$/.test(gloss)) return 'other'

  if (ADVERB_EXTRA.has(w)) return 'adverb'
  if (NAADJ_DA.has(w)) return 'naadj'
  if (NOUN_DA.has(w)) return 'noun'
  if (conjugates) return 'naadj'

  if (/함$/.test(gloss)) return NOUN_HAM.has(gloss) ? 'noun' : 'naadj'
  if (/음$/.test(gloss)) return NAADJ_EUM.has(w) ? 'naadj' : 'noun'
  if (/(히|하게|없이|스레)$/.test(gloss)) return 'adverb'
  return 'noun'
}

/* ---------------- 실행 ---------------- */

const write = process.argv.includes('--write')
const LEVELS = ['n5', 'n4', 'n3', 'n2']
const counts = {}
const samples = {}

for (const lv of LEVELS) {
  const path = `src/data/vocab-${lv}.json`
  const data = JSON.parse(readFileSync(path, 'utf8'))
  for (const w of data.단어목록) {
    const pos = classify(w)
    w.pos = pos
    counts[pos] = (counts[pos] || 0) + 1
    ;(samples[pos] ||= []).push(`${w.word}(${w.reading}) ${headGloss(w.meaning)}`)
  }
  if (write) {
    writeFileSync(path, JSON.stringify(data, null, 2) + '\n', 'utf8')
    console.log(`${path} 갱신 (${data.단어목록.length}개)`)
  }
}

const total = Object.values(counts).reduce((a, b) => a + b, 0)
console.log(`\n총 ${total}개`)
for (const [k, label] of Object.entries(POS_LABELS)) {
  if (!counts[k]) continue
  console.log(`  ${label.padEnd(8)} ${String(counts[k]).padStart(5)}  ${((counts[k] / total) * 100).toFixed(1)}%`)
}

if (!write && process.env.SHOW) {
  const want = process.env.SHOW.split(',')
  for (const k of want) {
    const list = samples[k] || []
    console.log(`\n== ${POS_LABELS[k]} (${list.length}) ==`)
    console.log(list.join('\n'))
  }
}
