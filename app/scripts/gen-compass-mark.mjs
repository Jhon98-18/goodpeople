/**
 * 周罗盘开场标：圆描边 → 芽生长 → 猫印弹出 → 标题淡入。
 * 用法：node scripts/gen-compass-mark.mjs
 * 依赖：%TEMP%/lottie-gen/node_modules/opentype.js （系统字体 Dengb.ttf）
 */
import { createRequire } from 'node:module'
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(join(tmpdir(), 'lottie-gen', 'package.json'))
const opentype = require('opentype.js')

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const jsonOut = join(root, 'src', 'static', 'lottie', 'compass-mark.json')
const svgOut = join(root, 'src', 'static', 'illustrations', 'compass-mark.svg')

const W = 480
const H = 480
const FR = 30
const OP = 101

const BG = [247 / 255, 244 / 255, 236 / 255, 1]
const SAGE = [138 / 255, 154 / 255, 123 / 255, 1]
const ACCENT = [216 / 255, 154 / 255, 132 / 255, 1]

const r2 = (n) => Math.round(n * 100) / 100

function anim(dim, keys) {
  return {
    a: 1,
    k: keys.map((key, idx) => {
      const frame = { t: key.t, s: key.v }
      if (idx < keys.length - 1) {
        const [ox, oy, ix, iy] = key.ease || [0.42, 0, 0.58, 1]
        frame.o = { x: Array(dim).fill(ox), y: Array(dim).fill(oy) }
        frame.i = { x: Array(dim).fill(ix), y: Array(dim).fill(iy) }
      }
      return frame
    }),
  }
}

function hold(k) {
  return { a: 0, k }
}

const tr = () => ({
  ty: 'tr',
  p: hold([0, 0]),
  a: hold([0, 0]),
  s: hold([100, 100]),
  r: hold(0),
  o: hold(100),
  sk: hold(0),
  sa: hold(0),
  nm: 'Transform',
})

function fill(color) {
  return { ty: 'fl', c: hold(color), o: hold(100), r: 1, nm: 'Fill' }
}

function stroke(color, width) {
  return {
    ty: 'st',
    c: hold(color),
    o: hold(100),
    w: hold(width),
    lc: 2,
    lj: 2,
    ml: 4,
    nm: 'Stroke',
  }
}

function layer(name, pos, shapes, ks = {}) {
  return {
    ddd: 0,
    ind: 0,
    ty: 4,
    nm: name,
    sr: 1,
    ks: {
      o: ks.o || hold(100),
      r: ks.r || hold(0),
      p: hold([pos[0], pos[1], 0]),
      a: hold([0, 0, 0]),
      s: ks.s || hold([100, 100, 100]),
    },
    ao: 0,
    shapes,
    ip: 0,
    op: OP,
    st: 0,
    bm: 0,
  }
}

function group(name, items) {
  return { ty: 'gr', nm: name, it: [...items, tr()] }
}

function shapeFromContours(contours) {
  return contours.map((contour) => ({
    ty: 'sh',
    ks: { a: 0, k: contour },
    nm: 'Path',
  }))
}

