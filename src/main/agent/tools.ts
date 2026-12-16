import { FLAG_FILTER_NOT_PICKED } from '../../shared/types'
import type { ExifData, FilterState } from '../../shared/types'
import {
  addToFolder,
  bulkUpdate,
  createTag,
  findDuplicates,
  getItem,
  getItemsByIds,
  listFolders,
  listItems,
  listSmart,
  listTags,
  saveSmart,
  setTag,
  stats
} from '../repo'
import { AGENT_TOOL_METAS, findAgentToolMeta, type AgentJsonSchema, type AgentToolMeta } from './catalog'
import { AgentToolError, invalidParams } from './errors'

export type AgentTool = AgentToolMeta & {
  handler: (args: Record<string, unknown>) => unknown | Promise<unknown>
}

type Handler = (args: Record<string, unknown>) => unknown | Promise<unknown>

/* ─────────────── 入参校验（白名单 + 类型/范围/长度） ─────────────── */

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function matchesType(type: string, value: unknown): boolean {
  switch (type) {
    case 'string':
      return typeof value === 'string'
    case 'integer':
      return typeof value === 'number' && Number.isInteger(value)
    case 'number':
      return typeof value === 'number' && Number.isFinite(value)
    case 'boolean':
      return typeof value === 'boolean'
    case 'array':
      return Array.isArray(value)
    case 'object':
      return isPlainObject(value)
    default:
      return false
  }
}

function validateValue(schema: AgentJsonSchema, value: unknown, path: string): unknown {
  const types = Array.isArray(schema.type) ? schema.type : [schema.type]
  if (!types.some((type) => matchesType(type, value))) {
    throw invalidParams(`${path} 类型不对，期望 ${types.join(' 或 ')}`)
  }
  if (schema.enum && !schema.enum.includes(value as string | number)) {
    throw invalidParams(`${path} 只能是 ${schema.enum.join(' / ')} 之一`)
  }
  if (typeof value === 'string') {
    if (schema.minLength !== undefined && value.length < schema.minLength) {
      throw invalidParams(`${path} 至少 ${schema.minLength} 个字符`)
    }
    if (schema.maxLength !== undefined && value.length > schema.maxLength) {
      throw invalidParams(`${path} 不能超过 ${schema.maxLength} 个字符`)
    }
  }
  if (typeof value === 'number') {
    if (schema.minimum !== undefined && value < schema.minimum) {
      throw invalidParams(`${path} 不能小于 ${schema.minimum}`)
    }
    if (schema.maximum !== undefined && value > schema.maximum) {
      throw invalidParams(`${path} 不能大于 ${schema.maximum}`)
    }
  }
  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems) {
      throw invalidParams(`${path} 至少需要 ${schema.minItems} 项`)
    }
    if (schema.maxItems !== undefined && value.length > schema.maxItems) {
      throw invalidParams(`${path} 最多 ${schema.maxItems} 项`)
    }
    if (schema.items) {
      return value.map((entry, index) => validateValue(schema.items!, entry, `${path}[${index}]`))
    }
    return value
  }
  if (isPlainObject(value)) {
    const properties = schema.properties ?? {}
    const prefix = path ? `${path}.` : ''
    for (const key of Object.keys(value)) {
      if (!(key in properties)) {
        throw invalidParams(`${prefix}${key} 不是支持的参数`)
      }
    }
    for (const key of schema.required ?? []) {
      if (!(key in value) || value[key] === undefined) {
        throw invalidParams(`缺少必填参数 ${prefix}${key}`)
      }
    }
    const out: Record<string, unknown> = {}
    for (const [key, propSchema] of Object.entries(properties)) {
      if (value[key] === undefined) continue
      out[key] = validateValue(propSchema, value[key], `${prefix}${key}`)
    }
    return out
  }
  return value
}

/** T7：按工具 inputSchema 白名单校验，未知字段、越界、超长一律抛 invalid_params */
export function validateAgentArgs(
  tool: Pick<AgentToolMeta, 'name' | 'inputSchema'>,
  raw: unknown
): Record<string, unknown> {
  const value = raw === undefined || raw === null ? {} : raw
  if (!isPlainObject(value)) {
    throw invalidParams(`${tool.name} 的参数必须是对象`)
  }
  return validateValue(tool.inputSchema, value, '') as Record<string, unknown>
}

