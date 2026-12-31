import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  utimesSync,
  writeFileSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import sharp from 'sharp'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ userData: '' }))
vi.mock('electron', () => ({
  app: { getPath: () => state.userData },
  nativeImage: { createFromPath: vi.fn() },
  BrowserWindow: { getAllWindows: () => [] },
  dialog: { showOpenDialog: vi.fn() },
  ipcMain: { handle: vi.fn() }
}))
vi.mock('./logger', () => ({
  log: { info: vi.fn(), warn: vi.fn(), error: vi.fn() }
}))

const { CURRENT_SCHEMA, closeLibrary, getDb, openLibrary } = await import('./db')
const { createBackup } = await import('./backup')
const { ZipWriter } = await import('./zip')
const { buildXmp } = await import('./xmp')
const {
  assertIndexHealthy,
  checkIndexFile,
  listBackups,
  rebuildIndexFromXmp,
  resetIndex,
  restoreIndexFromBackup,
  verifyBackupArchive
} = await import('./selfheal')

let root = ''
let libraryDir = ''

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'framepick-selfheal-'))
  state.userData = join(root, 'userData')
  mkdirSync(state.userData, { recursive: true })
  libraryDir = join(root, 'Library')
  mkdirSync(libraryDir, { recursive: true })
})

afterEach(() => {
  closeLibrary()
  rmSync(root, { recursive: true, force: true })
})

function makeZip(file: string, entries: Array<{ name: string; data: Buffer | string }>): void {
  const writer = new ZipWriter(file)
  for (const entry of entries) {
    writer.addFile(entry.name, typeof entry.data === 'string' ? Buffer.from(entry.data, 'utf8') : entry.data, true)
  }
  writer.finish()
}

function meta(extra: Record<string, unknown> = {}): string {
  return JSON.stringify({ app: 'photocoffer', format: 1, userVersion: CURRENT_SCHEMA, ...extra })
}

async function writeJpg(file: string, color: { r: number; g: number; b: number }): Promise<void> {
  await sharp({ create: { width: 48, height: 32, channels: 3, background: color } })
    .jpeg({ quality: 80 })
    .toFile(file)
}

describe('索引完整性检查', () => {
  it('library.db 不存在时通过（新库 / 索引丢失不阻断）', () => {
    const result = checkIndexFile(libraryDir)
    expect(result.ok).toBe(true)
  })

  it('正常库通过、写坏的文件被检出且文件内容不被修改', () => {
    openLibrary(libraryDir)
    closeLibrary()
    expect(checkIndexFile(libraryDir).ok).toBe(true)

    const file = join(libraryDir, 'library.db')
    const broken = Buffer.from('not a sqlite database')
    writeFileSync(file, broken)
    const result = checkIndexFile(libraryDir)
    expect(result.ok).toBe(false)
    expect(result.reason).toBeTruthy()
    expect(readFileSync(file)).toEqual(broken)
  })

  it('assertIndexHealthy 损坏时抛 INDEX_CORRUPT 前缀错误', () => {
    writeFileSync(join(libraryDir, 'library.db'), Buffer.from('broken'))
    expect(() => assertIndexHealthy(libraryDir)).toThrow(/^INDEX_CORRUPT/)
  })
})

describe('备份包校验 verifyBackupArchive', () => {
  it('正常备份通过；坏 zip / 缺 meta / 坏库被拒', async () => {
    openLibrary(libraryDir)
    const zip = join(root, 'good.zip')
    await createBackup(zip, false)
    expect(verifyBackupArchive(zip)).toEqual({ ok: true })

    const badZip = join(root, 'bad.zip')
    writeFileSync(badZip, Buffer.from('not a zip'))
    expect(verifyBackupArchive(badZip).ok).toBe(false)

    const noMeta = join(root, 'no-meta.zip')
    makeZip(noMeta, [{ name: 'library.db', data: readFileSync(join(libraryDir, 'library.db')) }])
    expect(verifyBackupArchive(noMeta).ok).toBe(false)

    const badDb = join(root, 'bad-db.zip')
    makeZip(badDb, [
      { name: 'library.db', data: Buffer.from('not a database') },
      { name: 'meta.json', data: meta() }
    ])
    const badDbResult = verifyBackupArchive(badDb)
    expect(badDbResult.ok).toBe(false)
    expect(badDbResult.reason).toContain('损坏')
  })

  it('meta 的 app / format / userVersion 不合法均被拒绝', () => {
    const dbBytes = Buffer.from('db')
    const cases: Array<{ name: string; meta: string; pattern: RegExp }> = [
      { name: 'other', meta: meta({ app: 'other-app' }), pattern: /不是拾帧的备份/ },
      { name: 'format', meta: meta({ format: 0 }), pattern: /格式/ },
      { name: 'future', meta: meta({ userVersion: CURRENT_SCHEMA + 1 }), pattern: /更新版本/ }
    ]
    for (const item of cases) {
      const file = join(root, `${item.name}.zip`)
      makeZip(file, [
        { name: 'library.db', data: dbBytes },
        { name: 'meta.json', data: item.meta }
      ])
      const result = verifyBackupArchive(file)
      expect(result.ok).toBe(false)
      expect(result.reason).toMatch(item.pattern)
    }
  })
})

