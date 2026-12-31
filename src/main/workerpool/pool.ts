import { join } from 'node:path'
import { cpus } from 'node:os'
import { utilityProcess } from 'electron'
import {
  AbortError,
  type CancelRequest,
  type ErrorMsg,
  type ProgressMsg,
  type ResultMsg,
  type RunRequest,
  type TaskName,
  type WorkerInbound,
  type WorkerOutbound
} from './protocol'

export interface WorkerPort {
  postMessage(message: WorkerInbound): void
  on(event: 'message', listener: (message: unknown) => void): unknown
  on(event: 'exit', listener: (code: number) => void): unknown
  kill(): void
}

export type ForkFn = (scriptPath: string) => WorkerPort

export interface RunOptions {
  signal?: AbortSignal
  onProgress?: (done: number, total: number) => void
}

export interface PoolOptions {
  size?: number
  fork?: ForkFn
  workerPath?: string
}

export interface WorkerPool {
  readonly size: number
  run<T = unknown>(task: TaskName, payload: unknown, options?: RunOptions): Promise<T>
  dispose(): Promise<void>
}

interface Job {
  id: number
  task: TaskName
  payload: unknown
  signal?: AbortSignal
  onProgress?: (done: number, total: number) => void
  resolve: (value: unknown) => void
  reject: (error: Error) => void
  worker: PoolWorker | null
  dispatched: boolean
  cancelled: boolean
  cleanupAbort: (() => void) | null
}

interface PoolWorker {
  proc: WorkerPort
  busy: Job | null
  dead: boolean
}

const defaultSize = (): number => Math.max(2, Math.min(4, cpus().length - 1))

const defaultFork: ForkFn = (scriptPath) =>
  utilityProcess.fork(scriptPath) as unknown as WorkerPort

/** utilityProcess 的 message 事件直接给数据；兼容带 data 包装的端口实现 */
function unwrapMessage(raw: unknown): WorkerOutbound | null {
  if (!raw || typeof raw !== 'object') return null
  if ('data' in raw) {
    const data = (raw as { data?: unknown }).data
    if (data && typeof data === 'object') return data as WorkerOutbound
  }
  return raw as WorkerOutbound
}

