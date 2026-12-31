import {
  AbortError,
  type TaskContext,
  type TaskHandler,
  type TaskName,
  type WorkerInbound,
  type WorkerOutbound,
  type RunRequest
} from './protocol'
import { embedTask } from './tasks/embed'
import { qualityTask } from './tasks/quality'
import { similarityTask } from './tasks/similarity'

const handlers: Record<TaskName, TaskHandler> = {
  embed: embedTask,
  quality: qualityTask,
  similarity: similarityTask
}

const port = process.parentPort
if (!port) throw new Error('compute-worker 只能由 utilityProcess 启动')

const cancelled = new Set<number>()
let queue: Promise<void> = Promise.resolve()

/** 同一个 worker 串行执行任务：池按空闲派发，这里再兜一层保证不交错 */
function handleRun(request: RunRequest): void {
  queue = queue.then(async () => {
    const ctx: TaskContext = {
      reportProgress: (done, total) => {
        if (cancelled.has(request.id)) return
        post({ type: 'progress', id: request.id, done, total })
      },
      isCancelled: () => cancelled.has(request.id)
    }
    try {
      const handler = handlers[request.task]
      if (!handler) throw new Error(`未知任务：${request.task}`)
      const result = await handler(request.payload, ctx)
      if (cancelled.has(request.id)) return
      post({ type: 'result', id: request.id, result })
    } catch (error) {
      if (cancelled.has(request.id) && !(error instanceof AbortError)) return
      const message = error instanceof Error ? error.message : String(error)
      post({ type: 'error', id: request.id, message })
    } finally {
      cancelled.delete(request.id)
    }
  })
}

function post(message: WorkerOutbound): void {
  try {
    port.postMessage(message)
  } catch {
    /* 父进程已退出时忽略回传失败 */
  }
}

port.on('message', (event) => {
  const message = event.data as WorkerInbound | null | undefined
  if (!message) return
  if (message.type === 'cancel') {
    cancelled.add(message.id)
    return
  }
  if (message.type === 'run') handleRun(message)
})
