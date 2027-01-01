import { describe, expect, it } from 'vitest'
import { describeFsError } from './fsErrors'

function withCode(code: string, message = 'raw system message'): Error {
  const error = new Error(message) as NodeJS.ErrnoException
  error.code = code
  return error
}

describe('describeFsError', () => {
  it('磁盘满：ENOSPC / EDQUOT', () => {
    expect(describeFsError(withCode('ENOSPC', 'ENOSPC: no space left on device, write'))).toBe(
      '磁盘空间不足（ENOSPC）'
    )
    expect(describeFsError(withCode('EDQUOT'))).toBe('磁盘空间不足（EDQUOT）')
  })

  it('权限拒绝：EACCES / EPERM / EROFS', () => {
    expect(describeFsError(withCode('EACCES', 'EACCES: permission denied'))).toBe(
      '没有权限写入该位置（EACCES）'
    )
    expect(describeFsError(withCode('EPERM'))).toBe('没有权限写入该位置（EPERM）')
    expect(describeFsError(withCode('EROFS'))).toBe('没有权限写入该位置（EROFS）')
  })

  it('目标不可用：ENOENT / ENOTDIR / EIO / EBUSY / ENXIO', () => {
    for (const code of ['ENOENT', 'ENOTDIR', 'EIO', 'EBUSY', 'ENXIO']) {
      expect(describeFsError(withCode(code))).toBe(`目标文件或磁盘不可用（${code}）`)
    }
  })

  it('无 code 的 Error 原样返回 message（业务错误保留原文）', () => {
    expect(describeFsError(new Error('原文件不在了'))).toBe('原文件不在了')
    expect(describeFsError(new Error('写后回读失败：交付清单.txt 为空'))).toBe(
      '写后回读失败：交付清单.txt 为空'
    )
    // 非 Error 对象但无 code 也走 String()
    expect(describeFsError({ message: 'x' })).toBe('[object Object]')
  })

  it('未知 code 回退 String(error)', () => {
    expect(describeFsError(withCode('EWHATEVER', 'oops'))).toBe('Error: oops')
    expect(describeFsError({ code: 'EWHATEVER' })).toBe('[object Object]')
  })

  it('null / undefined / 空串 → 未知错误；数字 / 普通字符串保留文本', () => {
    expect(describeFsError(null)).toBe('未知错误')
    expect(describeFsError(undefined)).toBe('未知错误')
    expect(describeFsError('')).toBe('未知错误')
    expect(describeFsError('直接字符串')).toBe('直接字符串')
    expect(describeFsError(42)).toBe('42')
  })
})
