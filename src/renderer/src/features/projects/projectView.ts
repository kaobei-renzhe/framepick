import type {
  BackfillReport,
  ImportProgress,
  PairCandidate,
  ProjectChip,
  ProjectPhoto,
  ProjectStats
} from '@shared/types'
import { translate, type Locale, type MessageKey } from '@shared/i18n'
import { getLocale } from '../../lib/i18n'

export type ProjectFlowKey = 'originals' | 'retouchedOriginals' | 'selected' | 'delivered'

const FLOW_KEYS: ProjectFlowKey[] = ['originals', 'retouchedOriginals', 'selected', 'delivered']
const CHIP_IDS: ProjectChip[] = ['original', 'retouched', 'pending', 'delivered']

const STEP_LABEL_KEY: Record<ProjectFlowKey, MessageKey> = { originals: 'flow.projects.steps.originals', retouchedOriginals: 'flow.projects.steps.retouchedOriginals', selected: 'flow.projects.steps.selected', delivered: 'flow.projects.steps.delivered' }

const CHIP_LABEL_KEY: Record<ProjectChip, MessageKey> = { original: 'flow.projects.chips.original', retouched: 'flow.projects.chips.retouched', pending: 'flow.projects.chips.pending', delivered: 'flow.projects.chips.delivered' }

const CHIP_EMPTY_KEY: Record<ProjectChip, MessageKey> = { original: 'flow.projects.photosEmpty.original', retouched: 'flow.projects.photosEmpty.retouched', pending: 'flow.projects.photosEmpty.pending', delivered: 'flow.projects.photosEmpty.delivered' }

const SOURCE_BADGE_KEY: Record<string, MessageKey> = { explicit: 'flow.projects.sourceBadges.explicit', basename: 'flow.projects.sourceBadges.basename', exif: 'flow.projects.sourceBadges.exif', manual: 'flow.projects.sourceBadges.manual', pending: 'flow.projects.sourceBadges.pending' }

export function projectFlowSteps(
  stats: ProjectStats,
  locale: Locale = getLocale()
): Array<{ key: ProjectFlowKey; label: string; value: number }> {
  return FLOW_KEYS.map((key) => ({
    key,
    label: translate(locale, STEP_LABEL_KEY[key]),
    value: stats[key]
  }))
}

export function projectChips(
  locale: Locale = getLocale()
): Array<{ id: ProjectChip; label: string }> {
  return CHIP_IDS.map((id) => ({ id, label: translate(locale, CHIP_LABEL_KEY[id]) }))
}

export function projectStatsLine(stats: ProjectStats, locale: Locale = getLocale()): string {
  return translate(locale, 'flow.projects.statsLine', {
    originals: stats.originals,
    retouchedOriginals: stats.retouchedOriginals,
    selected: stats.selected,
    delivered: stats.delivered
  })
}

export function projectPhotoEmptyText(chip: ProjectChip, locale: Locale = getLocale()): string {
  return translate(locale, CHIP_EMPTY_KEY[chip])
}

export function ungroupedHintText(count: number, locale: Locale = getLocale()): string {
  return count > 0
    ? translate(locale, 'flow.projects.ungroupedHint')
    : translate(locale, 'flow.projects.ungroupedNone')
}

export function nameError(name: string, locale: Locale = getLocale()): string | null {
  const trimmed = name.trim()
  if (!trimmed) return translate(locale, 'flow.projects.nameRequired')
  if (trimmed.length > 120) return translate(locale, 'flow.projects.nameTooLong')
  return null
}

/** 新建提交按钮是否可用：名称合法 + 对应来源已选好照片 / 文件夹 */
export function canCreateProject(
  name: string,
  source: 'library' | 'folder',
  selectedCount: number,
  dir: string | null
): boolean {
  if (nameError(name)) return false
  if (source === 'library') return selectedCount > 0
  return Boolean(dir && dir.trim())
}

export function canSubmitEdit(name: string, note: string): boolean {
  return !nameError(name) && note.trim().length <= 500
}

