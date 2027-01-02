import { useEffect, useState } from 'react'
import type { AgentAccessSettings, AgentAuditEntry } from '@shared/types'
import { formatBytes } from '../../lib/format'
import { explainError } from '../../lib/errorHint'
import { useI18n } from '../../hooks/useI18n'

interface AgentParams {
  /** 当前是否停在 AI 助手接入页：只有进入该页才刷新最近调用（与原实现一致） */
  active: boolean
  onNotify?: (text: string) => void
}

/** AI 助手接入页：开关、配置片段与最近调用；不改网关、权限闸与片段生成 */
export function useAgentAccess({ active, onNotify }: AgentParams) {
  const { t } = useI18n()
  const [agentAccess, setAgentAccess] = useState<AgentAccessSettings | null>(null)
  const [agentSnippet, setAgentSnippet] = useState('')
  const [agentAudit, setAgentAudit] = useState<AgentAuditEntry[] | null>(null)
  const [agentBusy, setAgentBusy] = useState(false)
  const [agentMsg, setAgentMsg] = useState('')
  const [agentError, setAgentError] = useState(false)
  const [agentCopied, setAgentCopied] = useState(false)
  const [agentAuditBusy, setAgentAuditBusy] = useState(false)
  const [agentAuditMsg, setAgentAuditMsg] = useState<string | null>(null)
  const [agentAuditError, setAgentAuditError] = useState(false)

  useEffect(() => {
    void window.api
      .agentAccessGet()
      .then(setAgentAccess)
      .catch(() => setAgentAccess({ enabled: false, allowWrite: false }))
    void window.api
      .agentMcpSnippet()
      .then(setAgentSnippet)
      .catch(() => setAgentSnippet(''))
  }, [])

  // 进入「AI 助手接入」分类时刷新最近调用，外部写完后重新打开就能看到新记录
  useEffect(() => {
    if (!active) return
    let alive = true
    setAgentAudit(null)
    void window.api
      .agentAuditRecent()
      .then((entries) => {
        if (alive) setAgentAudit(entries)
      })
      .catch(() => {
        if (alive) setAgentAudit([])
      })
    return () => {
      alive = false
    }
  }, [active])

  const changeAgentAccess = async (patch: Partial<AgentAccessSettings>): Promise<void> => {
    if (!agentAccess || agentBusy) return
    setAgentBusy(true)
    setAgentMsg('')
    setAgentError(false)
    try {
      const next = await window.api.agentAccessSet({ ...agentAccess, ...patch })
      setAgentAccess(next)
      setAgentMsg(
        !next.enabled
          ? t('settings.agent.msgDisabled')
          : next.allowWrite
            ? t('settings.agent.msgEnabledWrite')
            : t('settings.agent.msgEnabledReadonly')
      )
    } catch (error) {
      setAgentError(true)
      setAgentMsg(t('settings.agent.saveFailed', { message: explainError(error) }))
    } finally {
      setAgentBusy(false)
    }
  }

  const copyAgentSnippet = async (): Promise<void> => {
    if (!agentSnippet) return
    try {
      await navigator.clipboard.writeText(agentSnippet)
      setAgentCopied(true)
      onNotify?.(t('settings.agent.notifyCopied'))
      setTimeout(() => setAgentCopied(false), 1500)
    } catch (error) {
      onNotify?.(t('settings.agent.notifyCopyFailed', { message: explainError(error) }))
    }
  }

  /** 独立导出审计日志；用户取消保存时不提示 */
  const exportAgentAudit = async (): Promise<void> => {
    if (agentAuditBusy) return
    setAgentAuditBusy(true)
    setAgentAuditMsg(null)
    setAgentAuditError(false)
    try {
      const result = await window.api.agentAuditExport()
      if (!result) return
      setAgentAuditMsg(
        t('settings.agent.auditExported', {
          path: result.path,
          size: formatBytes(result.bytes),
          count: result.count
        })
      )
    } catch (error) {
      setAgentAuditError(true)
      setAgentAuditMsg(
        t('settings.agent.auditExportFailed', { message: explainError(error) })
      )
    } finally {
      setAgentAuditBusy(false)
    }
  }

  return {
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
  }
}
