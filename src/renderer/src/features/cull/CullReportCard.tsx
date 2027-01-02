import { Loader2, X } from 'lucide-react'
import { useI18n } from '../../hooks/useI18n'
import type { CullController } from './useCull'
import { progressLabel, reportHeadline, reportItems } from './cullView'

interface CullReportCardProps {
  cull: CullController
  onEnterCull: () => void
}

/** 库模式主区域顶部的非模态报告卡：分析进度 / 四类计数 / 进入挑片台 / 重新分析 / 关闭 */
export default function CullReportCard({ cull, onEnterCull }: CullReportCardProps) {
  const { t, locale } = useI18n()
  const report = cull.report
  if (!cull.showCard) return null
  if (!cull.analyzing && !report) return null

  return (
    <div
      data-cull-report
      className="flex shrink-0 flex-wrap items-center gap-2 border-b border-[var(--border)] bg-[var(--panel)] px-4 py-2 fs-2"
    >
      {cull.analyzing ? (
        <>
          <Loader2 size={14} className="animate-spin text-[var(--faint)]" />
          <span className="text-[var(--text)]">{progressLabel(cull.progress, locale)}</span>
          <button className="btn btn-sm ml-auto px-2" onClick={cull.cancel}>
            {t('flow.cull.cancel')}
          </button>
        </>
      ) : (
        <>
          <span className="text-[var(--text)]">{reportHeadline(report?.total ?? 0, locale)}</span>
          <span className="text-[var(--muted)]">
            {report ? reportItems(report, cull.experimental, locale).join(' · ') : ''}
          </span>
          <div className="ml-auto flex flex-wrap items-center gap-1.5">
            <label
              className="flex items-center gap-1 fs-1 text-[var(--faint)]"
              title={t('flow.cull.reportCard.experimentalTitle')}
            >
              <input
                type="checkbox"
                checked={cull.experimental}
                onChange={(event) => cull.setExperimental(event.target.checked)}
              />
              {t('flow.cull.reportCard.experimental')}
            </label>
            <button className="btn btn-sm btn-primary px-2" onClick={onEnterCull}>
              {t('flow.cull.reportCard.enter')}
            </button>
            <button className="btn btn-sm px-2" onClick={() => void cull.analyze(true)}>
              {t('flow.cull.reanalyze')}
            </button>
            <button
              className="btn btn-sm btn-ghost px-1.5"
              onClick={cull.dismissCard}
              title={t('flow.cull.reportCard.closeTitle')}
              aria-label={t('flow.cull.reportCard.closeTitle')}
            >
              <X size={14} />
            </button>
          </div>
        </>
      )}
    </div>
  )
}
