import { describe, expect, it } from 'vitest'
import type {
  BackfillReport,
  ImportProgress,
  PairCandidate,
  ProjectPhoto,
  ProjectStats
} from '@shared/types'
import {
  backfillSummaryLines,
  canBackfill,
  canCreateProject,
  canSubmitEdit,
  candidateClueText,
  confidenceText,
  existingRetouchedBadge,
  importPercent,
  importProgressText,
  multiBadgeText,
  nameError,
  pairProgressText,
  projectChips,
  projectFlowSteps,
  projectPhotoEmptyText,
  projectStatsLine,
  sourceBadgeText,
  ungroupedHintText
} from './projectView'

const stats: ProjectStats = {
  originals: 5,
  retouched: 4,
  retouchedOriginals: 3,
  selected: 2,
  delivered: 1,
  pendingPairing: 1
}

describe('projectView 纯函数', () => {
  it('进度四步按 入围 / 已修 / 已选 / 已交付 输出统计值', () => {
    expect(projectFlowSteps(stats)).toEqual([
      { key: 'originals', label: '入围', value: 5 },
      { key: 'retouchedOriginals', label: '已修', value: 3 },
      { key: 'selected', label: '已选', value: 2 },
      { key: 'delivered', label: '已交付', value: 1 }
    ])
  })

  it('四个 chips 顺序与文案固定', () => {
    expect(projectChips()).toEqual([
      { id: 'original', label: '原片' },
      { id: 'retouched', label: '成片' },
      { id: 'pending', label: '待修' },
      { id: 'delivered', label: '已交付' }
    ])
  })

  it('列表统计行按口径拼出文本', () => {
    expect(projectStatsLine(stats)).toBe('入围 5 · 已修 3 · 已选 2 · 已交付 1')
  })

  it('各 chip 空态文案不同', () => {
    expect(projectPhotoEmptyText('original')).toBe('项目里还没有原片')
    expect(projectPhotoEmptyText('retouched')).toBe('还没有成片')
    expect(projectPhotoEmptyText('pending')).toBe('没有待修的原片')
    expect(projectPhotoEmptyText('delivered')).toBe('还没标记交付')
  })

  it('未分组提示随数量切换', () => {
    expect(ungroupedHintText(12)).toBe('没有归入项目的照片')
    expect(ungroupedHintText(0)).toBe('照片都已归入项目')
  })

  it('名称校验：空、超 120 与正常', () => {
    expect(nameError('   ')).toBe('请填写项目名')
    expect(nameError('x'.repeat(121))).toBe('项目名不能超过 120 字')
    expect(nameError(' 冬日街拍 ')).toBeNull()
  })

  it('新建提交可用性：库选需有照片，文件夹需有目录', () => {
    expect(canCreateProject('', 'library', 3, null)).toBe(false)
    expect(canCreateProject('项目', 'library', 0, null)).toBe(false)
    expect(canCreateProject('项目', 'library', 2, null)).toBe(true)
    expect(canCreateProject('项目', 'folder', 0, null)).toBe(false)
    expect(canCreateProject('项目', 'folder', 0, '  ')).toBe(false)
    expect(canCreateProject('项目', 'folder', 0, 'C:\\shoot')).toBe(true)
  })

  it('编辑提交可用性：备注长度上限 500', () => {
    expect(canSubmitEdit('新名', '正常备注')).toBe(true)
    expect(canSubmitEdit('  ', '正常备注')).toBe(false)
    expect(canSubmitEdit('新名', 'x'.repeat(501))).toBe(false)
  })

  it('导入进度文案与百分比', () => {
    const scanning: ImportProgress = {
      phase: 'scanning',
      total: 0,
      done: 0,
      remaining: 0,
      added: 0,
      skipped: 0,
      failed: 0,
      current: '',
      paused: false
    }
    const importing: ImportProgress = { ...scanning, phase: 'importing', total: 4, done: 1, current: 'a.jpg' }
    expect(importProgressText(null)).toBe('正在扫描文件夹…')
    expect(importProgressText(scanning)).toBe('正在扫描文件夹…')
    expect(importProgressText(importing)).toBe('正在导入 1 / 4 · a.jpg')
    expect(importPercent(null)).toBe(0)
    expect(importPercent(scanning)).toBe(0)
    expect(importPercent(importing)).toBe(25)
  })
})

