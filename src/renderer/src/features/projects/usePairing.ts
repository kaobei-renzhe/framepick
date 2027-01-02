import { useCallback, useEffect, useMemo, useState } from 'react'
import type { PairCandidate, ProjectPhoto } from '@shared/types'
import { explainError } from '../../lib/errorHint'
import { useI18n } from '../../hooks/useI18n'
import type { ProjectsController } from './useProjects'

export type PairingTab = 'pending' | 'paired'

export function usePairing(
  projectId: number,
  controller: ProjectsController,
  onChanged?: () => void,
  onNotify?: (text: string) => void
) {
  const { t } = useI18n()
  const loadPhotos = controller.photos
  const loadCandidates = controller.candidates
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [retouched, setRetouched] = useState<ProjectPhoto[]>([])
  const [originals, setOriginals] = useState<ProjectPhoto[]>([])
  const [tab, setTab] = useState<PairingTab>('pending')
  const [currentId, setCurrentId] = useState<number | null>(null)
  const [skippedIds, setSkippedIds] = useState<Set<number>>(() => new Set())
  const [candidates, setCandidates] = useState<PairCandidate[] | null>(null)
  const [candidatesLoading, setCandidatesLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [tick, setTick] = useState(0)

  const reloadPhotos = useCallback(async (): Promise<ProjectPhoto[]> => {
    const [nextRetouched, nextOriginals] = await Promise.all([
      loadPhotos(projectId, 'retouched'),
      loadPhotos(projectId, 'original')
    ])
    setRetouched(nextRetouched)
    setOriginals(nextOriginals)
    return nextRetouched
  }, [projectId, loadPhotos])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    Promise.all([loadPhotos(projectId, 'retouched'), loadPhotos(projectId, 'original')])
      .then(([nextRetouched, nextOriginals]) => {
        if (cancelled) return
        setRetouched(nextRetouched)
        setOriginals(nextOriginals)
        const first = nextRetouched.find((item) => item.derivedFrom === null)
        setCurrentId(first?.id ?? null)
        setSkippedIds(new Set())
      })
      .catch((err) => {
        if (!cancelled) setError(t('flow.projects.pairingLoadError', { message: explainError(err) }))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [projectId, loadPhotos, t])

  useEffect(() => {
    if (tab !== 'pending' || currentId === null) {
      setCandidates(null)
      setCandidatesLoading(false)
      return
    }
    let cancelled = false
    setCandidates(null)
    setCandidatesLoading(true)
    loadCandidates(projectId, currentId)
      .then((list) => {
        if (!cancelled) setCandidates(list)
      })
      .catch((err) => {
        if (cancelled) return
        setCandidates([])
        setError(t('flow.projects.pairingLoadError', { message: explainError(err) }))
      })
      .finally(() => {
        if (!cancelled) setCandidatesLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [tab, currentId, projectId, loadCandidates, tick, t])

  const pending = useMemo(
    () => retouched.filter((item) => item.derivedFrom === null),
    [retouched]
  )
  const paired = useMemo(
    () => retouched.filter((item) => item.derivedFrom !== null),
    [retouched]
  )
  const counts = useMemo(() => {
    const map: Record<number, number> = {}
    for (const item of retouched) {
      if (item.derivedFrom !== null) map[item.derivedFrom] = (map[item.derivedFrom] ?? 0) + 1
    }
    return map
  }, [retouched])
  const current = pending.find((item) => item.id === currentId) ?? null

  const switchTab = (next: PairingTab): void => {
    setTab(next)
    if (next === 'pending' && currentId === null) {
      const nextPending = pending.find((item) => !skippedIds.has(item.id)) ?? pending[0]
      if (nextPending) {
        setCurrentId(nextPending.id)
        setSkippedIds(new Set())
      }
    }
  }

  const pick = async (currentItem: ProjectPhoto, originalId: number): Promise<void> => {
    const oldIndex = pending.findIndex((item) => item.id === currentItem.id)
    setBusy(true)
    setError(null)
    try {
      await controller.pair({ projectId, retouchedId: currentItem.id, originalId })
      const nextRetouched = await reloadPhotos()
      const nextPending = nextRetouched.filter((item) => item.derivedFrom === null)
      const pool = nextPending.filter((item) => !skippedIds.has(item.id))
      const next =
        pool.find((item) => pending.findIndex((before) => before.id === item.id) > oldIndex) ??
        pool[0] ??
        null
      setCurrentId(next?.id ?? null)
      setTick((value) => value + 1)
      const originalName = originals.find((item) => item.id === originalId)?.name ?? ''
      onNotify?.(t('flow.projects.pairingPairedToast', { name: originalName }))
      onChanged?.()
    } catch (err) {
      setError(t('flow.projects.pairingPairFailed', { message: explainError(err) }))
    } finally {
      setBusy(false)
    }
  }

  const handlePick = async (originalId: number): Promise<void> => {
    if (!current || busy) return
    await pick(current, originalId)
  }

  const handleSkip = (): void => {
    if (!current) return
    const nextSkipped = new Set(skippedIds)
    nextSkipped.add(current.id)
    setSkippedIds(nextSkipped)
    const index = pending.findIndex((item) => item.id === current.id)
    const ordered = [...pending.slice(index + 1), ...pending.slice(0, index)]
    const next = ordered.find((item) => !nextSkipped.has(item.id))
    setCurrentId(next?.id ?? null)
  }

  const handlePairedChange = async (retouchedId: number, originalId: number): Promise<void> => {
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      await controller.pair({ projectId, retouchedId, originalId })
      await reloadPhotos()
      setTick((value) => value + 1)
      const originalName = originals.find((item) => item.id === originalId)?.name ?? ''
      onNotify?.(t('flow.projects.pairingPairedToast', { name: originalName }))
      onChanged?.()
    } finally {
      setBusy(false)
    }
  }

  const handleUnpair = async (retouchedId: number): Promise<void> => {
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      await controller.unpair({ projectId, retouchedId })
      await reloadPhotos()
      setTick((value) => value + 1)
      onNotify?.(t('flow.projects.pairingUnpairedToast'))
      onChanged?.()
    } finally {
      setBusy(false)
    }
  }

  const selectPending = (id: number): void => {
    setCurrentId(id)
    setSkippedIds((prev) => {
      const next = new Set(prev)
      next.delete(id)
      return next
    })
  }

  return {
    loading,
    error,
    retouched,
    originals,
    tab,
    pending,
    paired,
    counts,
    current,
    candidates,
    candidatesLoading,
    skippedIds,
    busy,
    switchTab,
    handlePick,
    handleSkip,
    handlePairedChange,
    handleUnpair,
    selectPending,
    loadCandidates
  }
}
