import type { ExifData } from '../../shared/types'

export interface MatchItem {
  id: number
  name: string
  exif?: ExifData | null
}

export type MatchMethod = 'explicit' | 'basename' | 'exif'
export type MatchReason = 'basename' | 'exif'

export interface LinkedMatch {
  retouchedId: number
  status: 'linked'
  method: MatchMethod
  confidence: number
  originalId: number
  candidates: number[]
}

export interface AmbiguousMatch {
  retouchedId: number
  status: 'ambiguous'
  reason: MatchReason
  candidates: number[]
}

export interface UnmatchedMatch {
  retouchedId: number
  status: 'unmatched'
  candidates: number[]
}

export type MatchOutcome = LinkedMatch | AmbiguousMatch | UnmatchedMatch

export interface MatchSummary {
  linked: { explicit: number; basename: number; exif: number }
  ambiguous: number
  unmatched: number
  pending: number
  multiPerOriginal: number
  linkedOriginalIds: number[]
  originalsWithoutRetouched: number
}

export interface CandidateMatch {
  itemId: number
  reason: MatchReason
}

export interface ExifFingerprint {
  takenAt: string
  camera: string
  focal: string
  aperture: string
  shutter: string
}

export interface ExifLike {
  takenAt?: string
  camera?: string
  focal?: string
  aperture?: string
  shutter?: string
}

/** 去目录、去最后一个扩展名、trim、小写 */
export function normalizeStem(name: string): string {
  const base = String(name ?? '')
    .split(/[\\/]/)
    .pop() ?? ''
  const dot = base.lastIndexOf('.')
  const stem = dot > 0 ? base.slice(0, dot) : base
  return stem.trim().toLowerCase()
}

const SUFFIX_RE = /(?:[ _-])*(?:成片|edit|retouched|final)$/i
const INDEX_RE = /[ _-]*[(（]\d+[)）]$/

/** 循环剥离容错后缀与序号；剥到空串时回退原值，不误剥 -v2 / _copy */
export function stripSuffixes(stem: string): string {
  const original = String(stem ?? '').trim()
  let current = original
  for (;;) {
    const next = current.replace(SUFFIX_RE, '').replace(INDEX_RE, '').trim()
    if (next === current) break
    if (!next) return original
    current = next
  }
  return current || original
}

function normalizeTakenAt(value: unknown): string {
  const text = String(value ?? '').trim()
  if (!text) return ''
  const time = Date.parse(text)
  if (Number.isFinite(time)) {
    return new Date(Math.floor(time / 1000) * 1000).toISOString().slice(0, 19)
  }
  const match = text.match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}:\d{2})/)
  return match ? `${match[1]}T${match[2]}` : text
}

export function parseExif(raw: unknown): ExifData | null {
  if (!raw) return null
  if (typeof raw === 'object') return raw as ExifData
  if (typeof raw !== 'string' || !raw.trim()) return null
  try {
    const parsed = JSON.parse(raw) as unknown
    return parsed && typeof parsed === 'object' ? (parsed as ExifData) : null
  } catch {
    return null
  }
}

export function exifFingerprint(exif?: ExifLike | ExifData | null): ExifFingerprint {
  const source = (exif ?? {}) as ExifLike
  return {
    takenAt: normalizeTakenAt(source.takenAt),
    camera: String(source.camera ?? '')
      .trim()
      .toLowerCase(),
    focal: String(source.focal ?? '').trim(),
    aperture: String(source.aperture ?? '').trim(),
    shutter: String(source.shutter ?? '').trim()
  }
}

/** takenAt 截秒相等 + camera 非空相等 + focal/aperture/shutter 至少 2 项非空且相等 */
export function exifMatches(a?: ExifLike | ExifData | null, b?: ExifLike | ExifData | null): boolean {
  const left = exifFingerprint(a)
  const right = exifFingerprint(b)
  if (!left.takenAt || left.takenAt !== right.takenAt) return false
  if (!left.camera || left.camera !== right.camera) return false
  let matched = 0
  for (const key of ['focal', 'aperture', 'shutter'] as const) {
    if (left[key] && right[key] && left[key] === right[key]) matched++
  }
  return matched >= 2
}

interface PreparedItem {
  id: number
  exact: string
  key: string
  fingerprint: ExifFingerprint
}

function prepare(items: MatchItem[]): PreparedItem[] {
  return items.map((item) => {
    const exact = normalizeStem(item.name)
    return {
      id: item.id,
      exact,
      key: stripSuffixes(exact),
      fingerprint: exifFingerprint(item.exif)
    }
  })
}