function parsePath(d) {
  const tokens = d.match(/[MLCQZ]|-?\d*\.?\d+(?:e[-+]?\d+)?/gi) || []
  const contours = []
  let v = []
  let i = []
  let o = []
  let cx = 0
  let cy = 0
  let sx = 0
  let sy = 0
  let n = 0
  const num = () => Number(tokens[n++])
  const open = () => {
    v = [[r2(cx), r2(cy)]]
    i = [[0, 0]]
    o = [[0, 0]]
  }
  const close = () => {
    if (!v.length) return
    const last = v[v.length - 1]
    if (Math.abs(last[0] - sx) < 0.05 && Math.abs(last[1] - sy) < 0.05 && v.length > 1) {
      const incoming = i[i.length - 1]
      v.pop()
      i.pop()
      o.pop()
      i[0] = incoming
    }
    contours.push({
      c: true,
      v: v.map(([x, y]) => [r2(x), r2(y)]),
      i: i.map(([x, y]) => [r2(x), r2(y)]),
      o: o.map(([x, y]) => [r2(x), r2(y)]),
    })
    v = []
    i = []
    o = []
  }
  while (n < tokens.length) {
    const cmd = tokens[n++]
    if (cmd === 'M') {
      if (v.length) close()
      cx = num()
      cy = num()
      sx = cx
      sy = cy
      open()
    } else if (cmd === 'L') {
      cx = num()
      cy = num()
      v.push([cx, cy])
      i.push([0, 0])
      o.push([0, 0])
    } else if (cmd === 'C') {
      const x1 = num()
      const y1 = num()
      const x2 = num()
      const y2 = num()
      const x = num()
      const y = num()
      const prev = v.length - 1
      o[prev] = [x1 - v[prev][0], y1 - v[prev][1]]
      v.push([x, y])
      i.push([x2 - x, y2 - y])
      o.push([0, 0])
      cx = x
      cy = y
    } else if (cmd === 'Q') {
      const qx = num()
      const qy = num()
      const x = num()
      const y = num()
      const x1 = cx + (2 / 3) * (qx - cx)
      const y1 = cy + (2 / 3) * (qy - cy)
      const x2 = x + (2 / 3) * (qx - x)
      const y2 = y + (2 / 3) * (qy - y)
      const prev = v.length - 1
      o[prev] = [x1 - v[prev][0], y1 - v[prev][1]]
      v.push([x, y])
      i.push([x2 - x, y2 - y])
      o.push([0, 0])
      cx = x
      cy = y
    } else if (cmd === 'Z') {
      close()
      cx = sx
      cy = sy
    } else {
      throw new Error(`bad path token ${cmd}`)
    }
  }
  if (v.length) close()
  return contours
}

function commandsToContours(commands) {
  const contours = []
  let v = []
  let i = []
  let o = []
  let cx = 0
  let cy = 0
  let sx = 0
  let sy = 0
  const close = () => {
    if (!v.length) return
    const last = v[v.length - 1]
    if (Math.abs(last[0] - sx) < 0.05 && Math.abs(last[1] - sy) < 0.05 && v.length > 1) {
      const incoming = i[i.length - 1]
      v.pop()
      i.pop()
      o.pop()
      i[0] = incoming
    }
    contours.push({
      c: true,
      v: v.map(([x, y]) => [r2(x), r2(y)]),
      i: i.map(([x, y]) => [r2(x), r2(y)]),
      o: o.map(([x, y]) => [r2(x), r2(y)]),
    })
    v = []
    i = []
    o = []
  }
  for (const cmd of commands) {
    if (cmd.type === 'M') {
      if (v.length) close()
      cx = cmd.x
      cy = cmd.y
      sx = cx
      sy = cy
      v = [[cx, cy]]
      i = [[0, 0]]
      o = [[0, 0]]
    } else if (cmd.type === 'L') {
      cx = cmd.x
      cy = cmd.y
      v.push([cx, cy])
      i.push([0, 0])
      o.push([0, 0])
    } else if (cmd.type === 'C') {
      const prev = v.length - 1
      o[prev] = [cmd.x1 - v[prev][0], cmd.y1 - v[prev][1]]
      v.push([cmd.x, cmd.y])
      i.push([cmd.x2 - cmd.x, cmd.y2 - cmd.y])
      o.push([0, 0])
      cx = cmd.x
      cy = cmd.y
    } else if (cmd.type === 'Q') {
      const x1 = cx + (2 / 3) * (cmd.x1 - cx)
      const y1 = cy + (2 / 3) * (cmd.y1 - cy)
      const x2 = cmd.x + (2 / 3) * (cmd.x1 - cmd.x)
      const y2 = cmd.y + (2 / 3) * (cmd.y1 - cmd.y)
      const prev = v.length - 1
      o[prev] = [x1 - v[prev][0], y1 - v[prev][1]]
      v.push([cmd.x, cmd.y])
      i.push([x2 - cmd.x, y2 - cmd.y])
      o.push([0, 0])
      cx = cmd.x
      cy = cmd.y
    } else if (cmd.type === 'Z') {
      close()
      cx = sx
      cy = sy
    }
  }
  if (v.length) close()
  return contours
}

const STEM = 'M -5 2 C -5.2 -26 -4.6 -68 -3.4 -82 C -1.2 -94 1.2 -94 3.4 -82 C 4.6 -68 5.2 -26 5 2 Z'
const LEAF_L = 'M -3 -46 C -20 -54 -52 -38 -48 -18 C -46 -4 -24 -2 -12 -16 C -7 -26 -4 -36 -3 -46 Z'
const LEAF_R = 'M 4 -62 C 22 -74 54 -54 48 -30 C 44 -12 22 -10 12 -26 C 8 -40 5 -52 4 -62 Z'

