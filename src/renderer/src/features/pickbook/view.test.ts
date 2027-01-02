import { describe, expect, it } from 'vitest'
import type { PickExportResult } from '@shared/types'
import {
  exportPercent,
  isExportCancelled,
  pickExportNotice,
  progressText,
  resultSummary,
  shouldSuggestSplit
} from './view'

function result(overrides: Partial<PickExportResult> = {}): PickExportResult {
  return {
    sessionId: 1,
    token: 'tok',
    path: '/tmp/out.html',
    bytes: 1024 * 1024,
    count: 5,
    failed: [],
    ...overrides
  }
}

describe('pickExportNotice', () => {
  it('HTML 原文案保持不变（含失败提示）', () => {
    expect(pickExportNotice(result())).toBe('已生成浏览页 · 5 张 · 1.0 MB')
    expect(
      pickExportNotice(result({ failed: [{ id: 1, name: 'a.jpg', message: '坏' }] }))
    ).toBe('已生成浏览页 · 5 张 · 1.0 MB（1 张读取失败已跳过）')
  })

  it('PDF 文案带页数', () => {
    expect(
      pickExportNotice(result({ format: 'pdf', pages: 2, count: 3, bytes: 600 * 1024 }))
    ).toBe('已生成选片册 · 3 张 · 600 KB · 2 页')
  })
})

describe('progressText 与进度条', () => {
  it('阶段文案 cover render / compose / write / html', () => {
    expect(progressText(null)).toBe('正在准备…')
    expect(progressText({ done: 2, total: 10, current: 'a.jpg', phase: 'render' })).toBe(
      '正在处理照片 2 / 10'
    )
    expect(progressText({ done: 0, total: 1, current: '', phase: 'compose' })).toBe('正在生成 PDF…')
    expect(progressText({ done: 1, total: 1, current: '', phase: 'write' })).toBe('正在写入文件…')
    expect(progressText({ done: 1, total: 4, current: 'a.jpg' })).toBe('正在压缩并加水印')
  })

  it('PDF 分段百分比与 HTML 原有百分比', () => {
    expect(exportPercent(null)).toBe(0)
    expect(exportPercent({ done: 1, total: 4, current: '', phase: 'render' })).toBe(18)
    expect(exportPercent({ done: 0, total: 1, current: '', phase: 'compose' })).toBe(70)
    expect(exportPercent({ done: 1, total: 1, current: '', phase: 'compose' })).toBe(90)
    expect(exportPercent({ done: 1, total: 1, current: '', phase: 'write' })).toBe(100)
    expect(exportPercent({ done: 1, total: 4, current: 'a.jpg' })).toBe(25)
  })
})

describe('结果摘要与取消判定', () => {
  it('resultSummary 区分 HTML / PDF', () => {
    expect(resultSummary(result())).toBe('已生成 5 张的浏览页 · 1.0 MB')
    expect(resultSummary(result({ format: 'pdf', pages: 4, count: 30 }))).toBe(
      '已生成 30 张的选片册 · 1.0 MB · 4 页'
    )
  })

  it('isExportCancelled 认识 IPC 包装消息、字符串与其它错误', () => {
    expect(
      isExportCancelled(new Error("Error invoking remote method 'pick:export': Error: EXPORT_CANCELLED"))
    ).toBe(true)
    expect(isExportCancelled('EXPORT_CANCELLED')).toBe(true)
    expect(isExportCancelled(new Error('写入选片册失败'))).toBe(false)
    expect(isExportCancelled(null)).toBe(false)
    expect(isExportCancelled({ code: 1 })).toBe(false)
  })

  it('shouldSuggestSplit 阈值：>300 张或 >20 MB', () => {
    const mb20 = 20 * 1024 * 1024
    expect(shouldSuggestSplit(300, mb20)).toBe(false)
    expect(shouldSuggestSplit(301, 1024)).toBe(true)
    expect(shouldSuggestSplit(100, mb20 + 1)).toBe(true)
    expect(shouldSuggestSplit(200, 2 * 1024 * 1024)).toBe(false)
  })
})

describe('pickbook view English', () => {
  it('returns English export text when locale is en-US', () => {
    expect(progressText(null, 'en-US')).toBe('Preparing…')
    expect(progressText({ done: 2, total: 10, current: 'a.jpg', phase: 'render' }, 'en-US')).toBe('Processing photos 2 / 10')
    expect(progressText({ done: 1, total: 4, current: 'a.jpg' }, 'en-US')).toBe('Compressing and adding watermark')
    expect(resultSummary(result({ format: 'pdf', pages: 4, count: 30 }), 'en-US')).toBe('Created a pickbook with 30 photos · 1.0 MB · 4 pages')
    expect(pickExportNotice(result(), 'en-US')).toBe('Client page created · 5 · 1.0 MB')
    expect(pickExportNotice(result({ failed: [{ id: 1, name: 'a.jpg', message: 'bad' }] }), 'en-US')).toBe('Client page created · 5 · 1.0 MB (1 failed to read and were skipped)')
  })
})
