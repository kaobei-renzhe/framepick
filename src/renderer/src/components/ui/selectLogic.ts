export interface SelectOption {
  value: string
  label: string
  disabled?: boolean
}

export type SelectKeyResult =
  | { action: 'open'; activeIndex: number }
  | { action: 'move'; activeIndex: number }
  | { action: 'confirm'; activeIndex: number }
  | { action: 'close' }
  | { action: 'ignore' }

export interface SelectKeyInput {
  open: boolean
  key: string
  activeIndex: number
  options: SelectOption[]
  value: string
}

/** 从 from 出发按 step 找下一个可用项；首尾回绕，没有可用项返回 -1 */
export function findEnabledIndex(options: SelectOption[], from: number, step: 1 | -1): number {
  const count = options.length
  if (count === 0) return -1
  let index = from
  for (let tried = 0; tried < count; tried++) {
    index = (index + step + count) % count
    if (!options[index].disabled) return index
  }
  return -1
}

export function firstEnabledIndex(options: SelectOption[]): number {
  return options.findIndex((option) => !option.disabled)
}

export function lastEnabledIndex(options: SelectOption[]): number {
  for (let index = options.length - 1; index >= 0; index--) {
    if (!options[index].disabled) return index
  }
  return -1
}

/** 打开时高亮：当前选中项（可用时），否则第一个可用项 */
export function initialActiveIndex(options: SelectOption[], value: string): number {
  const selected = options.findIndex((option) => option.value === value)
  if (selected >= 0 && !options[selected].disabled) return selected
  return firstEnabledIndex(options)
}

export function moveActiveIndex(
  options: SelectOption[],
  current: number,
  key: 'ArrowDown' | 'ArrowUp' | 'Home' | 'End'
): number {
  if (key === 'Home') return firstEnabledIndex(options)
  if (key === 'End') return lastEnabledIndex(options)
  const step: 1 | -1 = key === 'ArrowDown' ? 1 : -1
  if (current < 0) return step === 1 ? firstEnabledIndex(options) : lastEnabledIndex(options)
  return findEnabledIndex(options, current, step)
}

/** 下拉键盘状态机：开 / 关两态的按键语义集中在一处，组件只负责执行动作 */
export function resolveSelectKey({
  open,
  key,
  activeIndex,
  options,
  value
}: SelectKeyInput): SelectKeyResult {
  if (!open) {
    if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'Enter' || key === ' ') {
      return { action: 'open', activeIndex: initialActiveIndex(options, value) }
    }
    return { action: 'ignore' }
  }
  if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'Home' || key === 'End') {
    const next = moveActiveIndex(options, activeIndex, key)
    return next < 0 ? { action: 'ignore' } : { action: 'move', activeIndex: next }
  }
  if (key === 'Enter' || key === ' ') {
    const target = options[activeIndex]
    return target && !target.disabled
      ? { action: 'confirm', activeIndex }
      : { action: 'ignore' }
  }
  if (key === 'Escape' || key === 'Tab') return { action: 'close' }
  return { action: 'ignore' }
}
