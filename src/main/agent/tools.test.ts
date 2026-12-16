import { mkdtempSync, mkdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AgentToolError } from './errors'

const state = vi.hoisted(() => ({ userData: '' }))
vi.mock('electron', () => ({ app: { getPath: () => state.userData } }))
vi.mock('../logger', () => ({ log: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } }))

const { closeLibrary, getDb, openLibrary } = await import('../db')
const repo = await import('../repo')
const { callAgentTool, findAgentTool, listAgentTools, validateAgentArgs } = await import('./tools')

const M1_TOOLS = [
  'search_photos',
  'get_photo',
  'list_tags',
  'list_folders',
  'list_smart_folders',
  'stats_overview',
  'find_duplicates',
  'tag_photos',
  'set_rating',
  'set_flag',
  'add_to_folder',
  'set_note',
  'save_smart_folder'
]

let root = ''
let tagId = 1
let folderId = 1

async function expectAgentError(
  promise: Promise<unknown>,
  code: string,
  pattern?: RegExp
): Promise<void> {
  try {
    await promise
  } catch (error) {
    expect(error).toBeInstanceOf(AgentToolError)
    expect((error as AgentToolError).code).toBe(code)
    if (pattern) expect((error as AgentToolError).message).toMatch(pattern)
    return
  }
  throw new Error('预期抛错但没有抛')
}

