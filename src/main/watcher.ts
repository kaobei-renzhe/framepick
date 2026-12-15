import { existsSync, statSync, watch } from 'node:fs'
import type { FSWatcher } from 'node:fs'
import { extname, join } from 'node:path'
import { SUPPORTED_EXT } from '../shared/formats'
import type { LibraryChange } from '../shared/types'
import { hasItemsUnder, listSources, markMissingByPath } from './repo'
import { importPaths, isImportRunning } from './importer'
import { getImportOptions } from './settings'
import { regroup } from './grouping'
import { log } from './logger'
import { classifyWatchEvent } from './watcherRules'
import { syncLibrary } from './sync'

const DEBOUNCE_MS = 800

let watchers: FSWatcher[] = []
let pendingAdds = new Set<string>()
let pendingRemovals = new Set<string>()
/** 出现过目录级事件（文件夹改名 / 移动 / 新建）→ 需要一次整库对账 */
let pendingReconcile = false
let timer: NodeJS.Timeout | null = null

export function stopWatching(): void {
  for (const watcher of watchers) {
    try {
      watcher.close()
    } catch {
      /* 关闭失败忽略 */
    }
  }
  watchers = []
  pendingAdds.clear()
  pendingRemovals.clear()
  pendingReconcile = false
  if (timer) {
    clearTimeout(timer)
    timer = null
  }
}

export function startWatching(onChanged: (info: LibraryChange) => void): void {
  stopWatching()

  const sources = listSources()
  for (const source of sources) {
    if (!existsSync(source.path)) continue
    try {
      const watcher = watch(
        source.path,
        { recursive: source.recursive === 1 },
        (eventType, filename) => {
          if (!filename) return
          const full = join(source.path, filename.toString())
          const supported = SUPPORTED_EXT.has(extname(full).toLowerCase())
          const exists = existsSync(full)
          let isDirectory = false
          if (exists) {
            try {
              isDirectory = statSync(full).isDirectory()
            } catch {
              /* stat 失败按普通文件处理 */
            }
          }
          const action = classifyWatchEvent({
            isSupportedFile: supported,
            exists,
            isDirectory,
            hasItemsUnder: !exists && !supported ? hasItemsUnder(full) : false
          })

          if (action === 'add') {
            pendingRemovals.delete(full)
            pendingAdds.add(full)
          } else if (action === 'remove') {
            pendingAdds.delete(full)
            pendingRemovals.add(full)
          } else if (action === 'reconcile') {
            // 文件夹改名/移入/移出：递归监听只报目录名，枚举不到里面的文件 → 交给整库对账
            pendingReconcile = true
          } else {
            return
          }
          schedule(onChanged)
        }
      )
      watcher.on('error', (error) => {
        void log.warn('watcher', '目录监听出错，该目录将不再自动同步', {
          path: source.path,
          error: String(error)
        })
      })
      watchers.push(watcher)
    } catch (error) {
      // 个别目录不支持递归监听，跳过即可，但要让用户知道是哪个目录
      void log.warn('watcher', '无法监听目录', { path: source.path, error: (error as Error).message })
    }
  }
}

function schedule(onChanged: (info: LibraryChange) => void): void {
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => {
    timer = null
    void flush(onChanged)
  }, DEBOUNCE_MS)
}

async function flush(onChanged: (info: LibraryChange) => void): Promise<void> {
  const addCandidates = [...pendingAdds]
  const removeCandidates = [...pendingRemovals]
  const needReconcile = pendingReconcile
  pendingAdds.clear()
  pendingRemovals.clear()
  pendingReconcile = false

  // 目录级变化（文件夹改名/移动/新建）：走一次整库对账，覆盖 新增/丢失/找回/覆盖修改
  if (needReconcile) {
    try {
      const result = await syncLibrary(() => undefined, getImportOptions())
      if (result.added || result.relinked || result.restored || result.refreshed || result.missing) {
        onChanged({
          added: result.added,
          relinked: result.relinked,
          restored: result.restored,
          missing: result.missing
        })
      }
      return
    } catch (error) {
      if (isImportRunning()) {
        // 正在导入：等它结束再对账，别把这次目录变化丢了
        pendingReconcile = true
        schedule(onChanged)
      } else {
        void log.warn('watcher', '目录变化后的对账失败', {
          error: String((error as Error)?.message ?? error)
        })
      }
      return
    }
  }

  // 事件到达和文件系统真实状态可能差一拍，落盘前再核对一次
  const adds = addCandidates.filter((p) => existsSync(p))
  const removes = Array.from(
    new Set([
      ...removeCandidates.filter((p) => !existsSync(p)),
      ...addCandidates.filter((p) => !existsSync(p))
    ])
  )

  let missing = 0
  if (removes.length) {
    missing = markMissingByPath(removes)
    // 封面缺失后要重新选一张，否则整组会从列表里消失
    regroup()
  }

  let added = 0
  if (adds.length) {
    try {
      // 外部新增的文件也沿用用户上次的导入选项
      const result = await importPaths(adds, () => undefined, false, getImportOptions())
      added = result.added + result.relinked
    } catch {
      /* 单个文件失败不影响其它事件 */
    }
  }

  if (added || missing) onChanged({ added, missing })
}
