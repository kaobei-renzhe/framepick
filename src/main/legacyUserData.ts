import { cpSync, existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

/**
 * 改名前使用过的 userData 目录，新的在前：迁移时命中第一个有 config.json 的旧目录。
 * 历史项只允许继续追加，不要改顺序或删除（用户可能从任意旧版本跨多代升级）。
 */
export const LEGACY_APP_DIRS = [
  'photocoffer',
  '砚白',
  '片匣',
  '月相',
  'lunaris',
  '月巢',
  'moonnest',
  'image-nest'
]

/** 只搬业务数据；Cache / GPU 缓存这些重建即可，没必要带；密钥也要搬，否则改名后要重填 */
export const LEGACY_MIGRATE_ITEMS = ['config.json', 'gear.json', 'logs', 'llm-keys', 'llm-key.bin']

export type LegacyMigrationResult =
  | { status: 'skipped' }
  | { status: 'migrated'; from: string }
  | { status: 'failed'; from: string; error: string }

/**
 * 把旧版 userData 里的配置、装备库、日志与密钥搬到新目录。
 * 只在目标目录还没有 config.json（即没配过）时执行；目标已有配置绝不覆盖。
 */
export function migrateLegacyUserDataInto(
  target: string,
  appData: string,
  legacyDirs: readonly string[] = LEGACY_APP_DIRS
): LegacyMigrationResult {
  if (existsSync(join(target, 'config.json'))) return { status: 'skipped' }
  for (const name of legacyDirs) {
    const legacy = join(appData, name)
    if (legacy === target) continue
    if (!existsSync(join(legacy, 'config.json'))) continue
    try {
      mkdirSync(target, { recursive: true })
      for (const item of LEGACY_MIGRATE_ITEMS) {
        const from = join(legacy, item)
        if (existsSync(from)) cpSync(from, join(target, item), { recursive: true, force: false })
      }
      return { status: 'migrated', from: legacy }
    } catch (error) {
      return { status: 'failed', from: legacy, error: String(error) }
    }
  }
  return { status: 'skipped' }
}