/* ─────────────── 结果与参数小工具 ─────────────── */

function uniqueIds(raw: unknown): number[] {
  const list = Array.isArray(raw) ? (raw as number[]) : []
  return [...new Set(list)]
}

function assertItemsExist(ids: number[]): void {
  const found = new Set(getItemsByIds(ids).map((item) => item.id))
  const missing = ids.filter((id) => !found.has(id))
  if (missing.length === 0) return
  const shown = missing.slice(0, 10).join(', ')
  const more = missing.length > 10 ? ` 等 ${missing.length} 个` : ''
  throw new AgentToolError('not_found', `照片不存在：${shown}${more}`)
}

function flagLabel(flag: number): 'pick' | 'reject' | 'none' {
  if (flag === 1) return 'pick'
  if (flag === -1) return 'reject'
  return 'none'
}

function flagValue(flag: unknown): 1 | -1 | 0 {
  if (flag === 'pick') return 1
  if (flag === 'reject') return -1
  return 0
}

function flagFilterValue(flag: unknown): number | undefined {
  if (flag === 'pick') return 1
  if (flag === 'reject') return -1
  if (flag === 'none') return FLAG_FILTER_NOT_PICKED
  return undefined
}

function takenAtOf(item: { exif: ExifData | null; mtime: number }): string | null {
  if (item.exif?.takenAt) return item.exif.takenAt
  return item.mtime ? new Date(item.mtime).toISOString() : null
}

const EXIF_SUMMARY_KEYS: Array<keyof ExifData> = [
  'camera',
  'lens',
  'iso',
  'aperture',
  'shutter',
  'focal',
  'takenAt'
]

/** EXIF 只给摘要字段（≤ 20 个键），不把整份 EXIF 塞进模型上下文 */
function summarizeExif(exif: ExifData | null): Partial<ExifData> | null {
  if (!exif) return null
  const out: Partial<ExifData> = {}
  for (const key of EXIF_SUMMARY_KEYS) {
    if (exif[key] !== undefined) {
      ;(out as Record<string, unknown>)[key] = exif[key]
    }
  }
  return Object.keys(out).length ? out : null
}

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/

/** 解析 ISO 日期/时间；只写日期时按本地时区处理，dateTo 包含当天整天 */
function parseDateBound(raw: string, endOfDay: boolean): number {
  const value = raw.trim()
  const dateOnly = DATE_ONLY.exec(value)
  if (dateOnly) {
    const year = Number(dateOnly[1])
    const month = Number(dateOnly[2])
    const day = Number(dateOnly[3])
    const date = endOfDay
      ? new Date(year, month - 1, day, 23, 59, 59, 999)
      : new Date(year, month - 1, day, 0, 0, 0, 0)
    if (
      !Number.isFinite(date.getTime()) ||
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day
    ) {
      throw invalidParams(`日期不合法：${raw}`)
    }
    return date.getTime()
  }
  const ms = Date.parse(value)
  if (!Number.isFinite(ms)) throw invalidParams(`日期不合法：${raw}`)
  return ms
}

/* ─────────────── 只读工具（7 个） ─────────────── */

