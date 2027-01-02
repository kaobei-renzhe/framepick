import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type {
  CullProgress,
  CullReport,
  CullSuggestionKind,
  CullWorkspace,
  CullWorkspaceItem,
  ImportResult
} from '@shared/types'
import { explainError } from '../../lib/errorHint'
import { useI18n } from '../../hooks/useI18n'
import { readCullExperimental, writeCullExperimental } from './cullPrefs'

export interface CullController {
  hasLibrary: boolean
  report: CullReport | null
  workspace: CullWorkspace | null
  progress: CullProgress | null
  analyzing: boolean
  experimental: boolean
  showCard: boolean
  analyze: (force?: boolean) => Promise<void>
  cancel: () => void
  dismiss: (itemId: number, kind: CullSuggestionKind) => Promise<void>
  dismissCard: () => void
  setExperimental: (on: boolean) => void
  refresh: () => Promise<void>
  setRating: (itemId: number, rating: number) => Promise<void>
  setFlag: (itemId: number, flag: number) => Promise<void>
  adoptGroup: (groupId: number, chosenId?: number) => Promise<void>
}

interface UseCullOptions {
  library: string | null
  importResult: ImportResult | null
  notify: (text: string) => void
  onChanged: () => void
}

type ItemPatch = Partial<Pick<CullWorkspaceItem, 'rating' | 'flag'>>

