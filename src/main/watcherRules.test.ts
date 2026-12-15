import { describe, expect, it } from 'vitest'
import { classifyWatchEvent } from './watcherRules'

const base = { isSupportedFile: false, exists: false, isDirectory: false, hasItemsUnder: false }

describe('classifyWatchEvent', () => {
  it('图片文件出现 → add，消失 → remove', () => {
    expect(classifyWatchEvent({ ...base, isSupportedFile: true, exists: true })).toBe('add')
    expect(classifyWatchEvent({ ...base, isSupportedFile: true, exists: false })).toBe('remove')
  })

  it('目录级事件 → reconcile：文件夹移入 / 改名后的新名字（存在且是目录）', () => {
    expect(classifyWatchEvent({ ...base, exists: true, isDirectory: true })).toBe('reconcile')
  })

  it('目录级事件 → reconcile：文件夹移出 / 改名的旧名字（已不存在，但库里有照片在它下面）', () => {
    expect(classifyWatchEvent({ ...base, exists: false, hasItemsUnder: true })).toBe('reconcile')
  })

  it('普通非图片文件的变化不触发对账（.txt / .xmp / 不存在的无关路径）', () => {
    expect(classifyWatchEvent({ ...base, exists: true })).toBe('ignore')
    expect(classifyWatchEvent({ ...base, exists: false, hasItemsUnder: false })).toBe('ignore')
  })

  it('目录名碰巧带图片扩展名时按目录规则处理（不误当图片 add）', () => {
    expect(
      classifyWatchEvent({ ...base, isSupportedFile: true, exists: true, isDirectory: true })
    ).toBe('ignore')
  })
})
