import type { PickReplyPreview } from '../shared/types'

/**
 * 客户回传的文本是给人看的，不是 JSON：
 * 中文逗号、换行、多余空格、全角数字都可能出现。这里只认编号与分段标签，别的全部忽略。
 */
const SECTION_RE =
  /((?<!不)要修的?|(?<!不)要的?|不要的?|备注)\s*(?:[（(]\s*\d+\s*张\s*[）)])?\s*[：:]|【选片结果】|客户\s*[：:]/g

type MarkerKind = 'keep' | 'fix' | 'reject' | 'note' | 'boundary'

function normalizeDigits(text: string): string {
  return text.replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
}

function markerKind(label: string | undefined): MarkerKind {
  if (!label) return 'boundary'
  if (label === '备注') return 'note'
  if (label.startsWith('不要')) return 'reject'
  if (label.startsWith('要修')) return 'fix'
  return 'keep'
}

function collectNumbers(text: string): number[] {
  const seen = new Set<number>()
  const add = (value: number): void => {
    if (Number.isInteger(value) && value >= 1 && value <= 999) seen.add(value)
  }
  const cleaned = text.replace(/[（(]\s*无\s*[）)]/g, ' ')
  const re = /(\d+)\s*(?:[-~～—–至]\s*(\d+))?/g
  let match: RegExpExecArray | null
  while ((match = re.exec(cleaned))) {
    const start = Number(match[1])
    if (match[2] === undefined) {
      add(start)
      continue
    }
    const end = Number(match[2])
    if (start >= 1 && start <= 999 && end >= 1 && end <= 999) {
      const lo = Math.min(start, end)
      const hi = Math.max(start, end)
      const capped = Math.min(hi, lo + 998)
      for (let value = lo; value <= capped; value++) seen.add(value)
    } else {
      add(start)
      add(end)
    }
  }
  return [...seen].sort((a, b) => a - b)
}

function mergeNumbers(left: number[], right: number[]): number[] {
  return [...new Set([...left, ...right])].sort((a, b) => a - b)
}

/**
 * 解析「要 / 要修 / 不要 / 备注」分段，兼容旧 HTML 固定格式与新灵活写法；
 * keep / fix / reject 保留原始收集（去重升序），不做跨段仲裁。
 */
export function parsePickReply(text: string): PickReplyPreview {
  const source = normalizeDigits(String(text ?? ''))
  const markers: Array<{ kind: MarkerKind; start: number; end: number }> = []
  SECTION_RE.lastIndex = 0
  let found: RegExpExecArray | null
  while ((found = SECTION_RE.exec(source))) {
    markers.push({
      kind: markerKind(found[1]),
      start: found.index,
      end: found.index + found[0].length
    })
  }

  let keep: number[] = []
  let fix: number[] = []
  let reject: number[] = []
  let rejectRest = /其余不要/.test(source)
  let note = ''
  for (let i = 0; i < markers.length; i++) {
    const marker = markers[i]
    if (marker.kind === 'boundary') continue
    if (marker.kind === 'note') {
      const value = source.slice(marker.end).trim()
      note = !value || value === '（无）' || value === '(无)' ? '' : value.slice(0, 1000)
      break
    }
    const end = i + 1 < markers.length ? markers[i + 1].start : source.length
    const content = source.slice(marker.end, end)
    if (marker.kind === 'reject') {
      if (/其余(?:的)?/.test(content)) {
        rejectRest = true
        reject = mergeNumbers(reject, collectNumbers(content.replace(/其余(?:的)?/g, ' ')))
      } else {
        reject = mergeNumbers(reject, collectNumbers(content))
      }
    } else if (marker.kind === 'keep') {
      keep = mergeNumbers(keep, collectNumbers(content))
    } else {
      fix = mergeNumbers(fix, collectNumbers(content))
    }
  }
  return { keep, fix, reject, unmatched: [], rejectRest, note, total: 0 }
}
