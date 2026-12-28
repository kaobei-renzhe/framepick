// 用法：npm run check:icon（加 -- --board 额外把人工检视对比板写到 .cache/icon-check/）
// 图标回归守卫：容器与配置、全档匣壁/井结构一致、红卡与白下巴、跨档几何稳定、单色三阶灰。
import sharp from 'sharp'
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { ICO_SIZES, ICNS_CHUNKS } from './pack-icons.mjs'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const BUILD = path.join(ROOT, 'build')
const BOARD = process.argv.includes('--board')

const INK = '#14161B'
const COLORS = [
  [0x5b, 0x9f, 0xe8], // 蓝
  [0xf5, 0xc3, 0x44], // 黄
  [0xf2, 0x60, 0x4a], // 红
]
const COLOR_NAMES = ['蓝', '黄', '红']
// 单色版三阶灰：蓝 / 黄 / 红各占一阶
const MONO = ['#5F6878', '#9AA0AA', '#D6DCE4']
const WIN_SIZES = [16, 24, 32, 48, 64, 128, 256, 512]
const MAC_SIZES = [16, 32, 64, 128, 256, 512, 1024]
// 红卡最大连通区最小边长：16px ≥5、24px ≥7、32px ≥9
const RED_BBOX_MIN = { 16: 5, 24: 7, 32: 9 }

// ─── 基础工具 ────────────────────────────────────────────────────────────────

async function loadRaw(input) {
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  return { data, width: info.width, height: info.height }
}

async function pixelHash(input) {
  const { data } = await loadRaw(input)
  return createHash('sha256').update(data).digest('hex')
}

/** RGB 距离 ≤90 归到最近的原色；alpha < 128 视为透明 */
function classify(r, g, b) {
  let best = -1
  let bestDist = 90
  for (let i = 0; i < COLORS.length; i++) {
    const d = Math.hypot(r - COLORS[i][0], g - COLORS[i][1], b - COLORS[i][2])
    if (d < bestDist) {
      bestDist = d
      best = i
    }
  }
  return best
}

function colorMasks({ data, width, height }) {
  const masks = COLORS.map(() => new Uint8Array(width * height))
  for (let i = 0; i < width * height; i++) {
    const o = i * 4
    if (data[o + 3] < 128) continue
    const k = classify(data[o], data[o + 1], data[o + 2])
    if (k >= 0) masks[k][i] = 1
  }
  return masks
}

/** 统计接近指定 RGB 的不透明像素数（用于匣壁 / 井结构守卫） */
function nearCount({ data, width, height }, target, tol, minAlpha = 200) {
  let n = 0
  for (let i = 0; i < width * height; i++) {
    const o = i * 4
    if (data[o + 3] < minAlpha) continue
    if (Math.hypot(data[o] - target[0], data[o + 1] - target[1], data[o + 2] - target[2]) <= tol) n++
  }
  return n
}

/** 面积、最大 4-连通分量、最长行连续 run、归一化重心 */
function analyzeMask(mask, size) {
  let area = 0
  let maxRun = 0
  let sx = 0
  let sy = 0
  const seen = new Uint8Array(size * size)
  let ccMax = 0
  let largest = null

  for (let y = 0; y < size; y++) {
    let run = 0
    for (let x = 0; x < size; x++) {
      const i = y * size + x
      if (!mask[i]) {
        run = 0
        continue
      }
      area++
      run++
      if (run > maxRun) maxRun = run
      sx += x
      sy += y
    }
  }

  for (let i = 0; i < size * size; i++) {
    if (!mask[i] || seen[i]) continue
    let n = 0
    let minX = size
    let maxX = -1
    let minY = size
    let maxY = -1
    const stack = [i]
    seen[i] = 1
    while (stack.length) {
      const p = stack.pop()
      n++
      const x = p % size
      const y = Math.floor(p / size)
      if (x < minX) minX = x
      if (x > maxX) maxX = x
      if (y < minY) minY = y
      if (y > maxY) maxY = y
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx
        const ny = y + dy
        if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue
        const q = ny * size + nx
        if (mask[q] && !seen[q]) {
          seen[q] = 1
          stack.push(q)
        }
      }
    }
    if (n > ccMax) ccMax = n
    if (!largest || n > largest.n) largest = { n, minX, maxX, minY, maxY }
  }

  return {
    area,
    ccMax,
    maxRun,
    largest,
    centroid: area ? { x: sx / area / size, y: sy / area / size } : null,
  }
}

