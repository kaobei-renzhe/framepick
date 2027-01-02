// 用法：
//   npm run check:i18n                             校验 I1 字典对齐 / I2 未使用 key / I3 裸中文 ratchet
//   node scripts/check-i18n.mjs --update           重算并重写 scripts/i18n-baseline.json（只许下调 / 删除；上涨直接拒绝）
//   node scripts/check-i18n.mjs --self-test        临时目录夹具自检（不改仓库）
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const BASELINE_FILE = join(ROOT, 'scripts', 'i18n-baseline.json')
const CJK = /[\u3400-\u9fff]/
const PLACEHOLDER = /\{([a-zA-Z0-9_]+)\}/g
const EN_CJK_ALLOW = new Set(['settings.language.zh.label'])
const DICT_DIR_REL = 'src/shared/i18n/'
const DICT_LOAD_HINT =
  '→ 确认 Node 版本 ≥ 22.18 或检查字典文件是否含运行时 import（字典文件必须无运行时依赖）'

const toPosix = (value) => value.split(sep).join('/')
const isTestFile = (name) => /\.test\.(?:ts|tsx)$/.test(name)
const isDictPath = (rel) => rel.startsWith(DICT_DIR_REL)

function walkTs(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) walkTs(full, out)
    else if (/\.(?:ts|tsx)$/.test(entry.name)) out.push(full)
  }
  return out
}

/** src 下全部 ts / tsx 源文件（相对仓库根 posix 路径，已排序） */
function sourceFiles(root) {
  const srcDir = join(root, 'src')
  if (!existsSync(srcDir)) return []
  return walkTs(srcDir)
    .map((full) => toPosix(relative(root, full)))
    .sort()
}

/** 注释掩码：把行注释与块注释抹成空格，保留代码与字符串（字符串里的斜杠不误判） */
function maskComments(source) {
  const n = source.length
  const chars = source.split('')
  const blank = (from, to) => {
    for (let k = from; k < to; k++) if (chars[k] !== '\n') chars[k] = ' '
  }
  let i = 0
  while (i < n) {
    const ch = source[i]
    const next = source[i + 1]
    if (ch === '/' && next === '/') {
      let end = source.indexOf('\n', i)
      if (end === -1) end = n
      blank(i, end)
      i = end
      continue
    }
    if (ch === '/' && next === '*') {
      let end = source.indexOf('*/', i + 2)
      end = end === -1 ? n : end + 2
      blank(i, end)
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
      i = Math.min(n, j + 1)
      continue
    }
    i++
  }
  return chars.join('')
}

/** 逐行统计含 CJK 的非空行数（注释里的中文不计） */
function countCjkLines(source) {
  const masked = maskComments(source)
  let count = 0
  for (const line of masked.split(/\r?\n/)) {
    if (line.trim() === '') continue
    if (CJK.test(line)) count += 1
  }
  return count
}

/** 扫描 src 下全部 ts / tsx（含测试，排除 src/shared/i18n 目录），只保留计数 > 0 的文件 */
function collectCjk(root) {
  const files = sourceFiles(root).filter((rel) => !isDictPath(rel))
  const counts = new Map()
  for (const rel of files) {
    const count = countCjkLines(readFileSync(join(root, rel), 'utf8'))
    if (count > 0) counts.set(rel, count)
  }
  return { files, counts }
}

async function loadDictionaries(root) {
  const zhPath = join(root, 'src', 'shared', 'i18n', 'zh-CN.ts')
  const enPath = join(root, 'src', 'shared', 'i18n', 'en-US.ts')
  try {
    const zhText = readFileSync(zhPath, 'utf8')
    const enText = readFileSync(enPath, 'utf8')
    const zhMod = await import(pathToFileURL(zhPath).href)
    const enMod = await import(pathToFileURL(enPath).href)
    const zh = zhMod.zhCN
    const en = enMod.enUS
    if (!zh || typeof zh !== 'object') throw new Error('zh-CN.ts 未导出 zhCN 对象')
    if (!en || typeof en !== 'object') throw new Error('en-US.ts 未导出 enUS 对象')
    return { zh, en, zhText, enText }
  } catch (error) {
    return {
      error: `无法加载字典（${error instanceof Error ? error.message : String(error)}）${DICT_LOAD_HINT}`
    }
  }
}

function placeholdersOf(template) {
  const names = new Set()
  PLACEHOLDER.lastIndex = 0
  let match
  while ((match = PLACEHOLDER.exec(template))) names.add(match[1])
  return [...names].sort()
}

