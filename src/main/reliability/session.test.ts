import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  SESSION_FILE,
  ackCrash,
  configureReliability,
  getCrashReport,
  initSession,
  markCleanExit,
  markFatalExit
} from './session'

let dir = ''
let file = ''
const NOW = new Date('2027-01-01T00:00:00.000Z').getTime()

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'framepick-session-'))
  file = join(dir, SESSION_FILE)
  configureReliability(dir)
})

afterEach(() => {
  configureReliability(null)
  rmSync(dir, { recursive: true, force: true, maxRetries: 4, retryDelay: 30 })
})

function readMarker(): Record<string, unknown> {
  return JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>
}

describe('reliability session', () => {
  it('首次启动：无崩溃报告，并写入本次会话标记', () => {
    initSession({ now: NOW })
    expect(getCrashReport()).toBeNull()
    expect(readMarker()).toEqual({
      pid: process.pid,
      startedAt: new Date(NOW).toISOString()
    })
  })

  it('遗留旧标记且 pid 已不在：判定为异常退出并覆盖写本次标记', () => {
    writeFileSync(
      file,
      JSON.stringify({ pid: 999999, startedAt: '2027-01-01T00:00:00.000Z' }),
      'utf8'
    )
    initSession({ isAlive: () => false, now: NOW })
    expect(getCrashReport()).toEqual({ fatal: false, startedAt: '2027-01-01T00:00:00.000Z' })
    expect(readMarker()).toEqual({ pid: process.pid, startedAt: new Date(NOW).toISOString() })
  })

  it('正常退出：删除标记，下次启动不再提示', () => {
    initSession({ now: NOW })
    markCleanExit()
    expect(existsSync(file)).toBe(false)
    configureReliability(dir)
    initSession({ isAlive: () => false, now: NOW + 1000 })
    expect(getCrashReport()).toBeNull()
    expect(existsSync(file)).toBe(true)
  })

  it('致命退出：保留会话 startedAt 与 summary，重启后读取到 fatal 报告', () => {
    initSession({ now: NOW })
    markFatalExit('boom: x')
    expect(readMarker()).toMatchObject({
      pid: process.pid,
      startedAt: new Date(NOW).toISOString(),
      fatal: true,
      summary: 'boom: x'
    })
    configureReliability(dir)
    initSession({ isAlive: () => false, now: NOW + 5000 })
    expect(getCrashReport()).toEqual({
      fatal: true,
      startedAt: new Date(NOW).toISOString(),
      summary: 'boom: x'
    })
    const marker = readMarker()
    expect(marker.fatal).toBeUndefined()
    expect(marker.summary).toBeUndefined()
    expect(marker.startedAt).toBe(new Date(NOW + 5000).toISOString())
  })

  it('markFatalExit 把摘要截断到 300 字符', () => {
    initSession({ now: NOW })
    markFatalExit('x'.repeat(400))
    const marker = readMarker()
    expect(String(marker.summary)).toHaveLength(300)
    configureReliability(dir)
    initSession({ isAlive: () => false, now: NOW + 1 })
    expect(String(getCrashReport()?.summary)).toHaveLength(300)
  })

  it('另一实例仍在运行（pid 不同且存活）：不误报', () => {
    writeFileSync(
      file,
      JSON.stringify({ pid: 424242, startedAt: '2027-01-01T00:00:00.000Z' }),
      'utf8'
    )
    initSession({ isAlive: (pid) => pid === 424242 })
    expect(getCrashReport()).toBeNull()
    expect(readMarker().pid).toBe(process.pid)
  })

  it('pid 与本进程相同：一律按异常退出处理（真实重启必换 pid）', () => {
    writeFileSync(
      file,
      JSON.stringify({ pid: process.pid, startedAt: '2027-01-01T00:00:00.000Z' }),
      'utf8'
    )
    initSession({ isAlive: () => true })
    expect(getCrashReport()).toEqual({ fatal: false, startedAt: '2027-01-01T00:00:00.000Z' })
  })

  it('坏标记（坏 JSON / 非对象）按异常退出处理且文件被重写为合法 JSON', () => {
    writeFileSync(file, '{bad', 'utf8')
    initSession({ now: NOW })
    expect(getCrashReport()).toEqual({ fatal: false })
    expect(getCrashReport()?.startedAt).toBeUndefined()
    expect(getCrashReport()?.summary).toBeUndefined()
    expect(readMarker()).toEqual({ pid: process.pid, startedAt: new Date(NOW).toISOString() })

    writeFileSync(file, '123', 'utf8')
    configureReliability(dir)
    initSession({ now: NOW })
    expect(getCrashReport()).toEqual({ fatal: false })
    expect(() => JSON.parse(readFileSync(file, 'utf8'))).not.toThrow()
  })

  it('空文件视作不存在；ackCrash 只清内存不删当前会话标记', () => {
    writeFileSync(file, '   ', 'utf8')
    initSession({ now: NOW })
    expect(getCrashReport()).toBeNull()

    configureReliability(dir)
    writeFileSync(file, JSON.stringify({ pid: 1, fatal: true, summary: 'boom' }), 'utf8')
    initSession({ isAlive: () => false, now: NOW })
    expect(getCrashReport()).toEqual({ fatal: true, summary: 'boom' })
    ackCrash()
    expect(getCrashReport()).toBeNull()
    expect(existsSync(file)).toBe(true)
    expect(readMarker().fatal).toBeUndefined()
  })

  it('configureReliability(null) 全 no-op 且重置内存态，不创建目录 / 文件', () => {
    writeFileSync(
      file,
      JSON.stringify({ pid: 999999, startedAt: '2027-01-01T00:00:00.000Z' }),
      'utf8'
    )
    initSession({ isAlive: () => false, now: NOW })
    expect(getCrashReport()).not.toBeNull()
    const before = readFileSync(file, 'utf8')
    const listingBefore = readdirSync(dir)
    configureReliability(null)
    expect(getCrashReport()).toBeNull()
    expect(() => initSession({ now: NOW })).not.toThrow()
    expect(() => markFatalExit('x')).not.toThrow()
    expect(() => markCleanExit()).not.toThrow()
    expect(() => ackCrash()).not.toThrow()
    expect(readFileSync(file, 'utf8')).toBe(before)
    expect(readdirSync(dir)).toEqual(listingBefore)
    configureReliability('   ')
    expect(getCrashReport()).toBeNull()
  })
})
