import { useCallback, useEffect, useRef, useState } from 'react'
import type {
  BackfillInput,
  BackfillReport,
  ImportProgress,
  PairCandidate,
  PairInput,
  ProjectChip,
  ProjectCreateInput,
  ProjectFolderCreateResult,
  ProjectFolderInput,
  ProjectPhoto,
  ProjectSummary,
  ProjectUpdateInput,
  UnpairInput
} from '@shared/types'
import { explainError } from '../../lib/errorHint'
import { useI18n } from '../../hooks/useI18n'

export interface ProjectsController {
  list: ProjectSummary[] | null
  ungrouped: number
  error: string | null
  importProgress: ImportProgress | null
  refresh: () => Promise<void>
  get: (projectId: number) => Promise<ProjectSummary>
  photos: (projectId: number, chip: ProjectChip) => Promise<ProjectPhoto[]>
  create: (input: ProjectCreateInput) => Promise<ProjectSummary>
  createFromFolder: (input: ProjectFolderInput) => Promise<ProjectFolderCreateResult>
  update: (input: ProjectUpdateInput) => Promise<ProjectSummary>
  remove: (projectId: number) => Promise<void>
  removePhoto: (projectId: number, itemId: number) => Promise<ProjectSummary>
  setDelivered: (projectId: number, delivered: boolean) => Promise<ProjectSummary>
  backfill: (input: BackfillInput) => Promise<BackfillReport>
  candidates: (projectId: number, retouchedId: number) => Promise<PairCandidate[]>
  pair: (input: PairInput) => Promise<ProjectSummary>
  unpair: (input: UnpairInput) => Promise<ProjectSummary>
}

/** 项目域状态与 IPC 调用；列表 / 未分组在写操作后自动刷新 */
export function useProjects(onNotify?: (text: string) => void): ProjectsController {
  const { t } = useI18n()
  const [list, setList] = useState<ProjectSummary[] | null>(null)
  const [ungrouped, setUngrouped] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [importProgress, setImportProgress] = useState<ImportProgress | null>(null)
  const notifyRef = useRef(onNotify)
  notifyRef.current = onNotify

  const refresh = useCallback(async (): Promise<void> => {
    try {
      const result = await window.api.projectsList()
      setList(result.projects)
      setUngrouped(result.ungrouped)
      setError(null)
    } catch (err) {
      const message = t('flow.projects.listError', { message: explainError(err) })
      setList([])
      setError(message)
      notifyRef.current?.(message)
    }
  }, [t])

  useEffect(() => {
    void refresh()
  }, [refresh])

  useEffect(() => window.api.onImportProgress(setImportProgress), [])

  const get = useCallback(
    (projectId: number): Promise<ProjectSummary> => window.api.projectsGet(projectId),
    []
  )
  const photos = useCallback(
    (projectId: number, chip: ProjectChip): Promise<ProjectPhoto[]> =>
      window.api.projectsPhotos({ projectId, chip }),
    []
  )
  const create = useCallback(
    async (input: ProjectCreateInput): Promise<ProjectSummary> => {
      const project = await window.api.projectsCreate(input)
      await refresh()
      return project
    },
    [refresh]
  )
  const createFromFolder = useCallback(
    async (input: ProjectFolderInput): Promise<ProjectFolderCreateResult> => {
      setImportProgress(null)
      try {
        const result = await window.api.projectsCreateFromFolder(input)
        await refresh()
        return result
      } finally {
        setImportProgress(null)
      }
    },
    [refresh]
  )
  const update = useCallback(
    async (input: ProjectUpdateInput): Promise<ProjectSummary> => {
      const updated = await window.api.projectsUpdate(input)
      await refresh()
      return updated
    },
    [refresh]
  )
  const remove = useCallback(
    async (projectId: number): Promise<void> => {
      await window.api.projectsDelete(projectId)
      await refresh()
    },
    [refresh]
  )
  const removePhoto = useCallback(
    async (projectId: number, itemId: number): Promise<ProjectSummary> => {
      const updated = await window.api.projectsRemovePhoto({ projectId, itemId })
      await refresh()
      return updated
    },
    [refresh]
  )
  const setDelivered = useCallback(
    async (projectId: number, delivered: boolean): Promise<ProjectSummary> => {
      const updated = await window.api.projectsSetDelivered({ projectId, delivered })
      await refresh()
      return updated
    },
    [refresh]
  )
  const backfill = useCallback(
    async (input: BackfillInput): Promise<BackfillReport> => {
      setImportProgress(null)
      try {
        const report = await window.api.projectsBackfill(input)
        await refresh()
        return report
      } finally {
        setImportProgress(null)
      }
    },
    [refresh]
  )
  const candidates = useCallback(
    (projectId: number, retouchedId: number): Promise<PairCandidate[]> =>
      window.api.projectsCandidates({ projectId, retouchedId }),
    []
  )
  const pair = useCallback(
    async (input: PairInput): Promise<ProjectSummary> => {
      const updated = await window.api.projectsPair(input)
      await refresh()
      return updated
    },
    [refresh]
  )
  const unpair = useCallback(
    async (input: UnpairInput): Promise<ProjectSummary> => {
      const updated = await window.api.projectsUnpair(input)
      await refresh()
      return updated
    },
    [refresh]
  )

  return {
    list,
    ungrouped,
    error,
    importProgress,
    refresh,
    get,
    photos,
    create,
    createFromFolder,
    update,
    remove,
    removePhoto,
    setDelivered,
    backfill,
    candidates,
    pair,
    unpair
  }
}
