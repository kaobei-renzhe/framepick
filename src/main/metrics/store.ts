import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

/** 本地漏斗度量状态：只允许计数、整型 session id 列表、本地日期串与启动耗时样本 */
export interface MetricsState {
  schema: 1
  firstLaunchAt: number | null
  launches: number
  days: string[]
  startupSamples: number[]
  imports: { started: number; completed: number; itemsAdded: number }
  cull: { started: number; completed: number }
  pickbook: { exports: number; exportedSessions: number[]; repliedSessions: number[] }
  palette: { opened: number; executed: number }
}

export type MetricsPaletteKind = 'open' | 'run'

let activeDir: string | null = null

/** 设置持久化目录；传 null 关闭统计（未激活时所有写入 no-op，单测不会碰真实 userData） */
export function configureMetrics(dir: string | null): void {
  activeDir = typeof dir === 'string' && dir.trim() ? dir : null
}

export function metricsPath(dir: string): string {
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

function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

/** 本地日历日 YYYY-MM-DD */
export function dayKey(ts: number): string {
  const date = new Date(ts)
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

function dayUtc(key: string): number {
  const [year, month, day] = key.split('-').map(Number)
  return Date.UTC(year, month - 1, day)
}

export function addDays(key: string, days: number): string {
  const date = new Date(dayUtc(key) + days * 86_400_000)
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`
}

/** 第一个日期比第二个日期晚多少天（同日 0；用 UTC 日历日避免 DST 误差） */
export function diffDays(a: string, b: string): number {
  return Math.round((dayUtc(a) - dayUtc(b)) / 86_400_000)
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0
}

function isNumberList(value: unknown): value is number[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'number' && Number.isFinite(item))
}

function isIntList(value: unknown): value is number[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'number' && Number.isInteger(item))
}

function isDayList(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.every((item) => typeof item === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item))
  )
}

function normalizeState(raw: unknown): MetricsState | null {
  if (!isPlainObject(raw) || raw.schema !== 1) return null
  const imports = raw.imports
  const cull = raw.cull
  const pickbook = raw.pickbook
  const palette = raw.palette
  if (
    !isPlainObject(imports) ||
    !isPlainObject(cull) ||
    !isPlainObject(pickbook) ||
    !isPlainObject(palette)
  ) {
    return null
  }
  if (
    raw.firstLaunchAt !== null &&
    !(typeof raw.firstLaunchAt === 'number' && Number.isFinite(raw.firstLaunchAt))
  ) {
    return null
  }
  if (!isCount(raw.launches) || !isDayList(raw.days) || !isNumberList(raw.startupSamples)) {
    return null
  }
  if (
    !isCount(imports.started) ||
    !isCount(imports.completed) ||
    !isCount(imports.itemsAdded) ||
    !isCount(cull.started) ||
    !isCount(cull.completed) ||
    !isCount(pickbook.exports) ||
    !isIntList(pickbook.exportedSessions) ||
    !isIntList(pickbook.repliedSessions) ||
    !isCount(palette.opened) ||
    !isCount(palette.executed)
  ) {
    return null
  }
  return {
    schema: 1,
    firstLaunchAt: raw.firstLaunchAt,
    launches: raw.launches,
    days: [...new Set(raw.days)].sort().slice(-400),
    startupSamples: raw.startupSamples
      .filter((ms) => ms > 0 && ms < 600000)
      .slice(-50),
    imports: {
      started: imports.started,
      completed: imports.completed,
      itemsAdded: imports.itemsAdded
    },
    cull: { started: cull.started, completed: cull.completed },
    pickbook: {
      exports: pickbook.exports,
      exportedSessions: [...new Set(pickbook.exportedSessions)].slice(-200),
      repliedSessions: [...new Set(pickbook.repliedSessions)].slice(-200)
    },
    palette: { opened: palette.opened, executed: palette.executed }
  }
}

function readState(dir: string): MetricsState {
  try {
    const file = metricsPath(dir)
    if (!existsSync(file)) return defaultState()
    const parsed = JSON.parse(readFileSync(file, 'utf8')) as unknown
    return normalizeState(parsed) ?? defaultState()
  } catch {
    return defaultState()
  }
}

export function loadMetrics(): MetricsState {
  return activeDir ? readState(activeDir) : defaultState()
}

/** 写失败静默吞掉：统计失败绝不能影响主流程 */
export function saveMetrics(state: MetricsState, dir: string): void {
  try {
    mkdirSync(dir, { recursive: true })
    const file = metricsPath(dir)
    const temp = `${file}.tmp`
    writeFileSync(temp, JSON.stringify(state), 'utf8')
    renameSync(temp, file)
  } catch {
    /* 磁盘满 / 权限不足都不影响主流程 */
  }
}

export function mutateMetrics(fn: (state: MetricsState) => void): MetricsState | null {
  if (!activeDir) return null
  try {
    const state = readState(activeDir)
    fn(state)
    saveMetrics(state, activeDir)
    return state
  } catch {
    return null
  }
}

export function recordLaunch(now: number = Date.now()): MetricsState | null {
  return mutateMetrics((state) => {
    if (state.firstLaunchAt === null) state.firstLaunchAt = now
    state.launches += 1
    const key = dayKey(now)
    if (!state.days.includes(key)) {
      state.days.push(key)
      state.days.sort()
      if (state.days.length > 400) state.days = state.days.slice(-400)
    }
  })
}

export function recordStartup(ms: number): MetricsState | null {
  if (!Number.isFinite(ms) || ms <= 0 || ms >= 600000) return null
  return mutateMetrics((state) => {
    state.startupSamples.push(ms)
    if (state.startupSamples.length > 50) state.startupSamples = state.startupSamples.slice(-50)
  })
}

export function recordImportStart(): MetricsState | null {
  return mutateMetrics((state) => {
    state.imports.started += 1
  })
}

/** added = 0（全部跳过）只算 started；取消（cancelled）计 itemsAdded 但不算完成 */
export function recordImportDone(added: number, cancelled = false): MetricsState | null {
  return mutateMetrics((state) => {
    if (added > 0) {
      state.imports.itemsAdded += added
      if (!cancelled) state.imports.completed += 1
    }
  })
}

export function recordCullStart(): MetricsState | null {
  return mutateMetrics((state) => {
    state.cull.started += 1
  })
}

export function recordCullDone(): MetricsState | null {
  return mutateMetrics((state) => {
    state.cull.completed += 1
  })
}

/** 每次成功生成 PDF 选片册都 exports +1；重新生成会清除该单的已回传标记，允许重新计回传 */
export function recordPickbookExport(sessionId: number): MetricsState | null {
  return mutateMetrics((state) => {
    state.pickbook.exports += 1
    if (!state.pickbook.exportedSessions.includes(sessionId)) {
      state.pickbook.exportedSessions.push(sessionId)
      if (state.pickbook.exportedSessions.length > 200) {
        state.pickbook.exportedSessions = state.pickbook.exportedSessions.slice(-200)
      }
    }
    state.pickbook.repliedSessions = state.pickbook.repliedSessions.filter((id) => id !== sessionId)
  })
}

export function recordPickReply(sessionId: number): MetricsState | null {
  return mutateMetrics((state) => {
    const sessions = state.pickbook
    if (sessions.exportedSessions.includes(sessionId) && !sessions.repliedSessions.includes(sessionId)) {
      sessions.repliedSessions.push(sessionId)
      if (sessions.repliedSessions.length > 200) {
        sessions.repliedSessions = sessions.repliedSessions.slice(-200)
      }
    }
  })
}

export function recordPalette(kind: MetricsPaletteKind): MetricsState | null {
  if (kind !== 'open' && kind !== 'run') return null
  return mutateMetrics((state) => {
    if (kind === 'open') state.palette.opened += 1
    else state.palette.executed += 1
  })
}

export function clearMetrics(): MetricsState | null {
  if (!activeDir) return null
  const next = defaultState()
  saveMetrics(next, activeDir)
  return next
}
