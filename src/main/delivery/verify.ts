import { stat } from 'node:fs/promises'
import sharp from 'sharp'
import type { FinalsExportMode } from '../../shared/types'

export interface WrittenVerify {
  ok: boolean
  bytes: number
  width: number | null
  height: number | null
  reason: string | null
}

const FORMAT_OF: Record<Exclude<FinalsExportMode, 'copy'>, string> = {
  jpeg: 'jpeg',
  png: 'png',
  webp: 'webp'
}

/**
 * 写后回读：重新 stat 并解码校验，失败一律收敛为 ok:false，不抛错。
 * copy 模式校验字节数与原文件一致；render 模式校验格式与宽高。
 */
export async function verifyWrittenFile(
  target: string,
  opts: { mode: FinalsExportMode; sourcePath: string }
): Promise<WrittenVerify> {
  const fail = (bytes: number, reason: string): WrittenVerify => ({
    ok: false,
    bytes,
    width: null,
    height: null,
    reason
  })
  try {
    let bytes = 0
    try {
      bytes = (await stat(target)).size
    } catch {
      return fail(0, '文件不存在')
    }
    if (bytes <= 0) return fail(bytes, '文件为空')
    if (opts.mode === 'copy') {
      try {
        const sourceSize = (await stat(opts.sourcePath)).size
        if (sourceSize === bytes) {
          return { ok: true, bytes, width: null, height: null, reason: null }
        }
        return fail(bytes, '与源文件大小不一致')
      } catch {
        return fail(bytes, '与源文件大小不一致')
      }
    }
    let meta: { format?: string; width?: number; height?: number }
    try {
      meta = await sharp(target, { failOn: 'none' }).metadata()
    } catch {
      return fail(bytes, '无法解码')
    }
    if (meta.format !== FORMAT_OF[opts.mode]) return fail(bytes, '格式不符')
    const width = meta.width ?? 0
    const height = meta.height ?? 0
    if (width <= 0 || height <= 0) return fail(bytes, '尺寸无效')
    return { ok: true, bytes, width, height, reason: null }
  } catch {
    return fail(0, '文件不存在')
  }
}
