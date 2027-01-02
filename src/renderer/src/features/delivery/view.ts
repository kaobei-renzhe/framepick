import type {
  DeliveryBundleResult,
  DeliveryScope,
  FinalsDefaults,
  FinalsExportFailure,
  FinalsExportMode,
  ProjectPhoto
} from '@shared/types'
import { translate, type Locale, type MessageKey } from '@shared/i18n'
import { getLocale } from '../../lib/i18n'

const MODE_LABEL_KEY: Record<FinalsExportMode, MessageKey> = {
  jpeg: 'flow.delivery.modeLabels.jpeg',
  png: 'flow.delivery.modeLabels.png',
  webp: 'flow.delivery.modeLabels.webp',
  copy: 'flow.delivery.modeLabels.copy'
}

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

export function modeLabel(mode: FinalsExportMode, locale: Locale = getLocale()): string {
  return translate(locale, MODE_LABEL_KEY[mode])
}

function edgeLabel(edge: number | null, locale: Locale): string {
  return edge === null
    ? translate(locale, 'flow.delivery.originalSize')
    : translate(locale, 'flow.delivery.edgeLabel', { edge })
}

export function settingsSummary(defaults: FinalsDefaults, locale: Locale = getLocale()): string {
  if (defaults.mode === 'copy') return translate(locale, 'flow.delivery.settingsCopy')
  const parts = [modeLabel(defaults.mode, locale), edgeLabel(defaults.maxEdge, locale)]
  if (defaults.mode !== 'png') {
    parts.push(translate(locale, 'flow.delivery.qualityLabel', { quality: defaults.quality }))
  }
  const watermark = defaults.watermark.trim()
  parts.push(
    watermark
      ? translate(locale, 'flow.delivery.watermarkLabel', { text: watermark })
      : translate(locale, 'flow.delivery.noWatermark')
  )
  parts.push(
    defaults.keepMetadata
      ? translate(locale, 'flow.delivery.keepMetadata')
      : translate(locale, 'flow.delivery.stripMetadata')
  )
  return parts.join(' · ')
}

export function scopeLabel(scope: DeliveryScope, count: number, locale: Locale = getLocale()): string {
  return scope === 'selected'
    ? translate(locale, 'flow.delivery.scopeSelectedLabel', { count })
    : translate(locale, 'flow.delivery.scopeAllLabel', { count })
}

export function bundleScopeLine(result: DeliveryBundleResult, locale: Locale = getLocale()): string {
  return translate(locale, 'flow.delivery.scopeLine', {
    label: scopeLabel(result.scope, result.scopeTotal, locale)
  })
}

export function verifyLine(
  result: { count: number; failed: FinalsExportFailure[] },
  locale: Locale = getLocale()
): string {
  const verifyFailed = result.failed.filter((item) => item.stage === 'verify').length
  return verifyFailed === 0
    ? translate(locale, 'flow.delivery.verifyPassed', { count: result.count })
    : translate(locale, 'flow.delivery.verifyFailedLine', { count: verifyFailed })
}

export function finalsFileDims(
  file: { width: number | null; height: number | null },
  locale: Locale = getLocale()
): string {
  return file.width && file.height
    ? `${file.width}×${file.height}`
    : translate(locale, 'flow.delivery.originalDims')
}