const statsCache = new Map()
async function tierStats(kind, size) {
  const key = `${kind}-${size}`
  if (!statsCache.has(key)) {
    const dir = kind === 'win' ? 'icons' : 'icons-mac'
    const pending = (async () => {
      const img = await loadRaw(path.join(BUILD, dir, `${size}.png`))
      if (img.width !== size || img.height !== size) {
        throw new Error(`${dir}/${size}.png 实际尺寸 ${img.width}x${img.height}`)
      }
      return colorMasks(img).map((mask) => analyzeMask(mask, size))
    })()
    statsCache.set(key, pending)
  }
  return statsCache.get(key)
}

// ─── 容器解析 ────────────────────────────────────────────────────────────────

function parseIco(buf) {
  if (buf.length < 6 || buf.readUInt16LE(0) !== 0 || buf.readUInt16LE(2) !== 1) {
    throw new Error('ICO 文件头非法（应为 reserved=0 / type=1）')
  }
  const count = buf.readUInt16LE(4)
  if (buf.length < 6 + count * 16) throw new Error('ICO 目录项被截断')
  const frames = []
  for (let i = 0; i < count; i++) {
    const at = 6 + i * 16
    const width = buf[at] || 256
    const height = buf[at + 1] || 256
    const bitCount = buf.readUInt16LE(at + 6)
    const bytes = buf.readUInt32LE(at + 8)
    const offset = buf.readUInt32LE(at + 12)
    if (offset + bytes > buf.length) throw new Error(`ICO 第 ${i + 1} 帧数据越界`)
    frames.push({ width, height, bitCount, data: buf.subarray(offset, offset + bytes) })
  }
  return frames
}

function parseIcns(buf) {
  if (buf.length < 8 || buf.toString('ascii', 0, 4) !== 'icns') throw new Error('ICNS 缺 icns 文件头')
  const total = buf.readUInt32BE(4)
  if (total !== buf.length) throw new Error(`ICNS 长度头 ${total} 与文件实际长度 ${buf.length} 不一致`)
  const chunks = []
  let at = 8
  while (at < total) {
    if (at + 8 > total) throw new Error('ICNS chunk 头被截断')
    const ostype = buf.toString('ascii', at, at + 4)
    const len = buf.readUInt32BE(at + 4)
    if (len < 8 || at + len > total) throw new Error(`ICNS chunk ${ostype} 长度非法：${len}`)
    chunks.push({ ostype, data: buf.subarray(at + 8, at + len) })
    at += len
  }
  return chunks
}

/** 容器里的帧必须是 8bit RGBA PNG */
function assertRgbaPng(buf, label) {
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
  if (buf.length < 26 || signature.some((byte, i) => buf[i] !== byte)) {
    throw new Error(`${label} 不是 PNG 帧`)
  }
  // PNG 签名 8B + IHDR 长度 4B + 类型 4B + 宽高各 4B → 位深在 24、颜色类型在 25
  if (buf[24] !== 8 || buf[25] !== 6) {
    throw new Error(`${label} 不是 8bit RGBA PNG（位深 ${buf[24]}，颜色类型 ${buf[25]}）`)
  }
}

// ─── 单色对比度 ──────────────────────────────────────────────────────────────

function relativeLuminance(hex) {
  const value = parseInt(hex.slice(1), 16)
  const channel = (v) => {
    const c = v / 255
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  }
  return (
    0.2126 * channel((value >> 16) & 255) +
    0.7152 * channel((value >> 8) & 255) +
    0.0722 * channel(value & 255)
  )
}

