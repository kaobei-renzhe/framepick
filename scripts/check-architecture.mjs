// 用法：
//   npm run check:architecture               校验四类规则（R1 无环 / R2 依赖方向 / R3 行数 ratchet / R4 禁用词）
//   node scripts/check-architecture.mjs --snapshot   重写 scripts/architecture-baseline.json（快照只许手动下调）
//   node scripts/check-architecture.mjs --self-test  用临时目录夹具验证四类违规都能被检出（不改仓库）
import { execFileSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync
} from 'node:fs'
import { builtinModules } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const SNAPSHOT_FILE = join(ROOT, 'scripts', 'architecture-baseline.json')
const NEW_FILE_LIMIT = 350
const PARTITIONS = ['main', 'shared', 'preload', 'renderer']
const BUILTINS = new Set(builtinModules.map((name) => name.replace(/^node:/, '')))

const toPosix = (value) => value.split(sep).join('/')
const isTestFile = (name) => /\.test\.(?:ts|tsx)$/.test(name)
const isBuiltin = (spec) => spec.startsWith('node:') || BUILTINS.has(spec)

function walkTs(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) walkTs(full, out)
    else if (/\.(?:ts|tsx)$/.test(entry.name)) out.push(full)
  }
  return out
}

/**
 * 把源码切成三份等长掩码：三份字符串的下标与原文一一对应，便于用 match.index 反查行号。
 * - importsText：仅把注释抹成空格（保留字符串，用来抽 import 说明符）
 * - codeText：把注释与字符串内容都抹掉（查 : any / as any，不误伤字符串与注释）
 * - commentText：只保留注释内容（查 @ts-ignore / TODO，不误伤变量名）
 */
function scanSource(source) {
  const n = source.length
  const importsChars = source.split('')
  const codeChars = source.split('')
  const commentChars = new Array(n).fill(' ')
  const blank = (chars, from, to) => {
    for (let k = from; k < to; k++) if (chars[k] !== '\n') chars[k] = ' '
  }
  let i = 0
  while (i < n) {
    const ch = source[i]
    const next = source[i + 1]
    if (ch === '/' && next === '/') {
      let end = source.indexOf('\n', i)
      if (end === -1) end = n
      for (let k = i + 2; k < end; k++) commentChars[k] = source[k]
      blank(importsChars, i, end)
      blank(codeChars, i, end)
      i = end
      continue
    }
    if (ch === '/' && next === '*') {
      let end = source.indexOf('*/', i + 2)
      end = end === -1 ? n : end + 2
      for (let k = i + 2; k < Math.max(i + 2, end - 2); k++) commentChars[k] = source[k]
      blank(importsChars, i, end)
      blank(codeChars, i, end)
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
      blank(codeChars, i, end)
      i = end
      continue
    }
    i++
  }
  return {
    importsText: importsChars.join(''),
    codeText: codeChars.join(''),
    commentText: commentChars.join('')
  }
}