const EAR_L = 'M -28 -16 L -44 -58 L -2 -26 Z'
const EAR_R = 'M 28 -16 L 44 -58 L 2 -26 Z'
const TAIL = 'M 40 34 C 96 24 104 -4 76 -18 C 112 6 98 58 36 50 Z'

function ellipse(cx, cy, w, h) {
  return { ty: 'el', d: 1, p: hold([cx, cy]), s: hold([w, h]), nm: 'Ellipse' }
}

function circleBezier(radius) {
  const k = r2(radius * 0.5522847498)
  const r = r2(radius)
  return {
    ty: 'sh',
    ks: {
      a: 0,
      k: {
        c: true,
        v: [[r, 0], [0, r], [-r, 0], [0, -r]],
        i: [[0, -k], [k, 0], [0, k], [-k, 0]],
        o: [[0, k], [-k, 0], [0, -k], [k, 0]],
      },
    },
    nm: 'Circle',
  }
}

const font = opentype.parse(readFileSync('C:/Windows/Fonts/Dengb.ttf'))
const fontSize = 46
const tracking = 10
const baseline = 418
let pen = 0
const titleCommands = []
for (const ch of '周罗盘') {
  const glyph = font.charToGlyph(ch)
  if (!glyph.unicode) throw new Error(`missing glyph ${ch}`)
  titleCommands.push(...glyph.getPath(pen, baseline, fontSize).commands)
  pen += (glyph.advanceWidth * fontSize) / font.unitsPerEm + tracking
}
pen -= tracking
const titleShift = (W - pen) / 2
for (const cmd of titleCommands) {
  for (const key of ['x', 'x1', 'x2']) if (key in cmd) cmd[key] += titleShift
}
const titleContours = commandsToContours(titleCommands)

const easeOut = [0.16, 0.84, 0.32, 1]
const easeInOut = [0.45, 0.05, 0.55, 0.95]
const pop = [0.2, 0.9, 0.3, 1]
const settle = [0.33, 0, 0.2, 1]
const fade = [0.4, 0, 0.2, 1]

const bg = layer('bg', [W / 2, H / 2], [
  group('bg', [
    { ty: 'rc', p: hold([0, 0]), s: hold([W, H]), r: hold(0), nm: 'Rect' },
    fill(BG),
  ]),
])

const circle = layer('circle', [240, 200], [
  group('ring', [
    circleBezier(132),
    stroke(SAGE, 8),
    {
      ty: 'tm',
      s: hold(0),
      e: anim(1, [
        { t: 0, v: [0], ease: easeInOut },
        { t: 40, v: [100] },
      ]),
      o: hold(-25),
      m: 1,
      nm: 'Trim',
    },
  ]),
])

const sprout = layer(
  'sprout',
  [240, 312],
  [
    group('sprout', [
      ...shapeFromContours(parsePath(STEM)),
      ...shapeFromContours(parsePath(LEAF_L)),
      ...shapeFromContours(parsePath(LEAF_R)),
      fill(SAGE),
    ]),
  ],
  {
    s: anim(3, [
      { t: 30, v: [62, 0, 100], ease: easeInOut },
      { t: 70, v: [62, 62, 100] },
    ]),
  },
)

const cat = layer(
  'cat',
  [214, 158],
  [
    group('cat', [
      ellipse(0, 40, 148, 56),
      ellipse(0, -2, 84, 68),
      ...shapeFromContours(parsePath(EAR_L)),
      ...shapeFromContours(parsePath(EAR_R)),
      ...shapeFromContours(parsePath(TAIL)),
      fill(ACCENT),
    ]),
  ],
  {
    o: anim(1, [
      { t: 60, v: [0], ease: fade },
      { t: 68, v: [100] },
    ]),
    s: anim(3, [
      { t: 60, v: [0, 0, 100], ease: pop },
      { t: 74, v: [116, 116, 100], ease: settle },
      { t: 85, v: [100, 100, 100] },
    ]),
    r: anim(1, [
      { t: 60, v: [-10], ease: pop },
      { t: 74, v: [2], ease: settle },
      { t: 85, v: [0] },
    ]),
  },
)

