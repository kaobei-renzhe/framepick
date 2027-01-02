import { Fragment } from 'react'
import { Check, X } from 'lucide-react'
import { ONBOARDING_STEPS, activeOnboardingStep, type OnboardingState } from './onboardingState'
import { useI18n } from '../../hooks/useI18n'

interface OnboardingStepsProps {
  state: OnboardingState
  onDismiss: () => void
}

/** 首启三步条：非模态、不抢焦点，显示位置由外层决定（欢迎页 / 图库主区域顶部） */
export default function OnboardingSteps({ state, onDismiss }: OnboardingStepsProps) {
  const active = activeOnboardingStep(state)
  const { t } = useI18n()
  return (
    <div
      data-onboarding
      className="flex shrink-0 flex-wrap items-center gap-3 border-b border-[var(--border)] bg-[var(--panel)] px-4 py-2"
    >
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1">
        {ONBOARDING_STEPS.map((step, index) => {
          const complete = state.steps[index]
          const current = index === active
          return (
            <Fragment key={step.titleKey}>
              {index > 0 && <span className="fs-2 text-[var(--faint)]">→</span>}
              <div
                className={`flex min-w-0 items-center gap-1.5 fs-2 ${
                  current ? 'rounded-lg bg-[var(--panel-2)] px-1.5 py-0.5' : ''
                }`}
              >
                <span
                  className={`grid h-4 w-4 shrink-0 place-items-center rounded-full border fs-1 tabular-nums ${
                    complete
                      ? 'border-[var(--border-strong)] bg-[var(--panel-3)] text-[var(--text)]'
                      : current
                        ? 'border-[var(--text)] text-[var(--text)]'
                        : 'border-[var(--border)] text-[var(--faint)]'
                  }`}
                >
                  {complete ? <Check size={11} strokeWidth={2.5} /> : index + 1}
                </span>
                <span
                  className={
                    current
                      ? 'font-bold text-[var(--text)]'
                      : complete
                        ? 'text-[var(--muted)]'
                        : 'text-[var(--faint)]'
                  }
                >
                  {t(step.titleKey)}
                </span>
                <span className="truncate fs-1 text-[var(--faint)]">{t(step.hintKey)}</span>
              </div>
            </Fragment>
          )
        })}
      </div>
      <button
        type="button"
        className="btn btn-sm btn-ghost shrink-0 px-1.5 motion-reduce:transition-none"
        onClick={onDismiss}
        data-onboarding-close
        title={t('onboarding.dismiss')}
        aria-label={t('onboarding.dismiss')}
      >
        <X size={14} />
      </button>
    </div>
  )
}
