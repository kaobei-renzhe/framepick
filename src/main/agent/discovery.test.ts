import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { AGENT_DISCOVERY_FILE, readDiscovery, writeDiscoveryFile } from './discovery'

let root = ''

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'framepick-agent-discovery-'))
})

afterEach(() => {
  rmSync(root, { recursive: true, force: true, maxRetries: 4, retryDelay: 30 })
})

describe('agent discovery', () => {
  it('writeDiscoveryFile 写入后 readDiscovery 能读回（2 空格缩进）', () => {
    const userData = join(root, 'userData')
    const file = join(userData, AGENT_DISCOVERY_FILE)
    const data = { port: 41234, token: 'abc123token' }
    writeDiscoveryFile(file, data)
    expect(readFileSync(file, 'utf8')).toBe(JSON.stringify(data, null, 2))
    expect(readDiscovery(userData)).toEqual(data)
  })

  it('目录不存在时自动创建后写入', () => {
    const userData = join(root, 'nested', 'deep', 'userData')
    const file = join(userData, AGENT_DISCOVERY_FILE)
    expect(existsSync(userData)).toBe(false)
    writeDiscoveryFile(file, { port: 5000, token: 'tok' })
    expect(existsSync(file)).toBe(true)
    expect(readDiscovery(userData)).toEqual({ port: 5000, token: 'tok' })
  })

  it('覆盖既有文件会更新内容并收紧权限（POSIX 0600；Windows 仅校验内容）', () => {
    const userData = join(root, 'userData')
    const file = join(userData, AGENT_DISCOVERY_FILE)
    writeDiscoveryFile(file, { port: 1, token: 'old' })
    if (process.platform !== 'win32') {
      writeFileSync(file, '{"port":1,"token":"old"}', { encoding: 'utf8', mode: 0o644 })
      writeDiscoveryFile(file, { port: 2, token: 'new' })
      expect(statSync(file).mode & 0o777).toBe(0o600)
    } else {
      // Windows 无 POSIX 权限位（由用户目录 ACL 保护），chmodSync 失败被忽略，只断言内容
      writeDiscoveryFile(file, { port: 2, token: 'new' })
    }
    expect(readDiscovery(userData)).toEqual({ port: 2, token: 'new' })
  })
})
