export type TaskName = 'embed' | 'quality' | 'similarity'

export interface RunRequest {
  type: 'run'
  id: number
  task: TaskName
  payload: unknown
}

export interface CancelRequest {
  type: 'cancel'
  id: number
}

export interface ProgressMsg {
  type: 'progress'
  id: number
  done: number
  total: number
}

export interface ResultMsg {
  type: 'result'
  id: number
  result: unknown
}

export interface ErrorMsg {
  type: 'error'
  id: number
  message: string
}

export type WorkerInbound = RunRequest | CancelRequest
export type WorkerOutbound = ProgressMsg | ResultMsg | ErrorMsg

/** 任务上下文：worker 侧用于上报进度与响应取消，任务实现不得直接碰 Electron / SQLite */
export interface TaskContext {
  reportProgress: (done: number, total: number) => void
  isCancelled: () => boolean
}

export type TaskHandler = (payload: unknown, ctx: TaskContext) => Promise<unknown>

/** 用 name 判别取消，避免跨模块 / 序列化后 instanceof 失效 */
export class AbortError extends Error {
  constructor(message = '任务已取消') {
    super(message)
    this.name = 'AbortError'
  }
}

export function isAbortError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { name?: unknown }).name === 'AbortError'
  )
}