describe('从备份恢复索引 restoreIndexFromBackup', () => {
  it('恢复后 items / 星级 / 标签 / 备注完整，旧损坏文件保留为 .corrupt-<stamp>', async () => {
    openLibrary(libraryDir)
    const db = getDb()
    const info = db
      .prepare(
        'INSERT INTO items(path, name, ext, added_at, rating, flag, note) VALUES(?, ?, ?, ?, ?, ?, ?)'
      )
      .run('C:\\lib\\one.jpg', 'one.jpg', '.jpg', 1, 4, 1, '保留的备注')
    const itemId = Number(info.lastInsertRowid)
    db.prepare("INSERT OR IGNORE INTO tags(name, color, created_at) VALUES('测试标签', '#fff', 1)").run()
    const tag = db.prepare("SELECT id FROM tags WHERE name = '测试标签'").get() as { id: number }
    db.prepare('INSERT OR IGNORE INTO item_tags(item_id, tag_id) VALUES(?, ?)').run(itemId, tag.id)
    const zip = join(root, 'backup.zip')
    await createBackup(zip, false)
    closeLibrary()

    writeFileSync(join(libraryDir, 'library.db'), Buffer.from('old-corrupt-db'))
    writeFileSync(join(libraryDir, 'library.db-wal'), Buffer.from('old-wal'))
    const report = await restoreIndexFromBackup(zip, libraryDir)
    expect(report.ok).toBe(true)
    expect(report.source).toBe(zip)
    const keptNames = report.keptFiles.map((file) => file.split(/[\\/]/).pop() ?? '')
    expect(keptNames.some((name) => /^library\.db\.corrupt-\d{8}-\d{6}/.test(name))).toBe(true)
    expect(keptNames.some((name) => name.endsWith('-wal'))).toBe(true)
    const mainKept = report.keptFiles.find((file) => !file.endsWith('-wal') && !file.endsWith('-shm'))
    expect(mainKept && readFileSync(mainKept).toString()).toBe('old-corrupt-db')

    openLibrary(libraryDir)
    const row = getDb()
      .prepare('SELECT rating, flag, note FROM items WHERE id = ?')
      .get(itemId) as { rating: number; flag: number; note: string }
    expect(row).toEqual({ rating: 4, flag: 1, note: '保留的备注' })
    const tags = getDb()
      .prepare('SELECT t.name FROM item_tags it JOIN tags t ON t.id = it.tag_id WHERE it.item_id = ?')
      .all(itemId) as Array<{ name: string }>
    expect(tags.map((item) => item.name)).toContain('测试标签')
  })

  it('坏备份被拒绝且原文件原位、无半成品或 .corrupt 残留', async () => {
    writeFileSync(join(libraryDir, 'library.db'), Buffer.from('still-here'))
    const badZip = join(root, 'bad.zip')
    makeZip(badZip, [
      { name: 'library.db', data: Buffer.from('not-a-db') },
      { name: 'meta.json', data: meta() }
    ])
    await expect(restoreIndexFromBackup(badZip, libraryDir)).rejects.toThrow(/备份文件校验失败/)
    expect(readFileSync(join(libraryDir, 'library.db')).toString()).toBe('still-here')
    const names = readdirSync(libraryDir)
    expect(names.some((name) => name.includes('.corrupt-'))).toBe(false)
    expect(names.some((name) => name.includes('.restore-'))).toBe(false)
  })
})

