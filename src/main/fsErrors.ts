const DISK_FULL = new Set(['ENOSPC', 'EDQUOT'])
const PERMISSION = new Set(['EACCES', 'EPERM', 'EROFS'])
const UNAVAILABLE = new Set(['ENOENT', 'ENOTDIR', 'EIO', 'EBUSY', 'ENXIO'])

/** 文件系统错误 → 用户能看懂的中文原因；无 code 的业务 Error 保留原文 */
export function describeFsError(error: unknown): string {
  if (error === null || error === undefined) return '未知错误'
  if (typeof error === 'string') return error || '未知错误'
  const record =
    typeof error === 'object' ? (error as { code?: unknown; message?: unknown }) : null
  const code = record && typeof record.code === 'string' ? record.code : ''
  if (code) {
    if (DISK_FULL.has(code)) return `磁盘空间不足（${code}）`
    if (PERMISSION.has(code)) return `没有权限写入该位置（${code}）`
    if (UNAVAILABLE.has(code)) return `目标文件或磁盘不可用（${code}）`
    return String(error)
  }
  if (error instanceof Error) return error.message
  return String(error) || '未知错误'
}
