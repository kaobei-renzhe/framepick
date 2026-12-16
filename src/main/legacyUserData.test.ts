import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { LEGACY_APP_DIRS, migrateLegacyUserDataInto } from './legacyUserData'

let root = ''

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'framepick-legacy-userdata-'))
})

afterEach(() => {
  rmSync(root, { recursive: true, force: true })
})

function seedLegacy(appData: string, dir: string): string {
  const legacy = join(appData, dir)
  mkdirSync(join(legacy, 'logs'), { recursive: true })
  mkdirSync(join(legacy, 'llm-keys'), { recursive: true })
  writeFileSync(join(legacy, 'config.json'), JSON.stringify({ library: `C:\\libs\\${dir}` }), 'utf8')
  writeFileSync(join(legacy, 'gear.json'), JSON.stringify([{ id: 'g1' }]), 'utf8')
  writeFileSync(join(legacy, 'logs', 'photocoffer.log'), 'old log\n', 'utf8')
  writeFileSync(join(legacy, 'llm-keys', 'key.bin'), 'encrypted-key', 'utf8')
  writeFileSync(join(legacy, 'llm-key.bin'), 'legacy-key', 'utf8')
  return legacy
}

describe('userData 迁移', () => {
  it('历史目录链保留全部旧名，并新增 photocoffer', () => {
    for (const name of [
      'photocoffer',
      '砚白',
      '片匣',
      '月相',
      'lunaris',
      '月巢',
      'moonnest',
      'image-nest'
    ]) {
      expect(LEGACY_APP_DIRS).toContain(name)
    }
    expect(LEGACY_APP_DIRS.indexOf('photocoffer')).toBeLessThan(LEGACY_APP_DIRS.indexOf('lunaris'))
  })

  it('新目录首次启动从 photocoffer 搬 config / gear / logs / llm-keys / llm-key.bin', () => {
    const appData = join(root, 'appData')
    const target = join(appData, 'framepick')
    const legacy = seedLegacy(appData, 'photocoffer')

    const result = migrateLegacyUserDataInto(target, appData)
    expect(result).toEqual({ status: 'migrated', from: legacy })

    expect(readFileSync(join(target, 'config.json'), 'utf8')).toContain('photocoffer')
    expect(readFileSync(join(target, 'gear.json'), 'utf8')).toContain('g1')
    expect(readFileSync(join(target, 'logs', 'photocoffer.log'), 'utf8')).toBe('old log\n')
    expect(readFileSync(join(target, 'llm-keys', 'key.bin'), 'utf8')).toBe('encrypted-key')
    expect(readFileSync(join(target, 'llm-key.bin'), 'utf8')).toBe('legacy-key')
  })

  it('目标已有 config.json 时不搬任何文件、不覆盖', () => {
    const appData = join(root, 'appData')
    const target = join(appData, 'framepick')
    seedLegacy(appData, 'photocoffer')
    mkdirSync(target, { recursive: true })
    writeFileSync(join(target, 'config.json'), '{"library":"keep"}', 'utf8')

    const result = migrateLegacyUserDataInto(target, appData)
    expect(result).toEqual({ status: 'skipped' })
    expect(readFileSync(join(target, 'config.json'), 'utf8')).toBe('{"library":"keep"}')
    expect(existsSync(join(target, 'gear.json'))).toBe(false)
    expect(existsSync(join(target, 'logs'))).toBe(false)
  })

  it('多个旧目录同时存在时优先最近的 photocoffer，而不是更早的 lunaris', () => {
    const appData = join(root, 'appData')
    const target = join(appData, 'framepick')
    seedLegacy(appData, 'lunaris')
    seedLegacy(appData, 'image-nest')
    const newest = seedLegacy(appData, 'photocoffer')

    const result = migrateLegacyUserDataInto(target, appData)
    expect(result).toEqual({ status: 'migrated', from: newest })
    expect(readFileSync(join(target, 'config.json'), 'utf8')).toContain('photocoffer')
  })

  it('没有 photocoffer 时仍能沿用更早的 lunaris / image-nest', () => {
    const appDataA = join(root, 'appData-a')
    const lunaris = seedLegacy(appDataA, 'lunaris')
    expect(migrateLegacyUserDataInto(join(appDataA, 'framepick'), appDataA)).toEqual({
      status: 'migrated',
      from: lunaris
    })

    const appDataB = join(root, 'appData-b')
    const imageNest = seedLegacy(appDataB, 'image-nest')
    expect(migrateLegacyUserDataInto(join(appDataB, 'framepick'), appDataB)).toEqual({
      status: 'migrated',
      from: imageNest
    })
  })
})
