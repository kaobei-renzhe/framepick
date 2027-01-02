import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import type { MessageKey } from '@shared/i18n'
import { Button, Modal, SwitchRow } from '../ui'
import { useI18n } from '../../hooks/useI18n'
import type { useAgentAccess } from './useAgentAccess'
import { agentErrorKey, deriveAgentConnection } from './agentConnection'
import { AgentAuditSection } from './AgentAuditSection'
import { Card, Collapsible, Note, PanelIntro, Section } from './shared'
import { AGENT_ERROR_CODES } from './copy'

const CLIENTS: ReadonlyArray<{ nameKey: MessageKey; textKey: MessageKey }> = [
  { nameKey: 'settings.agent.client.trae.name', textKey: 'settings.agent.client.trae.text' },
  {
    nameKey: 'settings.agent.client.workbuddy.name',
    textKey: 'settings.agent.client.workbuddy.text'
  },
  { nameKey: 'settings.agent.client.codex.name', textKey: 'settings.agent.client.codex.text' },
  { nameKey: 'settings.agent.client.other.name', textKey: 'settings.agent.client.other.text' }
]

const WRITE_ITEMS: readonly MessageKey[] = [
  'settings.agent.writeItem.tags',
  'settings.agent.writeItem.rating',
  'settings.agent.writeItem.flag',
  'settings.agent.writeItem.folder',
  'settings.agent.writeItem.note',
  'settings.agent.writeItem.smartFolder'
]

interface AgentPanelProps {
  library: string | null
  state: ReturnType<typeof useAgentAccess>
}

