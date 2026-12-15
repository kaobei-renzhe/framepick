/**
 * watcher 事件分类（纯函数，便于单测）。
 *
 * 背景：Windows 的递归 fs.watch 对「文件夹改名 / 整体移入 / 整体移出」只报目录名
 * （如 change:sub、rename:sub、rename:newdir），**不会**报里面的文件；目录名没有
 * 图片扩展名，旧逻辑按扩展名一刀切会把这类事件全丢掉 → 文件夹搬家后自动同步是盲的。
 *
 * 这里单独分出一类 `reconcile`：需要做一次整库对账（syncLibrary 覆盖
 * 新增 / 丢失 / 找回 / 覆盖修改），而不是逐文件处理。
 */
export type WatchEventAction = 'add' | 'remove' | 'reconcile' | 'ignore'

export interface WatchEventFacts {
  /** 文件名是不是支持的图片扩展名 */
  isSupportedFile: boolean
  /** 路径当前是否存在 */
  exists: boolean
  /** 路径当前是否存在且是目录（exists 为 true 时才有意义） */
  isDirectory: boolean
  /** 库内是否有照片的路径落在这个目录下（用于「目录已被移走/改名」时判断值不值得对账） */
  hasItemsUnder: boolean
}

export function classifyWatchEvent(facts: WatchEventFacts): WatchEventAction {
  if (facts.isSupportedFile) {
    if (!facts.exists) return 'remove'
    return facts.isDirectory ? 'ignore' : 'add'
  }
  // 非图片名：只有目录级变化才值得对账（普通 .txt/.xmp 等文件的变化维持忽略）
  if (facts.isDirectory) return 'reconcile'
  if (!facts.exists && facts.hasItemsUnder) return 'reconcile'
  return 'ignore'
}
