import { describe, expect, it } from 'vitest'
import type { DeliveryManifest, ProjectStats } from '../../shared/types'
import {
  MODE_LABEL,
  buildManifest,
  bundleDirName,
  formatDate,
  formatDateTime,
  formatSize,
  manifestText,
  safeName,
  verifyBundleManifest
} from './manifest'

const stats: ProjectStats = {
  originals: 6,
  retouched: 3,
  retouchedOriginals: 2,
  selected: 2,
  delivered: 0,
  pendingPairing: 0
}

describe('safeName / 日期 / 大小', () => {
  it('safeName 替换非法字符、去尾点空格、截断 60、空回退项目', () => {
    expect(safeName('a<b>c:d/e\\f|g?h*i')).toBe('a_b_c_d_e_f_g_h_i')
    expect(safeName('  街拍...  ')).toBe('街拍')
    expect(safeName('x'.repeat(80)).length).toBe(60)
    expect(safeName('   ')).toBe('项目')
    expect(safeName('<>')).toBe('__')
  })

  it('formatDateTime 与 formatDate 使用本地时间并补零', () => {
    const ts = new Date(2027, 0, 1, 20, 30).getTime()
    expect(formatDateTime(ts)).toBe('2027-01-01 20:30')
    expect(formatDate(ts)).toBe('20270101')
    const ts2 = new Date(2027, 10, 9, 8, 5).getTime()
    expect(formatDateTime(ts2)).toBe('2027-11-09 08:05')
    expect(formatDate(ts2)).toBe('20271109')
  })

  it('formatSize：KB / MB 与最小 1 KB', () => {
    expect(formatSize(0)).toBe('1 KB')
    expect(formatSize(100)).toBe('1 KB')
    expect(formatSize(2048)).toBe('2 KB')
    expect(formatSize(1048576)).toBe('1.0 MB')
    expect(formatSize(1572864)).toBe('1.5 MB')
    expect(MODE_LABEL).toEqual({ jpeg: 'JPEG', png: 'PNG', webp: 'WebP', copy: '原件复制' })
  })

  it('bundleDirName：拾帧交付_项目名_YYYYMMDD（非法字符清理）', () => {
    const ts = new Date(2027, 0, 1, 20, 30).getTime()
    expect(bundleDirName('冬日/街拍.', ts)).toBe('拾帧交付_冬日_街拍_20270101')
    expect(bundleDirName('   ', ts)).toBe('拾帧交付_项目_20270101')
  })
})

