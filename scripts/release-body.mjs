// 用法：node scripts/release-body.mjs [--version <v>] [--check <file>]
// 校验 docs/release/release-notes-<version>.md 的中英双语两段，成功则写成 release/release-notes.md，
// 由 CI 交给 draft release 的 body_path；--check 只校验、不写文件。无第三方依赖。
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))

function fail(message) {
  console.error(`[release] ${message}`)
  process.exit(1)
}

function parseArgs(argv) {
  const options = { version: '', check: '' }
  for (let index = 0; index < argv.length; index++) {
    const item = argv[index]
    if (item === '--version') {
      options.version = argv[index + 1] ?? ''
      index++
    } else if (item === '--check') {
      options.check = argv[index + 1] ?? ''
      index++
    } else {
      fail(`未知参数：${item}（解释：只支持 --version <v> 与 --check <file>）→ 去掉多余参数后重试`)
    }
  }
  if (argv.includes('--version') && !options.version.trim()) {
    fail('--version 缺少版本号（解释：需要形如 0.11.0 的版本号）→ 例如 --version 0.11.0')
  }
  if (argv.includes('--check') && !options.check.trim()) {
    fail('--check 缺少文件路径（解释：需要指定要校验的说明文件）→ 例如 --check docs/release/release-notes-template.md')
  }
  return options
}

function readPackageVersion() {
  try {
    const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'))
    return String(pkg.version ?? '').trim()
  } catch (error) {
    fail(`读不到 package.json 的 version：${error instanceof Error ? error.message : String(error)}`)
  }
}

/** 校验通过返回 null，失败返回中文原因 */
function validateNotes(text) {
  const lines = text.split(/\r?\n/)
  const zhIndex = lines.findIndex((line) => /^## 中文\s*$/.test(line))
  const enIndex = lines.findIndex((line) => /^## English\s*$/.test(line))
  if (zhIndex < 0) return '缺少 `## 中文` 段（发版说明必须中英双语，中文在前）'
  if (enIndex < 0) return '缺少 `## English` 段（发版说明必须中英双语，中文在前）'
  if (zhIndex > enIndex) return '`## 中文` 必须在 `## English` 之前（中文在前）'
  const sectionBody = (start) => {
    const body = []
    for (let index = start + 1; index < lines.length; index++) {
      if (/^##\s+/.test(lines[index])) break
      body.push(lines[index])
    }
    return body.join('\n').trim()
  }
  if (!sectionBody(zhIndex)) return '`## 中文` 段正文为空'
  if (!sectionBody(enIndex)) return '`## English` 段正文为空'
  return null
}

const options = parseArgs(process.argv.slice(2))
const version = options.check ? '' : options.version || readPackageVersion()
const target = options.check
  ? resolve(process.cwd(), options.check)
  : join(ROOT, 'docs', 'release', `release-notes-${version}.md`)
const label = options.check
  ? options.check
  : relative(ROOT, target).replaceAll('\\', '/')

if (!existsSync(target)) {
  if (options.check) {
    fail(`发版说明文件不存在：${label}（解释：--check 需要已存在的文件）→ 检查路径或从模板复制一份`)
  }
  fail(
    `缺少发版说明：${label}（解释：版本 ${version} 还没有中英双语发版说明）→ 复制 docs/release/release-notes-template.md 为 ${label} 并填写两段`
  )
}

let text = ''
try {
  text = readFileSync(target, 'utf8')
} catch (error) {
  fail(`读取发版说明失败：${label}：${error instanceof Error ? error.message : String(error)}`)
}

const reason = validateNotes(text)
if (reason) {
  fail(`发版说明校验失败：${label} → ${reason}`)
}

if (options.check) {
  console.log(`[release] 发版说明校验通过：${label}（${Buffer.byteLength(text, 'utf8')} 字节）`)
  process.exit(0)
}

const body = text.endsWith('\n') ? text : `${text}\n`
const outFile = join(ROOT, 'release', 'release-notes.md')
try {
  mkdirSync(join(ROOT, 'release'), { recursive: true })
  writeFileSync(outFile, body, 'utf8')
} catch (error) {
  fail(`写入 release/release-notes.md 失败：${error instanceof Error ? error.message : String(error)}`)
}
console.log(`[release] release notes → release/release-notes.md（${Buffer.byteLength(body, 'utf8')} 字节）`)
