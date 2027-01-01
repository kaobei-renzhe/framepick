import type {
  DeliveryFileEntry,
  DeliveryManifest,
  DeliveryScope,
  FinalsExportFailure,
  FinalsExportFile,
  FinalsExportMode,
  ProjectStats
} from '../../shared/types'

export const MODE_LABEL: Record<FinalsExportMode, string> = {
  jpeg: 'JPEG',
  png: 'PNG',
  webp: 'WebP',
  copy: '原件复制'
}

const SCOPE_LABEL: Record<DeliveryScope, string> = {
  selected: '客户要的成片',
  all: '全部成片'
}

function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

export function safeName(name: string): string {
  const cleaned = String(name ?? '')
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_')
    .trim()
    .replace(/[. ]+$/g, '')
    .slice(0, 60)
    .trim()
  return cleaned || '项目'
}

export function formatDate(timestamp: number): string {
  const date = new Date(timestamp)
  return `${date.getFullYear()}${pad2(date.getMonth() + 1)}${pad2(date.getDate())}`
}

export function formatDateTime(timestamp: number): string {
  const date = new Date(timestamp)
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`
}

export function formatSize(bytes: number): string {
  if (bytes >= 1048576) return `${(bytes / 1048576).toFixed(1)} MB`
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

export function bundleDirName(projectName: string, now: number): string {
  return `拾帧交付_${safeName(projectName)}_${formatDate(now)}`
}

export function manifestText(manifest: DeliveryManifest): string {
  const lines: string[] = [
    '拾帧 · 交付清单',
    `项目：${manifest.project.name}`,
    `客户：${manifest.project.client || '—'}`,
    `交付时间：${formatDateTime(manifest.exportedAt)}`,
    `交付范围：${SCOPE_LABEL[manifest.scope]}（${manifest.scopeTotal} 张）`,
    `导出设置：${MODE_LABEL[manifest.mode]}`,
    '',
    `成片（${manifest.files.length} 张 · ${formatSize(manifest.totalBytes)}）`
  ]
  manifest.files.forEach((file, index) => {
    const dims = file.width && file.height ? `${file.width}×${file.height}` : '原件'
    const no = String(index + 1).padStart(3, '0')
    lines.push(
      `${no}  ${file.file}  原片：${file.original ?? '—'}  ${formatSize(file.bytes)}  ${dims}`
    )
  })
  if (manifest.failed.length > 0) {
    lines.push('', `未导出（${manifest.failed.length} 张）`)
    for (const item of manifest.failed) lines.push(`- ${item.name}：${item.message}`)
  }
  const stats = manifest.stats
  lines.push(
    '',
    `项目概览：入围 ${stats.originals} · 已修 ${stats.retouchedOriginals} · 已选 ${stats.selected} · 成片 ${stats.retouched} · 待配对 ${stats.pendingPairing}`
  )
  return `${lines.join('\n')}\n`
}

/** 写后回读校验：txt 非空、JSON 可解析、files 是数组且张数与导出结果一致；全程不抛错 */
export function verifyBundleManifest(
  jsonText: string,
  txt: string,
  fileCount: number
): { ok: boolean; reason: string | null } {
  if (!txt.trim()) return { ok: false, reason: '交付清单.txt 为空' }
  let parsed: unknown
  try {
    parsed = JSON.parse(jsonText)
  } catch {
    return { ok: false, reason: '交付清单.json 无法解析' }
  }
  const files = (parsed as { files?: unknown } | null)?.files
  if (!Array.isArray(files)) return { ok: false, reason: '交付清单.json 缺少文件列表' }
  if (files.length !== fileCount) return { ok: false, reason: '交付清单.json 张数不一致' }
  return { ok: true, reason: null }
}

export interface BuildManifestInput {
  project: { id: number; name: string; client: string; stats: ProjectStats }
  result: { files: FinalsExportFile[]; failed: FinalsExportFailure[]; bytes: number }
  scope: DeliveryScope
  scopeTotal: number
  mode: FinalsExportMode
  exportedAt: number
  originalNames: Map<number, string | null>
}

export function buildManifest(input: BuildManifestInput): DeliveryManifest {
  const files: DeliveryFileEntry[] = input.result.files.map((file) => ({
    file: file.file,
    original: input.originalNames.get(file.id) ?? null,
    bytes: file.bytes,
    width: file.width,
    height: file.height
  }))
  return {
    version: 1,
    app: 'framepick',
    project: {
      id: input.project.id,
      name: input.project.name,
      client: input.project.client
    },
    exportedAt: input.exportedAt,
    scope: input.scope,
    scopeTotal: input.scopeTotal,
    mode: input.mode,
    files,
    failed: input.result.failed,
    totalBytes: input.result.bytes,
    stats: input.project.stats
  }
}
