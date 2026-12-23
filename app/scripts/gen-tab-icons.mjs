/**
 * 生成 tabBar 图标 PNG（圆角线性风格，配合 src/components/Icon.vue 的应用内图标）
 *
 * 零依赖：Node 内置 zlib 手写 PNG 编码 + SDF 距离光栅化（4× 超采样抗锯齿，
 * 线段距离场天然产生圆头线帽，与 Icon.vue 的 round cap/join 风格一致）。
 * 用法：cd app && node scripts/gen-tab-icons.mjs
 *
 * 输出：src/static/tab/{week,today,roles}{,-active}{,-dark}.png
 *   81×81 stroke1.8（tabBar 推荐 81px），浅/深两套各 3 图标 × 常态/激活。
 *
 * 颜色对齐 m3-theme.css / theme.json：
 *   浅色常态 #73777F(outline) / 浅色激活 #0061A4(primary)
 *   深色常态 #C3C7CF(on-surface-variant) / 深色激活 #9ECAFF(primary 深色)
 * 深色变体经 theme.json 的 @变量由 pages.json tabBar iconPath 引用切换。
 * （应用内铅笔/复制图标已由 Icon.vue 的 data-URI SVG 提供，不再生成 PNG。）
 */
import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..', 'src')

/* ---------- PNG 编码（RGBA 8bit） ---------- */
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
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // color type RGBA
  const raw = Buffer.alloc((w * 4 + 1) * h)
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0 // filter: none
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
  console.log(`  ${file}  ${png.length} bytes`)
}

/* ---------- 距离场基元（24 单位坐标，返回到骨架的距离） ---------- */
const seg = (x1, y1, x2, y2) => (x, y) => {
  const dx = x2 - x1
  const dy = y2 - y1
  const l2 = dx * dx + dy * dy
  let t = l2 ? ((x - x1) * dx + (y - y1) * dy) / l2 : 0
  t = Math.max(0, Math.min(1, t))
  return Math.hypot(x1 + t * dx - x, y1 + t * dy - y)
}

const circleS = (cx, cy, r) => (x, y) => Math.abs(Math.hypot(x - cx, y - cy) - r)

const rrectS = (x, y, w, h, r) => (px, py) => {
  const cx = x + w / 2
  const cy = y + h / 2
  const qx = Math.abs(px - cx) - (w / 2 - r)
  const qy = Math.abs(py - cy) - (h / 2 - r)
  const out = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r
  return Math.abs(out)
}

/* ---------- SVG path 扁平化为线段（支持 M L H V C S A Z 及小写） ---------- */
function arcSegments(x1, y1, rx, ry, fa, fs, x2, y2) {
  // SVG 端点参数 → 圆心参数（本组图标 φ 均为 0，实现仍按规范含旋转=0）
  if (rx === 0 || ry === 0) return [seg(x1, y1, x2, y2)]
  rx = Math.abs(rx)
  ry = Math.abs(ry)
  const dx2 = (x1 - x2) / 2
  const dy2 = (y1 - y2) / 2
  let lam = (dx2 * dx2) / (rx * rx) + (dy2 * dy2) / (ry * ry)
  if (lam > 1) {
    const s = Math.sqrt(lam)
    rx *= s
    ry *= s
  }
  const sign = fa === fs ? -1 : 1
  const num = rx * rx * ry * ry - rx * rx * dy2 * dy2 - ry * ry * dx2 * dx2
  const den = rx * rx * dy2 * dy2 + ry * ry * dx2 * dx2
  const co = sign * Math.sqrt(Math.max(0, num / den))
  const cx = co * ((rx * dy2) / ry) + (x1 + x2) / 2
  const cy = co * (-(ry * dx2) / rx) + (y1 + y2) / 2
  const ang = (ux, uy, vx, vy) => {
    const d = Math.hypot(ux, uy) * Math.hypot(vx, vy)
    let c = (ux * vx + uy * vy) / d
    c = Math.max(-1, Math.min(1, c))
    return (ux * vy - uy * vx) >= 0 ? Math.acos(c) : -Math.acos(c)
  }
  const th1 = ang(1, 0, (x1 - cx) / rx, (y1 - cy) / ry)
  let dth = ang((x1 - cx) / rx, (y1 - cy) / ry, (-dx2 * 2) / rx, (-dy2 * 2) / ry)
  if (!fs && dth > 0) dth -= 2 * Math.PI
  if (fs && dth < 0) dth += 2 * Math.PI
  const N = 24
  const pts = []
  for (let i = 1; i <= N; i++) {
    const th = th1 + (dth * i) / N
    pts.push([cx + rx * Math.cos(th), cy + ry * Math.sin(th)])
  }
  const out = []
  let px = x1
  let py = y1
  for (const [qx, qy] of pts) {
    out.push(seg(px, py, qx, qy))
    px = qx
    py = qy
  }
  return out
}