describe('manifestText / buildManifest', () => {
  const manifest: DeliveryManifest = {
    version: 1,
    app: 'framepick',
    project: { id: 7, name: '冬日街拍', client: '林小满' },
    exportedAt: new Date(2027, 0, 1, 20, 30).getTime(),
    scope: 'selected',
    scopeTotal: 2,
    mode: 'jpeg',
    files: [
      { file: 'A.jpg', original: 'A原片.jpg', bytes: 2048, width: 1200, height: 800 },
      { file: 'B-2.jpg', original: null, bytes: 512, width: null, height: null }
    ],
    failed: [{ id: 9, name: 'C.jpg', message: '原文件不在了' }],
    totalBytes: 2560,
    stats
  }

  it('manifestText 逐行符合模板（含原片 / 未配对 — / 原件 / 未导出段 / 项目概览）', () => {
    const text = manifestText(manifest)
    expect(text).toBe(
      [
        '拾帧 · 交付清单',
        '项目：冬日街拍',
        '客户：林小满',
        '交付时间：2027-01-01 20:30',
        '交付范围：客户要的成片（2 张）',
        '导出设置：JPEG',
        '',
        '成片（2 张 · 3 KB）',
        '001  A.jpg  原片：A原片.jpg  2 KB  1200×800',
        '002  B-2.jpg  原片：—  1 KB  原件',
        '',
        '未导出（1 张）',
        '- C.jpg：原文件不在了',
        '',
        '项目概览：入围 6 · 已修 2 · 已选 2 · 成片 3 · 待配对 0',
        ''
      ].join('\n')
    )
  })

  it('无失败时省略未导出段；客户为空显示 —；all 范围标签', () => {
    const text = manifestText({
      ...manifest,
      project: { ...manifest.project, client: '' },
      scope: 'all',
      scopeTotal: 3,
      failed: []
    })
    expect(text).toContain('客户：—')
    expect(text).toContain('交付范围：全部成片（3 张）')
    expect(text).not.toContain('未导出')
    expect(text.endsWith('待配对 0\n')).toBe(true)
  })

  it('buildManifest 组装字段并把 originalNames 映射到 files', () => {
    const result = {
      files: [
        { id: 11, name: 'R1.jpg', file: 'A.jpg', bytes: 2048, width: 1200, height: 800 },
        { id: 12, name: 'R2.jpg', file: 'B.jpg', bytes: 512, width: null, height: null }
      ],
      failed: [] as Array<{ id: number; name: string; message: string }>,
      bytes: 2560
    }
    const built = buildManifest({
      project: { id: 7, name: '冬日街拍', client: '林小满', stats },
      result,
      scope: 'selected',
      scopeTotal: 2,
      mode: 'jpeg',
      exportedAt: 123456,
      originalNames: new Map<number, string | null>([
        [11, 'A原片.jpg'],
        [12, null]
      ])
    })
    expect(built).toEqual({
      version: 1,
      app: 'framepick',
      project: { id: 7, name: '冬日街拍', client: '林小满' },
      exportedAt: 123456,
      scope: 'selected',
      scopeTotal: 2,
      mode: 'jpeg',
      files: [
        { file: 'A.jpg', original: 'A原片.jpg', bytes: 2048, width: 1200, height: 800 },
        { file: 'B.jpg', original: null, bytes: 512, width: null, height: null }
      ],
      failed: [],
      totalBytes: 2560,
      stats
    })
  })
})

describe('verifyBundleManifest（写后回读纯函数）', () => {
  const validJson = JSON.stringify({ files: [{ file: 'A.jpg' }, { file: 'B.jpg' }] })
  const validTxt = '拾帧 · 交付清单\n项目：冬日街拍\n'

  it('正常：txt 非空、JSON 合法且 files 张数一致 → ok', () => {
    expect(verifyBundleManifest(validJson, validTxt, 2)).toEqual({ ok: true, reason: null })
  })

  it('交付清单.txt 为空或全空白 → 交付清单.txt 为空', () => {
    expect(verifyBundleManifest(validJson, '', 2)).toEqual({
      ok: false,
      reason: '交付清单.txt 为空'
    })
    expect(verifyBundleManifest(validJson, '   \n\t ', 2)).toEqual({
      ok: false,
      reason: '交付清单.txt 为空'
    })
  })

  it('JSON 解析失败 / 非对象 → 交付清单.json 无法解析', () => {
    expect(verifyBundleManifest('{bad', validTxt, 2)).toEqual({
      ok: false,
      reason: '交付清单.json 无法解析'
    })
  })

  it('缺少 files 或 files 非数组 → 交付清单.json 缺少文件列表', () => {
    expect(verifyBundleManifest('{}', validTxt, 0)).toEqual({
      ok: false,
      reason: '交付清单.json 缺少文件列表'
    })
    expect(verifyBundleManifest('{"files":"x"}', validTxt, 0)).toEqual({
      ok: false,
      reason: '交付清单.json 缺少文件列表'
    })
    expect(verifyBundleManifest('null', validTxt, 0)).toEqual({
      ok: false,
      reason: '交付清单.json 缺少文件列表'
    })
  })

  it('files.length 与导出张数不一致 → 交付清单.json 张数不一致', () => {
    expect(verifyBundleManifest(validJson, validTxt, 1)).toEqual({
      ok: false,
      reason: '交付清单.json 张数不一致'
    })
    expect(verifyBundleManifest(validJson, validTxt, 3)).toEqual({
      ok: false,
      reason: '交付清单.json 张数不一致'
    })
  })
})
