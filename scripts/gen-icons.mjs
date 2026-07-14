import sharp from 'sharp'
import { writeFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = join(root, 'public', 'icons')
mkdirSync(outDir, { recursive: true })

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="96" fill="#2D4B73"/>
  <text x="256" y="278" text-anchor="middle" dominant-baseline="central"
        font-family="Noto Serif JP, Yu Mincho, MS Mincho, serif"
        font-size="320" font-weight="700" fill="#FDFCF9">部</text>
</svg>`

writeFileSync(join(outDir, 'icon.svg'), svg)

const buf = Buffer.from(svg)
await sharp(buf, { density: 300 }).resize(192, 192).png().toFile(join(outDir, 'icon-192.png'))
await sharp(buf, { density: 300 }).resize(512, 512).png().toFile(join(outDir, 'icon-512.png'))
await sharp(buf, { density: 300 }).resize(180, 180).png().toFile(join(outDir, 'apple-touch-icon.png'))
console.log('icons generated')