function flattenPath(d) {
  const cmds = d.match(/[a-zA-Z][^a-zA-Z]*/g) ?? []
  const segs = []
  let cx = 0
  let cy = 0 // 当前点
  let sx = 0
  let sy = 0 // 子路径起点
  let pcx = 0
  let pcy = 0 // 上一控制点（S 用）
  let pc = false
  const num = (s) => (s.trim().length ? parseFloat(s) : 0)
  for (const c of cmds) {
    const cmd = c[0]
    const args = (c.slice(1).match(/-?[\d.]+/g) ?? []).map(num)
    const rel = cmd === cmd.toLowerCase()
    const C = cmd.toUpperCase()
    const line = (x, y) => {
      const nx = rel ? cx + x : x
      const ny = rel ? cy + y : y
      segs.push(seg(cx, cy, nx, ny))
      cx = nx
      cy = ny
    }
    switch (C) {
      case 'M':
        for (let i = 0; i + 1 < args.length; i += 2) {
          const nx = rel ? cx + args[i] : args[i]
          const ny = rel ? cy + args[i + 1] : args[i + 1]
          if (i === 0) {
            cx = sx = nx
            cy = sy = ny
          } else {
            segs.push(seg(cx, cy, nx, ny)) // M 后隐式 L
            cx = nx
            cy = ny
          }
        }
        break
      case 'L':
        for (let i = 0; i + 1 < args.length; i += 2) line(args[i], args[i + 1])
        break
      case 'H':
        // 水平线：y 保持 cy 字面不动（不可走 line 的 rel 双偏移）
        for (const x of args) {
          const nx = rel ? cx + x : x
          segs.push(seg(cx, cy, nx, cy))
          cx = nx
        }
        break
      case 'V':
        // 垂直线：x 保持 cx 字面不动
        for (const y of args) {
          const ny = rel ? cy + y : y
          segs.push(seg(cx, cy, cx, ny))
          cy = ny
        }
        break
      case 'C':
      case 'S': {
        // C: x1 y1 x2 y2 x y（6 参数/组）；S: x2 y2 x y（4 参数/组，首控制点为反射）
        const step = C === 'C' ? 6 : 4
        for (let i = 0; i + step - 1 < args.length; i += step) {
          let X1
          let Y1
          if (C === 'S') {
            // 反射控制点 2·cx−pcx 本身就是绝对坐标，不可再叠加 rel 偏移
            X1 = pc ? 2 * cx - pcx : cx
            Y1 = pc ? 2 * cy - pcy : cy
          } else {
            X1 = rel ? cx + args[i] : args[i]
            Y1 = rel ? cy + args[i + 1] : args[i + 1]
          }
          const X2 = rel ? cx + args[i + step - 4] : args[i + step - 4]
          const Y2 = rel ? cy + args[i + step - 3] : args[i + step - 3]
          const X = rel ? cx + args[i + step - 2] : args[i + step - 2]
          const Y = rel ? cy + args[i + step - 1] : args[i + step - 1]
          const N = 20
          const x0 = cx // 贝塞尔 P0 必须固定为子路径起点，采样中不可用上一采样点替代（否则误差累积漂移）
          const y0 = cy
          for (let k = 1; k <= N; k++) {
            const t = k / N
            const mt = 1 - t
            const bx = mt * mt * mt * x0 + 3 * mt * mt * t * X1 + 3 * mt * t * t * X2 + t * t * t * X
            const by = mt * mt * mt * y0 + 3 * mt * mt * t * Y1 + 3 * mt * t * t * Y2 + t * t * t * Y
            segs.push(seg(cx, cy, bx, by))
            cx = bx
            cy = by
          }
          pcx = X2
          pcy = Y2
          pc = true
        }
        break
      }
      case 'A':
        for (let i = 0; i + 6 < args.length; i += 7) {
          const rx = args[i]
          const ry = args[i + 1]
          const fa = args[i + 3]
          const fs = args[i + 4]
          const X = rel ? cx + args[i + 5] : args[i + 5]
          const Y = rel ? cy + args[i + 6] : args[i + 6]
          segs.push(...arcSegments(cx, cy, rx, ry, fa, fs, X, Y))
          cx = X
          cy = Y
          pc = false
        }
        break
      case 'Z':
        segs.push(seg(cx, cy, sx, sy))
        cx = sx
        cy = sy
        pc = false
        break
    }
  }
  return segs
}

