import { describe, expect, it } from 'vitest'
import { translate } from '@shared/i18n'
import {
  ONBOARDING_STEPS,
  activeOnboardingStep,
  completeOnboardingStep,
  dismissOnboarding,
  freshOnboarding,
  parseOnboarding
} from './onboardingState'

describe('parseOnboarding', () => {
  it('缺失或损坏的存储退回初始状态', () => {
    expect(parseOnboarding(null)).toEqual({ steps: [false, false, false], done: false })
    expect(parseOnboarding(undefined)).toEqual(freshOnboarding())
    expect(parseOnboarding('')).toEqual(freshOnboarding())
    expect(parseOnboarding('{oops')).toEqual(freshOnboarding())
    expect(parseOnboarding('[]')).toEqual(freshOnboarding())
    expect(parseOnboarding('"cull"')).toEqual(freshOnboarding())
  })

  it('步数或元素类型不符时退回初始状态', () => {
    expect(parseOnboarding('{"steps":[true,false],"done":false}')).toEqual(freshOnboarding())
    expect(parseOnboarding('{"steps":[true,false,false,true],"done":false}')).toEqual(freshOnboarding())
    expect(parseOnboarding('{"steps":[true,0,false],"done":false}')).toEqual(freshOnboarding())
    expect(parseOnboarding('{"steps":"true,false,false","done":false}')).toEqual(freshOnboarding())
    expect(parseOnboarding('{"steps":[true,false,false]}')).toEqual({
      steps: [true, false, false],
      done: false
    })
  })

  it('读取合法进度，三步全完自动视为已消费', () => {
    expect(parseOnboarding('{"steps":[true,false,false],"done":false}')).toEqual({
      steps: [true, false, false],
      done: false
    })
    expect(parseOnboarding('{"steps":[true,true,true],"done":false}')).toEqual({
      steps: [true, true, true],
      done: true
    })
    expect(parseOnboarding('{"steps":[true,false,false],"done":true}')).toEqual({
      steps: [true, false, false],
      done: true
    })
  })
})

describe('onboarding 步骤推导与合并', () => {
  it('按 建库 → 拖入 → 打星 依次点亮，最后一步自动 done', () => {
    let state = freshOnboarding()
    expect(activeOnboardingStep(state)).toBe(0)
    state = completeOnboardingStep(state, 0)
    expect(state).toEqual({ steps: [true, false, false], done: false })
    expect(activeOnboardingStep(state)).toBe(1)
    state = completeOnboardingStep(state, 1)
    expect(state).toEqual({ steps: [true, true, false], done: false })
    expect(activeOnboardingStep(state)).toBe(2)
    state = completeOnboardingStep(state, 2)
    expect(state).toEqual({ steps: [true, true, true], done: true })
    expect(activeOnboardingStep(state)).toBe(-1)
  })

  it('重复完成同一步返回原引用，不重复触发状态变化', () => {
    const once = completeOnboardingStep(freshOnboarding(), 1)
    expect(completeOnboardingStep(once, 1)).toBe(once)
  })

  it('已消费的进度不再被后续信号改动', () => {
    const dismissed = dismissOnboarding({ steps: [true, false, false], done: false })
    expect(dismissed).toEqual({ steps: [true, false, false], done: true })
    expect(completeOnboardingStep(dismissed, 1)).toBe(dismissed)
    expect(dismissOnboarding(dismissed)).toBe(dismissed)
  })

  it('乱序完成也能在三步齐后收敛为 done', () => {
    let state = freshOnboarding()
    state = completeOnboardingStep(state, 2)
    state = completeOnboardingStep(state, 0)
    expect(state.done).toBe(false)
    state = completeOnboardingStep(state, 1)
    expect(state.done).toBe(true)
    expect(state.steps).toEqual([true, true, true])
  })
})

describe('ONBOARDING_STEPS keys', () => {
  it('maps every step to non-empty and distinct zh/en messages in order', () => {
    expect(ONBOARDING_STEPS.map((step) => step.titleKey)).toEqual([
      'onboarding.step.build.title',
      'onboarding.step.import.title',
      'onboarding.step.rate.title'
    ])
    expect(ONBOARDING_STEPS.map((step) => step.hintKey)).toEqual([
      'onboarding.step.build.hint',
      'onboarding.step.import.hint',
      'onboarding.step.rate.hint'
    ])
    for (const step of ONBOARDING_STEPS) {
      for (const key of [step.titleKey, step.hintKey]) {
        const zh = translate('zh-CN', key)
        const en = translate('en-US', key)
        expect(zh.trim().length).toBeGreaterThan(0)
        expect(en.trim().length).toBeGreaterThan(0)
        expect(zh).not.toBe(en)
      }
    }
  })
})
