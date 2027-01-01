import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type {
  DeliveryBundleResult,
  DeliveryInput,
  DeliveryScope,
  FinalsExportInput,
  FinalsExportProgress,
  FinalsExportResult
} from '../../shared/types'
import { exportFinalsTo, type FinalsSource } from '../finals'
import { describeFsError } from '../fsErrors'
import { getItemFile, getItemsByIds } from '../repo'
import { getFinalsDefaults } from '../settings'
import { getProject, projectPhotos, setDelivered } from '../projects/store'
import { buildManifest, bundleDirName, manifestText, verifyBundleManifest } from './manifest'

const MAX_DELIVERY_ITEMS = 2000

function uniqueDir(parentDir: string, name: string): string {
  let candidate = join(parentDir, name)
  let index = 2
  while (existsSync(candidate)) {
    candidate = join(parentDir, `${name}-${index}`)
    index += 1
  }
  return candidate
}

/**
 * 项目一键打包交付：按 DB 口径选成片 → 导出到新建交付文件夹 → 写两份清单 →
 * 默认标记已交付。任何整体失败都清理本次新建目录并原样抛错。
 */
export async function bundleProject(
  input: DeliveryInput,
  parentDir: string,
  options: { now?: number; onProgress?: (progress: FinalsExportProgress) => void } = {}
): Promise<DeliveryBundleResult> {
  const projectId = Number(input?.projectId)
  const project = getProject(projectId)
  const candidates = projectPhotos({ projectId, chip: 'retouched' })
  if (candidates.length === 0) throw new Error('项目里还没有成片')

  const scope: DeliveryScope = input?.scope === 'all' ? 'all' : 'selected'
  const scoped = scope === 'selected' ? candidates.filter((photo) => photo.flag === 1) : candidates
  if (scope === 'selected' && scoped.length === 0) throw new Error('还没有客户要的成片')
  if (scoped.length > MAX_DELIVERY_ITEMS) throw new Error(`一次最多交付 ${MAX_DELIVERY_ITEMS} 张`)

  const ids = scoped.map((photo) => photo.id)
  const items = getItemsByIds(ids)
  if (items.length !== ids.length) throw new Error('有照片已经不在图库里，请刷新后再试')
  const itemById = new Map(items.map((item) => [item.id, item]))
  const sources: FinalsSource[] = scoped.map((photo) => {
    const item = itemById.get(photo.id)
    return {
      id: photo.id,
      name: item?.name ?? '',
      path: item?.path ?? '',
      file: item ? getItemFile(item.id) : null
    }
  })

  const defaults = getFinalsDefaults()
  const exportInput: FinalsExportInput = {
    itemIds: ids,
    mode: defaults.mode,
    maxEdge: defaults.maxEdge,
    quality: defaults.quality,
    naming: 'original',
    prefix: '',
    watermark: defaults.watermark,
    watermarkStyle: defaults.watermarkStyle,
    keepMetadata: defaults.keepMetadata,
    collision: 'rename'
  }
  const now = options.now ?? Date.now()
  const dir = uniqueDir(parentDir, bundleDirName(project.name, now))
  const exportDir = join(dir, '成片')
  mkdirSync(exportDir, { recursive: true })

  let result: FinalsExportResult
  try {
    result = await exportFinalsTo(exportInput, exportDir, sources, options.onProgress)
  } catch (error) {
    rmSync(dir, { recursive: true, force: true })
    throw new Error(describeFsError(error))
  }

  const derivedIds = [
    ...new Set(
      scoped
        .map((photo) => photo.derivedFrom)
        .filter((id): id is number => typeof id === 'number')
    )
  ]
  const originalItems = derivedIds.length > 0 ? getItemsByIds(derivedIds) : []
  const originalNameById = new Map(originalItems.map((item) => [item.id, item.name]))
  const originalNames = new Map<number, string | null>()
  for (const photo of scoped) {
    originalNames.set(
      photo.id,
      photo.derivedFrom !== null ? (originalNameById.get(photo.derivedFrom) ?? null) : null
    )
  }
  const manifest = buildManifest({
    project: {
      id: project.id,
      name: project.name,
      client: project.client,
      stats: project.stats
    },
    result,
    scope,
    scopeTotal: scoped.length,
    mode: exportInput.mode,
    exportedAt: now,
    originalNames
  })

  let updated = project
  try {
    writeFileSync(join(dir, '交付清单.json'), JSON.stringify(manifest, null, 2), 'utf8')
    writeFileSync(join(dir, '交付清单.txt'), manifestText(manifest), 'utf8')
    const readback = verifyBundleManifest(
      readFileSync(join(dir, '交付清单.json'), 'utf8'),
      readFileSync(join(dir, '交付清单.txt'), 'utf8'),
      manifest.files.length
    )
    if (!readback.ok) throw new Error(`写后回读失败：${readback.reason ?? '未知原因'}`)
    updated =
      input?.markDelivered !== false
        ? setDelivered({ projectId: project.id, delivered: true })
        : getProject(project.id)
  } catch (error) {
    rmSync(dir, { recursive: true, force: true })
    throw new Error(describeFsError(error))
  }

  return {
    dir,
    count: result.count,
    bytes: result.bytes,
    skipped: result.skipped,
    failed: result.failed,
    files: manifest.files,
    scope,
    scopeTotal: scoped.length,
    mode: exportInput.mode,
    deliveredAt: updated.deliveredAt,
    stats: updated.stats
  }
}
