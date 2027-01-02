import { useEffect, useState } from 'react'
import type { MessageKey } from '@shared/i18n'
import type { AgentConfirmRequest } from '@shared/types'
import { Button, Modal } from '../../components/ui'
import { useI18n } from '../../hooks/useI18n'

const ACTION_LABEL_KEY: Record<string, MessageKey> = {
  tag_photos: 'flow.agent.actions.tag_photos',
  set_note: 'flow.agent.actions.set_note',
  save_smart_folder: 'flow.agent.actions.save_smart_folder'
}

export default function AgentConfirmHost() {
  const { t } = useI18n()
  const [queue, setQueue] = useState<AgentConfirmRequest[]>([])

  useEffect(() => {
    const off = window.api.onAgentConfirmRequest((request) => {
      setQueue((previous) => [...previous, request])
    })
    return off
  }, [])

  const current = queue[0]

  const respond = (allow: boolean): void => {
    if (!current) return
    void window.api.agentConfirmResponse(current.id, allow).catch(() => undefined)
    setQueue((previous) => previous.filter((item) => item.id !== current.id))
  }

  if (!current) return null

  const actionKey = ACTION_LABEL_KEY[current.tool]

  return (
    <div data-agent-confirm>
      <Modal open title={t('flow.agent.title')} onClose={() => respond(false)}>
        <div className="space-y-3">
          <div className="fs-3 font-bold text-[var(--text)]">
            {actionKey ? t(actionKey) : current.tool}
          </div>
          <div className="fs-2 leading-[1.55] text-[var(--muted)]">{t('flow.agent.body')}</div>
          <div className="space-y-1">
            <div className="fs-1 text-[var(--faint)]">{t('flow.agent.summaryLabel')}</div>
            <div className="break-all select-text rounded-xl border border-[var(--border)] bg-[var(--panel-2)] px-2.5 py-2 fs-1 leading-4 text-[var(--muted)]">
              {current.summary}
            </div>
          </div>
          <div className="flex items-center justify-end gap-1.5 pt-1">
            <Button size="sm" variant="ghost" className="px-2.5" onClick={() => respond(false)}>
              {t('flow.agent.deny')}
            </Button>
            <Button size="sm" className="px-2.5" onClick={() => respond(true)}>
              {t('flow.agent.allow')}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
