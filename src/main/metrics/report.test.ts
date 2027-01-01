import { describe, expect, it } from 'vitest'
import type { MetricsReport } from '../../shared/types'
import type { MetricsState } from './store'
import { buildMetricsReport, reportToCsv, reportToJson } from './report'

function baseState(): MetricsState {
  return {
    schema: 1,
    firstLaunchAt: new Date(2027, 0, 1, 12).getTime(),
    launches: 12,
    days: ['2027-01-01', '2027-01-02', '2027-01-08', '2027-01-11'],
    startupSamples: [...Array.from({ length: 49 }, () => 900), 1010],
    imports: { started: 2, completed: 1, itemsAdded: 24 },
    cull: { started: 2, completed: 1 },
    pickbook: { exports: 3, exportedSessions: [11, 12, 13], repliedSessions: [11] },
    palette: { opened: 7, executed: 4 }
  }
}

function meta(generatedAt: number) {
  return { appVersion: '0.10.1', platform: 'win32', arch: 'x64', generatedAt }
}

const localNoon = (year: number, month: number, day: number): number =>
  new Date(year, month - 1, day, 12, 0, 0).getTime()

describe('metrics report', () => {
  it('buildMetricsReport 全字段与示例状态一致', () => {
    const generatedAt = localNoon(2027, 1, 11)
    const report = buildMetricsReport(baseState(), meta(generatedAt))
    expect(report).toMatchObject({
      schema: 1,
      app: 'framepick',
      generatedAt,
      appVersion: '0.10.1',
      platform: 'win32',
      arch: 'x64',
      launches: {
        total: 12,
        activeDays: 4,
        daysSinceFirst: 10,
        returnedD1: true,
        returnedD7: true
      },
      startup: { firstMs: 900, lastMs: 1010, medianMs: 900, samples: 50 },
      imports: {
        started: 2,
        completed: 1,
        firstStarted: true,
        firstCompleted: true,
        itemsAdded: 24
      },
      cull: { started: 2, completed: 1 },
      pickbook: { exports: 3, exportedSessions: 3, repliedSessions: 1, replyRate: 0.33 },
      palette: { opened: 7, executed: 4 }
    })
    expect(Object.keys(report)).toEqual([
      'schema',
      'app',
      'generatedAt',
      'appVersion',
      'platform',
      'arch',
      'launches',
      'startup',
      'imports',
      'cull',
      'pickbook',
      'palette'
    ])
  })

  it('reportToCsv 与 §3.4 的 key,value 表头 + 28 行完全一致', () => {
    const generatedAt = localNoon(2027, 1, 11)
    const report = buildMetricsReport(baseState(), meta(generatedAt))
    const iso = new Date(generatedAt).toISOString()
    const expected = [
      'key,value',
      'schema,1',
      'app,framepick',
      `generatedAt,${iso}`,
      'appVersion,0.10.1',
      'platform,win32',
      'arch,x64',
      'launches.total,12',
      'launches.activeDays,4',
      'launches.daysSinceFirst,10',
      'launches.returnedD1,true',
      'launches.returnedD7,true',
      'startup.firstMs,900',
      'startup.lastMs,1010',
      'startup.medianMs,900',
      'startup.samples,50',
      'imports.started,2',
      'imports.completed,1',
      'imports.firstStarted,true',
      'imports.firstCompleted,true',
      'imports.itemsAdded,24',
      'cull.started,2',
      'cull.completed,1',
      'pickbook.exports,3',
      'pickbook.exportedSessions,3',
      'pickbook.repliedSessions,1',
      'pickbook.replyRate,0.33',
      'palette.opened,7',
      'palette.executed,4'
    ].join('\n')
    expect(reportToCsv(report)).toBe(`${expected}\n`)
    expect(reportToCsv(report).trimEnd().split('\n')).toHaveLength(29)
  })

  it('reportToJson 结尾换行且可 JSON.parse 往返', () => {
    const report = buildMetricsReport(baseState(), meta(localNoon(2027, 1, 11)))
    const text = reportToJson(report)
    expect(text.endsWith('\n')).toBe(true)
    expect(JSON.parse(text)).toEqual(report)
  })

  it('daysSinceFirst=0 时 returnedD1 / returnedD7 均为 null（待观察）', () => {
    const state: MetricsState = { ...baseState(), days: ['2027-01-01'] }
    const report = buildMetricsReport(state, meta(localNoon(2027, 1, 1)))
    expect(report.launches.daysSinceFirst).toBe(0)
    expect(report.launches.returnedD1).toBeNull()
    expect(report.launches.returnedD7).toBeNull()
  })

  it('daysSinceFirst=1 且次日启动：D1=true、D7=null', () => {
    const state: MetricsState = { ...baseState(), days: ['2027-01-01', '2027-01-02'] }
    const report = buildMetricsReport(state, meta(localNoon(2027, 1, 2)))
    expect(report.launches.daysSinceFirst).toBe(1)
    expect(report.launches.returnedD1).toBe(true)
    expect(report.launches.returnedD7).toBeNull()
  })

  it('daysSinceFirst>=1 但次日没启动：D1=false', () => {
    const state: MetricsState = { ...baseState(), days: ['2027-01-01', '2027-01-03'] }
    const report = buildMetricsReport(state, meta(localNoon(2027, 1, 3)))
    expect(report.launches.daysSinceFirst).toBe(2)
    expect(report.launches.returnedD1).toBe(false)
    expect(report.launches.returnedD7).toBeNull()
  })

  it('满 7 天后第 7 天或之后回访：D7=true', () => {
    const state: MetricsState = { ...baseState(), days: ['2027-01-01', '2027-01-08'] }
    const report = buildMetricsReport(state, meta(localNoon(2027, 1, 10)))
    expect(report.launches.daysSinceFirst).toBe(9)
    expect(report.launches.returnedD1).toBe(false)
    expect(report.launches.returnedD7).toBe(true)
  })

  it('满 7 天但第 7 天后未回访：D7=false', () => {
    const state: MetricsState = { ...baseState(), days: ['2027-01-01', '2027-01-02', '2027-01-05'] }
    const report = buildMetricsReport(state, meta(localNoon(2027, 1, 10)))
    expect(report.launches.daysSinceFirst).toBe(9)
    expect(report.launches.returnedD1).toBe(true)
    expect(report.launches.returnedD7).toBe(false)
  })

  it('空状态：计数 0、可空项为 null、布尔为 false', () => {
    const state: MetricsState = {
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
    const report = buildMetricsReport(state, meta(localNoon(2027, 2, 1)))
    expect(report.launches).toEqual({
      total: 0,
      activeDays: 0,
      daysSinceFirst: null,
      returnedD1: null,
      returnedD7: null
    })
    expect(report.startup).toEqual({ firstMs: null, lastMs: null, medianMs: null, samples: 0 })
    expect(report.imports).toEqual({
      started: 0,
      completed: 0,
      firstStarted: false,
      firstCompleted: false,
      itemsAdded: 0
    })
    expect(report.pickbook).toEqual({
      exports: 0,
      exportedSessions: 0,
      repliedSessions: 0,
      replyRate: null
    })
  })

  it('medianMs 奇数取中间、偶数取中间两数均值并四舍五入', () => {
    const odd: MetricsState = { ...baseState(), startupSamples: [900, 300, 600] }
    const oddReport = buildMetricsReport(odd, meta(localNoon(2027, 1, 11)))
    expect(oddReport.startup).toEqual({ firstMs: 900, lastMs: 600, medianMs: 600, samples: 3 })

    const even: MetricsState = { ...baseState(), startupSamples: [900, 901] }
    const evenReport = buildMetricsReport(even, meta(localNoon(2027, 1, 11)))
    expect(evenReport.startup).toEqual({ firstMs: 900, lastMs: 901, medianMs: 901, samples: 2 })

    const roundDown: MetricsState = { ...baseState(), startupSamples: [900, 902] }
    expect(buildMetricsReport(roundDown, meta(localNoon(2027, 1, 11))).startup.medianMs).toBe(901)
  })

  it('replyRate：null / 0.5 / 0.33，且 exportedSessions / repliedSessions 只输出个数', () => {
    const empty = buildMetricsReport(baseState(), meta(localNoon(2027, 1, 11)))
    expect(empty.pickbook.replyRate).toBe(0.33)

    const half: MetricsState = {
      ...baseState(),
      pickbook: { exports: 4, exportedSessions: [1, 2], repliedSessions: [1] }
    }
    expect(buildMetricsReport(half, meta(localNoon(2027, 1, 11))).pickbook).toEqual({
      exports: 4,
      exportedSessions: 2,
      repliedSessions: 1,
      replyRate: 0.5
    })

    const none: MetricsState = {
      ...baseState(),
      pickbook: { exports: 0, exportedSessions: [], repliedSessions: [] }
    }
    expect(buildMetricsReport(none, meta(localNoon(2027, 1, 11))).pickbook.replyRate).toBeNull()
  })

  it('imports 的 firstStarted / firstCompleted 与 started / completed 独立', () => {
    const startedOnly: MetricsState = {
      ...baseState(),
      imports: { started: 2, completed: 0, itemsAdded: 0 }
    }
    const report = buildMetricsReport(startedOnly, meta(localNoon(2027, 1, 11)))
    expect(report.imports).toEqual({
      started: 2,
      completed: 0,
      firstStarted: true,
      firstCompleted: false,
      itemsAdded: 0
    })
  })

  it('reportToCsv 对 null 输出空串、布尔输出 true/false、generatedAt 输出 ISO', () => {
    const state: MetricsState = {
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
    const generatedAt = localNoon(2027, 2, 1)
    const csv = reportToCsv(buildMetricsReport(state, meta(generatedAt)))
    const lines = csv.trimEnd().split('\n')
    expect(lines[3]).toBe(`generatedAt,${new Date(generatedAt).toISOString()}`)
    expect(lines).toContain('launches.daysSinceFirst,')
    expect(lines).toContain('launches.returnedD1,')
    expect(lines).toContain('launches.returnedD7,')
    expect(lines).toContain('startup.firstMs,')
    expect(lines).toContain('startup.medianMs,')
    expect(lines).toContain('pickbook.replyRate,')
    expect(lines).toContain('imports.firstStarted,false')
    expect(lines).toContain('imports.firstCompleted,false')
  })

  it('匿名：报告 JSON 与 CSV 不含 session id、状态日期串或路径 / 文件名', () => {
    const state: MetricsState = {
      ...baseState(),
      days: ['2027-01-01'],
      pickbook: { exports: 1, exportedSessions: [12345], repliedSessions: [12345] }
    }
    const report = buildMetricsReport(state, meta(localNoon(2027, 2, 1)))
    const json = reportToJson(report)
    const csv = reportToCsv(report)
    for (const text of [json, csv]) {
      expect(text).not.toContain('12345')
      expect(text).not.toContain('2027-01-01')
      expect(text).not.toContain('.jpg')
      expect(text).not.toMatch(/[A-Za-z]:\\/)
    }
    expect(report.pickbook.exportedSessions).toBe(1)
    expect(report.pickbook.repliedSessions).toBe(1)
  })

  it('CSV 对含逗号 / 引号 / 换行的值加双引号并转义引号', () => {
    const report: MetricsReport = {
      ...buildMetricsReport(baseState(), meta(localNoon(2027, 1, 11))),
      appVersion: '1.0, "beta"',
      platform: 'win\ndows'
    }
    const lines = reportToCsv(report).trimEnd().split('\n')
    const appVersionIndex = lines.findIndex((line) => line.startsWith('appVersion,'))
    expect(lines[appVersionIndex - 1]).toBe('generatedAt,' + new Date(report.generatedAt).toISOString())
    const text = reportToCsv(report)
    expect(text).toContain('appVersion,"1.0, ""beta"""')
    expect(text).toContain('platform,"win\ndows"')
  })
})
