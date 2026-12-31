import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'

vi.mock('electron', () => ({ BrowserWindow: class {} }))

import { pickbookSaveSpec, safePickbookName } from './ipc'

const startDir = join('C:', 'photos')

describe('pickbookSaveSpec', () => {
  it('pdf 带客户：标题「保存选片册」、默认名 选片册-客户-token.pdf、PDF filter', () => {
    const spec = pickbookSaveSpec({
      format: 'pdf',
      title: '街拍',
      client: '王女士',
      token: 'abcd1234',
      startDir
    })
    expect(spec.title).toBe('保存选片册')
    expect(spec.defaultPath).toBe(join(startDir, '选片册-王女士-abcd1234.pdf'))
    expect(spec.filters).toEqual([{ name: 'PDF 文档', extensions: ['pdf'] }])
  })

  it('pdf 客户为空或空白：默认名 选片册-token.pdf', () => {
    const spec = pickbookSaveSpec({
      format: 'pdf',
      title: '街拍',
      client: '   ',
      token: 'abcd1234',
      startDir
    })
    expect(spec.defaultPath).toBe(join(startDir, '选片册-abcd1234.pdf'))
  })

  it('html 与既有行为一致：保存浏览页 / 标题-token.html / 网页 filter', () => {
    const spec = pickbookSaveSpec({
      format: 'html',
      title: '街拍',
      client: '王女士',
      token: 'abcd1234',
      startDir
    })
    expect(spec.title).toBe('保存浏览页')
    expect(spec.defaultPath).toBe(join(startDir, '街拍-abcd1234.html'))
    expect(spec.filters).toEqual([{ name: '网页', extensions: ['html'] }])
  })

  it('标题为空回退「选片」', () => {
    const spec = pickbookSaveSpec({
      format: 'html',
      title: '',
      client: '',
      token: 'tok',
      startDir
    })
    expect(spec.defaultPath).toBe(join(startDir, '选片-tok.html'))
  })
})

describe('safePickbookName', () => {
  it('清掉非法字符、尾部点与空格，空串回退选片', () => {
    expect(safePickbookName('a<b>c:d/e\\f|g?h*i')).toBe('a-b-c-d-e-f-g-h-i')
    expect(safePickbookName('  名字...  ')).toBe('名字')
    expect(safePickbookName('   ')).toBe('选片')
    expect(safePickbookName('x'.repeat(100)).length).toBe(60)
  })
})