function findDuplicateKeys(text) {
  const seen = new Set()
  const duplicates = []
  const pattern = /^\s*(?:'([^']+)'|"([^"]+)"|([A-Za-z_][\w]*))\s*:/gm
  let match
  while ((match = pattern.exec(text))) {
    const key = match[1] ?? match[2] ?? match[3]
    if (seen.has(key)) duplicates.push(key)
    else seen.add(key)
  }
  return duplicates
}

/** I1 字典对齐：key 集合 / 非空 / 占位符 / en 无中文（白名单）/ 无重复 key */
function checkDictionary({ zh, en, zhText, enText }) {
  const violations = []
  const zhKeys = Object.keys(zh)
  const enKeys = Object.keys(en)
  for (const key of zhKeys) {
    if (!Object.prototype.hasOwnProperty.call(en, key)) violations.push(`en-US 缺少 key：${key}`)
  }
  for (const key of enKeys) {
    if (!Object.prototype.hasOwnProperty.call(zh, key)) violations.push(`en-US 多出 key：${key}`)
  }
  for (const [label, dict] of [
    ['zh-CN', zh],
    ['en-US', en]
  ]) {
    for (const [key, value] of Object.entries(dict)) {
      if (typeof value !== 'string' || value.trim() === '') {
        violations.push(`${label} 值为空：${key}`)
      }
    }
  }
  for (const key of zhKeys) {
    if (typeof zh[key] !== 'string' || typeof en[key] !== 'string') continue
    const zhPlaceholders = placeholdersOf(zh[key]).join(',')
    const enPlaceholders = placeholdersOf(en[key]).join(',')
    if (zhPlaceholders !== enPlaceholders) {
      violations.push(
        `占位符不一致：${key}（zh-CN {${zhPlaceholders}} / en-US {${enPlaceholders}}）`
      )
    }
  }
  for (const [key, value] of Object.entries(en)) {
    if (typeof value !== 'string' || EN_CJK_ALLOW.has(key)) continue
    if (CJK.test(value)) violations.push(`en-US 含中文：${key}（${value}）`)
  }
  for (const [label, text] of [
    ['zh-CN', zhText],
    ['en-US', enText]
  ]) {
    for (const key of new Set(findDuplicateKeys(text))) {
      violations.push(`${label} 存在重复 key：${key}`)
    }
  }
  return violations
}

/** I2 未使用 key：每个 zh key 必须在非测试源码里以字符串字面量出现（排除字典目录） */
function checkUnusedKeys(zhKeys, root) {
  const files = sourceFiles(root).filter((rel) => !isTestFile(rel) && !isDictPath(rel))
  const texts = files.map((rel) => readFileSync(join(root, rel), 'utf8'))
  const unused = []
  for (const key of zhKeys) {
    const single = `'${key}'`
    const double = `"${key}"`
    if (!texts.some((text) => text.includes(single) || text.includes(double))) unused.push(key)
  }
  return unused
}

function loadBaseline(file) {
  if (!existsSync(file)) {
    return {
      missing: true,
      error: `找不到裸中文基线 ${toPosix(relative(ROOT, file))}（解释：ratchet 校验需要初始基线）→ 运行 node scripts/check-i18n.mjs --update 生成后提交`
    }
  }
  try {
    const data = JSON.parse(readFileSync(file, 'utf8'))
    if (
      !data ||
      data.version !== 1 ||
      data.metric !== 'cjk-lines' ||
      !data.files ||
      typeof data.files !== 'object' ||
      Array.isArray(data.files)
    ) {
      throw new Error('需要 version=1 / metric=cjk-lines / files 对象')
    }
    const files = {}
    for (const [key, value] of Object.entries(data.files)) {
      if (!Number.isInteger(value) || value < 0) throw new Error(`文件 ${key} 的计数不是非负整数`)
      files[key] = value
    }
    return { baseline: { version: 1, metric: 'cjk-lines', files } }
  } catch (error) {
    return {
      error: `裸中文基线读取失败（${error instanceof Error ? error.message : String(error)}）→ 运行 node scripts/check-i18n.mjs --update 重新生成`
    }
  }
}

