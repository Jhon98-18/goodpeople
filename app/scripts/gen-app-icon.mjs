/**
 * 启动图标：奶油底 + 一株小苗。不改 tabBar。
 * 用法：node scripts/gen-app-icon.mjs
 */
import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'static', 'icon')

const CRC_TABLE = (() => {
  const t = new Int32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c
  }
  return t
})()

function crc32(buf) {
  let c = -1
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  return (c ^ -1) >>> 0
}

function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const t = Buffer.from(type, 'ascii')
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])))
  return Buffer.concat([len, t, data, crc])
}

function writePng(file, rgba, w, h) {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(w, 0)
  ihdr.writeUInt32BE(h, 4)
  ihdr[8] = 8
  ihdr[9] = 6
  const raw = Buffer.alloc((w * 4 + 1) * h)
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0
    rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4)
  }
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, png)
}

function insideEllipse(x, y, cx, cy, rx, ry) {
  const dx = (x - cx) / rx
  const dy = (y - cy) / ry
  return dx * dx + dy * dy <= 1
}

function draw(size) {
  const scale = 4
  const big = size * scale
  const src = Buffer.alloc(big * big * 4)
  const s = big / 192
  const cream = [0xfa, 0xf7, 0xf2]
  const soil = [0xc4, 0xa5, 0x74]
  const leaf = [0x6b, 0x8f, 0x71]
  const leaf2 = [0x7a, 0x9b, 0x84]

  for (let y = 0; y < big; y++) {
    for (let x = 0; x < big; x++) {
      const i = (y * big + x) * 4
      let c = cream
      const px = x / s
      const py = y / s
      if (insideEllipse(px, py, 96, 118, 28, 10)) c = soil
      if (px >= 93 && px <= 99 && py >= 78 && py <= 118) c = leaf
      if (insideEllipse(px, py, 82, 92, 16, 9)) c = leaf2
      if (insideEllipse(px, py, 110, 86, 16, 9)) c = leaf
      if (insideEllipse(px, py, 96, 70, 18, 16)) c = leaf
      src[i] = c[0]
      src[i + 1] = c[1]
      src[i + 2] = c[2]
      src[i + 3] = 255
    }
  }

  const rgba = Buffer.alloc(size * size * 4)
  const n = scale * scale
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0
      let g = 0
      let b = 0
      for (let dy = 0; dy < scale; dy++) {
        for (let dx = 0; dx < scale; dx++) {
          const si = ((y * scale + dy) * big + (x * scale + dx)) * 4
          r += src[si]
          g += src[si + 1]
          b += src[si + 2]
        }
      }
      const i = (y * size + x) * 4
      rgba[i] = Math.round(r / n)
      rgba[i + 1] = Math.round(g / n)
      rgba[i + 2] = Math.round(b / n)
      rgba[i + 3] = 255
    }
  }
  return rgba
}

for (const size of [72, 96, 144, 192]) {
  const file = join(OUT, `${size}.png`)
  writePng(file, draw(size), size, size)
  console.log(file)
}
