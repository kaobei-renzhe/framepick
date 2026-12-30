// 用法：npm run stats [-- --json]
// 统一口径的工程统计：总行数 = split(/\r?\n/) 行数；非空行 = trim() 后非空的行数。
// 输出不包含时间戳与随机值，连续两次运行逐字节一致。
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const SRC = join(ROOT, 'src')
const PARTITIONS = ['main', 'shared', 'preload', 'renderer']

const toPosix = (value) => value.split(sep).join('/')
const relFromRoot = (file) => toPosix(relative(ROOT, file))
const isTestFile = (file) => /\.test\.(?:ts|tsx)$/.test(file)

function walk(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) walk(full, out)
    else if (/\.(?:ts|tsx)$/.test(entry.name)) out.push(full)
  }
  return out
}

/**
 * 把源码切成三段：imports 用源码（去注释）、codeOnly（去注释与字符串）、comments（仅注释文本）。
 * 逐字符扫描而不是正则替换，避免字符串里的 // 或引号被误当成注释边界。
 */
function scanSource(source) {
  const imports = []
  const code = []
  const comments = []
  let i = 0
  const n = source.length
  while (i < n) {
    const ch = source[i]
    const next = source[i + 1]
    if (ch === '/' && next === '/') {
      let end = source.indexOf('\n', i)
      if (end === -1) end = n
      const text = source.slice(i + 2, end)
      comments.push(text)
      imports.push(' '.repeat(end - i))
      code.push(' '.repeat(end - i))
      i = end
      continue
    }
    if (ch === '/' && next === '*') {
      let end = source.indexOf('*/', i + 2)
      end = end === -1 ? n : end + 2
      const text = source.slice(i + 2, Math.max(i + 2, end - 2))
      comments.push(text)
      const pad = source.slice(i, end).replace(/[^\n]/g, ' ')
      imports.push(pad)
      code.push(pad)
      i = end
      continue
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      let j = i + 1
      while (j < n) {
        if (source[j] === '\\') {
          j += 2
          continue
        }
        if (source[j] === ch) break
        j++
      }
      const end = Math.min(n, j + 1)
      const raw = source.slice(i, end)
      imports.push(raw)
      code.push(raw.replace(/[^\n]/g, ' '))
      i = end
      continue
    }
    imports.push(ch)
    code.push(ch)
    i++
  }
  return { imports: imports.join(''), code: code.join(''), comments: comments.join('\n') }
}

function extractSpecifiers(source) {
  const { imports } = scanSource(source)
  const specs = []
  const patterns = [
    /\bfrom\s+['"]([^'"]+)['"]/g,
    /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
    /\bimport\s+['"]([^'"]+)['"]/g,
    /\brequire\s*\(\s*['"]([^'"]+)['"]\s*\)/g
  ]
  for (const pattern of patterns) {
    pattern.lastIndex = 0
    let match
    while ((match = pattern.exec(imports))) specs.push(match[1])
  }
  return specs
}

function partitionOf(file) {
  const rel = toPosix(relative(SRC, file))
  const head = rel.split('/')[0]
  return PARTITIONS.includes(head) ? head : 'other'
}

const allFiles = walk(SRC)
  .map((file) => relFromRoot(file))
  .sort()
const nonTestFiles = allFiles.filter((file) => !isTestFile(file))
const testFiles = allFiles.filter((file) => isTestFile(file))
const fileSet = new Set(nonTestFiles)

function resolveLocal(spec, importer) {
  let base = null
  if (spec.startsWith('.')) base = resolve(dirname(join(ROOT, importer)), spec)
  else if (spec === '@shared') base = join(SRC, 'shared')
  else if (spec.startsWith('@shared/')) base = join(SRC, 'shared', spec.slice('@shared/'.length))
  else if (spec === '@') base = join(SRC, 'renderer', 'src')
  else if (spec.startsWith('@/')) base = join(SRC, 'renderer', 'src', spec.slice(2))
  if (!base) return null
  const candidates = [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    join(base, 'index.ts'),
    join(base, 'index.tsx')
  ]
  for (const candidate of candidates) {
    const rel = relFromRoot(candidate)
    if (fileSet.has(rel)) return rel
  }
  return null
}

