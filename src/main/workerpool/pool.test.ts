import { describe, expect, it } from 'vitest'
import { cpus } from 'node:os'
import { createPool, type ForkFn, type WorkerPort } from './pool'
import { isAbortError, type WorkerInbound } from './protocol'

class FakeWorker implements WorkerPort {
  posted: WorkerInbound[] = []
  killed = false
  private messageListeners: Array<(message: unknown) => void> = []
  private exitListeners: Array<(code: number) => void> = []

  postMessage(message: WorkerInbound): void {
    this.posted.push(message)
  }

  on(event: 'message', listener: (message: unknown) => void): this
  on(event: 'exit', listener: (code: number) => void): this
  on(
    event: 'message' | 'exit',
    listener: ((message: unknown) => void) | ((code: number) => void)
  ): this {
    if (event === 'message') this.messageListeners.push(listener as (message: unknown) => void)
    else this.exitListeners.push(listener as (code: number) => void)
    return this
  }

  kill(): void {
    this.killed = true
  }

  emitMessage(message: unknown): void {
    for (const listener of this.messageListeners) listener(message)
  }

  emitExit(code: number): void {
    for (const listener of this.exitListeners) listener(code)
  }

  runs(): Array<Extract<WorkerInbound, { type: 'run' }>> {
    return this.posted.filter(
      (message): message is Extract<WorkerInbound, { type: 'run' }> => message.type === 'run'
    )
  }
}

function makePool(size = 2) {
  const workers: FakeWorker[] = []
  const paths: string[] = []
  const fork: ForkFn = (scriptPath) => {
    paths.push(scriptPath)
    const worker = new FakeWorker()
    workers.push(worker)
    return worker
  }
  return { pool: createPool({ size, fork }), workers, paths }
}

const tick = (): Promise<void> => new Promise((resolve) => setImmediate(resolve))

function reply(worker: FakeWorker, id: number, result: unknown): void {
  worker.emitMessage({ type: 'result', id, result })
}

