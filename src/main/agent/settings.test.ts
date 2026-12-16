import { mkdtempSync, mkdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ userData: '' }))
vi.mock('electron', () => ({ app: { getPath: () => state.userData } }))

const { getAgentAccess, saveAgentAccess } = await import('../settings')

let root = ''

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'lunaris-agent-settings-'))
  state.userData = join(root, 'userData')
  mkdirSync(state.userData, { recursive: true })
})

afterEach(() => {
  rmSync(root, { recursive: true, force: true })
})

describe('agent access settings', () => {
  it('新配置默认两个开关都是关', () => {
    expect(getAgentAccess()).toEqual({ enabled: false, allowWrite: false })
  })

  it('保存后能读回，缺省/非布尔值按 false 处理', () => {
    saveAgentAccess({ enabled: true, allowWrite: false })
    expect(getAgentAccess()).toEqual({ enabled: true, allowWrite: false })

    saveAgentAccess({ enabled: true, allowWrite: true })
    expect(getAgentAccess()).toEqual({ enabled: true, allowWrite: true })

    saveAgentAccess({ enabled: false, allowWrite: true })
    expect(getAgentAccess()).toEqual({ enabled: false, allowWrite: true })
  })
})