function uniqueIds(items: PreparedItem[]): number[] {
  return [...new Set(items.map((item) => item.id))]
}

/**
 * 四档先到先得：explicit(1) → basename(0.85) → exif(0.8) → unmatched。
 * 多候选不自动选，落 ambiguous 待人工配对。
 */
export function matchRetouched(originals: MatchItem[], retouched: MatchItem[]): MatchOutcome[] {
  const preparedOriginals = prepare(originals)
  return retouched.map((item) => {
    const exact = normalizeStem(item.name)
    const key = stripSuffixes(exact)
    const fingerprint = exifFingerprint(item.exif)

    const explicit = preparedOriginals.filter((original) => original.exact === exact)
    if (explicit.length > 0) {
      const ids = uniqueIds(explicit)
      if (ids.length === 1) {
        return {
          retouchedId: item.id,
          status: 'linked',
          method: 'explicit',
          confidence: 1,
          originalId: ids[0],
          candidates: ids
        }
      }
      return { retouchedId: item.id, status: 'ambiguous', reason: 'basename', candidates: ids }
    }

    const basename = preparedOriginals.filter(
      (original) => original.exact !== exact && original.key === key
    )
    if (basename.length > 0) {
      const ids = uniqueIds(basename)
      if (ids.length === 1) {
        return {
          retouchedId: item.id,
          status: 'linked',
          method: 'basename',
          confidence: 0.85,
          originalId: ids[0],
          candidates: ids
        }
      }
      return { retouchedId: item.id, status: 'ambiguous', reason: 'basename', candidates: ids }
    }

    const byExif = preparedOriginals.filter((original) =>
      exifMatches(fingerprint, original.fingerprint)
    )
    if (byExif.length > 0) {
      const ids = uniqueIds(byExif)
      if (ids.length === 1) {
        return {
          retouchedId: item.id,
          status: 'linked',
          method: 'exif',
          confidence: 0.8,
          originalId: ids[0],
          candidates: ids
        }
      }
      return { retouchedId: item.id, status: 'ambiguous', reason: 'exif', candidates: ids }
    }
    return { retouchedId: item.id, status: 'unmatched', candidates: [] }
  })
}

export function summarizeMatches(outcomes: MatchOutcome[], originals: MatchItem[]): MatchSummary {
  const linked = { explicit: 0, basename: 0, exif: 0 }
  let ambiguous = 0
  let unmatched = 0
  const counts = new Map<number, number>()
  for (const outcome of outcomes) {
    if (outcome.status === 'linked') {
      linked[outcome.method] += 1
      counts.set(outcome.originalId, (counts.get(outcome.originalId) ?? 0) + 1)
    } else if (outcome.status === 'ambiguous') ambiguous += 1
    else unmatched += 1
  }
  const originalIds = new Set(originals.map((item) => item.id))
  const linkedOriginalIds = [...counts.keys()]
    .filter((id) => originalIds.has(id))
    .sort((a, b) => a - b)
  const multiPerOriginal = linkedOriginalIds.filter((id) => (counts.get(id) ?? 0) >= 2).length
  const originalsWithoutRetouched = originals.filter((item) => !counts.has(item.id)).length
  return {
    linked,
    ambiguous,
    unmatched,
    pending: ambiguous + unmatched,
    multiPerOriginal,
    linkedOriginalIds,
    originalsWithoutRetouched
  }
}

/** 按同样先到先得规则重算候选集合，reason 只有 basename / exif */
export function candidatesFor(originals: MatchItem[], retouched: MatchItem): CandidateMatch[] {
  const preparedOriginals = prepare(originals)
  const exact = normalizeStem(retouched.name)
  const key = stripSuffixes(exact)
  const explicit = preparedOriginals.filter((original) => original.exact === exact)
  if (explicit.length > 0) {
    return [...new Set(explicit.map((original) => original.id))].map((itemId) => ({
      itemId,
      reason: 'basename' as const
    }))
  }
  const basename = preparedOriginals.filter(
    (original) => original.exact !== exact && original.key === key
  )
  if (basename.length > 0) {
    return [...new Set(basename.map((original) => original.id))].map((itemId) => ({
      itemId,
      reason: 'basename' as const
    }))
  }
  const fingerprint = exifFingerprint(retouched.exif)
  const byExif = preparedOriginals.filter((original) =>
    exifMatches(fingerprint, original.fingerprint)
  )
  return [...new Set(byExif.map((original) => original.id))].map((itemId) => ({
    itemId,
    reason: 'exif' as const
  }))
}
