// TSV(word/reading/meaning + 예문 2개) → vocab-{level}.json 변환
// 사용: node scripts/tsv-to-vocab.mjs <input.tsv> <level> <output.json>
// TSV 열: word, reading, meaning, ex1_jp, ex1_reading, ex1_kr, ex2_jp, ex2_reading, ex2_kr
import { readFileSync, writeFileSync } from 'node:fs'

const [input, levelArg, output] = process.argv.slice(2)
if (!input || !levelArg || !output) {
  console.error('usage: node scripts/tsv-to-vocab.mjs <input.tsv> <level> <output.json>')
  process.exit(1)
}

const level = Number(levelArg)
const COLS = 9

const rows = readFileSync(input, 'utf8')
  .split(/\r?\n/)
  .map(l => l.trim())
  .filter(l => l && !l.startsWith('#'))

const 단어목록 = rows.map((line, i) => {
  const f = line.split('\t')
  if (f.length !== COLS) {
    throw new Error(`line ${i + 1}: expected ${COLS} columns, got ${f.length}\n  ${line}`)
  }
  const [word, reading, meaning, e1jp, e1rd, e1kr, e2jp, e2rd, e2kr] = f
  return {
    num: i + 1,
    level,
    word,
    reading,
    meaning,
    examples: [
      { jp: e1jp, reading: e1rd, kr: e1kr },
      { jp: e2jp, reading: e2rd, kr: e2kr }
    ]
  }
})

writeFileSync(output, JSON.stringify({
  출처: 'JLPT 공개 어휘 리스트(elzup/jlpt-word-list, MIT License, tanos.co.uk 원본 데이터 기반)를 한국어로 번역·정리',
  급수: `N${level}`,
  총단어수: 단어목록.length,
  단어목록
}, null, 2) + '\n', 'utf8')

console.log(`${output}: ${단어목록.length} words`)
