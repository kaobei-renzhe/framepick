import { existsSync, mkdirSync, statSync, unlinkSync } from 'node:fs'
import { rename, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import sharp from 'sharp'
import { getDb } from './db'
import { getItemFile, getItemsByIds } from './repo'
import { log } from './logger'
import { parsePickReply } from './pickReply'
import { arbitrateReply, planReplyMarks, writeReplyMarks } from './pickReplyMarks'
import { buildPickHtml, type PickHtmlShot } from './pickHtml'
import { normalizePickbookLocale } from './pickbook/copy'; import { recordPickbookExport } from './metrics/store'
import { pickbookPageCount } from './pickbook/html'; import { beginPickbookExport, releasePickbookExport, writePickbookPdf } from './pickbook/pdf'
import { normalizePickWatermark } from '../shared/pick'; import { loadLogo, textWidth, watermarkBlockSvg, type LogoAsset } from './watermark'
import type {
  PickAction,
  PickApplyResult,
  PickDraftInput,
  PickSessionPatch,
  PickExportFailure,
  PickExportInput,
  PickExportProgress,
  PickExportResult,
  PickReplyPreview,
  PickSessionItem,
  PickSessionSummary,
  PickWatermarkStyle
} from '../shared/types'

const MAX_PHOTOS = 999
const JPEG_QUALITY = 72

interface SessionRow {
  id: number; token: string; title: string; client: string; photo_count: number
  watermark: string; file_path: string | null; client_note: string; reply_count: number
  created_at: number; updated_at: number; sent_at: number | null; received_at: number | null
}

function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

function today(): string {
  const d = new Date()
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

/** 8 位短码，避开容易看错的 0/o/1/l，方便主人在文件名和聊天记录里认单 */
export function newPickToken(): string {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789'
  const db = getDb()
  for (let attempt = 0; attempt < 20; attempt++) {
    let token = ''
    for (let i = 0; i < 8; i++) {
      token += alphabet[Math.floor(Math.random() * alphabet.length)]
    }
    const exists = db.prepare('SELECT 1 FROM pick_sessions WHERE token = ?').get(token)
    if (!exists) return token
  }
  return Date.now().toString(36)
}

/**
 * 把原图缩到客户够看的尺寸，并把水印烘进像素。
 * 先解成 raw 再合成一次，避免 resize 后重复解码整张原图。
 */
async function renderForClient(
  file: string,
  maxEdge: number,
  label: string,
  style: PickWatermarkStyle,
  logo: LogoAsset | null
): Promise<{ b64: string; width: number; height: number }> {
  const edge = [800, 1200, 1600].includes(maxEdge) ? maxEdge : 1200
  const { data, info } = await sharp(file, { failOn: 'none' })
    .rotate()
    .resize(edge, edge, { fit: 'inside', withoutEnlargement: true })
    .flatten({ background: '#ffffff' })
    .toColourspace('srgb')
    .raw()
    .toBuffer({ resolveWithObject: true })

  let fontSize = Math.max(
    10,
    Math.round(Math.min(info.width, info.height) * style.fontScale)
  )
  const maxWidth = Math.round(Math.min(info.width, info.height) * 0.62)
  while (fontSize > 9 && textWidth(label, fontSize) > maxWidth) fontSize--

  // logo 跟着画面宽度走，但至少 40px、最多半屏，避免极端比例下看不见或糊满整张
  const logoWidth = logo
    ? Math.max(40, Math.min(Math.round(info.width * 0.5), Math.round(info.width * style.logoScale)))
    : 0

  const jpeg = await sharp(data, {
    raw: { width: info.width, height: info.height, channels: info.channels }
  })
    .composite([
      { input: watermarkBlockSvg(label, fontSize, style, logo, logoWidth), gravity: style.position }
    ])
    .jpeg({ quality: JPEG_QUALITY })
    .toBuffer()

  return { b64: jpeg.toString('base64'), width: info.width, height: info.height }
}

function createSession(
  token: string,
  input: PickExportInput,
  label: string,
  shots: Array<PickHtmlShot & { itemId: number }>,
  outPath: string
): number {
  const db = getDb()
  const insertSession = db.prepare(
    `INSERT INTO pick_sessions(token, title, client, photo_count, watermark, file_path, created_at, updated_at)
     VALUES(?, ?, ?, ?, ?, ?, ?, ?)`
  )
  const insertItem = db.prepare(
    'INSERT INTO pick_items(session_id, seq, item_id, action, note) VALUES(?, ?, ?, NULL, NULL)'
  )
  const tx = db.transaction(() => {
    const now = Date.now()
    const info = insertSession.run(
      token,
      input.title.trim() || '未命名选片',
      input.client.trim(),
      shots.length,
      label,
      outPath,
      now,
      now
    )
    const sessionId = Number(info.lastInsertRowid)
    for (const shot of shots) insertItem.run(sessionId, shot.seq, shot.itemId)
    return sessionId
  })
  return tx()
}

function deleteSession(sessionId: number): void {
  const db = getDb()
  db.prepare('DELETE FROM pick_items WHERE session_id = ?').run(sessionId)
  db.prepare('DELETE FROM pick_sessions WHERE id = ?').run(sessionId)
}

/** 删除一单选片记录；照片、标签、旗标都不受影响 */
export function deletePickSession(sessionId: number): void {
  if (!getSession(sessionId)) return
  deleteSession(sessionId)
}

function normalizeIds(itemIds: number[]): number[] {
  const ids = [...new Set((itemIds ?? []).filter((id) => Number.isFinite(id)))]
  if (ids.length === 0) throw new Error('没有选中照片')
  if (ids.length > MAX_PHOTOS) throw new Error(`一次最多导出 ${MAX_PHOTOS} 张`)
  return ids
}

interface RenderedShots {
  shots: Array<PickHtmlShot & { itemId: number }>
  failed: PickExportFailure[]
  label: string
}

/** 渲染客户看的图：缩图 + 烘焙水印；读不出来的照片跳过并记录 */
async function renderShots(
  ids: number[],
  input: PickExportInput,
  onProgress?: (progress: PickExportProgress) => void,
  opts?: { isCancelled?: () => boolean }
): Promise<RenderedShots> {
  const items = getItemsByIds(ids)
  if (items.length !== ids.length) throw new Error('有照片已经不在图库里，请刷新后再试')
  const isPdf = input.format === 'pdf'
  const emit = (done: number, current: string, total: number): void =>
    onProgress?.(isPdf ? { phase: 'render', done, total, current } : { done, total, current })
  const label = input.watermark.trim() || [input.client.trim(), today()].filter(Boolean).join(' · ')
  const style = normalizePickWatermark(input.watermarkStyle)
  const logo = await loadLogo(style.logo)
  const shots: Array<PickHtmlShot & { itemId: number }> = []
  const failed: PickExportFailure[] = []
  let done = 0
  for (const item of items) {
    if (opts?.isCancelled?.()) throw new Error('EXPORT_CANCELLED')
    emit(done, item.name, items.length)
    try {
      const file = getItemFile(item.id)
      if (!file || !existsSync(file)) throw new Error('原文件不在了')
      const rendered = await renderForClient(file, input.maxEdge, label, style, logo)
      shots.push({ seq: shots.length + 1, itemId: item.id, width: rendered.width, height: rendered.height, b64: rendered.b64 })
    } catch (error) {
      failed.push({ id: item.id, name: item.name, message: (error as Error).message })
      void log.warn('pick', '选片页跳过一张照片', { id: item.id, error: (error as Error).message })
    }
    done++
    emit(done, item.name, items.length)
  }
  if (shots.length === 0) throw new Error('所有照片都没能读取，导出已取消')
  return { shots, failed, label }
}

/** 先写临时文件再原子替换，避免磁盘满时留下半个 HTML */
async function writePickHtml(outPath: string, html: string): Promise<void> {
  mkdirSync(dirname(outPath), { recursive: true })
  const temp = `${outPath}.tmp`
  try {
    await writeFile(temp, html, 'utf8')
    await rename(temp, outPath)
  } catch (error) {
    try {
      if (existsSync(temp)) unlinkSync(temp)
    } catch {
      /* 清理失败不影响报错 */
    }
    throw new Error(`写入浏览页失败：${(error as Error).message}`)
  }
}

/**
 * 导出选片页：读原图 → 缩图 + 水印 → base64 内嵌 → 单个 HTML。
 * 用户取消保存时由调用方返回 null，不走到这里。
 */
export async function exportPickSession(
  input: PickExportInput,
  outPath: string,
  onProgress?: (progress: PickExportProgress) => void
): Promise<PickExportResult> {
  const ids = normalizeIds(input.itemIds)
  if (!input.title.trim()) throw new Error('请先填写标题')
  const handle = input.format === 'pdf' ? beginPickbookExport() : null
  const cancelCheck = handle ? { isCancelled: (): boolean => handle.cancelled } : undefined
  let rendered: RenderedShots
  try {
    rendered = await renderShots(ids, input, onProgress, cancelCheck)
  } catch (error) {
    if (handle) releasePickbookExport(handle)
    throw error
  }
  const { shots, failed, label } = rendered
  const token = newPickToken()
  const sessionId = createSession(token, input, label, shots, outPath)
  const title = input.title.trim() || '未命名选片'
  const client = input.client.trim()
  try {
    if (handle) {
      await writePickbookPdf(
        outPath,
        { token, title, client, date: today(), lang: normalizePickbookLocale(input.lang), shots },
        { onProgress, isCancelled: () => handle.cancelled, handle }
      )
    } else {
      await writePickHtml(outPath, buildPickHtml({ token, title, client, shots }))
    }
  } catch (error) {
    deleteSession(sessionId)
    throw error
  }
  getDb().prepare('UPDATE pick_sessions SET sent_at = ? WHERE id = ?').run(Date.now(), sessionId)
  if (handle) recordPickbookExport(sessionId)
  return {
    sessionId, token, path: outPath, bytes: statSync(outPath).size, count: shots.length, failed,
    ...(handle ? { format: 'pdf' as const, pages: pickbookPageCount(shots.length) } : {})
  }
}

/**
 * 把一批照片存成「待交付」草稿：只写会话与照片明细，不生成 HTML、不标记发出。
 * 之后在选片交付里点「生成选片页」再走 exportPickSessionById。
 */
export function createPickDraft(input: PickDraftInput): PickSessionSummary {
  const ids = normalizeIds(input.itemIds)
  const items = getItemsByIds(ids)
  if (items.length !== ids.length) throw new Error('有照片已经不在图库里，请刷新后再试')

  const title = String(input.title ?? '').trim() || '未命名选片'
  const client = String(input.client ?? '').trim()
  const token = newPickToken()
  const db = getDb()
  const insertItem = db.prepare(
    'INSERT INTO pick_items(session_id, seq, item_id, action, note) VALUES(?, ?, ?, NULL, NULL)'
  )
  const tx = db.transaction(() => {
    const now = Date.now()
    const info = db
      .prepare(
        `INSERT INTO pick_sessions(token, title, client, photo_count, watermark, file_path, created_at, updated_at)
         VALUES(?, ?, ?, ?, '', NULL, ?, ?)`
      )
      .run(token, title, client, ids.length, now, now)
    const sessionId = Number(info.lastInsertRowid)
    ids.forEach((itemId, index) => insertItem.run(sessionId, index + 1, itemId))
    return sessionId
  })
  const sessionId = tx()
  const saved = getPickSessionSummary(sessionId)
  if (!saved) throw new Error('草稿创建失败')
  return saved
}

/** 只允许改还没发出的草稿；发出后标题/客户已经印在选片页上了，不再回改 */
export function updatePickDraft(sessionId: number, patch: PickSessionPatch): PickSessionSummary {
  const session = getSession(sessionId)
  if (!session) throw new Error('选片单不存在')
  if (session.sent_at) throw new Error('这单已经发出，不能再改标题了')

  const title = patch.title === undefined ? session.title : String(patch.title).trim().slice(0, 80)
  if (!title) throw new Error('标题不能为空')
  const client = patch.client === undefined ? session.client : String(patch.client).trim().slice(0, 40)

  getDb()
    .prepare('UPDATE pick_sessions SET title = ?, client = ?, updated_at = ? WHERE id = ?')
    .run(title, client, Date.now(), sessionId)
  const updated = getPickSessionSummary(sessionId)
  if (!updated) throw new Error('保存失败')
  return updated
}

/** 整体替换草稿的照片集合，顺序按传入的 itemIds；只允许改还没发出的草稿 */
export function updatePickDraftItems(sessionId: number, itemIds: number[]): PickSessionSummary {
  const session = getSession(sessionId)
  if (!session) throw new Error('选片单不存在')
  if (session.sent_at) throw new Error('这单已经发出，不能再改照片了')

  const ids = normalizeIds(itemIds)
  const items = getItemsByIds(ids)
  if (items.length !== ids.length) throw new Error('有照片已经不在图库里，请刷新后再试')

  const db = getDb()
  const insertItem = db.prepare(
    'INSERT INTO pick_items(session_id, seq, item_id, action, note) VALUES(?, ?, ?, NULL, NULL)'
  )
  const tx = db.transaction(() => {
    db.prepare('DELETE FROM pick_items WHERE session_id = ?').run(sessionId)
    ids.forEach((itemId, index) => insertItem.run(sessionId, index + 1, itemId))
    db.prepare('UPDATE pick_sessions SET photo_count = ?, updated_at = ? WHERE id = ?').run(
      ids.length,
      Date.now(),
      sessionId
    )
  })
  tx()

  const updated = getPickSessionSummary(sessionId)
  if (!updated) throw new Error('保存失败')
  return updated
}

function sessionItemIds(sessionId: number): number[] {
  return (
    getDb()
      .prepare('SELECT item_id FROM pick_items WHERE session_id = ? ORDER BY seq')
      .all(sessionId) as Array<{ item_id: number }>
  ).map((row) => row.item_id)
}

/**
 * 给已有草稿生成选片页：沿用草稿的 token 和照片集合，
 * 成功后把 file_path / sent_at 写回同一条会话，不新建记录。
 */
export async function exportPickSessionById(
  sessionId: number,
  input: PickExportInput,
  outPath: string,
  onProgress?: (progress: PickExportProgress) => void
): Promise<PickExportResult> {
  const session = getSession(sessionId)
  if (!session) throw new Error('选片单不存在')
  if (session.sent_at) throw new Error('这单已经生成过浏览页了')
  if (!input.title.trim()) throw new Error('请先填写标题')

  const ids = sessionItemIds(sessionId)
  if (ids.length === 0) throw new Error('这单还没有照片')
  const handle = input.format === 'pdf' ? beginPickbookExport() : null
  const cancelCheck = handle ? { isCancelled: (): boolean => handle.cancelled } : undefined
  let rendered: RenderedShots
  try {
    rendered = await renderShots(ids, input, onProgress, cancelCheck)
  } catch (error) {
    if (handle) releasePickbookExport(handle)
    throw error
  }
  const { shots, failed, label } = rendered
  const title = input.title.trim() || session.title
  const client = input.client.trim()
  // 先写文件，成功后再动数据库；写失败 / 取消时草稿原样保留
  if (handle) {
    await writePickbookPdf(
      outPath,
      { token: session.token, title, client, date: today(), lang: normalizePickbookLocale(input.lang), shots },
      { onProgress, isCancelled: () => handle.cancelled, handle }
    )
  } else {
    await writePickHtml(outPath, buildPickHtml({ token: session.token, title, client, shots }))
  }
  const db = getDb()
  const tx = db.transaction(() => {
    // 草稿还没有客户动作，直接按实际成功的照片重建编号，保证回传编号能对上
    db.prepare('DELETE FROM pick_items WHERE session_id = ?').run(sessionId)
    const insertItem = db.prepare(
      'INSERT INTO pick_items(session_id, seq, item_id, action, note) VALUES(?, ?, ?, NULL, NULL)'
    )
    shots.forEach((shot, index) => insertItem.run(sessionId, index + 1, shot.itemId))
    const now = Date.now()
    db.prepare(
      `UPDATE pick_sessions
       SET title = ?, client = ?, photo_count = ?, watermark = ?, file_path = ?, sent_at = ?, updated_at = ?
       WHERE id = ?`
    ).run(title, client, shots.length, label, outPath, now, now, sessionId)
  })
  tx()
  if (handle) recordPickbookExport(sessionId)
  return {
    sessionId, token: session.token, path: outPath, bytes: statSync(outPath).size, count: shots.length, failed,
    ...(handle ? { format: 'pdf' as const, pages: pickbookPageCount(shots.length) } : {})
  }
}

function mapSession(
  row: SessionRow & { keep?: number; fix?: number; reject?: number; pending?: number }
): PickSessionSummary {
  return {
    id: row.id,
    token: row.token,
    title: row.title,
    client: row.client,
    photoCount: row.photo_count,
    watermark: row.watermark,
    createdAt: row.created_at,
    updatedAt: row.updated_at || row.created_at,
    sentAt: row.sent_at,
    receivedAt: row.received_at,
    filePath: row.file_path ?? null,
    clientNote: row.client_note ?? '',
    replyCount: row.reply_count ?? 0,
    keep: row.keep ?? 0,
    fix: row.fix ?? 0,
    reject: row.reject ?? 0,
    pending: row.pending ?? 0
  }
}

export function getPickSessionSummary(sessionId: number): PickSessionSummary | null {
  const row = getDb()
    .prepare(
      `SELECT s.*,
              coalesce(SUM(pi.action = 'keep'), 0) AS keep,
              coalesce(SUM(pi.action = 'fix'), 0) AS fix,
              coalesce(SUM(pi.action = 'reject'), 0) AS reject,
              coalesce(SUM(pi.action IS NULL), 0) AS pending
       FROM pick_sessions s
       LEFT JOIN pick_items pi ON pi.session_id = s.id
       WHERE s.id = ?
       GROUP BY s.id`
    )
    .get(sessionId) as
    | (SessionRow & { keep: number; fix: number; reject: number; pending: number })
    | undefined
  return row ? mapSession(row) : null
}

export function listPickSessions(): PickSessionSummary[] {
  const rows = getDb()
    .prepare(
      `SELECT s.*,
              coalesce(SUM(pi.action = 'keep'), 0) AS keep,
              coalesce(SUM(pi.action = 'fix'), 0) AS fix,
              coalesce(SUM(pi.action = 'reject'), 0) AS reject,
              coalesce(SUM(pi.action IS NULL), 0) AS pending
       FROM pick_sessions s
       LEFT JOIN pick_items pi ON pi.session_id = s.id
       GROUP BY s.id
       -- 每个阶段按自己的里程碑排序：待交付看最后编辑、已发出看发出、已完成看回传
       ORDER BY COALESCE(s.received_at, s.sent_at, s.updated_at) DESC, s.id DESC`
    )
    .all() as Array<SessionRow & { keep: number; fix: number; reject: number; pending: number }>
  return rows.map(mapSession)
}

export function listPickSessionItems(sessionId: number): PickSessionItem[] {
  const rows = getDb()
    .prepare(
      `SELECT pi.seq, pi.item_id, coalesce(i.name, '已移除的照片') AS name, pi.action
       FROM pick_items pi
       LEFT JOIN items i ON i.id = pi.item_id
       WHERE pi.session_id = ?
       ORDER BY pi.seq`
    )
    .all(sessionId) as Array<{
    seq: number
    item_id: number
    name: string
    action: PickAction | null
  }>
  return rows.map((row) => ({
    seq: row.seq,
    itemId: row.item_id,
    name: row.name,
    action: row.action
  }))
}

function getSession(sessionId: number): SessionRow | null {
  const row = getDb().prepare('SELECT * FROM pick_sessions WHERE id = ?').get(sessionId) as
    | SessionRow
    | undefined
  return row ?? null
}

function sessionSeqs(sessionId: number): Set<number> {
  const rows = getDb()
    .prepare('SELECT seq FROM pick_items WHERE session_id = ?')
    .all(sessionId) as Array<{ seq: number }>
  return new Set(rows.map((row) => row.seq))
}

export function previewPickReply(sessionId: number, text: string): PickReplyPreview {
  const session = getSession(sessionId)
  if (!session) throw new Error('选片会话不存在')
  const parsed = parsePickReply(text)
  const valid = sessionSeqs(sessionId)
  const final = arbitrateReply(valid, parsed)
  const plan = planReplyMarks(sessionId, final, getDb())
  return {
    ...parsed, keep: final.keep, fix: final.fix,
    reject: final.reject, unmatched: final.unmatched,
    total: session.photo_count,
    paired: plan.paired, fixQueue: plan.fixQueue }
}

/** 落库：客户再次回传时会整体覆盖上一次结果，未提到的编号回到「待定」 */
export function applyPickReply(sessionId: number, preview: PickReplyPreview): PickApplyResult {
  const session = getSession(sessionId)
  if (!session) throw new Error('选片会话不存在')
  const valid = sessionSeqs(sessionId)
  const final = arbitrateReply(valid, preview)
  const db = getDb()
  const setAction = db.prepare('UPDATE pick_items SET action = ? WHERE session_id = ? AND seq = ?')
  const note = String(preview.note ?? '').trim().slice(0, 1000)
  const tx = db.transaction(() => {
    db.prepare('UPDATE pick_items SET action = NULL WHERE session_id = ?').run(sessionId)
    for (const seq of final.keep) setAction.run('keep', sessionId, seq)
    for (const seq of final.fix) setAction.run('fix', sessionId, seq)
    for (const seq of final.reject) setAction.run('reject', sessionId, seq)
    const now = Date.now()
    const plan = writeReplyMarks(sessionId, final, now, db)
    db.prepare(
      `UPDATE pick_sessions
       SET received_at = ?, client_note = ?, reply_count = reply_count + 1, updated_at = ?
       WHERE id = ?`
    ).run(now, note, now, sessionId)
    return plan
  })
  const plan = tx()
  const saved = getSession(sessionId)
  return {
    keep: final.keep.length,
    fix: final.fix.length,
    reject: final.reject.length,
    unmatched: final.unmatched,
    note,
    replyCount: saved?.reply_count ?? 1,
    paired: plan.paired,
    fixQueue: plan.fixQueue
  }
}
