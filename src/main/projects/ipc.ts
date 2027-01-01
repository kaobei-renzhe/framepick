import { ipcMain } from 'electron'
import type {
  BackfillInput,
  ImportProgress,
  PairInput,
  ProjectChip,
  ProjectCreateInput,
  ProjectFolderInput,
  ProjectUpdateInput,
  UnpairInput
} from '../../shared/types'
import { runBackfill } from './backfill'
import {
  candidates,
  createFromFolder,
  createProject,
  deleteProject,
  getProject,
  listProjects,
  pair,
  projectPhotos,
  removePhoto,
  setDelivered,
  unpair,
  updateProject
} from './store'

/** 项目域 13 个通道：只转发结构化数据，展示文案留在渲染层 */
export function registerProjectsIpc(): void {
  ipcMain.handle('projects:list', () => listProjects())
  ipcMain.handle('projects:get', (_e, projectId: number) => getProject(Number(projectId)))
  ipcMain.handle('projects:create', (_e, input: ProjectCreateInput) =>
    createProject(input ?? { name: '', itemIds: [] })
  )
  ipcMain.handle('projects:createFromFolder', (event, input: ProjectFolderInput) =>
    createFromFolder(input ?? { name: '', dir: '' }, (progress: ImportProgress) => {
      if (!event.sender.isDestroyed()) event.sender.send('import:progress', progress)
    })
  )
  ipcMain.handle('projects:update', (_e, input: ProjectUpdateInput) =>
    updateProject(input ?? { id: 0 })
  )
  ipcMain.handle('projects:delete', (_e, projectId: number) => {
    deleteProject(Number(projectId))
  })
  ipcMain.handle('projects:removePhoto', (_e, input: { projectId: number; itemId: number }) =>
    removePhoto({ projectId: Number(input?.projectId), itemId: Number(input?.itemId) })
  )
  ipcMain.handle('projects:photos', (_e, input: { projectId: number; chip: ProjectChip }) =>
    projectPhotos({
      projectId: Number(input?.projectId),
      chip: input?.chip ?? 'original'
    })
  )
  ipcMain.handle(
    'projects:setDelivered',
    (_e, input: { projectId: number; delivered: boolean }) =>
      setDelivered({ projectId: Number(input?.projectId), delivered: Boolean(input?.delivered) })
  )
  ipcMain.handle('projects:backfill', (event, input: BackfillInput) =>
    runBackfill(
      { projectId: Number(input?.projectId), paths: Array.isArray(input?.paths) ? input.paths : [] },
      (progress: ImportProgress) => {
        if (!event.sender.isDestroyed()) event.sender.send('import:progress', progress)
      }
    )
  )
  ipcMain.handle(
    'projects:candidates',
    (_e, input: { projectId: number; retouchedId: number }) =>
      candidates({ projectId: Number(input?.projectId), retouchedId: Number(input?.retouchedId) })
  )
  ipcMain.handle('projects:pair', (_e, input: PairInput) =>
    pair({
      projectId: Number(input?.projectId),
      retouchedId: Number(input?.retouchedId),
      originalId: Number(input?.originalId)
    })
  )
  ipcMain.handle('projects:unpair', (_e, input: UnpairInput) =>
    unpair({ projectId: Number(input?.projectId), retouchedId: Number(input?.retouchedId) })
  )
}