function extractSpecifiers(importsText) {
  const specs = []
  // 关键字后必须至少一个空白，避免把字符串里的 'settings:import' 当成 import '...'
  const patterns = [
    /\bfrom\s+['"]([^'"]+)['"]/g,
    /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
    /\bimport\s+['"]([^'"]+)['"]/g,
    /\brequire\s*\(\s*['"]([^'"]+)['"]\s*\)/g
  ]
  for (const pattern of patterns) {
    let match
    while ((match = pattern.exec(importsText))) {
      specs.push({ spec: match[1], index: match.index + match[0].indexOf(match[1]) })
    }
  }
  // 同一行同一说明符只留一条（import 与 from 的模式可能重叠命中）
  const seen = new Set()
  return specs
    .sort((a, b) => a.index - b.index || a.spec.localeCompare(b.spec))
    .filter((item) => {
      const key = `${item.index}:${item.spec}`
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
}

function partitionOf(relPath) {
  const parts = relPath.split('/')
  if (parts[0] === 'src' && PARTITIONS.includes(parts[1])) return parts[1]
  return 'other'
}

function resolveImport(spec, importerRel, projectRoot, fileSet) {
  const srcDir = join(projectRoot, 'src')
  let base = null
  if (spec.startsWith('.')) base = resolve(dirname(join(projectRoot, importerRel)), spec)
  else if (spec === '@shared') base = join(srcDir, 'shared')
  else if (spec.startsWith('@shared/')) base = join(srcDir, 'shared', spec.slice('@shared/'.length))
  else if (spec === '@') base = join(srcDir, 'renderer', 'src')
  else if (spec.startsWith('@/')) base = join(srcDir, 'renderer', 'src', spec.slice(2))
  if (!base) return null
  const candidates = [`${base}.ts`, `${base}.tsx`, join(base, 'index.ts'), join(base, 'index.tsx'), base]
  for (const candidate of candidates) {
    const rel = toPosix(relative(projectRoot, candidate))
    if (fileSet.has(rel)) return { file: rel, partition: partitionOf(rel), resolved: true }
  }
  const rel = toPosix(relative(projectRoot, base))
  return { file: rel, partition: partitionOf(rel), resolved: false }
}

/** R2：按导入方所在层，返回违规说明（null 表示合法） */
function directionViolation(importerPartition, spec, target) {
  if (importerPartition === 'renderer') {
    if (isBuiltin(spec)) return `renderer 不得导入 Node 内置（${spec}）`
    if (spec === 'electron') return 'renderer 不得导入 electron'
    if (target && target.partition !== 'renderer' && target.partition !== 'shared') {
      return `renderer 只能导入 renderer/** 或 shared/**（实际指向 ${target.partition}：${target.file}）`
    }
    return null
  }
  if (importerPartition === 'main') {
    if (target && target.partition === 'renderer') return `main 不得导入 renderer（${target.file}）`
    return null
  }
  if (importerPartition === 'preload') {
    if (spec === 'electron') return null
    if (isBuiltin(spec)) return `preload 不得导入 Node 内置（${spec}）`
    if (target && target.partition === 'shared') return null
    if (target && target.partition === 'preload') return null
    return `preload 只能导入 shared/** 与 electron（实际导入 ${spec}）`
  }
  if (importerPartition === 'shared') {
    if (isBuiltin(spec)) return `shared 不得导入 Node 内置（${spec}）`
    if (spec === 'electron') return 'shared 不得导入 electron'
    if (target && target.partition !== 'shared') {
      return `shared 不得导入 ${target.partition}（${target.file}）`
    }
    return null
  }
  return null
}

function lineStartsOf(source) {
  const starts = [0]
  for (let i = 0; i < source.length; i++) if (source[i] === '\n') starts.push(i + 1)
  return starts
}

function lineAt(starts, index) {
  let lo = 0
  let hi = starts.length - 1
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2)
    if (starts[mid] <= index) lo = mid
    else hi = mid - 1
  }
  return lo + 1
}

