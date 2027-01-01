import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import * as store from './store'
import type { MetricsState } from './store'

let dir = ''

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'framepick-metrics-'))
  store.configureMetrics(null)
})

afterEach(() => {
  store.configureMetrics(null)
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 30 })
})

function activate(): void {
  store.configureMetrics(dir)
}

function file(): string {
  return join(dir, 'metrics.json')
}

function defaultState(): MetricsState {
  return {
    schema: 1,
    firstLaunchAt: null,
    launches: 0,
    days: [],
    startupSamples: [],
    imports: { started: 0, completed: 0, itemsAdded: 0 },
    cull: { started: 0, completed: 0 },
    pickbook: { exports: 0, exportedSessions: [], repliedSessions: [] },
    palette: { opened: 0, executed: 0 }
  }
}

function seed(partial: Partial<MetricsState>): void {
  writeFileSync(file(), JSON.stringify({ ...defaultState(), ...partial }), 'utf8')
  activate()
}

describe('metrics store', () => {
  it('未激活时 record* / clearMetrics 为 no-op 且不建文件', () => {
    store.configureMetrics(null)
    expect(store.recordLaunch()).toBeNull()
    expect(store.recordStartup(300)).toBeNull()
    expect(store.recordImportStart()).toBeNull()
    expect(store.recordImportDone(3)).toBeNull()
    expect(store.recordCullStart()).toBeNull()
    expect(store.recordCullDone()).toBeNull()
    expect(store.recordPickbookExport(1)).toBeNull()
    expect(store.recordPickReply(1)).toBeNull()
    expect(store.recordPalette('open')).toBeNull()
    expect(store.clearMetrics()).toBeNull()
    expect(existsSync(file())).toBe(false)
    expect(store.loadMetrics()).toEqual(defaultState())
  })

  it('默认状态字段完整（schema 1）', () => {
    activate()
    expect(store.loadMetrics()).toEqual(defaultState())
  })

  it('recordLaunch 同一天累加 launches，只记一个 day，firstLaunchAt 只设一次且原子写不留 .tmp', () => {
    activate()
    const morning = new Date(2027, 0, 1, 9, 0, 0).getTime()
    store.recordLaunch(morning)
    store.recordLaunch(morning + 3 * 3600_000)
    const state = store.loadMetrics()
    expect(state.launches).toBe(2)
    expect(state.days).toEqual(['2027-01-01'])
    expect(state.firstLaunchAt).toBe(morning)
    expect(existsSync(`${file()}.tmp`)).toBe(false)
    expect(JSON.parse(readFileSync(file(), 'utf8'))).toMatchObject({ launches: 2 })
  })

  it('recordLaunch 跨天去重升序，firstLaunchAt 不被后续启动覆盖', () => {
    activate()
    const d1 = new Date(2027, 0, 3, 12, 0, 0).getTime()
    const d2 = new Date(2027, 0, 1, 12, 0, 0).getTime()
    store.recordLaunch(d1)
    store.recordLaunch(d2)
    store.recordLaunch(d1 + 86_400_000)
    const state = store.loadMetrics()
    expect(state.days).toEqual(['2027-01-01', '2027-01-03', '2027-01-04'])
    expect(state.firstLaunchAt).toBe(d1)
  })

  it('recordLaunch 的 days 上限 400，超出丢最旧', () => {
    const days = Array.from({ length: 400 }, (_item, index) => store.addDays('2027-01-01', index))
    seed({ days, launches: 400 })
    const nextTs = new Date(2028, 1, 5, 12, 0, 0).getTime()
    store.recordLaunch(nextTs)
    const state = store.loadMetrics()
    expect(state.days).toHaveLength(400)
    expect(state.days[0]).toBe(days[1])
    expect(state.days[399]).toBe('2028-02-05')
  })

  it('recordStartup 忽略非法值，保留最近 50 条', () => {
    activate()
    expect(store.recordStartup(0)).toBeNull()
    expect(store.recordStartup(-1)).toBeNull()
    expect(store.recordStartup(600000)).toBeNull()
    expect(store.recordStartup(Number.NaN)).toBeNull()
    expect(store.recordStartup(Number.POSITIVE_INFINITY)).toBeNull()
    expect(existsSync(file())).toBe(false)
    for (let value = 1; value <= 55; value++) store.recordStartup(value * 10)
    const state = store.loadMetrics()
    expect(state.startupSamples).toHaveLength(50)
    expect(state.startupSamples[0]).toBe(60)
    expect(state.startupSamples[49]).toBe(550)
  })

  it('recordImportStart/Done：added=0 与 cancelled 不计完成', () => {
    activate()
    store.recordImportStart()
    store.recordImportDone(0)
    store.recordImportStart()
    store.recordImportDone(5, true)
    store.recordImportStart()
    store.recordImportDone(3, false)
    const state = store.loadMetrics()
    expect(state.imports).toEqual({ started: 3, completed: 1, itemsAdded: 8 })
  })

  it('recordCullStart/Done 与 recordPalette 计数', () => {
    activate()
    store.recordCullStart()
    store.recordCullStart()
    store.recordCullDone()
    store.recordPalette('open')
    store.recordPalette('open')
    store.recordPalette('run')
    const state = store.loadMetrics()
    expect(state.cull).toEqual({ started: 2, completed: 1 })
    expect(state.palette).toEqual({ opened: 2, executed: 1 })
  })

  it('recordPickbookExport：exports 每次都加，会话 id 去重，重新导出清已回传', () => {
    activate()
    store.recordPickbookExport(11)
    store.recordPickbookExport(11)
    expect(store.loadMetrics().pickbook).toMatchObject({ exports: 2, exportedSessions: [11] })
    store.recordPickReply(11)
    expect(store.loadMetrics().pickbook.repliedSessions).toEqual([11])
    store.recordPickbookExport(11)
    const state = store.loadMetrics()
    expect(state.pickbook.exports).toBe(3)
    expect(state.pickbook.exportedSessions).toEqual([11])
    expect(state.pickbook.repliedSessions).toEqual([])
  })

  it('recordPickReply：未导出不计、重复不计；两列表上限 200 丢最旧', () => {
    activate()
    store.recordPickReply(7)
    expect(store.loadMetrics().pickbook).toEqual({ exports: 0, exportedSessions: [], repliedSessions: [] })
    store.recordPickbookExport(7)
    store.recordPickReply(7)
    store.recordPickReply(7)
    expect(store.loadMetrics().pickbook.repliedSessions).toEqual([7])

    const exportedSessions = Array.from({ length: 200 }, (_item, index) => index + 1)
    const repliedSessions = Array.from({ length: 200 }, (_item, index) => index + 1)
    seed({
      pickbook: { exports: 200, exportedSessions: [...exportedSessions, 201], repliedSessions: [...repliedSessions, 201] }
    })
    store.recordPickReply(201)
    const state = store.loadMetrics()
    expect(state.pickbook.exportedSessions).toHaveLength(200)
    expect(state.pickbook.exportedSessions[0]).toBe(2)
    expect(state.pickbook.exportedSessions[199]).toBe(201)
    expect(state.pickbook.repliedSessions).toHaveLength(200)
    expect(state.pickbook.repliedSessions[0]).toBe(2)
    expect(state.pickbook.repliedSessions[199]).toBe(201)
  })

  it('clearMetrics 回到默认状态并重置文件', () => {
    activate()
    store.recordLaunch(new Date(2027, 0, 1, 12).getTime())
    store.recordImportStart()
    expect(store.clearMetrics()).toEqual(defaultState())
    expect(JSON.parse(readFileSync(file(), 'utf8'))).toEqual(defaultState())
    expect(store.loadMetrics()).toEqual(defaultState())
  })

  it('loadMetrics 对缺失 / 坏 JSON / 字段类型不符返回默认状态且不抛错', () => {
    activate()
    expect(store.loadMetrics()).toEqual(defaultState())
    writeFileSync(file(), '{bad json', 'utf8')
    expect(store.loadMetrics()).toEqual(defaultState())
    writeFileSync(file(), JSON.stringify({ ...defaultState(), launches: 'x' }), 'utf8')
    expect(store.loadMetrics()).toEqual(defaultState())
    writeFileSync(file(), JSON.stringify({ ...defaultState(), schema: 2 }), 'utf8')
    expect(store.loadMetrics()).toEqual(defaultState())
    writeFileSync(file(), JSON.stringify({ ...defaultState(), days: [123] }), 'utf8')
    expect(store.loadMetrics()).toEqual(defaultState())
  })

  it('写失败（metrics.json 是目录）不抛错', () => {
    activate()
    mkdirSync(file())
    expect(() => store.recordLaunch()).not.toThrow()
    expect(() => store.clearMetrics()).not.toThrow()
    expect(store.loadMetrics()).toEqual(defaultState())
  })

  it('日期工具 dayKey / addDays / diffDays 按本地日历日计算', () => {
    expect(store.dayKey(new Date(2027, 0, 1, 23, 59, 0).getTime())).toBe('2027-01-01')
    expect(store.addDays('2027-01-01', 1)).toBe('2027-01-02')
    expect(store.addDays('2027-03-01', -1)).toBe('2027-02-28')
    expect(store.addDays('2024-02-28', 1)).toBe('2024-02-29')
    expect(store.addDays('2024-03-01', -1)).toBe('2024-02-29')
    expect(store.diffDays('2027-01-02', '2027-01-01')).toBe(1)
    expect(store.diffDays('2027-01-01', '2027-01-02')).toBe(-1)
    expect(store.diffDays('2027-03-15', '2027-03-13')).toBe(2)
    expect(store.diffDays('2027-01-01', '2027-01-01')).toBe(0)
  })
})