const READ_HANDLERS: Record<string, Handler> = {
  search_photos(args) {
    const filter: FilterState = { sort: 'added' }
    if (typeof args.query === 'string' && args.query.trim()) filter.query = args.query.trim()
    if (Array.isArray(args.tags)) filter.tagIds = [...new Set(args.tags as number[])]
    if (typeof args.folderId === 'number') filter.folderId = args.folderId
    if (typeof args.ratingMin === 'number') filter.minRating = args.ratingMin
    if (typeof args.flag === 'string') {
      const mapped = flagFilterValue(args.flag)
      if (mapped !== undefined) filter.flag = mapped
    }
    if (typeof args.dateFrom === 'string') filter.dateFrom = parseDateBound(args.dateFrom, false)
    if (typeof args.dateTo === 'string') filter.dateTo = parseDateBound(args.dateTo, true)
    if (filter.dateFrom !== undefined && filter.dateTo !== undefined && filter.dateFrom > filter.dateTo) {
      throw invalidParams('dateFrom 不能晚于 dateTo')
    }
    if (typeof args.camera === 'string' && args.camera.trim()) filter.camera = args.camera.trim()
    if (typeof args.lens === 'string' && args.lens.trim()) filter.lens = args.lens.trim()
    const limit = typeof args.limit === 'number' ? args.limit : 20
    const offset = typeof args.offset === 'number' ? args.offset : 0
    const { items, total } = listItems(filter, offset, limit)
    return {
      total,
      items: items.map((item) => ({
        id: item.id,
        name: item.name,
        path: item.path,
        rating: item.rating,
        flag: flagLabel(item.flag),
        tags: item.tags.map((tag) => tag.name),
        width: item.width,
        height: item.height,
        takenAt: takenAtOf(item)
      }))
    }
  },

  get_photo(args) {
    const id = args.id as number
    const item = getItem(id)
    if (!item) throw new AgentToolError('not_found', `照片不存在：${id}`)
    const folderNames = new Map(listFolders().map((folder) => [folder.id, folder.name]))
    return {
      id: item.id,
      name: item.name,
      path: item.path,
      ext: item.ext,
      size: item.size,
      width: item.width,
      height: item.height,
      rating: item.rating,
      flag: flagLabel(item.flag),
      note: item.note,
      missing: item.missing === 1,
      addedAt: item.addedAt,
      takenAt: takenAtOf(item),
      exif: summarizeExif(item.exif),
      tags: item.tags.map((tag) => tag.name),
      folders: item.folderIds
        .map((folderId) => ({ id: folderId, name: folderNames.get(folderId) ?? '' }))
        .filter((folder) => folder.name)
    }
  },

  list_tags() {
    return {
      tags: listTags().map((tag) => ({
        id: tag.id,
        name: tag.name,
        parentId: tag.parentId ?? null,
        count: tag.count
      }))
    }
  },

  list_folders() {
    return {
      folders: listFolders().map((folder) => ({
        id: folder.id,
        name: folder.name,
        parentId: folder.parentId,
        count: folder.count
      }))
    }
  },

  list_smart_folders() {
    return {
      smartFolders: listSmart().map((smart) => ({
        id: smart.id,
        name: smart.name,
        filter: smart.filter
      }))
    }
  },

  stats_overview() {
    const overview = stats()
    return {
      total: overview.total,
      missing: overview.missing,
      trashed: overview.trashed,
      tags: overview.tags,
      folders: overview.folders,
      smartFolders: listSmart().length,
      bytes: overview.bytes
    }
  },

  find_duplicates(args) {
    const limit = typeof args.limit === 'number' ? args.limit : 10
    const groups = findDuplicates()
    return {
      totalGroups: groups.length,
      groups: groups.slice(0, limit).map((group) => ({
        hash: group.hash,
        count: group.items.length,
        items: group.items.map((item) => ({
          id: item.id,
          name: item.name,
          path: item.path,
          size: item.size,
          width: item.width,
          height: item.height
        }))
      }))
    }
  }
}

/* ─────────────── 低级写工具（6 个） ─────────────── */

function normalizeSmartFilter(raw: unknown): FilterState {
  const input = isPlainObject(raw) ? raw : {}
  const filter: FilterState = {}
  if (typeof input.query === 'string' && input.query.trim()) filter.query = input.query.trim()
  if (Array.isArray(input.tagIds)) filter.tagIds = [...new Set(input.tagIds as number[])]
  if (typeof input.folderId === 'number') filter.folderId = input.folderId
  if (typeof input.minRating === 'number') filter.minRating = input.minRating
  if (typeof input.flag === 'string') {
    const mapped = flagFilterValue(input.flag)
    if (mapped !== undefined) filter.flag = mapped
  }
  if (typeof input.dateFrom === 'string') filter.dateFrom = parseDateBound(input.dateFrom, false)
  if (typeof input.dateTo === 'string') filter.dateTo = parseDateBound(input.dateTo, true)
  if (filter.dateFrom !== undefined && filter.dateTo !== undefined && filter.dateFrom > filter.dateTo) {
    throw invalidParams('dateFrom 不能晚于 dateTo')
  }
  if (typeof input.camera === 'string' && input.camera.trim()) filter.camera = input.camera.trim()
  if (typeof input.lens === 'string' && input.lens.trim()) filter.lens = input.lens.trim()
  if (typeof input.colorFamily === 'string') {
    filter.colorFamily = input.colorFamily as FilterState['colorFamily']
  }
  if (typeof input.orientation === 'string') {
    filter.orientation = input.orientation as FilterState['orientation']
  }
  if (typeof input.minAiScore === 'number') filter.minAiScore = input.minAiScore
  if (typeof input.unscored === 'boolean') filter.unscored = input.unscored
  if (typeof input.sort === 'string') filter.sort = input.sort as FilterState['sort']
  return filter
}