export function useCull({ library, importResult, notify, onChanged }: UseCullOptions): CullController {
  const { t } = useI18n()
  const [report, setReport] = useState<CullReport | null>(null)
  const [workspace, setWorkspace] = useState<CullWorkspace | null>(null)
  const [progress, setProgress] = useState<CullProgress | null>(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [cardDismissed, setCardDismissed] = useState(false)
  const [experimental, setExperimentalState] = useState(readCullExperimental)
  const workspaceRef = useRef<CullWorkspace | null>(null)
  const lastImportRef = useRef<ImportResult | null>(null)
  const changeTimerRef = useRef<number | null>(null)
  workspaceRef.current = workspace

  const refresh = useCallback(async (): Promise<void> => {
    if (!library) {
      setReport(null)
      setWorkspace(null)
      return
    }
    try {
      const [nextReport, nextWorkspace] = await Promise.all([
        window.api.cullReport(),
        window.api.cullWorkspace()
      ])
      setReport(nextReport)
      setWorkspace(nextWorkspace)
    } catch {
      // 切库 / 关库瞬间失败可以忽略，下一次刷新会重试
    }
  }, [library])

  useEffect(() => {
    lastImportRef.current = null
    setCardDismissed(false)
    setProgress(null)
    setAnalyzing(false)
    void refresh()
  }, [library, refresh])

  useEffect(() => {
    return window.api.onCullProgress((next) => {
      setProgress(next)
      if (next.phase === 'done') {
        setAnalyzing(false)
        setProgress(null)
        void refresh()
      } else {
        setAnalyzing(true)
      }
    })
  }, [refresh])

  const notifyRef = useRef(notify)
  notifyRef.current = notify

  const analyze = useCallback(
    async (force = false): Promise<void> => {
      if (!library) {
        notifyRef.current(t('flow.cull.notify.noLibrary'))
        return
      }
      setAnalyzing(true)
      try {
        await window.api.cullAnalyze({ force })
      } catch (error) {
        setAnalyzing(false)
        notifyRef.current(t('flow.cull.notify.analyzeFailed', { message: explainError(error) }))
      }
    },
    [library, t]
  )

  useEffect(() => {
    if (!library || !importResult || importResult.added <= 0) return
    if (lastImportRef.current === importResult) return
    lastImportRef.current = importResult
    setCardDismissed(false)
    void analyze(true)
  }, [library, importResult, analyze])

  const cancel = useCallback((): void => {
    void window.api.cullCancel()
  }, [])

  const dismiss = useCallback(
    async (itemId: number, kind: CullSuggestionKind): Promise<void> => {
      try {
        await window.api.cullDismiss({ itemId, kind })
        await refresh()
      } catch (error) {
        notifyRef.current(t('flow.cull.notify.dismissFailed', { message: explainError(error) }))
      }
    },
    [refresh, t]
  )

  const dismissCard = useCallback((): void => setCardDismissed(true), [])
  const setExperimental = useCallback((on: boolean): void => {
    setExperimentalState(on)
    writeCullExperimental(on)
  }, [])

  const scheduleChanged = useCallback((): void => {
    if (changeTimerRef.current !== null) window.clearTimeout(changeTimerRef.current)
    changeTimerRef.current = window.setTimeout(() => {
      changeTimerRef.current = null
      onChanged()
    }, 300)
  }, [onChanged])

  useEffect(
    () => () => {
      if (changeTimerRef.current !== null) window.clearTimeout(changeTimerRef.current)
    },
    []
  )

  const applyOptimistic = useCallback(
    (updates: Array<{ id: number; patch: ItemPatch }>): void => {
      setWorkspace((prev) => {
        if (!prev) return prev
        const map = new Map(updates.map((entry) => [entry.id, entry.patch]))
        return {
          ...prev,
          items: prev.items.map((item) => {
            const patch = map.get(item.id)
            return patch ? { ...item, ...patch } : item
          })
        }
      })
    },
    []
  )

  const setRating = useCallback(
    async (itemId: number, rating: number): Promise<void> => {
      const previous = workspaceRef.current?.items.find((item) => item.id === itemId)?.rating ?? 0
      if (previous === rating) return
      applyOptimistic([{ id: itemId, patch: { rating } }])
      try {
        await window.api.bulkUpdate([itemId], { rating })
        scheduleChanged()
      } catch (error) {
        applyOptimistic([{ id: itemId, patch: { rating: previous } }])
        notifyRef.current(t('flow.cull.notify.ratingFailed', { message: explainError(error) }))
      }
    },
    [applyOptimistic, scheduleChanged, t]
  )

  const setFlag = useCallback(
    async (itemId: number, flag: number): Promise<void> => {
      const previous = workspaceRef.current?.items.find((item) => item.id === itemId)?.flag ?? 0
      if (previous === flag) return
      applyOptimistic([{ id: itemId, patch: { flag } }])
      try {
        await window.api.bulkUpdate([itemId], { flag })
        scheduleChanged()
      } catch (error) {
        applyOptimistic([{ id: itemId, patch: { flag: previous } }])
        notifyRef.current(t('flow.cull.notify.flagFailed', { message: explainError(error) }))
      }
    },
    [applyOptimistic, scheduleChanged, t]
  )

  const adoptGroup = useCallback(
    async (groupId: number, chosenId?: number): Promise<void> => {
      const current = workspaceRef.current
      const group = current?.groups.find((entry) => entry.id === groupId)
      if (!current || !group) return
      const keepId = chosenId ?? group.keepItemId
      if (keepId === null || keepId === undefined) return
      const others = group.memberIds.filter((id) => id !== keepId)
      const previous = current.items
        .filter((item) => item.id === keepId || others.includes(item.id))
        .map((item) => ({ id: item.id, patch: { flag: item.flag } }))
      applyOptimistic([
        { id: keepId, patch: { flag: 1 } },
        ...others.map((id) => ({ id, patch: { flag: -1 } }))
      ])
      try {
        await window.api.bulkUpdate([keepId], { flag: 1 })
        if (others.length > 0) await window.api.bulkUpdate(others, { flag: -1 })
        scheduleChanged()
        notifyRef.current(t('flow.cull.notify.adopted', { count: others.length }))
      } catch (error) {
        applyOptimistic(previous)
        notifyRef.current(t('flow.cull.notify.adoptFailed', { message: explainError(error) }))
      }
    },
    [applyOptimistic, scheduleChanged, t]
  )

  const showCard = useMemo(() => {
    if (!library || cardDismissed) return false
    if (analyzing) return true
    return Boolean(report && report.analyzedAt !== null && report.total > 0)
  }, [library, cardDismissed, analyzing, report])

  return {
    hasLibrary: library !== null,
    report,
    workspace,
    progress,
    analyzing,
    experimental,
    showCard,
    analyze,
    cancel,
    dismiss,
    dismissCard,
    setExperimental,
    refresh,
    setRating,
    setFlag,
    adoptGroup
  }
}
