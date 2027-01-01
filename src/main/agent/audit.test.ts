import { appendFileSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ userData: '' }))
const warn = vi.hoisted(() => vi.fn())
vi.mock('electron', () => ({ app: { getPath: () => state.userData } }))
vi.mock('../logger', () => ({ log: { info: vi.fn(), warn, error: vi.fn() } }))

const { appendAudit, recentAudit, summarizeArgs, exportAudit } = await import('./audit')

let root = ''

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'lunaris-agent-audit-'))
  state.userData = join(root, 'userData')
  mkdirSync(state.userData, { recursive: true })
  warn.mockClear()
})

afterEach(() => {
  rmSync(root, { recursive: true, force: true })
})

describe('agent audit', () => {
  it('文件不存在时返回空数组', () => {
    expect(recentAudit()).toEqual([])
  })

  it('追加记录按行写 JSONL，recentAudit 返回最近 N 条（新的在前）', () => {
    appendAudit({ ts: 1, tool: 'list_tags', args: '{}', ok: true, durationMs: 3 })
    appendAudit({ ts: 2, tool: 'set_rating', args: '{"ids":[1]}', ok: false, durationMs: 5, error: 'bad' })
    appendAudit({ ts: 3, tool: 'stats_overview', args: '{}', ok: true, durationMs: 1 })

    const raw = readFileSync(join(state.userData, 'agent-audit.jsonl'), 'utf8').trim().split('\n')
    expect(raw).toHaveLength(3)
    expect(JSON.parse(raw[0])).toMatchObject({ ts: 1, tool: 'list_tags', ok: true })

    const latest = recentAudit(2)
    expect(latest.map((entry) => entry.ts)).toEqual([3, 2])
    expect(latest[1]).toMatchObject({ tool: 'set_rating', ok: false, error: 'bad' })
  })

  it('跳过坏行，不影响好记录', () => {
    const file = join(state.userData, 'agent-audit.jsonl')
    appendAudit({ ts: 1, tool: 'list_tags', args: '{}', ok: true, durationMs: 2 })
    appendFileSync(file, '{坏行\n', 'utf8')
    appendFileSync(file, '{"ts":"not-number"}\n', 'utf8')
    appendAudit({ ts: 2, tool: 'list_folders', args: '{}', ok: true, durationMs: 4 })

    const entries = recentAudit(20)
    expect(entries.map((entry) => entry.tool)).toEqual(['list_folders', 'list_tags'])
  })

  it('参数摘要超过 200 字符会截断', () => {
    const summary = summarizeArgs({ ids: Array.from({ length: 200 }, (_, i) => i + 1) })
    expect(summary.length).toBe(200)
    expect(summary.endsWith('…')).toBe(true)
    expect(summarizeArgs({ a: 1 })).toBe('{"a":1}')
  })

  it('写审计失败只记 warn，不抛出', () => {
    state.userData = join(root, 'blocked')
    writeFileSync(state.userData, 'not a directory', 'utf8')
    expect(() =>
      appendAudit({ ts: 1, tool: 'list_tags', args: '{}', ok: true, durationMs: 1 })
    ).not.toThrow()
    expect(warn).toHaveBeenCalled()
  })

  it('exportAudit：没有审计文件时写出空文件 { bytes: 0, count: 0 }', () => {
    const target = join(root, 'export-empty.jsonl')
    expect(exportAudit(target)).toEqual({ bytes: 0, count: 0 })
    expect(readFileSync(target, 'utf8')).toBe('')
  })

  it('exportAudit：内容逐字节一致，count 为原始非空行数（含坏行）', () => {
    const file = join(state.userData, 'agent-audit.jsonl')
    appendAudit({ ts: 1, tool: 'list_tags', args: '{}', ok: true, durationMs: 2 })
    appendFileSync(file, '{坏行\n\n', 'utf8')
    appendAudit({ ts: 2, tool: 'set_note', args: '{"id":1}', ok: false, durationMs: 3, error: 'x' })
    const target = join(root, 'export-full.jsonl')
    const result = exportAudit(target)
    const raw = readFileSync(file)
    expect(readFileSync(target).equals(raw)).toBe(true)
    expect(result).toEqual({ bytes: raw.byteLength, count: 3 })
  })

  it('exportAudit：写入目标失败时抛出（不静默）', () => {
    appendAudit({ ts: 1, tool: 'list_tags', args: '{}', ok: true, durationMs: 2 })
    const targetDir = join(root, 'a-directory')
    mkdirSync(targetDir)
    expect(() => exportAudit(targetDir)).toThrow()
  })
})