const WRITE_HANDLERS: Record<string, Handler> = {
  tag_photos(args) {
    const ids = uniqueIds(args.ids)
    const action = args.action === 'remove' ? 'remove' : 'add'
    const create = args.create === true
    const rawTag = args.tag
    let tagId: number
    let tagName: string
    if (typeof rawTag === 'number') {
      const existing = listTags().find((tag) => tag.id === rawTag)
      if (!existing) throw new AgentToolError('not_found', `标签不存在：id ${rawTag}`)
      tagId = existing.id
      tagName = existing.name
    } else {
      tagName = String(rawTag).trim()
      if (!tagName) throw invalidParams('tag 不能为空')
      const existing = listTags().find((tag) => tag.name === tagName)
      if (existing) {
        tagId = existing.id
      } else if (action === 'add' && create) {
        tagId = createTag(tagName).id
      } else {
        throw new AgentToolError(
          'not_found',
          `标签不存在：${tagName}${action === 'add' ? '（可传 create: true 按名称新建）' : ''}`
        )
      }
    }
    assertItemsExist(ids)
    setTag(ids, tagId, action === 'add')
    return { tagId, tag: tagName, action, updated: ids.length }
  },

  set_rating(args) {
    const ids = uniqueIds(args.ids)
    const rating = args.rating as number
    assertItemsExist(ids)
    const updated = bulkUpdate(ids, { rating })
    return { updated, rating }
  },

  set_flag(args) {
    const ids = uniqueIds(args.ids)
    const flag = args.flag as string
    assertItemsExist(ids)
    const updated = bulkUpdate(ids, { flag: flagValue(flag) })
    return { updated, flag }
  },

  add_to_folder(args) {
    const ids = uniqueIds(args.ids)
    const folderId = args.folderId as number
    if (!listFolders().some((folder) => folder.id === folderId)) {
      throw new AgentToolError('not_found', `文件夹不存在：${folderId}`)
    }
    assertItemsExist(ids)
    addToFolder(ids, folderId)
    return { folderId, added: ids.length }
  },

  set_note(args) {
    const id = args.id as number
    const note = args.note as string
    if (!getItem(id)) throw new AgentToolError('not_found', `照片不存在：${id}`)
    bulkUpdate([id], { note })
    return { id, updated: 1 }
  },

  save_smart_folder(args) {
    const name = String(args.name).trim()
    if (!name) throw invalidParams('name 不能为空')
    const filter = normalizeSmartFilter(args.filter)
    const saved = saveSmart(name, filter)
    return { id: saved.id, name: saved.name, filter: saved.filter }
  }
}

const HANDLERS: Record<string, Handler> = { ...READ_HANDLERS, ...WRITE_HANDLERS }

export function listAgentTools(): AgentTool[] {
  return AGENT_TOOL_METAS.map((meta) => {
    const handler = HANDLERS[meta.name]
    if (!handler) throw new Error(`工具 ${meta.name} 没有注册 handler`)
    return { ...meta, handler }
  })
}

export function findAgentTool(name: string): AgentTool | null {
  const meta = findAgentToolMeta(name)
  if (!meta) return null
  const handler = HANDLERS[meta.name]
  if (!handler) return null
  return { ...meta, handler }
}

/** T4：按名字调用工具；只认白名单里的 13 个，其余一律 unknown_tool */
export async function callAgentTool(name: string, args: unknown): Promise<unknown> {
  const tool = findAgentTool(name)
  if (!tool) {
    throw new AgentToolError('unknown_tool', `unknown_tool: 工具 ${name || '(空)'} 不在 M1 清单中`)
  }
  const validated = validateAgentArgs(tool, args)
  return await tool.handler(validated)
}