function findSccs(nodes, adjacency) {
  let index = 0
  const indices = new Map()
  const low = new Map()
  const onStack = new Set()
  const stack = []
  const sccs = []
  for (const start of nodes) {
    if (indices.has(start)) continue
    indices.set(start, index)
    low.set(start, index)
    index++
    stack.push(start)
    onStack.add(start)
    const work = [{ node: start, edgeIndex: 0, targets: [...adjacency.get(start)].sort() }]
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

/** 在 SCC 内找一条闭合环路径，供报错直观看清 A → B → A */
function cyclePath(component, adjacency) {
  const allowed = new Set(component)
  const start = component[0]
  if (adjacency.get(start).has(start)) return [start, start]
  const path = [start]
  const onPath = new Set([start])
  const walk = (node) => {
    for (const next of [...adjacency.get(node)].sort()) {
      if (!allowed.has(next)) continue
      if (onPath.has(next)) {
        const from = path.indexOf(next)
        return [...path.slice(from), next]
      }
      path.push(next)
      onPath.add(next)
      const found = walk(next)
      if (found) return found
      path.pop()
      onPath.delete(next)
    }
    return null
  }
  return walk(start) ?? [start]
}

function analyze(projectRoot) {
  const srcDir = join(projectRoot, 'src')
  const files = existsSync(srcDir)
    ? walkTs(srcDir)
        .map((full) => toPosix(relative(projectRoot, full)))
        .filter((rel) => !isTestFile(rel))
        .sort()
    : []
  const fileSet = new Set(files)
  const lineStats = new Map()
  const adjacency = new Map(files.map((file) => [file, new Set()]))
  const violations = []

  for (const file of files) {
    const source = readFileSync(join(projectRoot, file), 'utf8')
    const lines = source.split(/\r?\n/)
    lineStats.set(file, {
      total: lines.length,
      nonblank: lines.filter((line) => line.trim() !== '').length
    })
    const { importsText, codeText, commentText } = scanSource(source)
    const starts = lineStartsOf(source)
    const importerPartition = partitionOf(file)

    // R1 图边 + R2 依赖方向
    const seenTargets = new Map()
    for (const { spec, index } of extractSpecifiers(importsText)) {
      const line = lineAt(starts, index)
      const target = resolveImport(spec, file, projectRoot, fileSet)
      if (target?.resolved) {
        adjacency.get(file).add(target.file)
        if (!seenTargets.has(spec)) seenTargets.set(spec, line)
      }
      const reason = directionViolation(importerPartition, spec, target)
      if (reason) {
        violations.push({
          rule: 'R2',
          file,
          line,
          message: `越界导入 '${spec}'：${reason}`
        })
      }
    }

    // R4 禁用词：类型位置 any / as any 只看代码掩码
    const anyPattern = /(?::\s*any\b|\bas\s+any\b)/g
    let match
    while ((match = anyPattern.exec(codeText))) {
      violations.push({
        rule: 'R4',
        file,
        line: lineAt(starts, match.index),
        message: `禁止使用 any（'${match[0].trim()}'），请给出具体类型`
      })
    }
    // R4 注释型指令与标记只看注释掩码
    const commentPatterns = [
      [/@ts-ignore\b/g, '禁止 @ts-ignore，请修正类型'],
      [/@ts-expect-error\b/g, '禁止 @ts-expect-error，请修正类型'],
      [/\b(?:TODO|FIXME|HACK)\b/g, '禁止留下 TODO/FIXME/HACK 注释']
    ]
    for (const [pattern, message] of commentPatterns) {
      pattern.lastIndex = 0
      while ((match = pattern.exec(commentText))) {
        violations.push({ rule: 'R4', file, line: lineAt(starts, match.index), message })
      }
    }
  }

  const sccs = findSccs(files, adjacency)
  for (const component of sccs) {
    const chain = cyclePath(component, adjacency)
    violations.push({
      rule: 'R1',
      file: chain[0],
      line: 0,
      message: `循环依赖：${chain.join(' → ')}`
    })
  }
  return { files, lineStats, adjacency, sccs, violations }
}

function loadSnapshot() {
  if (!existsSync(SNAPSHOT_FILE)) {
    return {
      error:
        `找不到行数快照 ${toPosix(relative(ROOT, SNAPSHOT_FILE))}（解释：ratchet 校验需要初始快照）` +
        `→ 运行 node scripts/check-architecture.mjs --snapshot 生成后提交`
    }
  }
  try {
    const data = JSON.parse(readFileSync(SNAPSHOT_FILE, 'utf8'))
    if (!data.files || typeof data.files !== 'object') throw new Error('缺少 files 字段')
    return { snapshot: data }
  } catch (error) {
    return {
      error: `行数快照读取失败（${error instanceof Error ? error.message : String(error)}）→ 重新运行 --snapshot 生成`
    }
  }
}

function checkRatchet(lineStats, snapshot) {
  const violations = []
  const hints = []
  const recorded = snapshot.files
  const limit = Number.isInteger(snapshot.defaultNewFileLimit)
    ? snapshot.defaultNewFileLimit
    : NEW_FILE_LIMIT
  for (const [file, stat] of [...lineStats.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    if (Object.prototype.hasOwnProperty.call(recorded, file)) {
      const cap = recorded[file]
      if (stat.nonblank > cap) {
        violations.push({
          rule: 'R3',
          file,
          line: 0,
          message: `非空行 ${stat.nonblank} 超过快照上限 ${cap}（枢纽文件只许降，不许涨）`
        })
      } else if (stat.nonblank < cap) {
        hints.push(`${file} 非空行 ${stat.nonblank} < 快照 ${cap}，可运行 --snapshot 下调`)
      }
    } else if (stat.nonblank > limit) {
      violations.push({
        rule: 'R3',
        file,
        line: 0,
        message: `新文件非空行 ${stat.nonblank} 超过上限 ${limit}`
      })
    }
  }
  for (const file of Object.keys(recorded).sort()) {
    if (!lineStats.has(file)) hints.push(`快照中的 ${file} 已不存在，可运行 --snapshot 清理`)
  }
  return { violations, hints }
}

function writeSnapshot(analysis) {
  let commit = 'unknown'
  try {
    commit = execFileSync('git', ['rev-parse', '--short', 'HEAD'], {
      cwd: ROOT,
      encoding: 'utf8'
    }).trim()
  } catch {
    /* 没有 git 也不影响快照生成 */
  }
  const entries = [...analysis.lineStats.entries()]
    .filter(([, stat]) => stat.nonblank > NEW_FILE_LIMIT)
    .sort((a, b) => a[0].localeCompare(b[0]))
  const files = {}
  for (const [file, stat] of entries) files[file] = stat.nonblank
  const data = {
    version: 1,
    metric: 'nonblank-lines',
    generatedAtCommit: commit,
    defaultNewFileLimit: NEW_FILE_LIMIT,
    files
  }
  writeFileSync(SNAPSHOT_FILE, `${JSON.stringify(data, null, 2)}\n`, 'utf8')
  console.log(
    `已写入行数快照 ${toPosix(relative(ROOT, SNAPSHOT_FILE))}：${entries.length} 个文件（>${NEW_FILE_LIMIT} 非空行）`
  )
}

function formatViolation(item) {
  const where = item.line > 0 ? `${item.file}:${item.line}` : item.file
  return `  [${item.rule}] ${where} ${item.message}`
}

function runCheck() {
  const analysis = analyze(ROOT)
  const loaded = loadSnapshot()
  let snapshot = null
  const violations = [...analysis.violations]
  const hints = []
  if (loaded.error) {
    violations.push({ rule: 'R3', file: 'scripts/architecture-baseline.json', line: 0, message: loaded.error })
  } else {
    snapshot = loaded.snapshot
    const ratchet = checkRatchet(analysis.lineStats, snapshot)
    violations.push(...ratchet.violations)
    hints.push(...ratchet.hints)
  }

  if (violations.length) {
    console.error(`✗ 架构守卫失败：${violations.length} 处违规（非测试源码 ${analysis.files.length} 个文件）`)
    for (const item of violations.sort((a, b) => a.rule.localeCompare(b.rule) || a.file.localeCompare(b.file))) {
      console.error(formatViolation(item))
    }
    for (const hint of hints) console.log(`  [提示] ${hint}`)
    process.exitCode = 1
    return
  }

  console.log(`架构守卫检查（非测试源码 ${analysis.files.length} 个文件）`)
  console.log('✓ R1 无循环依赖（本地 import 图 0 个环）')
  console.log('✓ R2 依赖方向（renderer / main / preload / shared 均无越界）')
  console.log(
    `✓ R3 行数 ratchet（快照 ${snapshot ? Object.keys(snapshot.files).length : 0} 个文件，均未超过上限）`
  )
  console.log('✓ R4 禁用词（any / @ts-ignore / @ts-expect-error / TODO 注释均为 0）')
  for (const hint of hints) console.log(`  [提示] ${hint}`)
  console.log('架构守卫全部通过 ✓')
}

function runSelfTest() {
  const fixtureRoot = mkdtempSync(join(tmpdir(), 'framepick-arch-selftest-'))
  const results = []
  const expect = (name, condition, detail) => {
    results.push({ name, ok: Boolean(condition), detail })
  }
  try {
    const write = (rel, content) => {
      const full = join(fixtureRoot, rel)
      mkdirSync(dirname(full), { recursive: true })
      writeFileSync(full, content, 'utf8')
    }
    // R1：互相 import 成环
    write('src/main/a.ts', "import { b } from './b'\nexport const a = b + 1\n")
    write('src/main/b.ts', "import { a } from './a'\nexport const b = a + 1\n")
    // R2：renderer 越界引 main 与 node 内置
    write(
      'src/renderer/x.ts',
      "import { a } from '../main/a'\nimport fs from 'node:fs'\nexport const x = [a, fs]\n"
    )
    // R3：big.ts 超过快照上限；huge.ts 不在快照且超过 350；clean 是正常对照组
    write('src/main/big.ts', Array.from({ length: 360 }, (_, i) => `export const big${i} = ${i}`).join('\n'))
    write('src/main/huge.ts', Array.from({ length: 351 }, (_, i) => `export const huge${i} = ${i}`).join('\n'))
    write('src/main/clean.ts', 'export const todo = 1\nexport const note = "TODO 不算注释"\n')
    // R4：TODO 注释与 : any
    write('src/main/bad.ts', '// TODO: 以后补上\nexport const value: any = 1\n')

    const snapshot = {
      version: 1,
      metric: 'nonblank-lines',
      defaultNewFileLimit: 350,
      files: { 'src/main/big.ts': 10, 'src/shared/types.ts': 400 }
    }
    const analysis = analyze(fixtureRoot)
    const ratchet = checkRatchet(analysis.lineStats, snapshot)
    const all = [...analysis.violations, ...ratchet.violations]

    const r1 = all.filter((item) => item.rule === 'R1')
    expect(
      'R1 循环依赖被检出',
      r1.length === 1 && r1[0].message.includes('src/main/a.ts → src/main/b.ts → src/main/a.ts'),
      r1.map((item) => item.message).join('；') || '未检出'
    )

    const r2 = all.filter((item) => item.rule === 'R2' && item.file === 'src/renderer/x.ts')
    expect(
      'R2 越界依赖被检出（renderer→main / renderer→node:fs）',
      r2.length === 2 && r2.every((item) => item.line > 0),
      `${r2.length} 条：${r2.map((item) => `L${item.line}`).join(', ')}`
    )

    const r3 = all.filter((item) => item.rule === 'R3')
    const r3Files = new Set(r3.map((item) => item.file))
    expect(
      'R3 行数 ratchet 被检出（超快照 / 新文件超 350）',
      r3Files.has('src/main/big.ts') && r3Files.has('src/main/huge.ts'),
      r3.map((item) => `${item.file} ${item.message}`).join('；') || '未检出'
    )

    const r4 = all.filter((item) => item.rule === 'R4' && item.file === 'src/main/bad.ts')
    const r4Messages = r4.map((item) => item.message).join('；')
    expect(
      'R4 禁用词被检出（TODO 注释 / : any）',
      r4.length === 2 && r4Messages.includes('TODO') && r4Messages.includes('any'),
      r4Messages || '未检出'
    )

    const cleanViolations = all.filter((item) => item.file === 'src/main/clean.ts')
    expect(
      '对照组：变量名 todo 与字符串内容不误报',
      cleanViolations.length === 0,
      cleanViolations.map((item) => item.message).join('；') || '无误报'
    )
  } finally {
    rmSync(fixtureRoot, { recursive: true, force: true })
  }

  let failed = 0
  console.log('架构守卫自检（临时目录夹具，不改动仓库文件）：')
  for (const item of results) {
    if (!item.ok) failed++
    console.log(`  ${item.ok ? 'PASS' : 'FAIL'} ${item.name}（${item.detail}）`)
  }
  if (failed) {
    console.error(`\n✗ 自检失败：${failed} 项未通过`)
    process.exitCode = 1
  } else {
    console.log('\n自检全部通过 ✓')
  }
}

const args = process.argv.slice(2)
if (args.includes('--self-test')) {
  runSelfTest()
} else if (args.includes('--snapshot')) {
  writeSnapshot(analyze(ROOT))
} else {
  runCheck()
}
