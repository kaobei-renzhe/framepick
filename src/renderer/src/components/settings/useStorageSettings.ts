import { useEffect, useState } from 'react'
import type { LibraryStorage } from '@shared/types'
import {
  THUMB_CACHE_LIMIT_DEFAULT,
  THUMB_CACHE_LIMIT_OPTIONS,
  type ThumbCacheStats
} from '@shared/thumbs'
import { formatBytes } from '../../lib/format'
import { explainError } from '../../lib/errorHint'

/** 存储位置页：索引位置与缩略图缓存，迁移 / 清理逻辑与原实现一致 */
export function useStorageSettings() {
  const [storage, setStorage] = useState<LibraryStorage | null>(null)
  const [indexBusy, setIndexBusy] = useState(false)
  const [indexMsg, setIndexMsg] = useState<string | null>(null)
  const [thumbStats, setThumbStats] = useState<ThumbCacheStats | null>(null)
  const [thumbBusy, setThumbBusy] = useState(false)
  const [thumbMsg, setThumbMsg] = useState<string | null>(null)
  const [thumbLimit, setThumbLimit] = useState<number | null>(null)
  const [limitBusy, setLimitBusy] = useState(false)

  useEffect(() => {
    void window.api
      .getLibraryStorage()
      .then(setStorage)
      .catch(() => setStorage(null))
    void window.api
      .thumbCacheStats()
      .then(setThumbStats)
      .catch(() => setThumbStats(null))
    void window.api
      .getThumbCacheLimit()
      .then(setThumbLimit)
      .catch(() => setThumbLimit(THUMB_CACHE_LIMIT_DEFAULT))
  }, [])

  const limitLabel = (mb: number): string =>
    THUMB_CACHE_LIMIT_OPTIONS.find((option) => option.value === mb)?.label ?? `${mb} MB`

  /** 改上限：调小时主进程会立刻按最久未用淘汰一次 */
  const changeLimit = async (mb: number): Promise<void> => {
    if (limitBusy) return
    setLimitBusy(true)
    setThumbMsg(null)
    try {
      const result = await window.api.saveThumbCacheLimit(mb)
      setThumbLimit(result.limit)
      setThumbStats(await window.api.thumbCacheStats())
      setThumbMsg(
        result.freed > 0
          ? `上限已设为 ${limitLabel(result.limit)}，顺带清理了 ${formatBytes(result.freed)}`
          : `上限已设为 ${limitLabel(result.limit)}`
      )
    } catch {
      setThumbMsg('设置上限失败，稍后再试')
    } finally {
      setLimitBusy(false)
    }
  }

  /** 清理缩略图缓存：high 只删高清档，all 连中/低档一起删 */
  const clearThumbs = async (target: 'high' | 'all'): Promise<void> => {
    if (thumbBusy) return
    if (target === 'all') {
      const ok = await window.api.confirm(
        '删除全部缩略图缓存？',
        '低 / 中 / 高三档都会被删掉，之后按需重新生成。图库很大时首次浏览会明显变慢，原图不受影响。'
      )
      if (!ok) return
    }
    setThumbBusy(true)
    setThumbMsg(null)
    try {
      const result = await window.api.clearThumbCache(target)
      setThumbMsg(
        result.removed > 0
          ? `已清理 ${result.removed} 个文件，释放 ${formatBytes(result.freed)}`
          : '没有需要清理的文件'
      )
      setThumbStats(await window.api.thumbCacheStats())
    } catch {
      setThumbMsg('清理失败，稍后再试')
    } finally {
      setThumbBusy(false)
    }
  }

  /** 索引搬家：undefined = 弹目录选择框，null = 放回图库目录 */
  const moveIndex = async (target: string | null | undefined): Promise<void> => {
    if (indexBusy) return
    setIndexBusy(true)
    setIndexMsg(null)
    try {
      const result =
        target === undefined ? await window.api.pickIndexDir() : await window.api.moveIndexDir(target)
      if (result.cancelled) return
      if (!result.ok) {
        setIndexMsg(result.message ?? '移动失败')
        return
      }
      setStorage(await window.api.getLibraryStorage())
      const detail = [
        result.files ? `${result.files} 个文件` : '',
        result.cleaned === false ? '旧文件没清理干净，可手动删除' : ''
      ]
        .filter(Boolean)
        .join('，')
      setIndexMsg(`已移动到新位置${detail ? `（${detail}）` : ''}`)
    } catch (error) {
      setIndexMsg(`移动失败：${explainError(error)}`)
    } finally {
      setIndexBusy(false)
    }
  }

  return {
    storage,
    indexBusy,
    indexMsg,
    thumbStats,
    thumbBusy,
    thumbMsg,
    thumbLimit,
    limitBusy,
    changeLimit,
    clearThumbs,
    moveIndex
  }
}
