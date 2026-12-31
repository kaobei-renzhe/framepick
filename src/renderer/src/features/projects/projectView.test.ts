import { describe, expect, it } from 'vitest'
import type { ImportProgress, ProjectStats } from '@shared/types'
import {
  canCreateProject,
  canSubmitEdit,
  importPercent,
  importProgressText,
  nameError,
  projectChips,
  projectFlowSteps,
  projectPhotoEmptyText,
  projectStatsLine,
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
