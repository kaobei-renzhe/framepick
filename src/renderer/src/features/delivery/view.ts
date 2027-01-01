import type {
  DeliveryBundleResult,
  DeliveryScope,
  FinalsDefaults,
  FinalsExportFailure,
  FinalsExportMode,
  ProjectPhoto
} from '@shared/types'
import { DELIVERY_COPY } from './copy'

export function retouchedSelectedCount(retouched: ProjectPhoto[]): number {
  return retouched.filter((photo) => photo.flag === 1).length
}

export function defaultScope(selected: number): DeliveryScope {
  return selected > 0 ? 'selected' : 'all'
}

export function scopeCount(scope: DeliveryScope, selected: number, all: number): number {
  return scope === 'selected' ? selected : all
}

export function canSubmitBundle(scope: DeliveryScope, selected: number, all: number): boolean {
  return scopeCount(scope, selected, all) > 0
}

export function modeLabel(mode: FinalsExportMode): string {
  return DELIVERY_COPY.modeLabels[mode]
}

export function settingsSummary(defaults: FinalsDefaults): string {
  if (defaults.mode === 'copy') return DELIVERY_COPY.settingsCopy
  const parts = [
    modeLabel(defaults.mode),
    DELIVERY_COPY.edgeLabel(defaults.maxEdge)
  ]
  if (defaults.mode !== 'png') parts.push(DELIVERY_COPY.qualityLabel(defaults.quality))
  const watermark = defaults.watermark.trim()
  parts.push(watermark ? DELIVERY_COPY.watermarkLabel(watermark) : DELIVERY_COPY.noWatermark)
  parts.push(defaults.keepMetadata ? DELIVERY_COPY.keepMetadata : DELIVERY_COPY.stripMetadata)
  return parts.join(' · ')
}

export function scopeLabel(scope: DeliveryScope, count: number): string {
  return scope === 'selected'
    ? DELIVERY_COPY.scopeSelectedLabel(count)
    : DELIVERY_COPY.scopeAllLabel(count)
}

export function bundleScopeLine(result: DeliveryBundleResult): string {
  return DELIVERY_COPY.scopeLine(scopeLabel(result.scope, result.scopeTotal))
}

export function verifyLine(result: { count: number; failed: FinalsExportFailure[] }): string {
  const verifyFailed = result.failed.filter((item) => item.stage === 'verify').length
  return verifyFailed === 0
    ? DELIVERY_COPY.verifyPassed(result.count)
    : DELIVERY_COPY.verifyFailedLine(verifyFailed)
}

export function finalsFileDims(file: { width: number | null; height: number | null }): string {
  return file.width && file.height
    ? `${file.width}×${file.height}`
    : DELIVERY_COPY.originalDims
}