function contrastRatio(a, b) {
  const la = relativeLuminance(a)
  const lb = relativeLuminance(b)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

// ─── 六组判定 ────────────────────────────────────────────────────────────────

const results = []
async function runCheck(title, fn) {
  try {
    results.push({ title, errors: await fn() })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    results.push({ title, errors: [`检查执行失败：${message}`] })
  }
}

await runCheck('① 容器与配置（ICO / ICNS 帧清单、像素哈希、package.json）', async () => {
  const errors = []
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'))
  if (pkg.build?.win?.icon !== 'build/icon.ico') {
    errors.push(`package.json build.win.icon 应指向 build/icon.ico，实际 ${pkg.build?.win?.icon}`)
  }
  if (pkg.build?.mac?.icon !== 'build/icon.icns') {
    errors.push(`package.json build.mac.icon 应指向 build/icon.icns，实际 ${pkg.build?.mac?.icon}`)
  }
  if (!fs.existsSync(path.join(BUILD, 'icon.png'))) {
    errors.push('build/icon.png 不存在（被主进程与 build.files 引用，必须保留）')
  }

  const icoFile = path.join(BUILD, 'icon.ico')
  if (!fs.existsSync(icoFile)) {
    errors.push('build/icon.ico 不存在，先跑 npm run gen:icons')
  } else {
    try {
      const frames = parseIco(fs.readFileSync(icoFile))
      const sizes = frames.map((f) => f.width)
      if (sizes.join(',') !== ICO_SIZES.join(',')) {
        errors.push(`ICO 帧清单应为 ${ICO_SIZES.join('/')}，实际 ${sizes.join('/')}`)
      }
      const maxSize = frames.reduce((max, f) => Math.max(max, f.width, f.height), 0)
      if (maxSize !== 256) errors.push(`ICO 最大帧应为 256，实际 ${maxSize}`)
      for (const frame of frames) {
        const label = `ICO ${frame.width}px 帧`
        if (frame.width !== frame.height) errors.push(`${label} 宽高不一致`)
        if (frame.bitCount !== 32) errors.push(`${label} bitCount 应为 32，实际 ${frame.bitCount}`)
        assertRgbaPng(frame.data, label)
        const source = path.join(BUILD, 'icons', `${frame.width}.png`)
        if ((await pixelHash(frame.data)) !== (await pixelHash(source))) {
          errors.push(`${label} 的 RGBA 像素与 build/icons/${frame.width}.png 不一致`)
        }
      }
    } catch (error) {
      errors.push(`ICO 解析失败：${error instanceof Error ? error.message : String(error)}`)
    }
  }

  const icnsFile = path.join(BUILD, 'icon.icns')
  if (!fs.existsSync(icnsFile)) {
    errors.push('build/icon.icns 不存在，先跑 npm run gen:icons')
  } else {
    try {
      const chunks = parseIcns(fs.readFileSync(icnsFile))
      const actual = chunks.map((c) => `${c.ostype}=${ICNS_CHUNKS.find(([t]) => t === c.ostype)?.[1] ?? '?'}`)
      const expected = ICNS_CHUNKS.map(([ostype, size]) => `${ostype}=${size}`)
      if (actual.join(',') !== expected.join(',')) {
        errors.push(`ICNS chunk 清单应为 ${expected.join(',')}，实际 ${actual.join(',')}`)
      }
      for (const chunk of chunks) {
        const entry = ICNS_CHUNKS.find(([ostype]) => ostype === chunk.ostype)
        if (!entry) continue
        const size = entry[1]
        const label = `ICNS ${chunk.ostype}(${size}px)`
        assertRgbaPng(chunk.data, label)
        const source = path.join(BUILD, 'icons-mac', `${size}.png`)
        if ((await pixelHash(chunk.data)) !== (await pixelHash(source))) {
          errors.push(`${label} 的 RGBA 像素与 build/icons-mac/${size}.png 不一致`)
        }
      }
    } catch (error) {
      errors.push(`ICNS 解析失败：${error instanceof Error ? error.message : String(error)}`)
    }
  }

  return errors
})

await runCheck('② 结构一致性：全档保留 INK 外壳 + PAPER 匣壁 + WELL 井', async () => {
  // 2026-12-28 回退：小尺寸去匣/去井方案因跨档体验割裂撤回，
  // 守卫改为拦截「小档突然抽掉匣壁/井导致风格断层」的回归。
  const errors = []
  const PAPER_MID = [0xe8, 0xee, 0xf4]
  const WELL_RGB = [0x2a, 0x2e, 0x36]
  for (const [kind, sizes] of [['win', WIN_SIZES], ['mac', MAC_SIZES]]) {
    const dir = kind === 'win' ? 'icons' : 'icons-mac'
    for (const size of sizes) {
      const img = await loadRaw(path.join(BUILD, dir, `${size}.png`))
      const total = size * size
      const paper = nearCount(img, PAPER_MID, 28)
      const well = nearCount(img, WELL_RGB, 14)
      if (paper < Math.max(3, total * 0.01)) {
        errors.push(`${kind} ${size}px 匣壁冷白像素仅 ${paper}，疑似小档去框`)
      }
      if (well < total * 0.08) {
        errors.push(`${kind} ${size}px 深灰匣井像素仅 ${well}（${(100 * well / total).toFixed(1)}%），疑似小档去井`)
      }
    }
  }
  // 完整档（≥64）三色必须齐全，防照片被抽掉
  for (const size of [64, 128, 256, 512]) {
    const stats = await tierStats('win', size)
    stats.forEach((st, i) => {
      if (st.maxRun < 3) errors.push(`win ${size}px ${COLOR_NAMES[i]}最长连续 run ${st.maxRun}px < 3px`)
    })
  }
  return errors
})

await runCheck('③ 红卡 bbox 与拍立得白下巴', async () => {
  const errors = []
  for (const [sizeText, minSide] of Object.entries(RED_BBOX_MIN)) {
    const size = Number(sizeText)
    const img = await loadRaw(path.join(BUILD, 'icons', `${size}.png`))
    const stats = await tierStats('win', size)
    const red = stats[2].largest
    if (!red) {
      errors.push(`${size}px 找不到红色连通区`)
      continue
    }
    const width = red.maxX - red.minX + 1
    const height = red.maxY - red.minY + 1
    if (width < minSide || height < minSide) {
      errors.push(`${size}px 红卡最大连通区 bbox ${width}x${height} < ${minSide}x${minSide}`)
    }
    // 下方 1–3px 行内至少有一段连续近白像素（#F7FAFC 抗锯齿后仍应是明显亮色）
    let chinRun = 0
    for (let y = red.maxY + 1; y <= Math.min(size - 1, red.maxY + 3) && chinRun === 0; y++) {
      let run = 0
      for (let x = red.minX; x <= red.maxX; x++) {
        const o = (y * size + x) * 4
        const nearWhite =
          img.data[o + 3] >= 200 &&
          img.data[o] >= 225 &&
          img.data[o + 1] >= 225 &&
          img.data[o + 2] >= 225 &&
          Math.abs(img.data[o] - img.data[o + 2]) <= 25
        run = nearWhite ? run + 1 : 0
        if (run > chinRun) chinRun = run
      }
    }
    if (chinRun < 1) errors.push(`${size}px 红卡下方 1–3px 行内缺少 ≥1px 连续近白下巴`)
  }
  return errors
})

await runCheck('④ 跨档几何：归一化重心与遮挡顺序', async () => {
  const errors = []
  const base = await tierStats('win', 512)
  const macBase = await tierStats('mac', 512)

  const checkOrder = (label, stats) => {
    const [blue, yellow, red] = stats.map((st) => st.centroid)
    if (!blue || !yellow || !red) {
      errors.push(`${label} 三色不全，无法判断遮挡顺序`)
      return
    }
    if (!(blue.x < red.x && red.x < yellow.x)) {
      errors.push(
        `${label} 遮挡顺序异常：蓝 ${blue.x.toFixed(3)} / 红 ${red.x.toFixed(3)} / 黄 ${yellow.x.toFixed(3)}`
      )
    }
  }
  const compareCentroid = (label, stats, reference) => {
    stats.forEach((st, i) => {
      const ref = reference[i].centroid
      if (!st.centroid || !ref) {
        errors.push(`${label} ${COLOR_NAMES[i]}色缺失，无法比较重心`)
        return
      }
      const dx = st.centroid.x - ref.x
      const dy = st.centroid.y - ref.y
      if (Math.abs(dx) > 0.05 || Math.abs(dy) > 0.05) {
        errors.push(
          `${label} ${COLOR_NAMES[i]}色重心偏移 Δ(${dx.toFixed(3)}, ${dy.toFixed(3)}) 超出 0.05`
        )
      }
    })
  }

  // 原三档资产：仅三卡完整档与同平台 512 基准比（win ≥64、mac ≥128，因 mac 有额外内缩）
  for (const size of [64, 128, 256]) {
    const stats = await tierStats('win', size)
    checkOrder(`win ${size}px`, stats)
    compareCentroid(`win ${size}px`, stats, base)
  }
  for (const size of [128, 256, 512, 1024]) {
    const stats = await tierStats('mac', size)
    checkOrder(`mac ${size}px`, stats)
    compareCentroid(`mac ${size}px`, stats, macBase)
  }

  // 小档按原设计逐档省略翼卡，不要求三色齐全；但主体红卡重心须与同平台 512 基准稳定
  for (const [kind, sizes, refStats] of [
    ['win', [16, 24, 32, 48], base],
    ['mac', [16, 32, 64], macBase],
  ]) {
    const redRef = refStats[2].centroid
    for (const size of sizes) {
      const red = (await tierStats(kind, size))[2].centroid
      if (!red || !redRef) {
        errors.push(`${kind} ${size}px 红卡缺失，无法比较重心`)
        continue
      }
      const dx = red.x - redRef.x
      const dy = red.y - redRef.y
      if (Math.abs(dx) > 0.08 || Math.abs(dy) > 0.08) {
        errors.push(`${kind} ${size}px 红卡重心偏移 Δ(${dx.toFixed(3)}, ${dy.toFixed(3)}) 超出 0.08`)
      }
    }
  }

  return errors
})

await runCheck('⑤ 单色版：三阶灰、无统一替色、对比度 ≥3.22:1', async () => {
  const errors = []
  const svgPath = path.join(BUILD, 'icon-mono.svg')
  if (!fs.existsSync(svgPath)) {
    errors.push('build/icon-mono.svg 不存在')
  } else {
    const svg = fs.readFileSync(svgPath, 'utf8')
    const counts = MONO.map((hex) => ({
      hex,
      count: (svg.match(new RegExp(hex, 'gi')) || []).length,
    }))
    for (const { hex, count } of counts) {
      if (count < 1) errors.push(`icon-mono.svg 缺少三阶灰 ${hex}`)
    }
    const grayMid = counts.find((c) => c.hex === '#9AA0AA')
    if (grayMid && grayMid.count > 1) {
      errors.push(`icon-mono.svg 出现 ${grayMid.count} 次 #9AA0AA，疑似仍是单一替色`)
    }
    for (const color of ['#5B9FE8', '#F5C344', '#F2604A']) {
      if (svg.toLowerCase().includes(color.toLowerCase())) {
        errors.push(`icon-mono.svg 残留原色 ${color}`)
      }
    }
    for (const hex of MONO) {
      const ratio = contrastRatio(hex, INK)
      if (ratio < 3.22) errors.push(`${hex} 对 INK 对比度 ${ratio.toFixed(2)}:1 < 3.22:1`)
    }
  }

  const pngPath = path.join(BUILD, 'icon-mono.png')
  if (!fs.existsSync(pngPath)) {
    errors.push('build/icon-mono.png 不存在')
  } else {
    const img = await loadRaw(pngPath)
    const nearCounts = MONO.map((hex) => {
      const value = parseInt(hex.slice(1), 16)
      const target = [(value >> 16) & 255, (value >> 8) & 255, value & 255]
      let n = 0
      for (let i = 0; i < img.width * img.height; i++) {
        const o = i * 4
        if (img.data[o + 3] < 250) continue
        const d = Math.hypot(
          img.data[o] - target[0],
          img.data[o + 1] - target[1],
          img.data[o + 2] - target[2]
        )
        if (d <= 12) n++
      }
      return n
    })
    MONO.forEach((hex, i) => {
      if (nearCounts[i] < 100) {
        errors.push(`icon-mono.png 中 ${hex} 像素仅 ${nearCounts[i]} 个，疑似丢了该阶灰或仍是 greyscale()`)
      }
    })
  }
  return errors
})

// ─── 报告与对比板 ────────────────────────────────────────────────────────────

let bad = 0
for (const { title, errors } of results) {
  if (errors.length) {
    bad += errors.length
    console.log(`✗ ${title}`)
    for (const error of errors) console.log(`  - ${error}`)
  } else {
    console.log(`✓ ${title}`)
  }
}

try {
  console.log('\nWindows 各档三色最长连续 run（蓝 / 黄 / 红）：')
  for (const size of WIN_SIZES) {
    const stats = await tierStats('win', size)
    console.log(`  ${String(size).padStart(3)}px  ${stats.map((st) => String(st.maxRun).padStart(3)).join(' / ')}`)
  }
} catch {
  /* 单档缺失已在判定里报错，这里不重复 */
}

/** --board：输出人工检视用的对比板（色盲模拟只供肉眼检查，不参与硬判定） */
async function writeBoard() {
  const dir = path.join(ROOT, '.cache', 'icon-check')
  fs.mkdirSync(dir, { recursive: true })
  const sizes = [16, 24, 32, 48, 64, 512]
  const gap = 24
  const pad = 24
  const width = pad * 2 + sizes.reduce((sum, s) => sum + s, 0) + gap * (sizes.length - 1)
  const height = 512 + pad * 2

  const layers = []
  let left = pad
  for (const size of sizes) {
    layers.push({
      input: path.join(BUILD, 'icons', `${size}.png`),
      left,
      top: pad + Math.round((512 - size) / 2),
    })
    left += size + gap
  }
  const boardPath = path.join(dir, 'board.png')
  await sharp({ create: { width, height, channels: 4, background: { r: 107, g: 114, b: 128, alpha: 1 } } })
    .composite(layers)
    .png()
    .toFile(boardPath)

  // 纯黑剪影：保留 alpha，把 RGB 压成纯黑，铺白底
  const silhouetteLayers = []
  left = pad
  for (const size of sizes) {
    const img = await loadRaw(path.join(BUILD, 'icons', `${size}.png`))
    const black = Buffer.alloc(img.width * img.height * 4)
    for (let i = 0; i < img.width * img.height; i++) {
      black[i * 4 + 3] = img.data[i * 4 + 3]
    }
    const buffer = await sharp(black, { raw: { width: size, height: size, channels: 4 } })
      .png()
      .toBuffer()
    silhouetteLayers.push({ input: buffer, left, top: pad + Math.round((512 - size) / 2) })
    left += size + gap
  }
  await sharp({ create: { width, height, channels: 4, background: { r: 255, g: 255, b: 255, alpha: 1 } } })
    .composite(silhouetteLayers)
    .png()
    .toFile(path.join(dir, 'silhouette.png'))

  await sharp(boardPath).greyscale().png().toFile(path.join(dir, 'grayscale.png'))

  // 红绿色盲（deuteranopia）模拟：线性 RGB 上乘 Machado 矩阵
  const { data, info } = await sharp(boardPath).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const simulated = Buffer.from(data)
  const matrix = [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ]
  for (let i = 0; i < info.width * info.height; i++) {
    const o = i * 4
    const linear = [0, 1, 2].map((k) => {
      const c = data[o + k] / 255
      return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
    })
    for (let k = 0; k < 3; k++) {
      const v = matrix[k][0] * linear[0] + matrix[k][1] * linear[1] + matrix[k][2] * linear[2]
      const clamped = Math.min(1, Math.max(0, v))
      const srgb = clamped <= 0.0031308 ? clamped * 12.92 : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055
      simulated[o + k] = Math.round(srgb * 255)
    }
  }
  await sharp(simulated, { raw: { width: info.width, height: info.height, channels: 4 } })
    .png()
    .toFile(path.join(dir, 'deuteranopia.png'))

  console.log('\n对比板已写入 .cache/icon-check/：board.png / silhouette.png / grayscale.png / deuteranopia.png')
}

if (BOARD) await writeBoard()

console.log(bad ? `\n图标守卫 ${bad} 处不达标` : '\n图标守卫全部通过 ✓')
process.exitCode = bad ? 1 : 0