describe('utilityProcess 进程池', () => {
  it('惰性启动：首次 run 才 fork，默认 size = max(2, min(4, cpus-1))', async () => {
    const workers: FakeWorker[] = []
    const pool = createPool({
      fork: () => {
        const worker = new FakeWorker()
        workers.push(worker)
        return worker
      }
    })
    expect(pool.size).toBe(Math.max(2, Math.min(4, cpus().length - 1)))
    expect(workers).toHaveLength(0)
    const pending = pool.run<number>('quality', {})
    expect(workers).toHaveLength(1)
    reply(workers[0], workers[0].runs()[0].id, 42)
    expect(await pending).toBe(42)
    await pool.dispose()
  })

  it('默认 workerPath 指向同目录 compute-worker.js', async () => {
    const { pool, workers, paths } = makePool(1)
    const pending = pool.run<number>('quality', {})
    expect(paths).toHaveLength(1)
    expect(paths[0].endsWith('compute-worker.js')).toBe(true)
    reply(workers[0], workers[0].runs()[0].id, 1)
    expect(await pending).toBe(1)
    await pool.dispose()
  })

  it('FIFO 队列与并发上限：size=2 时最多 2 个 in-flight', async () => {
    const { pool, workers } = makePool(2)
    const p1 = pool.run<number>('quality', 1)
    const p2 = pool.run<number>('quality', 2)
    const p3 = pool.run<number>('quality', 3)
    const p4 = pool.run<number>('quality', 4)
    expect(workers).toHaveLength(2)
    expect(workers[0].runs().map((m) => m.id)).toEqual([1])
    expect(workers[1].runs().map((m) => m.id)).toEqual([2])

    // 先完成 worker1：队列里最早的 3 派给它，4 继续等待
    reply(workers[1], workers[1].runs()[0].id, 20)
    expect(await p2).toBe(20)
    await tick()
    expect(workers[1].runs().map((m) => m.id)).toEqual([2, 3])
    expect(workers[0].runs().map((m) => m.id)).toEqual([1])

    reply(workers[1], workers[1].runs()[1].id, 30)
    expect(await p3).toBe(30)
    await tick()
    expect(workers[1].runs().map((m) => m.id)).toEqual([2, 3, 4])
    reply(workers[1], workers[1].runs()[2].id, 40)
    expect(await p4).toBe(40)

    reply(workers[0], workers[0].runs()[0].id, 10)
    expect(await p1).toBe(10)
    expect(workers).toHaveLength(2)
    await pool.dispose()
  })

  it('结果回传与错误传播：错误保留原 message，后续任务可继续', async () => {
    const { pool, workers } = makePool(1)
    const ok = pool.run<{ ok: boolean }>('similarity', {})
    workers[0].emitMessage({ type: 'result', id: workers[0].runs()[0].id, result: { ok: true } })
    expect(await ok).toEqual({ ok: true })

    const bad = pool.run('embed', {})
    workers[0].emitMessage({ type: 'error', id: workers[0].runs()[1].id, message: '模型路径不存在' })
    await expect(bad).rejects.toThrow('模型路径不存在')

    const next = pool.run<number>('quality', {})
    reply(workers[0], workers[0].runs()[2].id, 7)
    expect(await next).toBe(7)
    await pool.dispose()
  })

  it('进度转发：worker 的 progress 消息按任务送到 onProgress', async () => {
    const { pool, workers } = makePool(1)
    const progress: Array<[number, number]> = []
    const pending = pool.run('embed', { items: [] }, {
      onProgress: (done, total) => progress.push([done, total])
    })
    const id = workers[0].runs()[0].id
    workers[0].emitMessage({ type: 'progress', id, done: 1, total: 4 })
    workers[0].emitMessage({ type: 'progress', id, done: 3, total: 4 })
    reply(workers[0], id, { items: [] })
    await pending
    expect(progress).toEqual([
      [1, 4],
      [3, 4]
    ])
    await pool.dispose()
  })

  it('排队中取消：从队列移除并 reject AbortError，不会派发给 worker', async () => {
    const { pool, workers } = makePool(1)
    const p1 = pool.run<number>('quality', 1)
    const controller = new AbortController()
    const p2 = pool.run<number>('quality', 2, { signal: controller.signal })
    controller.abort()
    await expect(p2).rejects.toMatchObject({ name: 'AbortError' })
    try {
      await p2
    } catch (error) {
      expect(isAbortError(error)).toBe(true)
    }
    expect(workers[0].runs().map((m) => m.id)).toEqual([1])
    reply(workers[0], workers[0].runs()[0].id, 10)
    expect(await p1).toBe(10)
    await tick()
    expect(workers[0].runs()).toHaveLength(1)
    await pool.dispose()
  })

  it('已派发取消：向 worker 发 cancel 并 reject AbortError，迟到结果丢弃', async () => {
    const { pool, workers } = makePool(1)
    const controller = new AbortController()
    const p1 = pool.run<number>('embed', 1, { signal: controller.signal })
    const p2 = pool.run<number>('embed', 2)
    const firstId = workers[0].runs()[0].id
    controller.abort()
    await expect(p1).rejects.toMatchObject({ name: 'AbortError' })
    expect(workers[0].posted.some((m) => m.type === 'cancel' && m.id === firstId)).toBe(true)
    // 取消后 worker 仍占着直到它回终态消息，避免同一 worker 并行跑两个任务
    expect(workers[0].runs()).toHaveLength(1)

    // worker 收到取消后回 error（迟到终态）：释放 worker，队列里的 p2 才派发
    workers[0].emitMessage({ type: 'error', id: firstId, message: '任务已取消' })
    await tick()
    expect(workers[0].runs().map((m) => m.id)).toHaveLength(2)
    const secondId = workers[0].runs()[1].id
    reply(workers[0], secondId, 99)
    expect(await p2).toBe(99)
    await pool.dispose()
  })

  it('worker 意外退出：in-flight reject 含「worker 退出」，自动补新 worker', async () => {
    const { pool, workers } = makePool(1)
    const p1 = pool.run<number>('quality', 1)
    const p2 = pool.run<number>('quality', 2)
    workers[0].emitExit(137)
    await expect(p1).rejects.toThrow(/worker 退出/)
    await tick()
    expect(workers).toHaveLength(2)
    expect(workers[1].runs()).toHaveLength(1)
    reply(workers[1], workers[1].runs()[0].id, 2)
    expect(await p2).toBe(2)
    await pool.dispose()
  })

  it('已中止的 signal 直接拒绝且不 fork', async () => {
    const { pool, workers } = makePool(2)
    const controller = new AbortController()
    controller.abort()
    await expect(pool.run('quality', {}, { signal: controller.signal })).rejects.toMatchObject({
      name: 'AbortError'
    })
    expect(workers).toHaveLength(0)
    await pool.dispose()
  })

  it('dispose：幂等，拒绝在途与排队任务，kill 所有 worker，之后 run 拒绝', async () => {
    const { pool, workers } = makePool(2)
    const p1 = pool.run('quality', 1)
    const p2 = pool.run('quality', 2)
    const p3 = pool.run('quality', 3)
    await pool.dispose()
    await expect(p1).rejects.toThrow('进程池已关闭')
    await expect(p2).rejects.toThrow('进程池已关闭')
    await expect(p3).rejects.toThrow('进程池已关闭')
    expect(workers.every((worker) => worker.killed)).toBe(true)
    await expect(pool.dispose()).resolves.toBeUndefined()
    await expect(pool.run('quality', 4)).rejects.toThrow('进程池已关闭')
  })
})
