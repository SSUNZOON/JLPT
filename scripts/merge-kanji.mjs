// 원본 학년별 한자 목록(통번호/학년/한자)에 조사한 음훈·뜻 데이터를 병합해 src/data/kanji.json을 만든다.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const scratch = 'C:\\Users\\tjswn\\AppData\\Local\\Temp\\claude\\C--Users-tjswn-OneDrive-----------\\34821368-c43d-44fd-9fc4-22c9cbf7ec12\\scratchpad'

const source = JSON.parse(readFileSync(join(root, '일본_교육한자_학년별_1026자.json'), 'utf-8'))

const byGrade = {}
for (const g of [1, 2, 3, 4, 5, 6]) {
  const arr = JSON.parse(readFileSync(join(scratch, `kanji-grade-${g}.json`), 'utf-8'))
  const expected = source.한자목록.filter(x => x.학년 === g)
  if (arr.length !== expected.length) {
    throw new Error(`grade ${g}: expected ${expected.length} entries, got ${arr.length}`)
  }
  for (let i = 0; i < arr.length; i++) {
    if (arr[i].char !== expected[i].한자) {
      throw new Error(`grade ${g} index ${i}: char mismatch "${arr[i].char}" vs "${expected[i].한자}"`)
    }
  }
  byGrade[g] = arr
}

const cursor = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 }
const merged = source.한자목록.map(entry => {
  const info = byGrade[entry.학년][cursor[entry.학년]++]
  return {
    num: entry.통번호,
    grade: entry.학년,
    gradeNum: entry.학년내번호,
    char: entry.한자,
    onyomi: info.onyomi || '',
    kunyomi: info.kunyomi || '',
    meaning: info.meaning || ''
  }
})

const out = {
  출처: source.출처,
  총자수: source.총자수,
  학년별자수: source.학년별자수,
  한자목록: merged
}

writeFileSync(join(root, 'src', 'data', 'kanji.json'), JSON.stringify(out, null, 2), 'utf-8')
console.log('written', merged.length, 'entries to src/data/kanji.json')
