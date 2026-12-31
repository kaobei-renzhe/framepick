export {
  assertIndexHealthy,
  checkIndexFile,
  checkSqliteFile,
  verifyBackupArchive
} from './selfheal/archive'
export {
  listBackups,
  rebuildIndexFromXmp,
  resetIndex,
  restoreIndexFromBackup
} from './selfheal/core'
export { registerSelfHealIpc } from './selfheal/ipc'
