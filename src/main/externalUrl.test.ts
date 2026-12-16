import { describe, expect, it } from 'vitest'
import { isSafeExternalUrl } from './externalUrl'

describe('isSafeExternalUrl', () => {
  it('只放行 https', () => {
    // 仓库尚未改名，链接断言保留旧地址；待 GitHub 改名后再换 framepick
    expect(isSafeExternalUrl('https://github.com/kaobei-renzhe/photocoffer')).toBe(true)
    expect(isSafeExternalUrl('  https://example.com/a  ')).toBe(true)
  })

  it('拒绝 http、file、javascript 与自定义协议', () => {
    expect(isSafeExternalUrl('http://example.com')).toBe(false)
    expect(isSafeExternalUrl('file:///C:/')).toBe(false)
    expect(isSafeExternalUrl('javascript:alert(1)')).toBe(false)
    expect(isSafeExternalUrl('framepick://help')).toBe(false)
    expect(isSafeExternalUrl('')).toBe(false)
    expect(isSafeExternalUrl(null)).toBe(false)
  })
})
