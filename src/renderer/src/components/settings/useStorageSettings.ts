import { useEffect, useState } from 'react'
import type { LibraryStorage } from '@shared/types'
import {
  THUMB_CACHE_LIMIT_DEFAULT,
  THUMB_CACHE_LIMIT_OPTIONS,
  type ThumbCacheStats
} from '@shared/thumbs'
import { formatBytes } from '../../lib/format'
import { explainError } from '../../lib/errorHint'
import { useI18n } from '../../hooks/useI18n'

/** 存储位置页：索引位置与缩略图缓存，迁移 / 清理逻辑与原实现一致 */
export function useStorageSettings() {
  const { t } = useI18n()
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

  const limitLabel = (mb: number): string => {
    const option = THUMB_CACHE_LIMIT_OPTIONS.find((item) => item.value === mb)
    return option ? t(option.labelKey) : `${mb} MB`
  }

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
          ? t('settings.storage.msgLimitSetFreed', {
              label: limitLabel(result.limit),
              size: formatBytes(result.freed)
            })
          : t('settings.storage.msgLimitSet', { label: limitLabel(result.limit) })
      )
    } catch {
      setThumbMsg(t('settings.storage.msgLimitFailed'))
    } finally {
      setLimitBusy(false)
    }
  }

  /** 清理缩略图缓存：high 只删高清档，all 连中/低档一起删 */
  const clearThumbs = async (target: 'high' | 'all'): Promise<void> => {
    if (thumbBusy) return
    if (target === 'all') {
      const ok = await window.api.confirm(
        t('settings.storage.confirmClearAllTitle'),
        t('settings.storage.confirmClearAllBody')
      )
      if (!ok) return
    }
    setThumbBusy(true)
    setThumbMsg(null)
    try {
      const result = await window.api.clearThumbCache(target)
      setThumbMsg(
        result.removed > 0
          ? t('settings.storage.msgThumbsCleared', {
              count: result.removed,
              size: formatBytes(result.freed)
            })
          : t('settings.storage.msgThumbsEmpty')
      )
      setThumbStats(await window.api.thumbCacheStats())
    } catch {
      setThumbMsg(t('settings.storage.msgThumbsFailed'))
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
        setIndexMsg(result.message ?? t('settings.storage.msgMoveFailed'))
        return
      }
      setStorage(await window.api.getLibraryStorage())
      const detail = [
        result.files ? t('settings.storage.moveDetailFiles', { count: result.files }) : '',
        result.cleaned === false ? t('settings.storage.moveDetailStale') : ''
      ]
        .filter(Boolean)
        .join(t('settings.storage.detailSeparator'))
      setIndexMsg(
        detail
          ? t('settings.storage.msgMovedWithDetail', { detail })
          : t('settings.storage.msgMoved')
      )
    } catch (error) {
      setIndexMsg(
        t('settings.storage.msgMoveFailedWithReason', { message: explainError(error) })
      )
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