// —— 文件与行数统计 ——
const byPartition = Object.fromEntries(
  [...PARTITIONS, 'other'].map((name) => [name, { files: 0, total: 0, nonblank: 0 }])
)
const perFile = []
const tokens = { any: 0, tsIgnore: 0, tsExpectError: 0, todoComments: 0, consoleLog: 0 }

for (const file of nonTestFiles) {
  const source = readFileSync(join(ROOT, file), 'utf8')
  const lines = source.split(/\r?\n/)
  const nonblank = lines.filter((line) => line.trim() !== '').length
  const part = partitionOf(file)
  byPartition[part].files++
  byPartition[part].total += lines.length
  byPartition[part].nonblank += nonblank
  perFile.push({ file, total: lines.length, nonblank })

  const scanned = scanSource(source)
  tokens.any += (scanned.code.match(/(?::\s*any\b|\bas\s+any\b)/g) ?? []).length
  tokens.tsIgnore += (scanned.comments.match(/@ts-ignore\b/g) ?? []).length
  tokens.tsExpectError += (scanned.comments.match(/@ts-expect-error\b/g) ?? []).length
  tokens.todoComments += (scanned.comments.match(/\b(?:TODO|FIXME|HACK)\b/g) ?? []).length
  tokens.consoleLog += (scanned.code.match(/\bconsole\.log\s*\(/g) ?? []).length
}

const filesByPartition = Object.fromEntries(
  Object.entries(byPartition).map(([name, stat]) => [name, stat.files])
)
const linesByPartition = Object.fromEntries(
  Object.entries(byPartition).map(([name, stat]) => [
    name,
    { total: stat.total, nonblank: stat.nonblank }
  ])
)

// —— import 图 ——
const edges = []
const outgoing = new Map(nonTestFiles.map((file) => [file, new Set()]))
for (const file of nonTestFiles) {
  const source = readFileSync(join(ROOT, file), 'utf8')
  for (const spec of extractSpecifiers(source)) {
    const target = resolveLocal(spec, file)
    if (!target || target === undefined) continue
    outgoing.get(file).add(target)
  }
}
for (const [from, targets] of outgoing) {
  for (const to of targets) edges.push([from, to])
}
edges.sort((a, b) => (a[0] === b[0] ? a[1].localeCompare(b[1]) : a[0].localeCompare(b[0])))

// Tarjan 求强连通分量（迭代实现，避免大图递归爆栈）
function findSccs(nodes, adjacency) {
  let index = 0
  const indices = new Map()
  const low = new Map()
  const onStack = new Set()
  const stack = []
  const sccs = []
  for (const start of nodes) {
    if (indices.has(start)) continue
    const work = [{ node: start, edgeIndex: 0, targets: [...adjacency.get(start)].sort() }]
    indices.set(start, index)
    low.set(start, index)
    index++
    stack.push(start)
    onStack.add(start)
    while (work.length) {
      const frame = work[work.length - 1]
      if (frame.edgeIndex < frame.targets.length) {
        const next = frame.targets[frame.edgeIndex++]
        if (!indices.has(next)) {
          indices.set(next, index)
          low.set(next, index)
          index++
          stack.push(next)
          onStack.add(next)
          work.push({ node: next, edgeIndex: 0, targets: [...adjacency.get(next)].sort() })
        } else if (onStack.has(next)) {
          low.set(frame.node, Math.min(low.get(frame.node), indices.get(next)))
        }
        continue
      }
      work.pop()
      if (low.get(frame.node) === indices.get(frame.node)) {
        const component = []
        while (true) {
          const member = stack.pop()
          onStack.delete(member)
          component.push(member)
          if (member === frame.node) break
        }
        component.sort()
        if (component.length > 1 || adjacency.get(frame.node).has(frame.node)) {
          sccs.push(component)
        }
      }
      if (work.length) {
        const parent = work[work.length - 1].node
        low.set(parent, Math.min(low.get(parent), low.get(frame.node)))
      }
    }
  }
  return sccs.sort((a, b) => a[0].localeCompare(b[0]))
}

const sccs = findSccs(nonTestFiles, outgoing)
const fanInMap = new Map()
for (const [, to] of edges) fanInMap.set(to, (fanInMap.get(to) ?? 0) + 1)
const fanInTop10 = [...fanInMap.entries()]
  .map(([file, fanIn]) => ({ file, fanIn }))
  .sort((a, b) => b.fanIn - a.fanIn || a.file.localeCompare(b.file))
  .slice(0, 10)
const outDegreeSum = [...outgoing.values()].reduce((sum, set) => sum + set.size, 0)

const totalLines = perFile.reduce((sum, entry) => sum + entry.total, 0)
const totalNonblank = perFile.reduce((sum, entry) => sum + entry.nonblank, 0)

const report = {
  files: {
    total: nonTestFiles.length,
    tests: testFiles.length,
    byPartition: filesByPartition
  },
  lines: {
    total: totalLines,
    nonblank: totalNonblank,
    byPartition: linesByPartition
  },
  bigFiles: [...perFile]
    .sort((a, b) => b.nonblank - a.nonblank || a.file.localeCompare(b.file))
    .slice(0, 10)
    .map(({ file, nonblank, total }) => ({ file, nonblank, total })),
  importGraph: {
    files: nonTestFiles.length,
    edges: edges.length,
    averageOutDegree: Math.round((outDegreeSum / nonTestFiles.length) * 100) / 100,
    sccs,
    fanInTop10
  },
  tokens
}

if (process.argv.includes('--json')) {
  console.log(JSON.stringify(report, null, 2))
  process.exit(0)
}

const pad = (value, width, align = 'left') => {
  const text = String(value)
  return align === 'right' ? text.padStart(width) : text.padEnd(width)
}

const out = []
out.push('拾帧 · 工程统计')
out.push('口径：总行数 = split(/\\r?\\n/) 行数；非空行 = trim() 非空；测试文件（*.test.*）不进入主指标')
out.push('')
out.push('分区        文件数    总行数    非空行数')
for (const name of [...PARTITIONS, 'other']) {
  const stat = byPartition[name]
  if (name === 'other' && stat.files === 0) continue
  out.push(
    `${pad(name, 10)}${pad(stat.files, 8, 'right')}${pad(stat.total, 10, 'right')}${pad(stat.nonblank, 12, 'right')}`
  )
}
out.push(`${pad('合计', 10)}${pad(nonTestFiles.length, 8, 'right')}${pad(totalLines, 10, 'right')}${pad(totalNonblank, 12, 'right')}`)
out.push('')
out.push(`测试文件（已排在主指标外）：${testFiles.length} 个`)
out.push('')
out.push('非空行 Top 10：')
report.bigFiles.forEach((entry, index) => {
  out.push(
    `  ${pad(index + 1, 2, 'right')}. ${entry.file}  非空 ${entry.nonblank} / 总 ${entry.total}`
  )
})
out.push('')
out.push('本地 import 图：')
out.push(
  `  节点 ${report.importGraph.files} · 边 ${report.importGraph.edges} · 平均出度 ${report.importGraph.averageOutDegree}`
)
if (sccs.length === 0) {
  out.push('  SCC（循环依赖）：无')
} else {
  out.push(`  SCC（循环依赖）：${sccs.length} 个`)
  for (const component of sccs) out.push(`    - ${component.join(' → ')}`)
}
out.push('  扇入 Top 10：')
for (const entry of fanInTop10) {
  out.push(`    - ${entry.file}  被 ${entry.fanIn} 个文件导入`)
}
out.push('')
out.push('禁用词计数（非测试源码）：')
out.push(`  : any / as any        ${tokens.any}`)
out.push(`  @ts-ignore            ${tokens.tsIgnore}`)
out.push(`  @ts-expect-error      ${tokens.tsExpectError}`)
out.push(`  TODO/FIXME/HACK 注释  ${tokens.todoComments}`)
out.push(`  console.log           ${tokens.consoleLog}（信息项）`)
console.log(out.join('\n'))
