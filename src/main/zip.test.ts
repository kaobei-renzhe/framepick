import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ZipWriter, listZipEntries, readZipEntry } from './zip'

let root = ''

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'framepick-zip-'))
})

afterEach(() => {
  rmSync(root, { recursive: true, force: true, maxRetries: 4, retryDelay: 30 })
})

describe('ZipWriter 句柄关闭', () => {
  it('abort() 关闭句柄后可以立即 rmSync（Windows 未关句柄会失败），文件消失', () => {
    const file = join(root, 'aborted.zip')
    const writer = new ZipWriter(file)
    writer.addFile('a.txt', Buffer.from('hello'), true)
    expect(existsSync(file)).toBe(true)
    writer.abort()
    expect(() => rmSync(file)).not.toThrow()
    expect(existsSync(file)).toBe(false)
  })

  it('abort() 幂等且 abort 后不允许再 addFile / finish', () => {
    const file = join(root, 'aborted-twice.zip')
    const writer = new ZipWriter(file)
    expect(() => {
      writer.abort()
      writer.abort()
    }).not.toThrow()
    expect(() => writer.addFile('b.txt', Buffer.from('x'), true)).toThrow()
    expect(() => writer.finish()).toThrow()
    expect(() => rmSync(file)).not.toThrow()
  })

  it('正常 finish() 后关闭句柄，条目可读且文件可删', () => {
    const file = join(root, 'normal.zip')
    const writer = new ZipWriter(file)
    writer.addFile('a.txt', Buffer.from('hello zip', 'utf8'), true)
    writer.finish()
    const entries = listZipEntries(file)
    expect(entries.map((entry) => entry.name)).toEqual(['a.txt'])
    expect(readZipEntry(file, entries[0]).toString('utf8')).toBe('hello zip')
    expect(() => writer.abort()).not.toThrow()
    expect(() => rmSync(file)).not.toThrow()
    expect(existsSync(file)).toBe(false)
  })
})
