import { describe, expect, it } from 'vitest'
import { authorize, isDestructiveWrite } from './policy'
import { AgentToolError } from './errors'

function expectError(fn: () => void, code: string, message: string): void {
  try {
    fn()
  } catch (error) {
    expect(error).toBeInstanceOf(AgentToolError)
    expect((error as AgentToolError).code).toBe(code)
    expect((error as AgentToolError).message).toBe(message)
    return
  }
  throw new Error('预期抛错但没有抛')
}

describe('agent policy', () => {
  it('总开关关：读工具也被拒（即使 allowWrite 为 true）', () => {
    expectError(
      () => authorize({ level: 'read' }, { enabled: false, allowWrite: false }),
      'disabled',
      'agent access disabled'
    )
    expectError(
      () => authorize({ level: 'read' }, { enabled: false, allowWrite: true }),
      'disabled',
      'agent access disabled'
    )
    expectError(
      () => authorize({ level: 'write', name: 'set_rating' }, { enabled: false, allowWrite: true }),
      'disabled',
      'agent access disabled'
    )
  })

  it('总开关开、允许写入关：读放行，写被拒', () => {
    expect(() => authorize({ level: 'read' }, { enabled: true, allowWrite: false })).not.toThrow()
    expectError(
      () => authorize({ level: 'write', name: 'set_rating' }, { enabled: true, allowWrite: false }),
      'forbidden',
      'forbidden: write disabled'
    )
  })

  it('两个开关都开：读写都放行', () => {
    expect(() => authorize({ level: 'read' }, { enabled: true, allowWrite: true })).not.toThrow()
    expect(() =>
      authorize({ level: 'write', name: 'set_rating' }, { enabled: true, allowWrite: true })
    ).not.toThrow()
  })

  it('isDestructiveWrite：set_note 与 save_smart_folder 一律确认', () => {
    expect(isDestructiveWrite('set_note', { id: 1, note: 'x' })).toBe(true)
    expect(isDestructiveWrite('save_smart_folder', { name: 'a', filter: {} })).toBe(true)
  })

  it('isDestructiveWrite：tag_photos 仅 action=remove 确认', () => {
    expect(isDestructiveWrite('tag_photos', { ids: [1], tag: 'a', action: 'remove' })).toBe(true)
    expect(isDestructiveWrite('tag_photos', { ids: [1], tag: 'a', action: 'add' })).toBe(false)
    expect(isDestructiveWrite('tag_photos', { ids: [1], tag: 'a' })).toBe(false)
    expect(isDestructiveWrite('tag_photos', null)).toBe(false)
    expect(isDestructiveWrite('tag_photos', 'remove')).toBe(false)
  })

  it('isDestructiveWrite：其它写工具都不是破坏性操作', () => {
    expect(isDestructiveWrite('set_rating', { ids: [1], rating: 5 })).toBe(false)
    expect(isDestructiveWrite('set_flag', { ids: [1], flag: 'pick' })).toBe(false)
    expect(isDestructiveWrite('add_to_folder', { ids: [1], folderId: 1 })).toBe(false)
  })

  it('isDestructiveWrite：读工具、未知工具与非对象参数返回 false', () => {
    for (const name of ['search_photos', 'get_photo', 'list_tags', 'find_duplicates']) {
      expect(isDestructiveWrite(name, {})).toBe(false)
    }
    expect(isDestructiveWrite('purge_all_trashed', { action: 'remove' })).toBe(false)
    expect(isDestructiveWrite('set_note', undefined)).toBe(true)
    expect(isDestructiveWrite('save_smart_folder', 'bad')).toBe(true)
  })

  it('isDestructiveWrite：args 为数组或 null 时按非对象处理', () => {
    expect(isDestructiveWrite('set_note', [])).toBe(true)
    expect(isDestructiveWrite('unknown', null)).toBe(false)
    expect(isDestructiveWrite('tag_photos', { action: 'REMOVE' })).toBe(false)
  })
})
