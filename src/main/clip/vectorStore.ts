import { existsSync, mkdirSync, openSync, closeSync, renameSync, unlinkSync, writeSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { getDb, getIndexPath } from '../db'
import { activeModel } from './embedder'
import { log } from '../logger'

/**
 * 向量缓存：所有向量拼成一块连续内存，扫描时按 offset 顺序访问。
 * 之前是 Map<id, Float32Array>，每条向量一个独立对象，内存是本体 2.5 倍、扫描也慢。
 */
export interface VectorCache {
  tag: string
  dim: number
  ids: Int32Array
  data: Float32Array
  count: number
  /** 已缓存 id，增量追加时用来去重（索引中途检索过可能导致同一条被追加两次） */
  idSet: Set<number>
}

let cache: VectorCache | null = null

export function clearVectorCache(): void {
  cache = null
}

/** BLOB → Float32Array；better-sqlite3 的 Buffer 可能带非 4 字节对齐的偏移，对不上就先拷一份 */
function viewFloats(buffer: Buffer): Float32Array {
  if (buffer.byteOffset % 4 === 0) {
    return new Float32Array(buffer.buffer, buffer.byteOffset, Math.floor(buffer.byteLength / 4))
  }
  const copy = new Uint8Array(buffer.byteLength)
  copy.set(buffer)
  return new Float32Array(copy.buffer)
}

/* ─────────────── 向量快照文件 ─────────────── */

/**
 * 快照格式（小端）：
 *   magic(8) 'LUNVEC01' · version(u32) · dim(u32) · count(u32) · maxId(u32)  = 24 字节头
 *   ids:   Int32Array(count)
 *   data:  Float32Array(count * dim)
 * 逐行读 6 万条 BLOB 要 1.7 s，读一个 117 MB 的连续文件只要百毫秒级。
 */
const SNAPSHOT_MAGIC = 'LUNVEC01'
const SNAPSHOT_VERSION = 1
const SNAPSHOT_HEADER = 24

interface VectorStats {
  count: number
  maxId: number
}

function snapshotFile(tag: string): string {
  return join(getIndexPath(), 'vectors', `${tag.replace(/[^\w.-]/g, '_')}.bin`)
}

/** 当前模型的快照文件路径（基准与「清理语义缓存」用） */
export function clipSnapshotFile(tag = activeModel().tag): string {
  return snapshotFile(tag)
}

/** 库里的真实条数与最大 id，用来判断快照是否过期 */
function vectorStats(tag: string): VectorStats {
  const row = getDb()
    .prepare('SELECT COUNT(*) AS c, COALESCE(MAX(item_id), 0) AS m FROM embeddings WHERE model = ?')
    .get(tag) as { c: number; m: number }
  return { count: row.c, maxId: row.m }
}

async function readSnapshot(
  tag: string,
  dim: number,
  expected: VectorStats
): Promise<VectorCache | null> {
  const file = snapshotFile(tag)
  if (!existsSync(file)) return null
  try {
    const buffer = await readFile(file)
    if (buffer.byteLength < SNAPSHOT_HEADER) return null
    if (buffer.toString('latin1', 0, 8) !== SNAPSHOT_MAGIC) return null
    const version = buffer.readUInt32LE(8)
    const fileDim = buffer.readUInt32LE(12)
    const count = buffer.readUInt32LE(16)
    const maxId = buffer.readUInt32LE(20)
    // 条数或最大 id 对不上说明库变过了（删图、新索引），直接退回读库
    if (version !== SNAPSHOT_VERSION || fileDim !== dim) return null
    if (count !== expected.count || maxId !== expected.maxId) return null
    const idsOffset = SNAPSHOT_HEADER
    const dataOffset = idsOffset + count * 4
    if (buffer.byteLength !== dataOffset + count * dim * 4) return null

    const aligned = (offset: number): boolean => (buffer.byteOffset + offset) % 4 === 0
    // 对齐时直接做视图，不复制；文件 Buffer 由 ArrayBuffer 引用着，不会被回收
    const ids = aligned(idsOffset)
      ? new Int32Array(buffer.buffer, buffer.byteOffset + idsOffset, count)
      : copyInt32(buffer, idsOffset, count)
    const data = aligned(dataOffset)
      ? new Float32Array(buffer.buffer, buffer.byteOffset + dataOffset, count * dim)
      : copyFloat32(buffer, dataOffset, count * dim)
    const idSet = new Set<number>()
    for (let i = 0; i < count; i += 1) idSet.add(ids[i])
    return { tag, dim, ids, data, count, idSet }
  } catch {
    return null
  }
}

function copyInt32(buffer: Buffer, offset: number, length: number): Int32Array {
  const copy = Buffer.allocUnsafe(length * 4)
  buffer.copy(copy, 0, offset, offset + length * 4)
  return new Int32Array(copy.buffer, copy.byteOffset, length)
}

function copyFloat32(buffer: Buffer, offset: number, length: number): Float32Array {
  const copy = Buffer.allocUnsafe(length * 4)
  buffer.copy(copy, 0, offset, offset + length * 4)
  return new Float32Array(copy.buffer, copy.byteOffset, length)
}

/** 同步落盘：一次写完，下次启动直接读文件；失败只记日志，不影响检索 */
function writeSnapshot(vectors: VectorCache): void {
  const file = snapshotFile(vectors.tag)
  const temp = `${file}.tmp`
  const header = Buffer.alloc(SNAPSHOT_HEADER)
  header.write(SNAPSHOT_MAGIC, 0, 'latin1')
  header.writeUInt32LE(SNAPSHOT_VERSION, 8)
  header.writeUInt32LE(vectors.dim, 12)
  header.writeUInt32LE(vectors.count, 16)
  let maxId = 0
  for (let i = 0; i < vectors.count; i += 1) {
    if (vectors.ids[i] > maxId) maxId = vectors.ids[i]
  }
  header.writeUInt32LE(maxId, 20)

  try {
    mkdirSync(dirname(file), { recursive: true })
    const fd = openSync(temp, 'w')
    try {
      writeSync(fd, header)
      writeSync(
        fd,
        Buffer.from(vectors.ids.buffer, vectors.ids.byteOffset, vectors.count * 4)
      )
      writeSync(
        fd,
        Buffer.from(
          vectors.data.buffer,
          vectors.data.byteOffset,
          vectors.count * vectors.dim * 4
        )
      )
    } finally {
      closeSync(fd)
    }
    renameSync(temp, file)
  } catch (error) {
    try {
      if (existsSync(temp)) unlinkSync(temp)
    } catch {
      /* 清理失败不影响检索 */
    }
    void log.warn('clip', '向量快照写入失败', { error: (error as Error).message })
  }
}

/** 从库里逐行读；读完顺手写一份快照，下次启动就快了 */
function buildFromDb(tag: string, dim: number, total: number): VectorCache {
  const ids = new Int32Array(Math.max(total, 0))
  const data = new Float32Array(Math.max(total, 0) * dim)
  const idSet = new Set<number>()

  // 逐行迭代：一次性 all() 会把几万条 BLOB 同时留在内存里
  const rows = getDb()
    .prepare('SELECT item_id, vec FROM embeddings WHERE model = ?')
    .iterate(tag) as Iterable<{ item_id: number; vec: Buffer }>
  let count = 0
  for (const row of rows) {
    if (count >= ids.length) break
    const vector = viewFloats(row.vec)
    if (vector.length !== dim) continue
    ids[count] = row.item_id
    data.set(vector, count * dim)
    idSet.add(row.item_id)
    count += 1
  }
  return { tag, dim, ids, data, count, idSet }
}

export async function loadVectors(): Promise<VectorCache> {
  const model = activeModel()
  if (cache && cache.tag === model.tag) return cache

  const stats = vectorStats(model.tag)
  const fromFile = await readSnapshot(model.tag, model.dim, stats)
  if (fromFile) {
    cache = fromFile
    return cache
  }

  const built = buildFromDb(model.tag, model.dim, stats.count)
  cache = built
  writeSnapshot(built)
  return cache
}

/** 索引过程中把新向量追加进缓存，避免每完成一批就整表重建 */
export function appendClipVectors(entries: Array<{ id: number; vec: Float32Array }>): void {
  const current = cache
  if (!current || entries.length === 0) return
  if (current.tag !== activeModel().tag) {
    cache = null
    return
  }
  const dim = current.dim
  const fresh = entries.filter(
    (entry) => entry.vec.length === dim && !current.idSet.has(entry.id)
  )
  if (fresh.length === 0) return

  let ids = current.ids
  let data = current.data
  const needed = current.count + fresh.length
  if (needed > ids.length) {
    const capacity = Math.max(needed, Math.ceil(ids.length * 1.5), 256)
    const nextIds = new Int32Array(capacity)
    nextIds.set(ids.subarray(0, current.count))
    const nextData = new Float32Array(capacity * dim)
    nextData.set(data.subarray(0, current.count * dim))
    ids = nextIds
    data = nextData
  }

  let row = current.count
  for (const entry of fresh) {
    ids[row] = entry.id
    data.set(entry.vec, row * dim)
    current.idSet.add(entry.id)
    row += 1
  }
  cache = { tag: current.tag, dim, ids, data, count: row, idSet: current.idSet }
}

/** 索引结束顺手刷新快照；条数对不上就等下次检索重建 */
export function refreshSnapshot(tag: string): void {
  if (cache && cache.tag === tag && cache.count === vectorStats(tag).count) {
    writeSnapshot(cache)
  }
}
