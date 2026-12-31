import sharp from 'sharp'
import { AbortError, type TaskContext, type TaskHandler } from '../protocol'

/**
 * 清晰度 / 模糊启发式（供 3-C 挑片分析使用，不写库）：
 * 1. 解码到灰度图（长边不超过 maxEdge，默认 512）——只看高频响应，颜色与尺寸无关；
 * 2. 对每个内部像素做 4 邻域 Laplacian 响应：
 *    L(x,y) = 4·I(x,y) − I(x-1,y) − I(x+1,y) − I(x,y-1) − I(x,y+1)
 * 3. 取所有响应值的方差 v = E[L²] − E[L]²；清晰图边缘锐利 v 很大，强模糊 / 纯色 v 接近 0；
 * 4. 归一化到 0–100：score = 100 · v / (v + 300)，v=300 对应 50 分。
 *    经验区间（中文场景测试）：强模糊 < 20，一般清晰 40–70，锐利 > 75；仅作启发式，不替代人工判断。
 */
export const DEFAULT_MAX_EDGE = 512
const VARIANCE_MIDPOINT = 300

export interface SharpnessResult {
  score: number
  method: 'laplacian'
}

export function laplacianVariance(gray: Uint8Array | number[], width: number, height: number): number {
  if (!Number.isFinite(width) || !Number.isFinite(height)) return 0
  if (width < 3 || height < 3) return 0
  if (gray.length < width * height) return 0
  let sum = 0
  let sumSq = 0
  let count = 0
  for (let y = 1; y < height - 1; y += 1) {
    const base = y * width
    for (let x = 1; x < width - 1; x += 1) {
      const index = base + x
      const response =
        4 * gray[index] - gray[index - 1] - gray[index + 1] - gray[index - width] - gray[index + width]
      sum += response
      sumSq += response * response
      count += 1
    }
  }
  if (count === 0) return 0
  const mean = sum / count
  const variance = sumSq / count - mean * mean
  return variance > 0 ? variance : 0
}

/** 0–100 饱和曲线：0 → 0，300 → 50，越大越接近 100 */
export function normalizeVariance(variance: number): number {
  if (!Number.isFinite(variance) || variance <= 0) return 0
  const score = (100 * variance) / (variance + VARIANCE_MIDPOINT)
  return Math.min(100, Math.max(0, score))
}

export async function measureSharpness(
  filePath: string,
  maxEdge = DEFAULT_MAX_EDGE
): Promise<SharpnessResult> {
  const edge = Math.max(1, Math.floor(maxEdge))
  const { data, info } = await sharp(filePath, { failOn: 'none' })
    .rotate()
    .resize(edge, edge, { fit: 'inside' })
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const variance = laplacianVariance(data, info.width, info.height)
  return { score: normalizeVariance(variance), method: 'laplacian' }
}

export const qualityTask: TaskHandler = async (raw, ctx: TaskContext): Promise<SharpnessResult> => {
  const payload = raw as { path?: string; maxEdge?: number } | null
  if (!payload?.path) throw new Error('缺少图片路径')
  if (ctx.isCancelled()) throw new AbortError()
  const result = await measureSharpness(payload.path, payload.maxEdge)
  ctx.reportProgress(1, 1)
  return result
}
