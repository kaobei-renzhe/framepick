import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import type { MetricsReport } from '@shared/types'
import { metricsLines } from './metricsView'

function baseReport(): MetricsReport {
  return {
    schema: 1,
    app: 'framepick',
    generatedAt: 1766400000000,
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
  }
}

describe('metricsLines', () => {
  it('种子报告输出固定顺序的 6 行文案', () => {
    expect(metricsLines(baseReport())).toEqual([
      { key: 'launches', text: '启动 12 次 · 使用 4 天 · 回访 D1 是 · D7 是' },
      { key: 'startup', text: '启动耗时：首次 900 ms · 中位 900 ms' },
      { key: 'imports', text: '首次导入：已开始 · 已完成（累计导入 24 张）' },
      { key: 'cull', text: '挑片分析：开始 2 次 · 完成 1 次' },
      { key: 'pickbook', text: '选片册：生成 3 次 · 回传率 33%' },
      { key: 'palette', text: '命令面板：打开 7 次 · 执行 4 次' }
    ])
  })

  it('D1 / D7 为 null 时显示待观察', () => {
    const report = baseReport()
    report.launches.returnedD1 = null
    report.launches.returnedD7 = null
    expect(metricsLines(report)[0]).toEqual({
      key: 'launches',
      text: '启动 12 次 · 使用 4 天 · 回访 D1 待观察 · D7 待观察'
    })
  })

  it('D1 为否 / D7 为是时显示对应文案', () => {
    const report = baseReport()
    report.launches.returnedD1 = false
    report.launches.returnedD7 = true
    expect(metricsLines(report)[0].text).toBe('启动 12 次 · 使用 4 天 · 回访 D1 否 · D7 是')
  })

  it('D1 为是 / D7 为否时显示对应文案', () => {
    const report = baseReport()
    report.launches.returnedD1 = true
    report.launches.returnedD7 = false
    expect(metricsLines(report)[0].text).toBe('启动 12 次 · 使用 4 天 · 回访 D1 是 · D7 否')
  })

  it('没有启动耗时样本显示「启动耗时：尚未记录」', () => {
    const report = baseReport()
    report.startup = { firstMs: null, lastMs: null, medianMs: null, samples: 0 }
    expect(metricsLines(report)[1]).toEqual({ key: 'startup', text: '启动耗时：尚未记录' })
    report.startup = { firstMs: 900, lastMs: 900, medianMs: null, samples: 0 }
    expect(metricsLines(report)[1].text).toBe('启动耗时：尚未记录')
  })

  it('启动耗时显示首次与中位毫秒数', () => {
    const report = baseReport()
    report.startup = { firstMs: 420, lastMs: 650, medianMs: 510, samples: 3 }
    expect(metricsLines(report)[1].text).toBe('启动耗时：首次 420 ms · 中位 510 ms')
  })

  it('回传率 null 显示暂无，0.33 / 0.5 / 1 / 0 显示百分比', () => {
    const report = baseReport()
    report.pickbook.replyRate = null
    expect(metricsLines(report)[4].text).toBe('选片册：生成 3 次 · 回传率 暂无')
    report.pickbook.replyRate = 0.33
    expect(metricsLines(report)[4].text).toBe('选片册：生成 3 次 · 回传率 33%')
    report.pickbook.replyRate = 0.5
    expect(metricsLines(report)[4].text).toBe('选片册：生成 3 次 · 回传率 50%')
    report.pickbook.replyRate = 1
    expect(metricsLines(report)[4].text).toBe('选片册：生成 3 次 · 回传率 100%')
    report.pickbook.replyRate = 0
    expect(metricsLines(report)[4].text).toBe('选片册：生成 3 次 · 回传率 0%')
  })

  it('首次导入未开始 / 未完成显示对应文案', () => {
    const report = baseReport()
    report.imports = {
      started: 0,
      completed: 0,
      firstStarted: false,
      firstCompleted: false,
      itemsAdded: 0
    }
    expect(metricsLines(report)[2]).toEqual({
      key: 'imports',
      text: '首次导入：未开始 · 未完成（累计导入 0 张）'
    })
    report.imports = {
      started: 2,
      completed: 0,
      firstStarted: true,
      firstCompleted: false,
      itemsAdded: 5
    }
    expect(metricsLines(report)[2].text).toBe('首次导入：已开始 · 未完成（累计导入 5 张）')
  })

  it('挑片分析 / 命令面板行显示计数', () => {
    const report = baseReport()
    report.cull = { started: 0, completed: 0 }
    report.palette = { opened: 9, executed: 2 }
    expect(metricsLines(report)[3]).toEqual({ key: 'cull', text: '挑片分析：开始 0 次 · 完成 0 次' })
    expect(metricsLines(report)[5]).toEqual({ key: 'palette', text: '命令面板：打开 9 次 · 执行 2 次' })
  })

  it('localizes metrics lines for en-US', () => {
    expect(metricsLines(baseReport(), 'en-US').map((line) => line.text)).toEqual([
      'Launches 12 · active days 4 · D1 return Yes · D7 return Yes',
      'Startup: first 900 ms · median 900 ms',
      'First import: Started · Completed (24 photos in total)',
      'Culling · started: 2 · completed: 1',
      'Pickbook · generated: 3 · reply rate 33%',
      'Command palette · opened: 7 · executed: 4'
    ])
    const report = baseReport()
    report.launches.returnedD1 = null
    report.launches.returnedD7 = null
    report.startup = { firstMs: null, lastMs: null, medianMs: null, samples: 0 }
    report.imports = {
      started: 0,
      completed: 0,
      firstStarted: false,
      firstCompleted: false,
      itemsAdded: 0
    }
    report.pickbook.replyRate = null
    expect(metricsLines(report, 'en-US').map((line) => line.text)).toEqual([
      'Launches 12 · active days 4 · D1 return Pending · D7 return Pending',
      'Startup: not recorded yet',
      'First import: Not started · Not completed (0 photos in total)',
      'Culling · started: 2 · completed: 1',
      'Pickbook · generated: 3 · reply rate None yet',
      'Command palette · opened: 7 · executed: 4'
    ])
  })

  it('metricsView.ts 不含裸中文字面量（文案全部来自字典）', () => {
    const source = readFileSync(fileURLToPath(new URL('./metricsView.ts', import.meta.url)), 'utf8')
    expect(source).not.toMatch(/[\u4e00-\u9fff]/)
  })
})
