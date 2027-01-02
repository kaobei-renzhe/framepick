import { FileText } from 'lucide-react'
import type { AgentAuditEntry } from '@shared/types'
import { Button } from '../ui'
import { useI18n } from '../../hooks/useI18n'
import { explainAgentError } from './agentConnection'
import { Note, Section } from './shared'

function formatAuditTime(ts: number): string {
  const date = new Date(ts)
  const pad = (value: number): string => String(value).padStart(2, '0')
  return `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

interface AgentAuditSectionProps {
  entries: AgentAuditEntry[] | null
  busy: boolean
  msg: string | null
  error: boolean
  onExport: () => void
}

/** 最近调用：字段与原实现一致；错误码翻成 human 文案，原始错误放 tooltip */
export function AgentAuditSection({ entries, busy, msg, error, onExport }: AgentAuditSectionProps) {
  const { t, locale } = useI18n()
  return (
    <Section title={t('settings.agent.recentSection')}>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          className="px-2"
          icon={<FileText size={14} />}
          disabled={busy}
          onClick={onExport}
        >
          {t('settings.agent.auditExport')}
        </Button>
        {msg && (
          <div
            className="break-all fs-2 leading-[1.55] select-text"
            style={{ color: error ? 'var(--danger-text)' : 'var(--accent-text)' }}
          >
            {msg}
          </div>
        )}
      </div>
      <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--panel-2)]">
        {entries === null ? (
          <div className="px-3 py-2.5">
            <Note>{t('settings.agent.loading')}</Note>
          </div>
        ) : entries.length === 0 ? (
          <div className="px-3 py-2.5">
            <Note>{t('settings.agent.emptyAudit')}</Note>
          </div>
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {entries.map((entry, index) => {
              const human = entry.error ? explainAgentError(entry.error, locale) : null
              const tip = entry.error
                ? `${entry.args} · ${human ?? t('settings.agent.callFailed')}（${entry.error}）`
                : entry.args
              return (
                <li
                  key={`${entry.ts}-${index}`}
                  className="flex items-center gap-2 px-3 py-2"
                  title={tip}
                >
                  <span className="w-[104px] shrink-0 tabular-nums fs-1 text-[var(--faint)]">
                    {formatAuditTime(entry.ts)}
                  </span>
                  <span className="min-w-0 flex-1 truncate fs-2 text-[var(--text)]">
                    {entry.tool}
                  </span>
                  <span
                    className={`shrink-0 fs-1 ${
                      entry.ok ? 'text-[var(--accent-text)]' : 'text-[var(--danger-text)]'
                    }`}
                  >
                    {entry.ok ? t('settings.agent.auditOk') : t('settings.agent.auditFail')}
                  </span>
                  <span className="w-[64px] shrink-0 text-right tabular-nums fs-1 text-[var(--faint)]">
                    {entry.durationMs} ms
                  </span>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </Section>
  )
}