/* ---------- 光栅化（二值 4× 超采样） ---------- */
function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]
}

function render(shapes, size, strokeWidth, color) {
  const SS = 4
  const scale = size / 24
  const [r, g, b] = hexRgb(color)
  const rgba = Buffer.alloc(size * size * 4)
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let cov = 0
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const x = (px + (sx + 0.5) / SS) / scale
          const y = (py + (sy + 0.5) / SS) / scale
          for (const s of shapes) {
            if (s(x, y) < strokeWidth / 2) {
              cov++
              break
            }
          }
        }
      }
      const i = (py * size + px) * 4
      rgba[i] = r
      rgba[i + 1] = g
      rgba[i + 2] = b
      rgba[i + 3] = Math.round((255 * cov) / (SS * SS))
    }
  }
  return rgba
}

/* ---------- 图形定义（圆角线性：SDF 圆头 + 略放大的圆角几何） ---------- */
const ICONS = {
  // 本周：日历
  week: [
    rrectS(3, 4, 18, 17, 4),
    seg(3, 9.5, 21, 9.5),
    seg(8, 2.5, 8, 6.5),
    seg(16, 2.5, 16, 6.5),
    seg(7.5, 14, 10.5, 14),
    seg(7.5, 17.5, 13.5, 17.5),
  ],
  // 今日：太阳
  today: [
    circleS(12, 12, 4.2),
    seg(12, 2.8, 12, 5.2),
    seg(12, 18.8, 12, 21.2),
    seg(2.8, 12, 5.2, 12),
    seg(18.8, 12, 21.2, 12),
    seg(5.5, 5.5, 7.2, 7.2),
    seg(16.8, 16.8, 18.5, 18.5),
    seg(18.5, 5.5, 16.8, 7.2),
    seg(7.2, 16.8, 5.5, 18.5),
  ],
  // 角色：人形
  roles: [circleS(12, 8, 4), ...flattenPath('M4.5 21c1-4 4-6 7.5-6s6.5 2 7.5 6')],
}

console.log('生成图标 →')
const JOBS = [
  // tabBar：81px stroke1.8，浅/深 × 常态/激活 四套
  ...['week', 'today', 'roles'].flatMap((n) => [
    [`${SRC}/static/tab/${n}.png`, ICONS[n], 81, 1.8, '#73777F'],
    [`${SRC}/static/tab/${n}-active.png`, ICONS[n], 81, 1.8, '#0061A4'],
    [`${SRC}/static/tab/${n}-dark.png`, ICONS[n], 81, 1.8, '#C3C7CF'],
    [`${SRC}/static/tab/${n}-active-dark.png`, ICONS[n], 81, 1.8, '#9ECAFF'],
  ]),
]

for (const [file, shapes, size, stroke, color] of JOBS) {
  writePng(file, render(shapes, size, stroke, color), size, size)
}
console.log(`完成，共 ${JOBS.length} 个文件`)
