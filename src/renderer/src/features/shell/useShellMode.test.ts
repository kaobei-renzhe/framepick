import { describe, expect, it } from 'vitest'
import { parseShellMode } from './useShellMode'

describe('parseShellMode', () => {
  it('合法模式原样返回', () => {
    expect(parseShellMode('library')).toBe('library')
    expect(parseShellMode('cull')).toBe('cull')
    expect(parseShellMode('deliver')).toBe('deliver')
  })

  it('缺失/空串/非法值一律回退图库', () => {
    expect(parseShellMode(null)).toBe('library')
    expect(parseShellMode(undefined)).toBe('library')
    expect(parseShellMode('')).toBe('library')
    expect(parseShellMode('portrait')).toBe('library')
    expect(parseShellMode('LIBRARY')).toBe('library')
    expect(parseShellMode('{"mode":"cull"}')).toBe('library')
  })
})
