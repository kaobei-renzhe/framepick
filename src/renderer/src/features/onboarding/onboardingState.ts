import type { MessageKey } from '@shared/i18n'

export const ONBOARDING_KEY = 'lunaris:onboarding:v1'

export interface OnboardingState {
  steps: [boolean, boolean, boolean]
  done: boolean
}

export const ONBOARDING_STEPS = [
  { titleKey: 'onboarding.step.build.title', hintKey: 'onboarding.step.build.hint' },
  { titleKey: 'onboarding.step.import.title', hintKey: 'onboarding.step.import.hint' },
  { titleKey: 'onboarding.step.rate.title', hintKey: 'onboarding.step.rate.hint' }
] as const satisfies ReadonlyArray<{ titleKey: MessageKey; hintKey: MessageKey }>

export function freshOnboarding(): OnboardingState {
  return { steps: [false, false, false], done: false }
}

/** 三步全完自动视为已消费；存储损坏或结构不符时退回初始状态，避免卡在坏数据上 */
export function parseOnboarding(raw: string | null | undefined): OnboardingState {
  if (!raw) return freshOnboarding()
  try {
    const data: unknown = JSON.parse(raw)
    if (!data || typeof data !== 'object') return freshOnboarding()
    const record = data as { steps?: unknown; done?: unknown }
    if (!Array.isArray(record.steps) || record.steps.length !== 3) return freshOnboarding()
    const [first, second, third] = record.steps
    if (typeof first !== 'boolean' || typeof second !== 'boolean' || typeof third !== 'boolean') {
      return freshOnboarding()
    }
    const steps: [boolean, boolean, boolean] = [first, second, third]
    return { steps, done: record.done === true || steps.every(Boolean) }
  } catch {
    return freshOnboarding()
  }
}

/** 某一步由真实行为完成；已完成的步或已消费时返回原引用，避免无意义重渲染 */
export function completeOnboardingStep(state: OnboardingState, index: 0 | 1 | 2): OnboardingState {
  if (state.done || state.steps[index]) return state
  const steps: [boolean, boolean, boolean] = [state.steps[0], state.steps[1], state.steps[2]]
  steps[index] = true
  return { steps, done: steps.every(Boolean) }
}

export function dismissOnboarding(state: OnboardingState): OnboardingState {
  return state.done ? state : { ...state, done: true }
}

/** 当前应高亮的第一步；全部完成时为 -1 */
export function activeOnboardingStep(state: OnboardingState): number {
  return state.steps.findIndex((done) => !done)
}
