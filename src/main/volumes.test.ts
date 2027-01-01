import { parse } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { VolumeStatus } from '../shared/types'

const state = vi.hoisted(() => ({
  libraryPath: '',
  sources: [] as Array<{ path: string }>,
  existsOverrides: new Map<string, boolean>(),
  powerListeners: new Map<string, () => void>()
}))

vi.mock('electron', () => ({
  powerMonitor: {
    on: (event: string, handler: () => void) => {
      state.powerListeners.set(event, handler)
    },
    removeListener: (event: string, handler: () => void) => {
      if (state.powerListeners.get(event) === handler) state.powerListeners.delete(event)
    }
  }
}))
vi.mock('./db', () => ({ getLibraryPath: () => state.libraryPath }))
vi.mock('./repo', () => ({ listSources: () => state.sources }))
vi.mock('node:fs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:fs')>()
  return {
    ...actual,
    existsSync: (target: Parameters<typeof actual.existsSync>[0]) => {
      const key = String(target)
      if (state.existsOverrides.has(key)) return state.existsOverrides.get(key) === true
      return actual.existsSync(target)
    }
  }
})

const { startVolumeWatch, stopVolumeWatch, volumeStatus } = await import('./volumes')

const WIN = process.platform === 'win32'
const LIBRARY_PATH = WIN ? 'Z:\\Shoot\\Library' : '/library'
const LIBRARY_ROOT = parse(LIBRARY_PATH).root
const SOURCE_PATH = WIN ? 'Y:\\Shots\\a.jpg' : '/shots/a.jpg'
const SOURCE_ROOT = parse(SOURCE_PATH).root
const EMPTY: VolumeStatus = {
  libraryOffline: false,
  libraryRecovered: false,
  offlineSources: [],
  recoveredSources: []
}

function watch(): VolumeStatus[] {
  const events: VolumeStatus[] = []
  startVolumeWatch((next) => events.push(next))
  return events
}

beforeEach(() => {
  vi.useFakeTimers()
  stopVolumeWatch()
  state.libraryPath = ''
  state.sources = []
  state.existsOverrides = new Map()
  state.powerListeners = new Map()
})

afterEach(() => {
  stopVolumeWatch()
  vi.useRealTimers()
})

describe('卷监控（volumes）', () => {
  it('图库盘离线 → 插回：libraryOffline / libraryRecovered 与不重复回调', () => {
    state.libraryPath = LIBRARY_PATH
    state.existsOverrides.set(LIBRARY_ROOT, false)
    const events = watch()
    vi.advanceTimersByTime(5000)
    expect(events).toHaveLength(1)
    expect(events[0]).toEqual({
      libraryOffline: true,
      libraryRecovered: false,
      offlineSources: [],
      recoveredSources: []
    })
    // 状态不变：继续离线不重复回调
    vi.advanceTimersByTime(5000)
    expect(events).toHaveLength(1)

    state.existsOverrides.set(LIBRARY_ROOT, true)
    vi.advanceTimersByTime(5000)
    expect(events).toHaveLength(2)
    expect(events[1]).toMatchObject({ libraryOffline: false, libraryRecovered: true })
  })

  it('导入目录盘离线 → 插回：offlineSources / recoveredSources 列出路径', () => {
    state.libraryPath = ''
    state.sources = [{ path: SOURCE_PATH }]
    state.existsOverrides.set(SOURCE_ROOT, false)
    const events = watch()
    vi.advanceTimersByTime(5000)
    expect(events).toHaveLength(1)
    expect(events[0]).toMatchObject({
      libraryOffline: false,
      offlineSources: [SOURCE_PATH],
      recoveredSources: []
    })

    state.existsOverrides.set(SOURCE_ROOT, true)
    state.existsOverrides.set(SOURCE_PATH, true)
    vi.advanceTimersByTime(5000)
    expect(events).toHaveLength(2)
    expect(events[1]).toMatchObject({ offlineSources: [], recoveredSources: [SOURCE_PATH] })
  })

  it('状态不变不重复回调（初始空闲连续轮询零通知）', () => {
    const events = watch()
    vi.advanceTimersByTime(5000)
    vi.advanceTimersByTime(5000)
    expect(events).toEqual([])
    expect(volumeStatus()).toEqual(EMPTY)
  })

  it('stopVolumeWatch 后不再回调、状态复位且移除 resume 监听', () => {
    state.libraryPath = LIBRARY_PATH
    state.existsOverrides.set(LIBRARY_ROOT, false)
    const events = watch()
    vi.advanceTimersByTime(5000)
    expect(events).toHaveLength(1)
    expect(state.powerListeners.has('resume')).toBe(true)
    stopVolumeWatch()
    expect(volumeStatus()).toEqual(EMPTY)
    expect(state.powerListeners.has('resume')).toBe(false)
    vi.advanceTimersByTime(15000)
    expect(events).toHaveLength(1)
  })
})
