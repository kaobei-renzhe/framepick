import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ userData: '' }))
vi.mock('electron', () => ({
  app: { getPath: () => state.userData, getVersion: () => '0.7.0' }
}))

const { exportDiagnostic } = await import('./diagnostic')
const { listZipEntries, readZipEntry } = await import('./zip')

let root = ''

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'lunaris-diagnostic-'))
  state.userData = join(root, 'userData')
})

afterEach(() => {
  rmSync(root, { recursive: true, force: true })
})

function writeLogs(names: string[]): void {
  const dir = join(state.userData, 'logs')
  mkdirSync(dir, { recursive: true })
  for (const name of names) {
    writeFileSync(join(dir, name), `2026-12-02T00:00:00.000Z [info] test: ${name}\n`, 'utf8')
  }
}

describe('诊断日志导出', () => {
  it('打包当前日志、轮转日志与 diagnostic.json，且不含配置文件与数据库', () => {
    writeLogs(['framepick.log', 'framepick.log.1', 'framepick.log.2'])
    const target = join(root, 'diagnostic.zip')

    const result = exportDiagnostic(target)
    expect(result.path).toBe(target)
    expect(result.bytes).toBeGreaterThan(0)

    const entries = listZipEntries(target)
    const names = entries.map((entry) => entry.name)
    expect(names).toContain('framepick.log')
    expect(names).toContain('framepick.log.1')
    expect(names).toContain('framepick.log.2')
    expect(names).toContain('diagnostic.json')
    expect(names).not.toContain('config.json')
    expect(names).not.toContain('library.db')

    const entry = entries.find((item) => item.name === 'diagnostic.json')
    expect(entry).toBeDefined()
    const info = JSON.parse(readZipEntry(target, entry!).toString('utf8')) as Record<string, string>
    expect(info.version).toBe('0.7.0')
    expect(info.platform).toBe(process.platform)
    expect(info.arch).toBe(process.arch)
    expect(typeof info.exportedAt).toBe('string')
    expect(typeof info.electron).toBe('string')
    expect(typeof info.node).toBe('string')
    // userData 里的系统用户名必须被脱敏，避免诊断包泄露本机账户
    const home = process.env.USERPROFILE || process.env.HOME
    if (home) expect(info.userData).not.toContain(home)
  })

  it('新日志尚未写入时回退读取旧日志：photocoffer.log 优先于 lunaris.log', () => {
    writeLogs(['photocoffer.log', 'photocoffer.log.1', 'lunaris.log'])
    const first = join(root, 'legacy-photocoffer.zip')
    exportDiagnostic(first)
    const firstNames = listZipEntries(first).map((entry) => entry.name)
    expect(firstNames).toContain('photocoffer.log')
    expect(firstNames).toContain('photocoffer.log.1')
    expect(firstNames).not.toContain('lunaris.log')

    // 只有更早的 lunaris.log 时，回退链最后一档仍能读到
    state.userData = join(root, 'only-lunaris')
    writeLogs(['lunaris.log'])
    const second = join(root, 'legacy-lunaris.zip')
    expect(() => exportDiagnostic(second)).not.toThrow()
    expect(listZipEntries(second).map((entry) => entry.name)).toContain('lunaris.log')
  })

  it('日志文件不存在时仍能导出，只含 diagnostic.json', () => {
    const target = join(root, 'empty.zip')

    expect(() => exportDiagnostic(target)).not.toThrow()
    const names = listZipEntries(target).map((entry) => entry.name)
    expect(names).toEqual(['diagnostic.json'])
  })
})
