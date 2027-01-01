import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { Button, Modal, SwitchRow } from '../ui'
import type { useAgentAccess } from './useAgentAccess'
import { deriveAgentConnection } from './agentConnection'
import { AgentAuditSection } from './AgentAuditSection'
import { Card, Collapsible, Note, PanelIntro, Section } from './shared'
import {
  AGENT_BOUNDARY,
  AGENT_CLIENTS,
  AGENT_ENABLE_DESC,
  AGENT_ENABLE_LABEL,
  AGENT_ERROR_CODES,
  AGENT_ERROR_LABELS,
  AGENT_INTRO,
  AGENT_LOCAL_NOTE,
  AGENT_OLD_KEY_NOTE,
  AGENT_PAGE_TITLE,
  AGENT_PORT_TOKEN_NOTE,
  AGENT_SWITCH_MACHINE_NOTE,
  AGENT_WRITE_CONFIRM_BODY,
  AGENT_WRITE_CONFIRM_CANCEL,
  AGENT_WRITE_CONFIRM_LIST,
  AGENT_WRITE_CONFIRM_OK,
  AGENT_WRITE_CONFIRM_TITLE,
  AGENT_WRITE_DESC,
  AGENT_WRITE_LABEL,
  AGENT_WRITE_OFF_NOTICE
} from './copy'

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

  const connection = deriveAgentConnection(
    agentAccess?.enabled ?? false,
    library,
    agentAudit
  )

  const confirmWrite = (): void => {
    if (agentBusy) return
    setWriteConfirmOpen(false)
    void changeAgentAccess({ allowWrite: true })
  }

  return (
    <>
      <PanelIntro>控制外部 AI 助手连接拾帧图库的开关、权限与接入方式。</PanelIntro>

      <div className="space-y-2">
        <h2 className="fs-4 font-bold">{AGENT_PAGE_TITLE}</h2>
        <Note>{AGENT_INTRO}</Note>
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--panel-2)] px-3 py-2"
        >
          <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--muted)]" />
          <span className="fs-2 text-[var(--text)]">
            {agentAccess ? connection.text : '正在读取连接状态…'}
          </span>
        </div>
      </div>

      <Card className="space-y-2">
        {!agentAccess ? (
          <Note>正在读取…</Note>
        ) : (
          <>
            <SwitchRow
              label={AGENT_ENABLE_LABEL}
              description={AGENT_ENABLE_DESC}
              checked={agentAccess.enabled}
              disabled={agentBusy}
              onChange={(next) => void changeAgentAccess({ enabled: next })}
              toggleTitle={agentAccess.enabled ? '关闭 AI 助手接入' : '开启 AI 助手接入'}
            />
            <div className="border-t border-[var(--border)] pt-2">
              <SwitchRow
                label={AGENT_WRITE_LABEL}
                description={AGENT_WRITE_DESC}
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
                  agentAccess.allowWrite ? '改为只读' : '允许整理照片信息（会改图库索引）'
                }
                footer={
                  agentAccess.enabled && !agentAccess.allowWrite ? (
                    <Note className="mt-1">{AGENT_WRITE_OFF_NOTICE}</Note>
                  ) : undefined
                }
              />
            </div>
          </>
        )}
      </Card>

      <Note>{AGENT_BOUNDARY}</Note>

      {agentMsg && (
        <Note tone={agentError ? 'danger' : 'accent'}>{agentMsg}</Note>
      )}

      <Section title="客户端入口">
        <Card className="space-y-2">
          {AGENT_CLIENTS.map((client) => (
            <div key={client.name}>
              <div className="fs-2 text-[var(--text)]">{client.name}</div>
              <Note className="mt-0.5">{client.text}</Note>
            </div>
          ))}
        </Card>
      </Section>

      <Collapsible>
        <div className="space-y-2">
          <div className="fs-2 text-[var(--text)]">MCP 配置片段</div>
          <Note>
            把这段 JSON 粘贴到支持 MCP 的客户端配置里。网关端口与 token
            每次启动都会重新生成，客户端配置不用改。
          </Note>
          <pre className="max-h-[140px] overflow-auto whitespace-pre-wrap break-all rounded-xl border border-[var(--border)] bg-[var(--panel)] p-2 fs-1 leading-4 text-[var(--muted)] select-text">
            {agentSnippet || '正在生成配置…'}
          </pre>
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              size="sm"
              className="px-2"
              disabled={!agentSnippet}
              onClick={() => void copyAgentSnippet()}
              icon={agentCopied ? <Check size={14} /> : <Copy size={14} />}
            >
              {agentCopied ? '已复制' : '复制配置'}
            </Button>
            <Note>只在本机回环通信（127.0.0.1），不经过网络</Note>
          </div>
        </div>
        <div className="space-y-1">
          <Note>
            <span className="text-[var(--text)]">旧配置提示：</span>
            {AGENT_OLD_KEY_NOTE}
          </Note>
          <Note>
            <span className="text-[var(--text)]">本机通信：</span>
            {AGENT_LOCAL_NOTE}
          </Note>
          <Note>
            <span className="text-[var(--text)]">端口与 token：</span>
            {AGENT_PORT_TOKEN_NOTE}
          </Note>
          <Note>
            <span className="text-[var(--text)]">换机说明：</span>
            {AGENT_SWITCH_MACHINE_NOTE}
          </Note>
        </div>
        <div className="space-y-1">
          <Note>审计与连接错误会显示成人话；原始错误码保留在这里备查：</Note>
          <div className="flex flex-wrap gap-1.5">
            {AGENT_ERROR_CODES.map((code) => (
              <span
                key={code}
                title={AGENT_ERROR_LABELS[code]}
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
        title={AGENT_WRITE_CONFIRM_TITLE}
        onClose={() => setWriteConfirmOpen(false)}
      >
        <div className="space-y-3">
          <div className="fs-2 leading-[1.55] text-[var(--muted)]">{AGENT_WRITE_CONFIRM_BODY}</div>
          <ul className="grid grid-cols-2 gap-1.5 fs-2 text-[var(--text)]">
            {AGENT_WRITE_CONFIRM_LIST.map((item) => (
              <li key={item} className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--muted)]" />
                {item}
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
              {AGENT_WRITE_CONFIRM_CANCEL}
            </Button>
            <Button size="sm" className="px-2.5" disabled={agentBusy} onClick={confirmWrite}>
              {AGENT_WRITE_CONFIRM_OK}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}
