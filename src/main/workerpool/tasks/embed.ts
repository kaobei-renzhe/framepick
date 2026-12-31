import { existsSync } from 'node:fs'
import { join } from 'node:path'
import * as ort from 'onnxruntime-node'
import sharp from 'sharp'
import type { EmbeddingModelId } from '../../../shared/types'
import { AbortError, type TaskContext, type TaskHandler } from '../protocol'

// worker 是独立进程，libvips 线程压到 1，别和界面刷新、其他 worker 抢 CPU
sharp.concurrency(1)

export interface EmbedModelPayload {
  id: EmbeddingModelId
  imageSize: number
  resizeFit: 'cover' | 'fill'
  resizeKernel: 'lanczos3' | 'linear'
  mean: [number, number, number]
  std: [number, number, number]
}

export interface EmbedPayload {
  model: EmbedModelPayload
  /** 主进程解析好的模型目录（worker 不碰 Electron app 路径） */
  modelDir: string
  items: Array<{ id: number; path: string }>
}

export interface EmbedItemResult {
  id: number
  vec?: Float32Array
  error?: string
}

export interface EmbedResult {
  items: EmbedItemResult[]
}

export function createEmbedPayload(
  model: EmbedModelPayload,
  modelDir: string,
  items: EmbedPayload['items']
): EmbedPayload {
  return { model, modelDir, items }
}

interface LoadedChinese {
  kind: 'combined'
  session: ort.InferenceSession
}

interface LoadedSiglip {
  kind: 'split'
  vision: ort.InferenceSession
}

type Loaded = LoadedChinese | LoadedSiglip

/** worker 生命周期内按 模型 + 目录 缓存 session */
const loaded = new Map<string, Promise<Loaded>>()

function sessionOptions(): ort.InferenceSession.SessionOptions {
  return {
    intraOpNumThreads: 2,
    interOpNumThreads: 1,
    executionMode: 'sequential'
  }
}

async function loadSession(model: EmbedModelPayload, modelDir: string): Promise<Loaded> {
  const key = `${model.id}@${modelDir}`
  const existing = loaded.get(key)
  if (existing) return existing
  const promise = (async (): Promise<Loaded> => {
    if (model.id === 'chinese-clip') {
      const session = await ort.InferenceSession.create(
        join(modelDir, 'model_quantized.onnx'),
        sessionOptions()
      )
      return { kind: 'combined', session }
    }
    const vision = await ort.InferenceSession.create(
      join(modelDir, 'vision_model_int8.onnx'),
      sessionOptions()
    )
    return { kind: 'split', vision }
  })().catch((error) => {
    loaded.delete(key)
    throw error
  })
  loaded.set(key, promise)
  return promise
}

function unit(vector: Float32Array): Float32Array {
  let sum = 0
  for (let i = 0; i < vector.length; i += 1) sum += vector[i] * vector[i]
  const norm = Math.sqrt(sum) || 1
  for (let i = 0; i < vector.length; i += 1) vector[i] /= norm
  return vector
}

function pooledOutput(output: ort.InferenceSession.OnnxValueMapType, names: string[]): Float32Array {
  for (const name of names) {
    const tensor = output[name]
    if (tensor && 'data' in tensor && tensor.data instanceof Float32Array) return tensor.data
  }
  const hidden = output.last_hidden_state
  if (hidden && 'dims' in hidden && hidden.data instanceof Float32Array) {
    const dim = Number(hidden.dims[hidden.dims.length - 1])
    return hidden.data.slice(0, dim)
  }
  throw new Error('模型没有返回可用的向量输出')
}

function imageTensor(model: EmbedModelPayload, data: Buffer): ort.Tensor {
  const size = model.imageSize
  const floats = new Float32Array(3 * size * size)
  for (let i = 0; i < size * size; i += 1) {
    for (let c = 0; c < 3; c += 1) {
      floats[c * size * size + i] = (data[i * 3 + c] / 255 - model.mean[c]) / model.std[c]
    }
  }
  return new ort.Tensor('float32', floats, [1, 3, size, size])
}

async function embedImage(
  model: EmbedModelPayload,
  modelDir: string,
  filePath: string,
  session: Loaded
): Promise<Float32Array> {
  const { data } = await sharp(filePath, { failOn: 'none' })
    .rotate()
    .resize(model.imageSize, model.imageSize, {
      fit: model.resizeFit,
      kernel: model.resizeKernel
    })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })

  if (session.kind === 'combined') {
    const output = await session.session.run({
      input_ids: new ort.Tensor('int64', BigInt64Array.from([101n, 102n]), [1, 2]),
      attention_mask: new ort.Tensor('int64', BigInt64Array.from([1n, 1n]), [1, 2]),
      pixel_values: imageTensor(model, data)
    })
    return unit(pooledOutput(output, ['image_embeds']))
  }
  const output = await session.vision.run({ pixel_values: imageTensor(model, data) })
  return unit(pooledOutput(output, ['image_embeds', 'pooler_output']))
}

/**
 * embed 任务：一次接收一批 { id, path }，在 worker 内完成解码 + 预处理 + ONNX 推断。
 * 单张失败不拖垮整批（返回 error 原文），模型加载失败直接抛给 worker 回 error。
 */
export const embedTask: TaskHandler = async (raw, ctx: TaskContext): Promise<EmbedResult> => {
  const payload = raw as EmbedPayload | null
  if (!payload || !payload.model || !payload.modelDir || !Array.isArray(payload.items)) {
    throw new Error('embed 任务参数不完整')
  }
  if (ctx.isCancelled()) throw new AbortError()
  const session = await loadSession(payload.model, payload.modelDir)
  const results: EmbedItemResult[] = []
  const total = payload.items.length
  let lastReport = 0
  ctx.reportProgress(0, total)
  for (let index = 0; index < total; index += 1) {
    if (ctx.isCancelled()) throw new AbortError()
    const item = payload.items[index]
    try {
      if (!item.path || !existsSync(item.path)) throw new Error('文件不可用')
      const vec = await embedImage(payload.model, payload.modelDir, item.path, session)
      results.push({ id: item.id, vec })
    } catch (error) {
      results.push({ id: item.id, error: error instanceof Error ? error.message : String(error) })
    }
    const now = Date.now()
    if (index === total - 1 || now - lastReport >= 100) {
      lastReport = now
      ctx.reportProgress(index + 1, total)
    }
  }
  if (ctx.isCancelled()) throw new AbortError()
  return { items: results }
}