const title = layer('title', [0, 0], [
  group('title', [...shapeFromContours(titleContours), fill(SAGE)]),
], {
  o: anim(1, [
    { t: 75, v: [0], ease: fade },
    { t: 100, v: [100] },
  ]),
})

const lottie = {
  v: '5.7.4',
  fr: FR,
  ip: 0,
  op: OP,
  w: W,
  h: H,
  nm: '周罗盘',
  ddd: 0,
  assets: [],
  layers: [title, cat, sprout, circle, bg].map((item, index) => ({ ...item, ind: index + 1 })),
  markers: [
    { cm: 'circle 0-40', tm: 0, dr: 40 },
    { cm: 'sprout 30-70', tm: 30, dr: 40 },
    { cm: 'cat 60-85', tm: 60, dr: 25 },
    { cm: 'title 75-100', tm: 75, dr: 25 },
  ],
  meta: { g: 'weekly-compass', loop: false },
}

writeFileSync(jsonOut, JSON.stringify(lottie))

function contoursToSvg(contours) {
  return contours
    .map((c) => {
      const last = c.v.length - 1
      let d = `M ${c.v[0][0]} ${c.v[0][1]}`
      for (let n = 1; n <= last; n++) {
        const prev = c.v[n - 1]
        const o = c.o[n - 1]
        const inn = c.i[n]
        const v = c.v[n]
        d += ` C ${r2(prev[0] + o[0])} ${r2(prev[1] + o[1])} ${r2(v[0] + inn[0])} ${r2(v[1] + inn[1])} ${v[0]} ${v[1]}`
      }
      const prev = c.v[last]
      const o = c.o[last]
      const inn = c.i[0]
      const v = c.v[0]
      d += ` C ${r2(prev[0] + o[0])} ${r2(prev[1] + o[1])} ${r2(v[0] + inn[0])} ${r2(v[1] + inn[1])} ${v[0]} ${v[1]} Z`
      return d
    })
    .join(' ')
}

const titlePath = contoursToSvg(titleContours)
const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="480" height="480" viewBox="0 0 480 480">
  <rect width="480" height="480" fill="#F7F4EC"/>
  <g fill="none" stroke="#8A9A7B" stroke-width="8" stroke-linecap="round">
    <circle cx="240" cy="200" r="132"/>
  </g>
  <g fill="#8A9A7B" transform="translate(240 312) scale(0.62)">
    <path d="${STEM}"/>
    <path d="${LEAF_L}"/>
    <path d="${LEAF_R}"/>
  </g>
  <g fill="#D89A84" transform="translate(214 158)">
    <ellipse cx="0" cy="40" rx="74" ry="28"/>
    <ellipse cx="0" cy="-2" rx="42" ry="34"/>
    <path d="${EAR_L}"/>
    <path d="${EAR_R}"/>
    <path d="${TAIL}"/>
  </g>
  <path fill="#8A9A7B" d="${titlePath}"/>
</svg>
`
writeFileSync(svgOut, svg)

const previewDir = join(tmpdir(), 'compass-mark-preview')
mkdirSync(previewDir, { recursive: true })
copyFileSync(
  join(root, 'node_modules', 'lottie-web', 'build', 'player', 'lottie.min.js'),
  join(previewDir, 'lottie.min.js'),
)
writeFileSync(join(previewDir, 'mark.json'), JSON.stringify(lottie))
writeFileSync(
  join(previewDir, 'index.html'),
  `<!doctype html>
<html>
<head>
  <meta charset="utf-8"/>
  <title>周罗盘</title>
  <style>
    html,body{margin:0;height:100%;background:#F7F4EC}
    body{display:flex;align-items:center;justify-content:center}
    #box{width:480px;height:480px}
  </style>
</head>
<body>
  <div id="box"></div>
  <script src="./lottie.min.js"></script>
  <script>
    fetch('./mark.json').then(r => r.json()).then(animationData => {
      window.anim = lottie.loadAnimation({
        container: document.getElementById('box'),
        renderer: 'svg',
        loop: false,
        autoplay: false,
        animationData
      })
    })
  </script>
</body>
</html>`,
)

console.log(jsonOut)
console.log('title contours', titleContours.length, 'width', r2(pen))
console.log(previewDir)
