import type {
  BackfillReport,
  ImportProgress,
  PairCandidate,
  ProjectChip,
  ProjectPhoto,
  ProjectStats
} from '@shared/types'
import { PROJECTS_COPY } from './copy'

export type ProjectFlowKey = 'originals' | 'retouchedOriginals' | 'selected' | 'delivered'

const FLOW_KEYS: ProjectFlowKey[] = ['originals', 'retouchedOriginals', 'selected', 'delivered']
const CHIP_IDS: ProjectChip[] = ['original', 'retouched', 'pending', 'delivered']

export function projectFlowSteps(
  stats: ProjectStats
): Array<{ key: ProjectFlowKey; label: string; value: number }> {
  return FLOW_KEYS.map((key) => ({
    key,
    label: PROJECTS_COPY.steps[key],
    value: stats[key]
  }))
}

export function projectChips(): Array<{ id: ProjectChip; label: string }> {
  return CHIP_IDS.map((id) => ({ id, label: PROJECTS_COPY.chips[id] }))
}

export function projectStatsLine(stats: ProjectStats): string {
  return PROJECTS_COPY.statsLine(stats)
}

export function projectPhotoEmptyText(chip: ProjectChip): string {
  return PROJECTS_COPY.photosEmpty[chip]
}

export function ungroupedHintText(count: number): string {
  return count > 0 ? PROJECTS_COPY.ungroupedHint : PROJECTS_COPY.ungroupedNone
}

export function nameError(name: string): string | null {
  const trimmed = name.trim()
  if (!trimmed) return PROJECTS_COPY.nameRequired
  if (trimmed.length > 120) return PROJECTS_COPY.nameTooLong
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

export function importProgressText(progress: ImportProgress | null): string {
  if (!progress || progress.phase === 'scanning' || progress.total === 0) {
    return PROJECTS_COPY.importScanning
  }
  return PROJECTS_COPY.importProgress(progress.done, progress.total, progress.current)
}

export function importPercent(progress: ImportProgress | null): number {
  if (!progress || !progress.total) return 0
  return Math.min(100, Math.round((progress.done / progress.total) * 100))
}

export function backfillSummaryLines(
  report: BackfillReport
): Array<{ key: string; text: string }> {
  const lines = [
    {
      key: 'claim',
      text: PROJECTS_COPY.backfillClaimLine(
        report.claimed,
        report.linked.explicit,
        report.linked.basename,
        report.linked.exif
      )
    },
    {
      key: 'pending',
      text: PROJECTS_COPY.backfillPendingLine(
        report.pending,
        report.ambiguous,
        report.unmatched
      )
    },
    { key: 'missing', text: PROJECTS_COPY.backfillMissingLine(report.originalsWithoutRetouched) },
    { key: 'multi', text: PROJECTS_COPY.backfillMultiLine(report.multiPerOriginal) }
  ]
  if (report.skippedExisting > 0) {
    lines.push({
      key: 'skippedExisting',
      text: PROJECTS_COPY.backfillSkippedExistingLine(report.skippedExisting)
    })
  }
  if (report.skippedOriginal > 0) {
    lines.push({
      key: 'skippedOriginal',
      text: PROJECTS_COPY.backfillSkippedOriginalLine(report.skippedOriginal)
    })
  }
  return lines
}

export function sourceBadgeText(
  photo: Pick<ProjectPhoto, 'role' | 'linkMethod' | 'derivedFrom'>
): string | null {
  if (photo.role !== 'retouched') return null
  if (photo.derivedFrom === null || !photo.linkMethod) return PROJECTS_COPY.sourceBadges.pending
  return PROJECTS_COPY.sourceBadges[photo.linkMethod] ?? PROJECTS_COPY.sourceBadges.pending
}

export function candidateClueText(candidates: PairCandidate[]): string {
  if (candidates.length === 0) return PROJECTS_COPY.pairingClueNone
  const reason = candidates[0].reason ?? 'basename'
  if (reason === 'exif') {
    return candidates.length === 1
      ? PROJECTS_COPY.pairingClueExifUnique
      : PROJECTS_COPY.pairingClueExifMulti(candidates.length)
  }
  return candidates.length === 1
    ? PROJECTS_COPY.pairingClueSameName(candidates[0].name)
    : PROJECTS_COPY.pairingClueSameNameMulti(candidates.length)
}

export function multiBadgeText(count: number): string | null {
  return count >= 2 ? PROJECTS_COPY.multiRetouchedBadge(count) : null
}

export function existingRetouchedBadge(count: number): string | null {
  return count > 0 ? PROJECTS_COPY.pairingCandidateExisting(count) : null
}

export function pairProgressText(remaining: number, total: number): string {
  return PROJECTS_COPY.pairingProgress(remaining, total)
}

export function confidenceText(confidence: number | null): string {
  return confidence === null ? '' : PROJECTS_COPY.pairingConfidence(confidence)
}

export function canBackfill(originals: number): boolean {
  return originals > 0
}
