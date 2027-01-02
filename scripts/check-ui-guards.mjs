// 用法：npm run check:ui-guards
// 守住几条容易在重构里失守的界面红线：隐藏方式、错误清洗、对比度检查项、弹层语义、快捷键文案。
import { readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const RENDERER = join(ROOT, 'src', 'renderer', 'src')

const rel = (file) => relative(ROOT, file).replaceAll('\\', '/')

function walk(dir, extensions, files = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) walk(full, extensions, files)
    else if (extensions.some((ext) => entry.name.endsWith(ext))) files.push(full)
  }
  return files
}

/** 去掉注释，避免说明文字里的关键词被当成实际使用 */
function stripComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[ \t])\/\/.*$/gm, '$1')
}

const results = []
function runCheck(title, fn) {
  try {
    results.push({ title, errors: fn() })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    results.push({ title, errors: [`检查执行失败：${message}`] })
  }
}

runCheck('禁用 inert / aria-hidden 隐藏控件', () => {
  const errors = []
  for (const file of walk(RENDERER, ['.ts', '.tsx', '.css'])) {
    const text = stripComments(readFileSync(file, 'utf8'))
    if (/\binert\b/.test(text)) errors.push(`${rel(file)} 含 inert`)
    if (text.includes('aria-hidden')) errors.push(`${rel(file)} 含 aria-hidden`)
  }
  return errors
})

runCheck('错误处理统一走 explainError', () => {
  const errors = []
  const files = walk(RENDERER, ['.ts', '.tsx']).filter(
    (file) => !/\.test\./.test(file) && !rel(file).endsWith('lib/errorHint.ts')
  )
  for (const file of files) {
    const text = readFileSync(file, 'utf8')
    if (/as Error\)\??\.message/.test(text)) errors.push(`${rel(file)} 直出 Error.message`)
    if (text.includes('Error invoking remote method')) errors.push(`${rel(file)} 含 IPC 错误前缀`)
    if (/function (?:errorText|cleanError|explainError)\(/.test(text)) {
      errors.push(`${rel(file)} 手写错误清洗`)
    }
  }
  return errors
})

runCheck('check-contrast 覆盖 faint / accent-emphasis 矩阵', () => {
  const text = readFileSync(join(ROOT, 'scripts', 'check-contrast.mjs'), 'utf8')
  const required = [
    "['faint/bg'",
    "['faint/chrome'",
    "['muted/panel-2'",
    "['accent-emphasis/panel'"
  ]
  return required
    .filter((token) => !text.includes(token))
    .map((token) => `scripts/check-contrast.mjs 缺少检查项 ${token}`)
})

runCheck('模态弹层带 role="dialog"', () => {
  const errors = []
  const modalClass = /fixed\s+inset-0\s+z-(?:50|\[60\]|\[70\])\s+grid/
  for (const file of walk(RENDERER, ['.tsx'])) {
    const text = readFileSync(file, 'utf8')
    if (modalClass.test(text) && !/role=["']dialog["']/.test(text)) {
      errors.push(`${rel(file)} 有模态弹层类名但缺少 role="dialog"`)
    }
  }
  return errors
})

runCheck('帮助快捷键文案与实现一致', () => {
  const errors = []
  // 6-F 起帮助文案迁入中文字典（shell.help.*），一并读取字典分片，避免与显示文案脱节
  const help =
    readFileSync(join(RENDERER, 'components', 'HelpDialog.tsx'), 'utf8') +
    readFileSync(join(ROOT, 'src', 'shared', 'i18n', 'zh', 'shell.ts'), 'utf8')
  const globalKeys = readFileSync(join(RENDERER, 'hooks', 'useGlobalKeys.ts'), 'utf8')
  const shortcuts = readFileSync(join(RENDERER, 'hooks', 'useShortcuts.ts'), 'utf8')
  const helpTokens = [
    ['撤销', '+ Z'],
    ['视图切换', '+ 1 / 2 / 3'],
    ['搜索', '+ F'],
    ['设置', '+ ,'],
    ['刷新', 'F5'],
    ['全屏', 'F11'],
    ['灯箱沉浸', '` 切换沉浸']
  ]
  for (const [label, token] of helpTokens) {
    if (!help.includes(token)) errors.push(`HelpDialog 缺少「${label}」文案（${token}）`)
  }
  const implTokens = [
    [globalKeys, 'Ctrl+1/2/3', ["event.key === '1'", "event.key === '2'", "event.key === '3'"]],
    [globalKeys, 'Ctrl+F', ["toLowerCase() === 'f'"]],
    [globalKeys, 'Ctrl+,', ["event.key === ','"]],
    [globalKeys, 'F5', ["event.key === 'F5'"]],
    [globalKeys, 'F11', ["event.key === 'F11'"]],
    [shortcuts, 'Ctrl+Z', ["toLowerCase() === 'z'"]]
  ]
  for (const [text, label, tokens] of implTokens) {
    for (const token of tokens) {
      if (!text.includes(token)) errors.push(`快捷键实现缺少「${label}」（${token}）`)
    }
  }
  // 灯箱：沉浸键是反引号；Tab 必须留给焦点导航，不许再被快捷键拦截（2026-12-15 裁定）
  const lightbox = readFileSync(join(RENDERER, 'components', 'Lightbox.tsx'), 'utf8')
  if (!lightbox.includes("e.key === '`'")) errors.push('Lightbox 缺少「沉浸切换」反引号键实现')
  if (lightbox.includes("e.key === 'Tab'")) errors.push('Lightbox 不应拦截 Tab：Tab 必须留给焦点导航')
  return errors
})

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
console.log(bad ? `\n${bad} 处不达标` : '\n界面守卫全部通过 ✓')
process.exitCode = bad ? 1 : 0