function snapshot(): string {
  const db = getDb()
  return JSON.stringify({
    items: db.prepare('SELECT * FROM items ORDER BY id').all(),
    tags: db.prepare('SELECT * FROM tags ORDER BY id').all(),
    item_tags: db.prepare('SELECT * FROM item_tags ORDER BY item_id, tag_id').all(),
    folders: db.prepare('SELECT * FROM folders ORDER BY id').all(),
    item_folders: db.prepare('SELECT * FROM item_folders ORDER BY item_id, folder_id').all(),
    smart_folders: db.prepare('SELECT * FROM smart_folders ORDER BY id').all()
  })
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'lunaris-agent-tools-'))
  state.userData = join(root, 'userData')
  mkdirSync(state.userData, { recursive: true })
  openLibrary(join(root, 'Library'))

  const db = getDb()
  const insert = db.prepare(
    `INSERT INTO items(path, name, ext, size, width, height, mtime, added_at, hash, exif, rating, flag, note)
     VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
  insert.run(
    'C:\\lib\\a.jpg',
    'a.jpg',
    '.jpg',
    100,
    6000,
    4000,
    Date.parse('2026-11-08T09:00:00+08:00'),
    1,
    '0123456789abcdef',
    JSON.stringify({
      camera: 'Nikon Zf',
      lens: 'NIKKOR Z 50mm f/1.8 S',
      takenAt: '2026-11-08T17:21:00+08:00'
    }),
    4,
    1,
    ''
  )
  insert.run(
    'C:\\lib\\b.jpg',
    'b.jpg',
    '.jpg',
    200,
    6000,
    4000,
    Date.parse('2026-11-20T09:00:00+08:00'),
    2,
    '0123456789abcdef',
    JSON.stringify({ camera: 'NIKON Z f', lens: 'NIKKOR Z 24-70mm f/2.8 S' }),
    2,
    -1,
    'reject'
  )
  insert.run(
    'C:\\lib\\c.jpg',
    'c.jpg',
    '.jpg',
    300,
    3000,
    2000,
    Date.parse('2026-10-01T09:00:00+08:00'),
    3,
    'ffffffffffffffff',
    null,
    0,
    0,
    ''
  )

  tagId = repo.createTag('待精修').id
  repo.setTag([1, 2], tagId, true)
  folderId = repo.createFolder('京都').id
  repo.addToFolder([1], folderId)
  repo.invalidateItemTotals()
})

afterEach(() => {
  closeLibrary()
  rmSync(root, { recursive: true, force: true })
})

describe('M1 工具注册表', () => {
  it('恰好 13 个工具：7 读 + 6 写，每个都有合法 JSON Schema 与中文描述', () => {
    const tools = listAgentTools()
    expect(tools.map((tool) => tool.name)).toEqual(M1_TOOLS)
    expect(tools.filter((tool) => tool.level === 'read')).toHaveLength(7)
    expect(tools.filter((tool) => tool.level === 'write')).toHaveLength(6)
    for (const tool of tools) {
      expect(tool.description.trim().length).toBeGreaterThan(4)
      expect(tool.inputSchema.type).toBe('object')
      expect(tool.inputSchema.additionalProperties).toBe(false)
      expect(tool.inputSchema.properties).toBeTruthy()
      expect(() => JSON.stringify(tool.inputSchema)).not.toThrow()
    }
    // L2 / L3 / LLM / 导出类都不在清单里
    for (const forbidden of ['import_paths', 'sync_library', 'purge_all_trashed', 'export_pick', 'llm_score']) {
      expect(tools.some((tool) => tool.name === forbidden)).toBe(false)
      expect(findAgentTool(forbidden)).toBeNull()
    }
  })
})

describe('入参校验', () => {
  it('未知字段、越界、超长、超量都返回 invalid_params', async () => {
    await expectAgentError(callAgentTool('list_tags', { foo: 1 }), 'invalid_params', /foo/)
    await expectAgentError(
      callAgentTool('search_photos', { limit: 500 }),
      'invalid_params',
      /limit/
    )
    await expectAgentError(
      callAgentTool('search_photos', { limit: 0 }),
      'invalid_params',
      /limit/
    )
    await expectAgentError(
      callAgentTool('set_rating', { ids: [1], rating: 9 }),
      'invalid_params',
      /rating/
    )
    await expectAgentError(
      callAgentTool('set_rating', { ids: Array.from({ length: 201 }, (_, i) => i + 1), rating: 3 }),
      'invalid_params',
      /最多 200/
    )
    await expectAgentError(
      callAgentTool('set_note', { id: 1, note: 'x'.repeat(2001) }),
      'invalid_params',
      /2000/
    )
    await expectAgentError(
      callAgentTool('tag_photos', { ids: [0], tag: 'x', action: 'add' }),
      'invalid_params',
      /不能小于 1/
    )
    await expectAgentError(
      callAgentTool('save_smart_folder', { name: 'x', filter: { nope: true } }),
      'invalid_params',
      /nope/
    )
    await expectAgentError(
      callAgentTool('search_photos', { dateFrom: 'not-a-date' }),
      'invalid_params',
      /日期/
    )
  })

  it('参数校验不落库', () => {
    const before = snapshot()
    expect(() =>
      validateAgentArgs(findAgentTool('set_rating')!, { ids: [1], rating: 99 })
    ).toThrow(AgentToolError)
    expect(snapshot()).toBe(before)
  })
})

describe('7 个只读工具', () => {
  it('全部可调用且不写库，结果字段已裁剪', async () => {
    const before = snapshot()
    const search = (await callAgentTool('search_photos', {})) as {
      total: number
      items: Array<Record<string, unknown>>
    }
    expect(search.total).toBe(3)
    expect(search.items).toHaveLength(3)
    expect(Object.keys(search.items[0]).sort()).toEqual(
      ['flag', 'height', 'id', 'name', 'path', 'rating', 'tags', 'takenAt', 'width'].sort()
    )
    const first = search.items.find((item) => item.id === 1)
    expect(first).toMatchObject({ flag: 'pick', rating: 4, tags: ['待精修'] })

    const detail = (await callAgentTool('get_photo', { id: 1 })) as Record<string, unknown>
    expect(detail).toMatchObject({
      id: 1,
      name: 'a.jpg',
      rating: 4,
      flag: 'pick',
      tags: ['待精修'],
      folders: [{ id: folderId, name: '京都' }]
    })
    expect(Object.keys(detail.exif as object).length).toBeLessThanOrEqual(20)

    const tags = (await callAgentTool('list_tags', {})) as { tags: Array<Record<string, unknown>> }
    expect(tags.tags.find((tag) => tag.id === tagId)).toEqual({
      id: tagId,
      name: '待精修',
      parentId: null,
      count: 2
    })
    const folders = (await callAgentTool('list_folders', {})) as {
      folders: Array<Record<string, unknown>>
    }
    expect(folders.folders).toEqual([
      { id: folderId, name: '京都', parentId: null, count: 1 }
    ])
    expect(await callAgentTool('list_smart_folders', {})).toEqual({ smartFolders: [] })
    const overview = (await callAgentTool('stats_overview', {})) as Record<string, number>
    expect(overview).toMatchObject({
      total: 3,
      missing: 0,
      trashed: 0,
      tags: tags.tags.length,
      folders: 1,
      smartFolders: 0
    })
    const duplicates = (await callAgentTool('find_duplicates', {})) as {
      totalGroups: number
      groups: Array<{ count: number; items: Array<{ id: number }> }>
    }
    expect(duplicates.totalGroups).toBe(1)
    expect(duplicates.groups[0].count).toBe(2)
    expect(duplicates.groups[0].items.map((item) => item.id)).toEqual([1, 2])

    expect(snapshot()).toBe(before)
  })

  it('search_photos 支持标签、文件夹、星级、旗标、镜头、日期与分页', async () => {
    const idsOf = async (args: Record<string, unknown>): Promise<number[]> => {
      const result = (await callAgentTool('search_photos', args)) as {
        items: Array<{ id: number }>
      }
      return result.items.map((item) => item.id)
    }
    expect(await idsOf({ tags: [tagId] })).toEqual([2, 1])
    expect(await idsOf({ folderId })).toEqual([1])
    expect(await idsOf({ ratingMin: 4 })).toEqual([1])
    expect(await idsOf({ flag: 'pick' })).toEqual([1])
    expect(await idsOf({ flag: 'reject' })).toEqual([2])
    expect(await idsOf({ flag: 'none' })).toEqual([3])
    expect(await idsOf({ lens: '50mm' })).toEqual([1])
    expect(await idsOf({ camera: 'nikon' })).toEqual([2, 1])
    expect(await idsOf({ dateFrom: '2026-11-01', dateTo: '2026-11-30' })).toEqual([2, 1])
    expect(await idsOf({ query: 'b' })).toEqual([2])

    const page = (await callAgentTool('search_photos', { limit: 1, offset: 1 })) as {
      total: number
      items: Array<{ id: number }>
    }
    expect(page.total).toBe(3)
    expect(page.items.map((item) => item.id)).toEqual([2])
  })
})

describe('6 个写工具', () => {
  it('tag_photos 支持按名称新建、按 id 操作与移除', async () => {
    const created = (await callAgentTool('tag_photos', {
      ids: [1, 1, 3],
      tag: '夜景',
      action: 'add',
      create: true
    })) as { tagId: number; updated: number; action: string }
    expect(created.updated).toBe(2)
    expect(created.action).toBe('add')
    const rows = getDb()
      .prepare('SELECT item_id FROM item_tags WHERE tag_id = ? ORDER BY item_id')
      .all(created.tagId) as Array<{ item_id: number }>
    expect(rows.map((row) => row.item_id)).toEqual([1, 3])

    await callAgentTool('tag_photos', { ids: [1], tag: created.tagId, action: 'remove' })
    const left = getDb()
      .prepare('SELECT item_id FROM item_tags WHERE tag_id = ? ORDER BY item_id')
      .all(created.tagId) as Array<{ item_id: number }>
    expect(left.map((row) => row.item_id)).toEqual([3])

    await expectAgentError(
      callAgentTool('tag_photos', { ids: [1], tag: '不存在的标签', action: 'add' }),
      'not_found',
      /标签不存在/
    )
  })

  it('set_rating / set_flag 写库并校验不存在的 id', async () => {
    expect(await callAgentTool('set_rating', { ids: [1, 2], rating: 5 })).toEqual({
      updated: 2,
      rating: 5
    })
    const ratings = getDb()
      .prepare('SELECT id, rating FROM items WHERE id IN (1, 2) ORDER BY id')
      .all() as Array<{ id: number; rating: number }>
    expect(ratings).toEqual([
      { id: 1, rating: 5 },
      { id: 2, rating: 5 }
    ])

    await callAgentTool('set_flag', { ids: [3], flag: 'reject' })
    expect((getDb().prepare('SELECT flag FROM items WHERE id = 3').get() as { flag: number }).flag).toBe(-1)
    await callAgentTool('set_flag', { ids: [3], flag: 'none' })
    expect((getDb().prepare('SELECT flag FROM items WHERE id = 3').get() as { flag: number }).flag).toBe(0)

    await expectAgentError(
      callAgentTool('set_rating', { ids: [1, 999], rating: 3 }),
      'not_found',
      /999/
    )
    await expectAgentError(
      callAgentTool('set_flag', { ids: [999], flag: 'pick' }),
      'not_found',
      /999/
    )
  })

  it('add_to_folder / set_note / save_smart_folder 落库', async () => {
    await callAgentTool('add_to_folder', { folderId, ids: [2, 3] })
    const folderRows = getDb()
      .prepare('SELECT item_id FROM item_folders WHERE folder_id = ? ORDER BY item_id')
      .all(folderId) as Array<{ item_id: number }>
    expect(folderRows.map((row) => row.item_id)).toEqual([1, 2, 3])
    await expectAgentError(
      callAgentTool('add_to_folder', { folderId: 999, ids: [1] }),
      'not_found',
      /文件夹不存在/
    )

    await callAgentTool('set_note', { id: 1, note: '这张留着' })
    expect((getDb().prepare('SELECT note FROM items WHERE id = 1').get() as { note: string }).note).toBe(
      '这张留着'
    )
    await expectAgentError(callAgentTool('set_note', { id: 404, note: 'x' }), 'not_found', /404/)

    const saved = (await callAgentTool('save_smart_folder', {
      name: '夜景精选',
      filter: {
        minRating: 4,
        flag: 'pick',
        camera: 'Nikon',
        lens: '50mm',
        dateFrom: '2026-11-01',
        dateTo: '2026-11-30',
        sort: 'rating'
      }
    })) as { id: number; name: string; filter: Record<string, unknown> }
    expect(saved.name).toBe('夜景精选')
    expect(saved.id).toBeGreaterThan(0)
    expect(saved.filter).toMatchObject({
      minRating: 4,
      flag: 1,
      camera: 'Nikon',
      lens: '50mm',
      sort: 'rating'
    })
    expect(typeof saved.filter.dateFrom).toBe('number')
    expect(typeof saved.filter.dateTo).toBe('number')

    const smart = (await callAgentTool('list_smart_folders', {})) as {
      smartFolders: Array<{ name: string; filter: Record<string, unknown> }>
    }
    expect(smart.smartFolders).toHaveLength(1)
    expect(smart.smartFolders[0].name).toBe('夜景精选')
    const overview = (await callAgentTool('stats_overview', {})) as { smartFolders: number }
    expect(overview.smartFolders).toBe(1)
  })

  it('未知工具与 L2/L3 工具名返回 unknown_tool', async () => {
    await expectAgentError(
      callAgentTool('purge_all_trashed', {}),
      'unknown_tool',
      /unknown_tool/
    )
    await expectAgentError(callAgentTool('import_paths', { paths: ['C:\\x'] }), 'unknown_tool')
  })
})
