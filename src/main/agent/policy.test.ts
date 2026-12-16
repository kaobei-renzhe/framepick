import { describe, expect, it } from 'vitest'
import { authorize } from './policy'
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
})