export function importProgressText(
  progress: ImportProgress | null,
  locale: Locale = getLocale()
): string {
  if (!progress || progress.phase === 'scanning' || progress.total === 0) {
    return translate(locale, 'flow.projects.importScanning')
  }
  return translate(locale, 'flow.projects.importProgress', {
    done: progress.done,
    total: progress.total,
    current: progress.current ? ` · ${progress.current}` : ''
  })
}

export function importPercent(progress: ImportProgress | null): number {
  if (!progress || !progress.total) return 0
  return Math.min(100, Math.round((progress.done / progress.total) * 100))
}

export function backfillSummaryLines(
  report: BackfillReport,
  locale: Locale = getLocale()
): Array<{ key: string; text: string }> {
  const lines = [
    {
      key: 'claim',
      text: translate(locale, 'flow.projects.backfillClaimLine', {
        claimed: report.claimed,
        explicit: report.linked.explicit,
        basename: report.linked.basename,
        exif: report.linked.exif
      })
    },
    {
      key: 'pending',
      text: translate(locale, 'flow.projects.backfillPendingLine', {
        pending: report.pending,
        ambiguous: report.ambiguous,
        unmatched: report.unmatched
      })
    },
    {
      key: 'missing',
      text: translate(locale, 'flow.projects.backfillMissingLine', {
        count: report.originalsWithoutRetouched
      })
    },
    {
      key: 'multi',
      text: translate(locale, 'flow.projects.backfillMultiLine', {
        count: report.multiPerOriginal
      })
    }
  ]
  if (report.skippedExisting > 0) {
    lines.push({
      key: 'skippedExisting',
      text: translate(locale, 'flow.projects.backfillSkippedExistingLine', {
        count: report.skippedExisting
      })
    })
  }
  if (report.skippedOriginal > 0) {
    lines.push({
      key: 'skippedOriginal',
      text: translate(locale, 'flow.projects.backfillSkippedOriginalLine', {
        count: report.skippedOriginal
      })
    })
  }
  return lines
}

export function sourceBadgeText(
  photo: Pick<ProjectPhoto, 'role' | 'linkMethod' | 'derivedFrom'>,
  locale: Locale = getLocale()
): string | null {
  if (photo.role !== 'retouched') return null
  if (photo.derivedFrom === null || !photo.linkMethod) {
    return translate(locale, 'flow.projects.sourceBadges.pending')
  }
  return translate(
    locale,
    SOURCE_BADGE_KEY[photo.linkMethod] ?? 'flow.projects.sourceBadges.pending'
  )
}

export function candidateClueText(candidates: PairCandidate[], locale: Locale = getLocale()): string {
  if (candidates.length === 0) return translate(locale, 'flow.projects.pairingClueNone')
  const reason = candidates[0].reason ?? 'basename'
  if (reason === 'exif') {
    return candidates.length === 1
      ? translate(locale, 'flow.projects.pairingClueExifUnique')
      : translate(locale, 'flow.projects.pairingClueExifMulti', { count: candidates.length })
  }
  return candidates.length === 1
    ? translate(locale, 'flow.projects.pairingClueSameName', { name: candidates[0].name })
    : translate(locale, 'flow.projects.pairingClueSameNameMulti', { count: candidates.length })
}

export function multiBadgeText(count: number, locale: Locale = getLocale()): string | null {
  return count >= 2 ? translate(locale, 'flow.projects.multiRetouchedBadge', { count }) : null
}

export function existingRetouchedBadge(count: number, locale: Locale = getLocale()): string | null {
  return count > 0 ? translate(locale, 'flow.projects.pairingCandidateExisting', { count }) : null
}

export function pairProgressText(
  remaining: number,
  total: number,
  locale: Locale = getLocale()
): string {
  return translate(locale, 'flow.projects.pairingProgress', { remaining, total })
}

export function confidenceText(confidence: number | null): string {
  return confidence === null ? '' : `${Math.round(confidence * 100)}%`
}

export function canBackfill(originals: number): boolean {
  return originals > 0
}