/** AI 助手接入页：主区（标题 / 对照说明 / 状态行 / 两个开关 / 客户端入口）→ 高级设置 → 最近调用 */
export function AgentPanel({ library, state }: AgentPanelProps) {
  const {
    agentAccess,
    agentSnippet,
    agentAudit,
    agentBusy,
    agentMsg,
    agentError,
    agentCopied,
    changeAgentAccess,
    copyAgentSnippet,
    agentAuditBusy,
    agentAuditMsg,
    agentAuditError,
    exportAgentAudit
  } = state
  const [writeConfirmOpen, setWriteConfirmOpen] = useState(false)
  const { t, locale } = useI18n()

  const connection = deriveAgentConnection(
    agentAccess?.enabled ?? false,
    library,
    agentAudit,
    locale
  )

  const confirmWrite = (): void => {
    if (agentBusy) return
    setWriteConfirmOpen(false)
    void changeAgentAccess({ allowWrite: true })
  }

  return (
    <>
      <PanelIntro>{t('settings.agent.purpose')}</PanelIntro>

      <div className="space-y-2">
        <h2 className="fs-4 font-bold">{t('settings.agent.pageTitle')}</h2>
        <Note>{t('settings.agent.intro')}</Note>
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--panel-2)] px-3 py-2"
        >
          <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--muted)]" />
          <span className="fs-2 text-[var(--text)]">
            {agentAccess ? connection.text : t('settings.agent.readingStatus')}
          </span>
        </div>
      </div>

      <Card className="space-y-2">
        {!agentAccess ? (
          <Note>{t('settings.agent.loading')}</Note>
        ) : (
          <>
            <SwitchRow
              label={t('settings.agent.enableLabel')}
              description={t('settings.agent.enableDesc')}
              checked={agentAccess.enabled}
              disabled={agentBusy}
              onChange={(next) => void changeAgentAccess({ enabled: next })}
              toggleTitle={
                agentAccess.enabled
                  ? t('settings.agent.toggleEnableOff')
                  : t('settings.agent.toggleEnableOn')
              }
            />
            <div className="border-t border-[var(--border)] pt-2">
              <SwitchRow
                label={t('settings.agent.writeLabel')}
                description={t('settings.agent.writeDesc')}
                checked={agentAccess.allowWrite}
                disabled={agentBusy || !agentAccess.enabled}
                onChange={(next) => {
                  if (next) {
                    setWriteConfirmOpen(true)
                    return
                  }
                  void changeAgentAccess({ allowWrite: false })
                }}
                toggleTitle={
                  agentAccess.allowWrite
                    ? t('settings.agent.toggleWriteToReadonly')
                    : t('settings.agent.toggleWriteOn')
                }
                footer={
                  agentAccess.enabled && !agentAccess.allowWrite ? (
                    <Note className="mt-1">{t('settings.agent.writeOffNotice')}</Note>
                  ) : undefined
                }
              />
            </div>
          </>
        )}
      </Card>

      <Note>{t('settings.agent.boundary')}</Note>

      {agentMsg && (
        <Note tone={agentError ? 'danger' : 'accent'}>{agentMsg}</Note>
      )}

      <Section title={t('settings.agent.clientsSection')}>
        <Card className="space-y-2">
          {CLIENTS.map((client) => (
            <div key={client.nameKey}>
              <div className="fs-2 text-[var(--text)]">{t(client.nameKey)}</div>
              <Note className="mt-0.5">{t(client.textKey)}</Note>
            </div>
          ))}
        </Card>
      </Section>

      <Collapsible>
        <div className="space-y-2">
          <div className="fs-2 text-[var(--text)]">{t('settings.agent.snippetTitle')}</div>
          <Note>{t('settings.agent.snippetNote')}</Note>
          <pre className="max-h-[140px] overflow-auto whitespace-pre-wrap break-all rounded-xl border border-[var(--border)] bg-[var(--panel)] p-2 fs-1 leading-4 text-[var(--muted)] select-text">
            {agentSnippet || t('settings.agent.snippetGenerating')}
          </pre>
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              size="sm"
              className="px-2"
              disabled={!agentSnippet}
              onClick={() => void copyAgentSnippet()}
              icon={agentCopied ? <Check size={14} /> : <Copy size={14} />}
            >
              {agentCopied ? t('settings.agent.copied') : t('settings.agent.copySnippet')}
            </Button>
            <Note>{t('settings.agent.loopbackNote')}</Note>
          </div>
        </div>
        <div className="space-y-1">
          <Note>
            <span className="text-[var(--text)]">{t('settings.agent.oldKeyPrefix')}</span>
            {t('settings.agent.oldKeyNote')}
          </Note>
          <Note>
            <span className="text-[var(--text)]">{t('settings.agent.localPrefix')}</span>
            {t('settings.agent.localNote')}
          </Note>
          <Note>
            <span className="text-[var(--text)]">{t('settings.agent.portTokenPrefix')}</span>
            {t('settings.agent.portTokenNote')}
          </Note>
          <Note>
            <span className="text-[var(--text)]">{t('settings.agent.switchMachinePrefix')}</span>
            {t('settings.agent.switchMachineNote')}
          </Note>
        </div>
        <div className="space-y-1">
          <Note>{t('settings.agent.errorCodesNote')}</Note>
          <div className="flex flex-wrap gap-1.5">
            {AGENT_ERROR_CODES.map((code) => (
              <span
                key={code}
                title={t(agentErrorKey(code))}
                className="rounded-lg border border-[var(--border)] bg-[var(--panel)] px-1.5 py-[1px] fs-1 text-[var(--faint)]"
              >
                {code}
              </span>
            ))}
          </div>
        </div>
      </Collapsible>

      <AgentAuditSection
        entries={agentAudit}
        busy={agentAuditBusy}
        msg={agentAuditMsg}
        error={agentAuditError}
        onExport={() => void exportAgentAudit()}
      />

      <Modal
        open={writeConfirmOpen}
        title={t('settings.agent.writeConfirmTitle')}
        onClose={() => setWriteConfirmOpen(false)}
      >
        <div className="space-y-3">
          <div className="fs-2 leading-[1.55] text-[var(--muted)]">
            {t('settings.agent.writeConfirmBody')}
          </div>
          <ul className="grid grid-cols-2 gap-1.5 fs-2 text-[var(--text)]">
            {WRITE_ITEMS.map((key) => (
              <li key={key} className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--muted)]" />
                {t(key)}
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-end gap-1.5 pt-1">
            <Button
              size="sm"
              variant="ghost"
              className="px-2.5"
              onClick={() => setWriteConfirmOpen(false)}
            >
              {t('settings.agent.writeConfirmCancel')}
            </Button>
            <Button size="sm" className="px-2.5" disabled={agentBusy} onClick={confirmWrite}>
              {t('settings.agent.writeConfirmOk')}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}
