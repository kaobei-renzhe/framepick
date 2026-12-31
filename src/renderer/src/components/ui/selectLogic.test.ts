import { describe, expect, it } from 'vitest'
import {
  findEnabledIndex,
  initialActiveIndex,
  lastEnabledIndex,
  moveActiveIndex,
  resolveSelectKey,
  type SelectOption
} from './selectLogic'

const OPTIONS: SelectOption[] = [
  { value: 'a', label: 'A' },
  { value: 'b', label: 'B', disabled: true },
  { value: 'c', label: 'C' },
  { value: 'd', label: 'D' }
]

describe('自绘 Select 键盘状态机', () => {
  it('收起态 ArrowDown / Enter / Space 打开并高亮当前选中项，不可用时落到首个可用项', () => {
    expect(
      resolveSelectKey({ open: false, key: 'ArrowDown', activeIndex: -1, options: OPTIONS, value: 'c' })
    ).toEqual({ action: 'open', activeIndex: 2 })
    expect(
      resolveSelectKey({ open: false, key: 'Enter', activeIndex: -1, options: OPTIONS, value: 'b' })
    ).toEqual({ action: 'open', activeIndex: 0 })
    expect(
      resolveSelectKey({ open: false, key: ' ', activeIndex: -1, options: OPTIONS, value: 'a' })
    ).toEqual({ action: 'open', activeIndex: 0 })
    expect(initialActiveIndex(OPTIONS, 'missing')).toBe(0)
    expect(
      resolveSelectKey({ open: false, key: 'Escape', activeIndex: -1, options: OPTIONS, value: 'a' })
    ).toEqual({ action: 'ignore' })
  })

  it('展开态方向键跳过禁用项并首尾回绕', () => {
    expect(
      resolveSelectKey({ open: true, key: 'ArrowDown', activeIndex: 0, options: OPTIONS, value: 'a' })
    ).toEqual({ action: 'move', activeIndex: 2 })
    expect(
      resolveSelectKey({ open: true, key: 'ArrowUp', activeIndex: 0, options: OPTIONS, value: 'a' })
    ).toEqual({ action: 'move', activeIndex: 3 })
    expect(findEnabledIndex(OPTIONS, 3, 1)).toBe(0)
    expect(findEnabledIndex(OPTIONS, 2, -1)).toBe(0)
    expect(moveActiveIndex(OPTIONS, 2, 'ArrowUp')).toBe(0)
  })

  it('Home / End 落到首尾可用项', () => {
    expect(
      resolveSelectKey({ open: true, key: 'Home', activeIndex: 2, options: OPTIONS, value: 'a' })
    ).toEqual({ action: 'move', activeIndex: 0 })
    expect(
      resolveSelectKey({ open: true, key: 'End', activeIndex: 0, options: OPTIONS, value: 'a' })
    ).toEqual({ action: 'move', activeIndex: 3 })
    const trailing: SelectOption[] = [
      { value: 'x', label: 'X' },
      { value: 'y', label: 'Y', disabled: true }
    ]
    expect(lastEnabledIndex(trailing)).toBe(0)
  })

  it('Enter / Space 确认当前项，禁用项不可确认，Esc / Tab 关闭', () => {
    expect(
      resolveSelectKey({ open: true, key: 'Enter', activeIndex: 2, options: OPTIONS, value: 'a' })
    ).toEqual({ action: 'confirm', activeIndex: 2 })
    expect(
      resolveSelectKey({ open: true, key: ' ', activeIndex: 2, options: OPTIONS, value: 'a' })
    ).toEqual({ action: 'confirm', activeIndex: 2 })
    expect(
      resolveSelectKey({ open: true, key: 'Enter', activeIndex: 1, options: OPTIONS, value: 'a' })
    ).toEqual({ action: 'ignore' })
    expect(
      resolveSelectKey({ open: true, key: 'Escape', activeIndex: 2, options: OPTIONS, value: 'a' })
    ).toEqual({ action: 'close' })
    expect(
      resolveSelectKey({ open: true, key: 'Tab', activeIndex: 2, options: OPTIONS, value: 'a' })
    ).toEqual({ action: 'close' })
    expect(
      resolveSelectKey({ open: true, key: 'x', activeIndex: 2, options: OPTIONS, value: 'a' })
    ).toEqual({ action: 'ignore' })
  })

  it('没有可用项时不会产生非法高亮', () => {
    const disabledOnly: SelectOption[] = [
      { value: 'a', label: 'A', disabled: true },
      { value: 'b', label: 'B', disabled: true }
    ]
    expect(initialActiveIndex(disabledOnly, 'a')).toBe(-1)
    expect(findEnabledIndex(disabledOnly, 0, 1)).toBe(-1)
    expect(
      resolveSelectKey({ open: true, key: 'ArrowDown', activeIndex: -1, options: disabledOnly, value: 'a' })
    ).toEqual({ action: 'ignore' })
  })
})
