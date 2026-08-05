// 앱 아이콘/파비콘 생성
// 사용: node scripts/make-icons.mjs [source.png]
// 기본 원본: assets-src/icon-source.webp
import sharp from 'sharp'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

const SRC = process.argv[2] || 'assets-src/icon-source.webp'
const OUT = 'public/icons'

// 마스크 아이콘(원형으로 잘릴 수 있음)은 가장자리를 배경색으로 덧대 안전 영역을 확보한다
const MASKABLE_BG = { r: 0xf4, g: 0xf3, b: 0xee, alpha: 1 }
const MASKABLE_INSET = 0.78 // 512 중 약 400px만 그림, 나머지는 여백

const targets = [
  { file: 'favicon-32.png', size: 32 },
  { file: 'apple-touch-icon.png', size: 180 },
  { file: 'icon-192.png', size: 192 },
  { file: 'icon-512.png', size: 512 }
]

mkdirSync(resolve(OUT), { recursive: true })
mkdirSync(dirname(resolve(SRC)), { recursive: true })

const meta = await sharp(SRC).metadata()
console.log(`source: ${SRC} (${meta.width}x${meta.height})`)

for (const { file, size } of targets) {
  await sharp(SRC)
    .resize(size, size, { fit: 'cover', position: 'centre' })
    .png({ compressionLevel: 9 })
    .toFile(`${OUT}/${file}`)
  console.log(`  ${file} ${size}x${size}`)
}

// maskable: 배경 위에 축소한 그림을 중앙 배치
const inner = Math.round(512 * MASKABLE_INSET)
const innerBuf = await sharp(SRC)
  .resize(inner, inner, { fit: 'cover', position: 'centre' })
  .toBuffer()
await sharp({
  create: { width: 512, height: 512, channels: 4, background: MASKABLE_BG }
})
  .composite([{ input: innerBuf, gravity: 'centre' }])
  .png({ compressionLevel: 9 })
  .toFile(`${OUT}/icon-512-maskable.png`)
console.log('  icon-512-maskable.png 512x512')
