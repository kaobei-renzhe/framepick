/** Agent 工具层统一错误：code 给网关映射 HTTP 状态，message 给人/模型读 */
export type AgentToolErrorCode =
  | 'invalid_params'
  | 'unknown_tool'
  | 'not_found'
  | 'forbidden'
  | 'disabled'
  | 'timeout'
  | 'internal'
  /** 文案契约：confirm_denied: 破坏性操作需要在拾帧应用内确认，未获允许 */
  | 'confirm_denied'

export class AgentToolError extends Error {
  readonly code: AgentToolErrorCode

  constructor(code: AgentToolErrorCode, message: string) {
    super(message)
    this.name = 'AgentToolError'
    this.code = code
  }
}

export function invalidParams(detail: string): AgentToolError {
  return new AgentToolError('invalid_params', `invalid_params: ${detail}`)
}

/** 任意异常转成可读文本；不把 token 之类的敏感信息带出来（调用方本来也不会放进 Error） */
export function errorText(error: unknown): string {
  if (error instanceof Error && error.message) return error.message
  if (typeof error === 'string' && error) return error
  return '未知错误'
}
