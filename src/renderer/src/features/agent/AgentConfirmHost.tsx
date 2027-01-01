import { useEffect, useState } from 'react'
import type { AgentConfirmRequest } from '@shared/types'
import { Button, Modal } from '../../components/ui'
import { AGENT_CONFIRM_COPY } from './copy'

export default function AgentConfirmHost() {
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

  return (
    <div data-agent-confirm>
      <Modal open title={AGENT_CONFIRM_COPY.title} onClose={() => respond(false)}>
        <div className="space-y-3">
          <div className="fs-3 font-bold text-[var(--text)]">
            {AGENT_CONFIRM_COPY.actions[current.tool] ?? current.tool}
          </div>
          <div className="fs-2 leading-[1.55] text-[var(--muted)]">{AGENT_CONFIRM_COPY.body}</div>
          <div className="space-y-1">
            <div className="fs-1 text-[var(--faint)]">{AGENT_CONFIRM_COPY.summaryLabel}</div>
            <div className="break-all select-text rounded-xl border border-[var(--border)] bg-[var(--panel-2)] px-2.5 py-2 fs-1 leading-4 text-[var(--muted)]">
              {current.summary}
            </div>
          </div>
          <div className="flex items-center justify-end gap-1.5 pt-1">
            <Button size="sm" variant="ghost" className="px-2.5" onClick={() => respond(false)}>
              {AGENT_CONFIRM_COPY.deny}
            </Button>
            <Button size="sm" className="px-2.5" onClick={() => respond(true)}>
              {AGENT_CONFIRM_COPY.allow}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
