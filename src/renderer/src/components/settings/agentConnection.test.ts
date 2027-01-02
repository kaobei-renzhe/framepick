import { describe, expect, it } from 'vitest'
import type { AgentAuditEntry } from '@shared/types'
import {
  deriveAgentConnection,
  explainAgentError,
  findLastSuccess,
  formatClock
} from './agentConnection'

const SUCCESS_TS = new Date(2026, 11, 31, 14, 5, 30).getTime()

function audit(entries: Array<Partial<AgentAuditEntry>>): AgentAuditEntry[] {
  return entries.map((entry, index) => ({
    ts: SUCCESS_TS - index * 1000,
    tool: 'search_photos',
    args: '{}',
    ok: true,
    durationMs: 12,
    ...entry
  }))
}

describe('AI 助手接入连接状态行（零 IPC 推导）', () => {
  it('总开关关闭时显示未开放外部连接，不受图库与审计影响', () => {
    expect(deriveAgentConnection(false, '/tmp/lib', audit([])).text).toBe('未开放外部连接')
    expect(deriveAgentConnection(false, null, null).text).toBe('未开放外部连接')
  })

  it('已开启但未打开图库时提示先打开图库', () => {
    const state = deriveAgentConnection(true, null, audit([{ ok: true }]))
    expect(state.kind).toBe('no-library')
    expect(state.text).toBe('已开启，但需要先打开一个图库')
  })

  it('已开启且已打开图库时显示就绪与最近一次成功调用时间 + 工具名', () => {
    const state = deriveAgentConnection(
      true,
      '/tmp/lib',
      audit([
        { ok: false, tool: 'set_rating', error: 'forbidden: write disabled' },
        { ok: true, tool: 'search_photos', ts: SUCCESS_TS },
        { ok: true, tool: 'get_photo', ts: SUCCESS_TS - 5000 }
      ])
    )
    expect(state.kind).toBe('ready')
    if (state.kind !== 'ready') throw new Error('状态应为 ready')
    expect(state.lastSuccess).toEqual({ ts: SUCCESS_TS, tool: 'search_photos' })
    expect(state.text).toBe('本机连接已就绪 · 最近一次成功调用：14:05 search_photos')
  })

  it('没有成功记录或审计未读回时显示还没有调用记录', () => {
    expect(deriveAgentConnection(true, '/tmp/lib', audit([{ ok: false, error: 'timeout' }])).text).toBe(
      '本机连接已就绪 · 还没有调用记录'
    )
    expect(deriveAgentConnection(true, '/tmp/lib', null).text).toBe(
      '本机连接已就绪 · 还没有调用记录'
    )
  })

  it('取最近 20 条审计中的第一条成功记录，格式化为 HH:mm', () => {
    const entries = audit([
      { ok: false, tool: 'tag_photos' },
      { ok: true, tool: 'stats_overview', ts: SUCCESS_TS },
      { ok: true, tool: 'list_tags', ts: SUCCESS_TS - 60_000 }
    ])
    expect(findLastSuccess(entries)).toEqual({ ts: SUCCESS_TS, tool: 'stats_overview' })
    expect(formatClock(SUCCESS_TS)).toBe('14:05')
    expect(findLastSuccess(null)).toBeNull()
  })

  it('审计错误码翻成人话，未知错误兜底', () => {
    expect(explainAgentError('forbidden: write disabled')).toBe(
      '整理权限没有开启，只读模式下写操作会被拒绝'
    )
    expect(explainAgentError('unknown_tool: foo')).toBe('客户端请求了不存在的工具')
    expect(explainAgentError('weird: detail')).toBe('调用失败')
    expect(explainAgentError(undefined)).toBeNull()
  })

  it('localizes connection text and error hints to English', () => {
    expect(deriveAgentConnection(false, null, null, 'en-US').text).toBe(
      'External connections are off'
    )
    expect(deriveAgentConnection(true, '/tmp/lib', null, 'en-US').text).toBe(
      'Local connection ready · no calls yet'
    )
    expect(explainAgentError('forbidden: write disabled', 'en-US')).toContain('read-only')
    expect(explainAgentError('weird: x', 'en-US')).toBe('Call failed')
  })
})