function checkRatchet(counts, baseline, scanned) {
  const violations = []
  const hints = []
  for (const [file, count] of [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    if (Object.prototype.hasOwnProperty.call(baseline.files, file)) {
      const cap = baseline.files[file]
      if (count > cap) {
        violations.push(`${file} 裸中文行 ${count} 超过上限（基线 ${cap} → 当前 ${count}）`)
      } else if (count < cap) {
        hints.push(`${file} 裸中文行 ${count} < 基线 ${cap}，可运行 --update 下调`)
      }
    } else {
      violations.push(`${file} 不在基线但含中文字面量 ${count} 行（新增裸中文文件）`)
    }
  }
  for (const file of Object.keys(baseline.files).sort()) {
    if (counts.has(file)) continue
    if (scanned.has(file)) {
      hints.push(`${file} 裸中文行 0 < 基线 ${baseline.files[file]}，可运行 --update 下调`)
    } else {
      hints.push(`基线中的 ${file} 已不存在，可运行 --update 清理`)
    }
  }
  return { violations, hints }
}

/** --update 的纯逻辑：基线只许下调 / 删除，出现上涨或新文件裸中文就拒绝 */
function planUpdate(counts, oldBaseline) {
  const violations = []
  for (const [file, count] of [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    const cap = oldBaseline.files[file]
    if (cap === undefined) {
      violations.push(`${file} 不在旧基线且含中文字面量 ${count} 行（新增裸中文文件，基线只许下调）`)
    } else if (count > cap) {
      violations.push(`${file} 裸中文行 ${count} 超过旧基线 ${cap}（基线只许下调）`)
    }
  }
  const files = {}
  for (const file of [...counts.keys()].sort((a, b) => a.localeCompare(b))) {
    files[file] = counts.get(file)
  }
  return { violations, baseline: { version: 1, metric: 'cjk-lines', files } }
}

async function runCheck() {
  const loaded = await loadDictionaries(ROOT)
  if (loaded.error) {
    console.error(`✗ ${loaded.error}`)
    process.exitCode = 1
    return
  }
  const zhKeys = Object.keys(loaded.zh)
  const scanned = collectCjk(ROOT)
  const i1 = checkDictionary(loaded)
  const i2 = checkUnusedKeys(zhKeys, ROOT)
  const loadedBaseline = loadBaseline(BASELINE_FILE)
  let i3 = []
  let hints = []
  let baselineInfo = ''
  if (loadedBaseline.error) {
    i3 = [loadedBaseline.error]
  } else {
    const ratchet = checkRatchet(scanned.counts, loadedBaseline.baseline, new Set(scanned.files))
    i3 = ratchet.violations
    hints = ratchet.hints
    const baselineFiles = Object.keys(loadedBaseline.baseline.files).length
    const baselineLines = Object.values(loadedBaseline.baseline.files).reduce((a, b) => a + b, 0)
    baselineInfo = `基线 ${baselineFiles} 个文件 / ${baselineLines} 行，均未超过上限`
  }

  console.log(
    `i18n 守卫检查（词典 zh-CN ${zhKeys.length} key / en-US ${Object.keys(loaded.en).length} key；扫描 ${scanned.files.length} 个源文件）`
  )
  const report = (id, title, violations) => {
    if (violations.length === 0) {
      console.log(`✓ ${id} ${title}`)
      return
    }
    console.log(`✗ ${id} ${title}（${violations.length} 处）`)
    for (const item of violations) console.log(`    - ${item}`)
  }
  report('I1', `字典对齐（zh-CN ${zhKeys.length} key / en-US ${Object.keys(loaded.en).length} key）`, i1)
  report('I2', `未使用 key（${i2.length} 个）`, i2.map((key) => `未使用 key：${key}（写全 key，不要拼接）`))
  report('I3', `裸中文 ratchet（${baselineInfo || '基线不可用'}）`, i3)
  for (const hint of hints) console.log(`  [提示] ${hint}`)

  if (i1.length || i2.length || i3.length) {
    console.error('✗ i18n 守卫未通过')
    process.exitCode = 1
  } else {
    console.log('i18n 守卫全部通过 ✓')
  }
}

async function runUpdate() {
  const loaded = await loadDictionaries(ROOT)
  if (loaded.error) {
    console.error(`✗ ${loaded.error}`)
    process.exitCode = 1
    return
  }
  const scanned = collectCjk(ROOT)
  const existing = loadBaseline(BASELINE_FILE)
  if (existing.error && !existing.missing) {
    console.error(`✗ ${existing.error}`)
    process.exitCode = 1
    return
  }
  let plan
  if (existing.missing) {
    // 首次生成：允许建基线；此后只许下调 / 删除
    const files = {}
    for (const file of [...scanned.counts.keys()].sort((a, b) => a.localeCompare(b))) {
      files[file] = scanned.counts.get(file)
    }
    plan = { violations: [], baseline: { version: 1, metric: 'cjk-lines', files } }
  } else {
    plan = planUpdate(scanned.counts, existing.baseline)
  }
  if (plan.violations.length) {
    console.error('✗ 拒绝写入裸中文基线（只许下调 / 删除）：')
    for (const item of plan.violations) console.error(`    - ${item}`)
    process.exitCode = 1
    return
  }
  const fileCount = Object.keys(plan.baseline.files).length
  const lineCount = Object.values(plan.baseline.files).reduce((a, b) => a + b, 0)
  mkdirSync(dirname(BASELINE_FILE), { recursive: true })
  writeFileSync(BASELINE_FILE, `${JSON.stringify(plan.baseline, null, 2)}\n`, 'utf8')
  console.log(
    `已写入裸中文基线 ${toPosix(relative(ROOT, BASELINE_FILE))}：${fileCount} 个文件 / ${lineCount} 行`
  )
}

async function runSelfTest() {
  const fixtureRoot = mkdtempSync(join(tmpdir(), 'framepick-i18n-selftest-'))
  const results = []
  const expect = (name, condition, detail) => {
    results.push({ name, ok: Boolean(condition), detail })
  }
  const write = (rel, content) => {
    const full = join(fixtureRoot, rel)
    mkdirSync(dirname(full), { recursive: true })
    writeFileSync(full, content, 'utf8')
  }
  const dictFile = (key, value) => `export const ${key} = {\n  '${value}': 'x'\n} as const\n`
  try {
    // I1：缺 key / 多 key / 空值 / 占位符不一致 / en 含 CJK（白名单放行）/ 重复 key
    const baseZh = { 'a.key': 'x', 'b.key': 'y' }
    expect(
      'I1 缺 key 被检出',
      checkDictionary({
        zh: baseZh,
        en: { 'a.key': 'x' },
        zhText: dictFile('zhCN', 'a.key'),
        enText: dictFile('enUS', 'a.key')
      }).some((item) => item.includes('缺少 key：b.key')),
      'en 缺少 b.key'
    )
    expect(
      'I1 多 key 被检出',
      checkDictionary({
        zh: { 'a.key': 'x' },
        en: { 'a.key': 'x', 'b.key': 'y' },
        zhText: '',
        enText: ''
      }).some((item) => item.includes('多出 key：b.key')),
      'en 多出 b.key'
    )
    expect(
      'I1 空值被检出',
      checkDictionary({
        zh: { 'a.key': '   ' },
        en: { 'a.key': 'x' },
        zhText: '',
        enText: ''
      }).some((item) => item.includes('值为空：a.key')),
      '空白值'
    )
    expect(
      'I1 占位符不一致被检出',
      checkDictionary({
        zh: { 'a.key': '共 {n} 张' },
        en: { 'a.key': '{count} photos' },
        zhText: '',
        enText: ''
      }).some((item) => item.includes('占位符不一致：a.key')),
      '{n} vs {count}'
    )
    const allowViolations = checkDictionary({
      zh: { 'settings.language.zh.label': '中文' },
      en: { 'settings.language.zh.label': '中文' },
      zhText: '',
      enText: ''
    })
    expect(
      'I1 白名单 key 的 en 中文放行',
      allowViolations.length === 0,
      allowViolations.join('；') || '无违规'
    )
    const cjkViolations = checkDictionary({
      zh: { 'a.key': '中文', 'settings.language.zh.label': '中文' },
      en: { 'a.key': '中文', 'settings.language.zh.label': '中文' },
      zhText: '',
      enText: ''
    })
    expect(
      'I1 en 含 CJK 被检出（白名单以外）',
      cjkViolations.length === 1 && cjkViolations[0].includes('en-US 含中文：a.key'),
      cjkViolations.join('；') || '未检出'
    )
    const dupText = "export const zhCN = {\n  'a.key': 'x',\n  'a.key': 'y'\n} as const\n"
    expect(
      'I1 重复 key 被检出',
      checkDictionary({
        zh: { 'a.key': 'y' },
        en: { 'a.key': 'y' },
        zhText: dupText,
        enText: ''
      }).some((item) => item.includes('重复 key：a.key')),
      '文本扫描重复 key'
    )

    // I2：未使用 key
    write('src/shared/i18n/zh-CN.ts', "export const zhCN = {\n  'a.key': 'x',\n  'unused.key': 'y'\n} as const\n")
    write('src/shared/i18n/en-US.ts', "export const enUS = {\n  'a.key': 'x',\n  'unused.key': 'y'\n}\n")
    write('src/main/consumer.ts', "export const label = 'a.key'\n")
    const unused = checkUnusedKeys(['a.key', 'unused.key'], fixtureRoot)
    expect(
      'I2 未使用 key 被检出',
      unused.length === 1 && unused[0] === 'unused.key',
      unused.join(', ') || '未检出'
    )

    // I3：注释里的中文不计；字符串里的 // 之后 CJK 仍计入
    expect(
      'I3 注释里的中文不计',
      countCjkLines('// 中文注释\n/* 块注释 中文 */\nexport const a = 1\n') === 0,
      '注释不计入'
    )
    expect(
      "I3 字符串 'https://x' 之后的 CJK 仍计入",
      countCjkLines("export const value = 'https://x' + '中文'\n") === 1,
      '字符串内 // 不误判为注释'
    )
    expect(
      'I3 含 CJK 的多行只按行计数',
      countCjkLines("export const a = '中文'\nexport const b = '中文'\n") === 2,
      '2 行'
    )

    // I3：新文件裸中文 / 超基线 / 基线文件消失只提示
    const baseline = { version: 1, metric: 'cjk-lines', files: { 'src/main/old.ts': 1 } }
    const newFile = checkRatchet(new Map([['src/main/new.ts', 1]]), baseline, new Set(['src/main/new.ts', 'src/main/old.ts']))
    expect(
      'I3 新文件裸中文被检出',
      newFile.violations.some((item) => item.includes('src/main/new.ts')),
      newFile.violations.join('；') || '未检出'
    )
    const over = checkRatchet(new Map([['src/main/old.ts', 2]]), baseline, new Set(['src/main/old.ts']))
    expect(
      'I3 超基线被检出',
      over.violations.some((item) => item.includes('超过上限（基线 1 → 当前 2）')),
      over.violations.join('；') || '未检出'
    )
    const gone = checkRatchet(new Map(), baseline, new Set())
    expect(
      'I3 基线文件消失只提示不失败',
      gone.violations.length === 0 && gone.hints.some((item) => item.includes('已不存在')),
      gone.hints.join('；') || '无提示'
    )

    // --update：拒绝上涨 / 新文件裸中文，允许下调与删除
    const refuseUp = planUpdate(new Map([['src/main/old.ts', 2]]), baseline)
    expect(
      '--update 拒绝上涨',
      refuseUp.violations.length === 1 && refuseUp.violations[0].includes('只许下调'),
      refuseUp.violations.join('；') || '未拒绝'
    )
    const refuseNew = planUpdate(new Map([['src/main/new.ts', 1]]), baseline)
    expect(
      '--update 拒绝新文件裸中文',
      refuseNew.violations.some((item) => item.includes('新增裸中文文件')),
      refuseNew.violations.join('；') || '未拒绝'
    )
    const allowDown = planUpdate(new Map(), baseline)
    expect(
      '--update 允许删除已清零的文件',
      allowDown.violations.length === 0 && Object.keys(allowDown.baseline.files).length === 0,
      JSON.stringify(allowDown.baseline.files)
    )
    const lowerBaseline = { version: 1, metric: 'cjk-lines', files: { 'src/main/old.ts': 3 } }
    const allowLower = planUpdate(new Map([['src/main/old.ts', 2]]), lowerBaseline)
    expect(
      '--update 允许下调',
      allowLower.violations.length === 0 && allowLower.baseline.files['src/main/old.ts'] === 2,
      JSON.stringify(allowLower.baseline.files)
    )
    // 真实夹具上的字典加载（动态 import 两个无运行时依赖的字典文件）
    const loaded = await loadDictionaries(fixtureRoot)
    expect(
      '夹具字典可动态加载',
      !loaded.error && loaded.zh['a.key'] === 'x' && loaded.en['unused.key'] === 'y',
      loaded.error || '加载成功'
    )
  } finally {
    rmSync(fixtureRoot, { recursive: true, force: true })
  }

  let failed = 0
  console.log('i18n 守卫自检（临时目录夹具，不改动仓库文件）：')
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
  await runSelfTest()
} else if (args.includes('--update')) {
  await runUpdate()
} else {
  await runCheck()
}