export function createPool(options: PoolOptions = {}): WorkerPool {
  const size = Math.max(1, Math.floor(options.size ?? defaultSize()))
  const fork = options.fork ?? defaultFork
  const workerPath = options.workerPath ?? join(__dirname, 'compute-worker.js')
  const queue: Job[] = []
  const workers: PoolWorker[] = []
  let nextId = 1
  let disposed = false

  const cleanupAbort = (job: Job): void => {
    job.cleanupAbort?.()
    job.cleanupAbort = null
  }

  const spawnWorker = (): PoolWorker => {
    const proc = fork(workerPath)
    const worker: PoolWorker = { proc, busy: null, dead: false }
    proc.on('message', (raw) => onWorkerMessage(worker, raw))
    proc.on('exit', (code) => onWorkerExit(worker, code))
    return worker
  }

  const finishJob = (worker: PoolWorker, job: Job): void => {
    cleanupAbort(job)
    worker.busy = null
    job.worker = null
  }

  const onWorkerMessage = (worker: PoolWorker, raw: unknown): void => {
    const message = unwrapMessage(raw)
    if (!message) return
    const job = worker.busy
    // 已取消任务或旧任务迟到的消息一律丢弃
    if (!job || job.id !== message.id) return
    if (message.type === 'progress') {
      if (!job.cancelled) job.onProgress?.(message.done, message.total)
      return
    }
    if (message.type === 'result') {
      finishJob(worker, job)
      if (!job.cancelled) job.resolve(message.result)
      dispatch()
      return
    }
    if (message.type === 'error') {
      finishJob(worker, job)
      if (!job.cancelled) job.reject(new Error(message.message))
      dispatch()
    }
  }

  const onWorkerExit = (worker: PoolWorker, code: number): void => {
    if (worker.dead) return
    worker.dead = true
    const index = workers.indexOf(worker)
    if (index >= 0) workers.splice(index, 1)
    const job = worker.busy
    worker.busy = null
    if (job) {
      cleanupAbort(job)
      if (!job.cancelled) {
        job.cancelled = true
        job.reject(new Error(`worker 退出（code=${code}），任务未完成`))
      }
    }
    if (!disposed) dispatch()
  }

  const cancelDispatched = (job: Job): void => {
    const worker = job.worker
    if (!worker || worker.busy !== job || job.cancelled) return
    cleanupAbort(job)
    job.cancelled = true
    const cancel: CancelRequest = { type: 'cancel', id: job.id }
    try {
      worker.proc.postMessage(cancel)
    } catch {
      /* worker 已经不在时由 exit 事件收尾 */
    }
    job.reject(new AbortError())
    // worker 保持 busy 直到迟到结果 / 错误回来，避免同一个 worker 同时跑两个任务
  }

  const startJob = (worker: PoolWorker, job: Job): void => {
    job.dispatched = true
    job.worker = worker
    worker.busy = job
    const request: RunRequest = { type: 'run', id: job.id, task: job.task, payload: job.payload }
    try {
      worker.proc.postMessage(request)
    } catch (error) {
      worker.busy = null
      job.worker = null
      cleanupAbort(job)
      job.cancelled = true
      job.reject(error instanceof Error ? error : new Error(String(error)))
      onWorkerExit(worker, -1)
    }
  }

  const dispatch = (): void => {
    if (disposed) return
    while (queue.length > 0) {
      let worker = workers.find((entry) => entry.busy === null && !entry.dead)
      if (!worker && workers.length < size) {
        worker = spawnWorker()
        workers.push(worker)
      }
      if (!worker) return
      const job = queue.shift()
      if (!job) return
      startJob(worker, job)
    }
  }

  const run = <T = unknown>(task: TaskName, payload: unknown, runOptions: RunOptions = {}): Promise<T> =>
    new Promise<T>((resolve, reject) => {
      if (disposed) {
        reject(new Error('进程池已关闭'))
        return
      }
      const signal = runOptions.signal
      if (signal?.aborted) {
        reject(new AbortError())
        return
      }
      const job: Job = {
        id: nextId++,
        task,
        payload,
        signal,
        onProgress: runOptions.onProgress,
        resolve: resolve as (value: unknown) => void,
        reject,
        worker: null,
        dispatched: false,
        cancelled: false,
        cleanupAbort: null
      }
      if (signal) {
        const onAbort = (): void => {
          if (job.dispatched) {
            cancelDispatched(job)
            return
          }
          const index = queue.indexOf(job)
          if (index >= 0) queue.splice(index, 1)
          cleanupAbort(job)
          job.cancelled = true
          reject(new AbortError())
        }
        signal.addEventListener('abort', onAbort, { once: true })
        job.cleanupAbort = () => signal.removeEventListener('abort', onAbort)
      }
      queue.push(job)
      dispatch()
    })

  const dispose = async (): Promise<void> => {
    if (disposed) return
    disposed = true
    const pending = [...queue]
    queue.length = 0
    for (const worker of workers) {
      if (worker.busy) pending.push(worker.busy)
    }
    for (const job of pending) {
      cleanupAbort(job)
      if (job.cancelled) continue
      job.cancelled = true
      job.reject(new Error('进程池已关闭'))
    }
    for (const worker of workers) {
      worker.dead = true
      worker.busy = null
      try {
        worker.proc.kill()
      } catch {
        /* 已经退出 */
      }
    }
    workers.length = 0
  }

  return { size, run, dispose }
}

let sharedPool: WorkerPool | null = null

/** 进程内单例：第一次 run 才真正 fork worker */
export function getPool(): WorkerPool {
  if (!sharedPool) sharedPool = createPool()
  return sharedPool
}

/** 退出清理用：幂等；不存在的池直接返回 */
export function disposePool(): Promise<void> {
  if (!sharedPool) return Promise.resolve()
  const pool = sharedPool
  sharedPool = null
  return pool.dispose()
}