describe('回填摘要 / 来源徽标 / 配对线索', () => {
  const report: BackfillReport = {
    claimed: 9,
    imported: 5,
    skippedOriginal: 1,
    skippedExisting: 2,
    linked: { explicit: 1, basename: 4, exif: 2 },
    pending: 3,
    ambiguous: 1,
    unmatched: 2,
    multiPerOriginal: 1,
    originalsWithoutRetouched: 4
  }

  it('backfillSummaryLines 输出四行摘要与跳过行', () => {
    const lines = backfillSummaryLines(report)
    expect(lines.map((line) => line.text)).toEqual([
      '认领 9 张成片：显式 1 · 基名 4 · EXIF 2',
      '待配对 3 张（歧义 1 · 无候选 2）',
      '原片还缺成片 4 张',
      '同一原片多张成片 1 处',
      '已认领过（跳过 2 张）',
      '已是原片（跳过 1 张）'
    ])
    expect(lines[0].key).toBe('claim')
    expect(lines[4].key).toBe('skippedExisting')
    const clean = backfillSummaryLines({
      ...report,
      skippedExisting: 0,
      skippedOriginal: 0
    })
    expect(clean).toHaveLength(4)
  })

  it('sourceBadgeText 区分五种来源与待配对，原片返回 null', () => {
    const photo = (overrides: Partial<ProjectPhoto>): Pick<ProjectPhoto, 'role' | 'linkMethod' | 'derivedFrom'> => ({
      role: 'retouched',
      linkMethod: null,
      derivedFrom: null,
      ...overrides
    })
    expect(sourceBadgeText(photo({ role: 'original' }))).toBeNull()
    expect(sourceBadgeText(photo({ linkMethod: 'explicit', derivedFrom: 1 }))).toBe('显式')
    expect(sourceBadgeText(photo({ linkMethod: 'basename', derivedFrom: 1 }))).toBe('基名')
    expect(sourceBadgeText(photo({ linkMethod: 'exif', derivedFrom: 1 }))).toBe('EXIF')
    expect(sourceBadgeText(photo({ linkMethod: 'manual', derivedFrom: 1 }))).toBe('人工')
    expect(sourceBadgeText(photo({ linkMethod: null, derivedFrom: null }))).toBe('待配对')
  })

  it('candidateClueText 覆盖同名 / EXIF / 多候选 / 无线索', () => {
    const candidate = (itemId: number, name: string, reason: PairCandidate['reason']): PairCandidate => ({
      itemId,
      name,
      reason,
      alreadyRetouched: 0
    })
    expect(candidateClueText([])).toBe('没有匹配线索')
    expect(candidateClueText([candidate(1, 'DSC001.jpg', 'basename')])).toBe(
      '与原片 DSC001.jpg 同名'
    )
    expect(candidateClueText([candidate(1, 'DSC001.jpg', 'exif')])).toBe('EXIF 与 1 张原片一致')
    expect(
      candidateClueText([
        candidate(1, 'A.jpg', 'basename'),
        candidate(2, 'B.jpg', 'basename')
      ])
    ).toBe('与原片同名（2 张候选）')
    expect(
      candidateClueText([
        candidate(1, 'A.jpg', 'exif'),
        candidate(2, 'B.jpg', 'exif')
      ])
    ).toBe('EXIF 与 2 张原片一致')
  })

  it('一对多角标 / 候选角标 / 进度 / 置信度 / 回填启用条件', () => {
    expect(multiBadgeText(1)).toBeNull()
    expect(multiBadgeText(2)).toBe('成片 ×2')
    expect(existingRetouchedBadge(0)).toBeNull()
    expect(existingRetouchedBadge(2)).toBe('已有 2 张成片')
    expect(pairProgressText(2, 5)).toBe('待配对 2 / 5')
    expect(confidenceText(null)).toBe('')
    expect(confidenceText(0.85)).toBe('85%')
    expect(confidenceText(1)).toBe('100%')
    expect(canBackfill(0)).toBe(false)
    expect(canBackfill(3)).toBe(true)
  })
})

describe('projectView English', () => {
  it('returns English labels and text when locale is en-US', () => {
    const photo = (overrides: Partial<ProjectPhoto>): Pick<ProjectPhoto, 'role' | 'linkMethod' | 'derivedFrom'> => ({ role: 'retouched', linkMethod: null, derivedFrom: null, ...overrides })
    const candidate: PairCandidate = { itemId: 1, name: 'DSC001.jpg', reason: 'basename', alreadyRetouched: 0 }
    const importing: ImportProgress = { phase: 'importing', total: 4, done: 1, remaining: 0, added: 0, skipped: 0, failed: 0, current: 'a.jpg', paused: false }
    expect(projectFlowSteps(stats, 'en-US').map((step) => step.label)).toEqual(['Originals', 'Retouched', 'Selected', 'Delivered'])
    expect(projectChips('en-US').map((item) => item.label)).toEqual(['Originals', 'Retouched', 'To retouch', 'Delivered'])
    expect(projectStatsLine(stats, 'en-US')).toBe('Originals 5 · Retouched 3 · Selected 2 · Delivered 1')
    expect(projectPhotoEmptyText('pending', 'en-US')).toBe('No originals waiting for retouching')
    expect(ungroupedHintText(0, 'en-US')).toBe('All photos are in projects')
    expect(nameError('', 'en-US')).toBe('Enter a project name')
    expect(importProgressText(importing, 'en-US')).toBe('Importing 1 / 4 · a.jpg')
    expect(sourceBadgeText(photo({ linkMethod: 'explicit', derivedFrom: 1 }), 'en-US')).toBe('Explicit')
    expect(candidateClueText([candidate], 'en-US')).toBe('Same name as original DSC001.jpg')
  })
})