describe('从 XMP 重建索引 rebuildIndexFromXmp', () => {
  it('恢复计数 / 元数据 / 无 XMP 照片入库 / 旧库保留 / 原图与 XMP 只读', async () => {
    const a = join(libraryDir, 'a.jpg')
    const b = join(libraryDir, 'b.jpg')
    const c = join(libraryDir, 'c.jpg')
    await writeJpg(a, { r: 200, g: 30, b: 30 })
    await writeJpg(b, { r: 30, g: 200, b: 30 })
    await writeJpg(c, { r: 30, g: 30, b: 200 })
    const xmpA = buildXmp({
      rating: 5,
      flag: 1,
      note: '客户要的封面',
      reference: true,
      keywords: ['街头'],
      hierarchical: ['景别|特写']
    })
    const xmpB = buildXmp({
      rating: 3,
      flag: -1,
      note: '备用',
      reference: false,
      keywords: ['人像'],
      hierarchical: []
    })
    const xmpFileA = join(libraryDir, 'a.xmp')
    const xmpFileB = join(libraryDir, 'b.xmp')
    writeFileSync(xmpFileA, xmpA, 'utf8')
    writeFileSync(xmpFileB, xmpB, 'utf8')
    const watched = [a, b, c, xmpFileA, xmpFileB]
    const before = watched.map((file) => ({
      file,
      bytes: readFileSync(file),
      mtime: statSync(file).mtimeMs
    }))

    openLibrary(libraryDir)
    closeLibrary()
    // 重建扫描必须跳过缩略图/预览缓存，不把 webp 当原图收进来
    mkdirSync(join(libraryDir, 'thumbnails', '01'), { recursive: true })
    writeFileSync(join(libraryDir, 'thumbnails', '01', '1.webp'), Buffer.from('thumb'))
    writeFileSync(join(libraryDir, 'library.db'), Buffer.from('broken-index'))
    const phases: string[] = []
    const report = await rebuildIndexFromXmp(libraryDir, (progress) => phases.push(progress.phase))
    expect(report).toEqual({ scanned: 3, xmpFound: 2, xmpApplied: 2, xmpFailed: 0 })
    expect(phases).toContain('scan')
    expect(phases).toContain('xmp')
    expect(phases[phases.length - 1]).toBe('done')

    const rows = getDb()
      .prepare('SELECT id, name, rating, flag, note, reference FROM items ORDER BY name')
      .all() as Array<{ id: number; name: string; rating: number; flag: number; note: string; reference: number }>
    expect(rows).toHaveLength(3)
    const rowA = rows.find((row) => row.name === 'a.jpg')
    const rowB = rows.find((row) => row.name === 'b.jpg')
    const rowC = rows.find((row) => row.name === 'c.jpg')
    expect(rowA).toMatchObject({ rating: 5, flag: 1, note: '客户要的封面', reference: 1 })
    expect(rowB).toMatchObject({ rating: 3, flag: -1, note: '备用', reference: 0 })
    expect(rowC).toMatchObject({ rating: 0, flag: 0, note: '' })
    const tagRows = getDb()
      .prepare('SELECT t.name FROM item_tags it JOIN tags t ON t.id = it.tag_id WHERE it.item_id = ?')
      .all(rowA!.id) as Array<{ name: string }>
    const tagNames = tagRows.map((item) => item.name)
    expect(tagNames).toContain('街头')
    expect(tagNames.some((name) => name === '景别|特写' || name === '特写')).toBe(true)
    const quality = getDb().prepare('SELECT COUNT(*) AS c FROM quality_scores').get() as { c: number }
    expect(quality.c).toBe(0)

    const names = readdirSync(libraryDir)
    const kept = names.find((name) => name.startsWith('library.db.corrupt-'))
    expect(kept).toBeTruthy()
    expect(readFileSync(join(libraryDir, kept!)).toString()).toBe('broken-index')
    for (const item of before) {
      expect(readFileSync(item.file)).toEqual(item.bytes)
      expect(statSync(item.file).mtimeMs).toBe(item.mtime)
    }
  })
})

describe('新建空库与自动备份列表', () => {
  it('resetIndex 保留损坏索引并建立可打开的空库', () => {
    writeFileSync(join(libraryDir, 'library.db'), Buffer.from('broken-db'))
    const report = resetIndex(libraryDir)
    expect(report.keptFiles.length).toBeGreaterThan(0)
    expect(readdirSync(libraryDir).some((name) => name.startsWith('library.db.corrupt-'))).toBe(true)
    const count = getDb().prepare('SELECT COUNT(*) AS c FROM items').get() as { c: number }
    expect(count.c).toBe(0)
    expect(existsSync(join(libraryDir, 'library.db'))).toBe(true)
  })

  it('listBackups 按 mtime 倒序返回自动备份候选，无目录返回空数组', () => {
    openLibrary(libraryDir)
    const backupDir = join(dirname(libraryDir), 'image-nest-backups')
    mkdirSync(backupDir, { recursive: true })
    const older = join(backupDir, 'image-nest-auto-old.zip')
    const newer = join(backupDir, 'image-nest-auto-new.zip')
    writeFileSync(older, 'x')
    writeFileSync(newer, 'xx')
    utimesSync(older, new Date(1000), new Date(1000))
    utimesSync(newer, new Date(2000), new Date(2000))
    const list = listBackups()
    expect(list.map((item) => item.name)).toEqual(['image-nest-auto-new.zip', 'image-nest-auto-old.zip'])
    expect(list[0].size).toBe(2)
    expect(list[0].path).toBe(newer)
    rmSync(backupDir, { recursive: true, force: true })
    expect(listBackups()).toEqual([])
  })
})
