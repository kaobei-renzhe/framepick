import { useCallback, useEffect, useState } from 'react'
import {
  ONBOARDING_KEY,
  completeOnboardingStep,
  dismissOnboarding,
  parseOnboarding,
  type OnboardingState
} from './onboardingState'

export { parseOnboarding } from './onboardingState'
export type { OnboardingState } from './onboardingState'

export interface OnboardingSignals {
  libraryReady: boolean
  importAdded: boolean
}

function readOnboarding(): OnboardingState {
  try {
    return parseOnboarding(localStorage.getItem(ONBOARDING_KEY))
  } catch {
    return parseOnboarding(null)
  }
}

export interface OnboardingController {
  state: OnboardingState
  /** 第三颗星：由用户设 ≥1 星的既有更新路径调用 */
  markRated: () => void
  dismiss: () => void
}

/**
 * 首启三步：只由真实行为推进并持久化，不做任何自动消失计时。
 * 用户点 × 或三步全完后写 done=true，之后永不再现。
 */
export function useOnboarding({ libraryReady, importAdded }: OnboardingSignals): OnboardingController {
  const [state, setState] = useState<OnboardingState>(readOnboarding)

  useEffect(() => {
    try {
      localStorage.setItem(ONBOARDING_KEY, JSON.stringify(state))
    } catch {
      // 存储不可用时引导只在本次会话内生效
    }
  }, [state])

  useEffect(() => {
    if (!libraryReady) return
    setState((prev) => completeOnboardingStep(prev, 0))
  }, [libraryReady])

  useEffect(() => {
    if (!importAdded) return
    setState((prev) => completeOnboardingStep(prev, 1))
  }, [importAdded])

  const markRated = useCallback((): void => {
    setState((prev) => completeOnboardingStep(prev, 2))
  }, [])

  const dismiss = useCallback((): void => {
    setState((prev) => dismissOnboarding(prev))
  }, [])

  return { state, markRated, dismiss }
}
