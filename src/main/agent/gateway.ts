import { randomBytes, timingSafeEqual } from 'node:crypto'
import { unlinkSync } from 'node:fs'
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import { join } from 'node:path'
import { BrowserWindow, app } from 'electron'
import { getLibraryPath } from '../db'
import { log } from '../logger'
import { invalidateItemTotals } from '../repo'
import { getAgentAccess } from '../settings'
import { appendAudit, summarizeArgs } from './audit'
import { AGENT_CONFIRM_TIMEOUT_MS, cancelPendingAgentConfirms, requestAgentConfirm } from './confirm'
import { AGENT_DISCOVERY_FILE, writeDiscoveryFile, type AgentGatewayDiscovery } from './discovery'
import { AgentToolError, errorText } from './errors'
import { authorize, isDestructiveWrite } from './policy'
import { callAgentTool, findAgentTool, listAgentTools } from './tools'

/** 工具实际执行器；默认 `callAgentTool`，仅测试注入慢/替身实现用（见 T14 超时用例） */
type AgentToolCaller = (name: string, args: unknown) => Promise<unknown>
type AgentConfirmWrite = (req: { tool: string; args: unknown }) => Promise<boolean>

const MAX_BODY_BYTES = 64 * 1024
const DEFAULT_TOOL_TIMEOUT_MS = 30_000

const ERROR_STATUS: Record<string, number> = {
  invalid_params: 400,
  not_found: 400,
  forbidden: 403,
  disabled: 403,
  confirm_denied: 403,
  unknown_tool: 404,
  timeout: 504,
  internal: 500
}

interface RunningGateway {
  server: Server
  port: number
  token: string
}

let running: RunningGateway | null = null
/** 生命周期操作串行化：快速连续切库/切开关时不会起出两个监听 */
let lifecycle: Promise<void> = Promise.resolve()

export function agentDiscoveryPath(): string {
  return join(app.getPath('userData'), AGENT_DISCOVERY_FILE)
}

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  if (res.headersSent) return
  const body = JSON.stringify(payload)
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store'
  })
  res.end(body)
}

function hasValidToken(header: string | undefined, token: string): boolean {
  if (!header) return false
  const received = Buffer.from(header, 'utf8')
  const expected = Buffer.from(`Bearer ${token}`, 'utf8')
  return received.length === expected.length && timingSafeEqual(received, expected)
}

type BodyRead = { ok: true; text: string } | { ok: false; tooLarge: boolean }

function readBody(req: IncomingMessage): Promise<BodyRead> {
  const declared = Number(req.headers['content-length'])
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
    req.resume()
    return Promise.resolve({ ok: false, tooLarge: true })
  }
  return new Promise((resolve) => {
    const chunks: Buffer[] = []
    let size = 0
    let done = false
    const finish = (result: BodyRead): void => {
      if (done) return
      done = true
      resolve(result)
    }
    req.on('data', (chunk: Buffer) => {
      if (done) return
      size += chunk.length
      if (size > MAX_BODY_BYTES) {
        req.resume()
        finish({ ok: false, tooLarge: true })
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => finish({ ok: true, text: Buffer.concat(chunks).toString('utf8') }))
    req.on('error', () => finish({ ok: true, text: '' }))
  })
}

function withTimeout<T>(task: Promise<T>, ms: number, toolName: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new AgentToolError('timeout', `tools/call 超时（${Math.round(ms / 1000)} 秒）：${toolName}`))
    }, ms)
    task.then(
      (value) => {
        clearTimeout(timer)
        resolve(value)
      },
      (error) => {
        clearTimeout(timer)
        reject(error)
      }
    )
  })
}

/** 写工具成功后清理列表总数缓存并通知渲染层重拉，保证 2 秒内界面更新 */
function notifyLibraryChanged(): void {
  invalidateItemTotals()
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) win.webContents.send('library:changed', { added: 0, missing: 0 })
  }
}

interface ToolCallParams {
  name?: unknown
  arguments?: unknown
}

async function runToolCall(
  rawParams: unknown,
  timeoutMs: number,
  callTool: AgentToolCaller,
  confirm: AgentConfirmWrite
): Promise<{ status: number; body: unknown }> {
  const started = Date.now()
  const params =
    rawParams && typeof rawParams === 'object' && !Array.isArray(rawParams)
      ? (rawParams as ToolCallParams)
      : {}
  const toolName = typeof params.name === 'string' ? params.name : ''
  const args = params.arguments === undefined ? {} : params.arguments

  const record = (ok: boolean, error?: string): void => {
    appendAudit({
      ts: started,
      tool: toolName || '(空)',
      args: summarizeArgs(args),
      ok,
      durationMs: Date.now() - started,
      ...(error ? { error } : {})
    })
  }

  try {
    const tool = findAgentTool(toolName)
    if (!tool) {
      throw new AgentToolError('unknown_tool', `unknown_tool: 工具 ${toolName || '(空)'} 不在 M1 清单中`)
    }
    authorize(tool, getAgentAccess())
    const result = await withTimeout(
      Promise.resolve().then(async () => {
        if (tool.level === 'write' && isDestructiveWrite(toolName, args)) {
          const allowed = await confirm({ tool: toolName, args })
          if (!allowed) {
            throw new AgentToolError(
              'confirm_denied',
              'confirm_denied: 破坏性操作需要在拾帧应用内确认，未获允许'
            )
          }
        }
        return callTool(toolName, args)
      }),
      timeoutMs,
      toolName
    )
    if (tool.level === 'write') notifyLibraryChanged()
    record(true)
    return { status: 200, body: { result } }
  } catch (error) {
    const code = error instanceof AgentToolError ? error.code : 'internal'
    const message = errorText(error)
    record(false, message)
    return { status: ERROR_STATUS[code] ?? 500, body: { error: { code, message } } }
  }
}

async function handleRpc(
  req: IncomingMessage,
  res: ServerResponse,
  timeoutMs: number,
  callTool: AgentToolCaller,
  confirm: AgentConfirmWrite
): Promise<void> {
  const body = await readBody(req)
  if (!body.ok) {
    sendJson(res, 413, { error: { code: 'invalid_params', message: '请求体超过 64KB 上限' } })
    return
  }
  let payload: { method?: unknown; params?: unknown }
  try {
    const parsed: unknown = JSON.parse(body.text)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('bad body')
    payload = parsed as { method?: unknown; params?: unknown }
  } catch {
    sendJson(res, 400, { error: { code: 'invalid_params', message: '请求体不是合法 JSON' } })
    return
  }
  if (payload.method === 'tools/list') {
    const tools = listAgentTools().map(({ name, description, level, inputSchema }) => ({
      name,
      description,
      level,
      inputSchema
    }))
    sendJson(res, 200, { result: { tools } })
    return
  }
  if (payload.method === 'tools/call') {
    const outcome = await runToolCall(payload.params, timeoutMs, callTool, confirm)
    sendJson(res, outcome.status, outcome.body)
    return
  }
  sendJson(res, 400, {
    error: { code: 'invalid_params', message: `未知 method：${String(payload.method ?? '')}` }
  })
}

async function handleRequest(
  req: IncomingMessage,
  res: ServerResponse,
  token: string,
  port: number,
  timeoutMs: number,
  callTool: AgentToolCaller,
  confirm: AgentConfirmWrite
): Promise<void> {
  try {
    const host = String(req.headers.host ?? '').toLowerCase()
    if (host !== `127.0.0.1:${port}` && host !== `localhost:${port}`) {
      sendJson(res, 403, { error: { code: 'forbidden_host', message: 'forbidden host' } })
      return
    }
    if (!hasValidToken(req.headers.authorization, token)) {
      sendJson(res, 401, { error: { code: 'unauthorized', message: 'unauthorized' } })
      return
    }
    const url = new URL(req.url ?? '/', `http://127.0.0.1:${port}`)
    if (req.method === 'GET' && url.pathname === '/health') {
      sendJson(res, 200, {})
      return
    }
    if (req.method === 'POST' && url.pathname === '/rpc') {
      await handleRpc(req, res, timeoutMs, callTool, confirm)
      return
    }
    sendJson(res, 404, { error: { code: 'not_found', message: 'not found' } })
  } catch (error) {
    if (!res.headersSent) {
      sendJson(res, 500, { error: { code: 'internal', message: errorText(error) } })
    } else {
      res.end()
    }
  }
}

export async function startAgentGateway(
  options: {
    timeoutMs?: number
    callTool?: AgentToolCaller
    confirmTimeoutMs?: number
    confirmWrite?: AgentConfirmWrite
  } = {}
): Promise<AgentGatewayDiscovery> {
  if (running) await stopAgentGateway()
  const token = randomBytes(32).toString('hex')
  const timeoutMs = options.timeoutMs ?? DEFAULT_TOOL_TIMEOUT_MS
  const callTool = options.callTool ?? callAgentTool
  const confirm: AgentConfirmWrite =
    options.confirmWrite ??
    ((req) =>
      requestAgentConfirm(
        { tool: req.tool, summary: summarizeArgs(req.args) },
        options.confirmTimeoutMs ?? AGENT_CONFIRM_TIMEOUT_MS
      ))
  let boundPort = 0
  const server = createServer((req, res) => {
    void handleRequest(req, res, token, boundPort, timeoutMs, callTool, confirm)
  })
  await new Promise<void>((resolve, reject) => {
    const onError = (error: Error): void => {
      server.removeListener('listening', onListening)
      reject(error)
    }
    const onListening = (): void => {
      server.removeListener('error', onError)
      resolve()
    }
    server.once('error', onError)
    server.once('listening', onListening)
    server.listen(0, '127.0.0.1')
  })
  const address = server.address()
  if (!address || typeof address === 'string') {
    server.close()
    throw new Error('网关端口分配失败')
  }
  boundPort = address.port
  running = { server, port: boundPort, token }

  writeDiscoveryFile(agentDiscoveryPath(), { port: boundPort, token })
  // 只记端口，不记 token
  void log.info('agent', '外部 Agent 网关已启动', { port: boundPort })
  return { port: boundPort, token }
}

export function stopAgentGateway(): Promise<void> {
  cancelPendingAgentConfirms()
  // 先同步删 discovery 文件：before-quit 里没时间等异步完成
  try {
    unlinkSync(agentDiscoveryPath())
  } catch {
    /* 文件不存在忽略 */
  }
  const current = running
  running = null
  if (!current) return Promise.resolve()
  return new Promise((resolve) => {
    const server = current.server
    server.close(() => {
      void log.info('agent', '外部 Agent 网关已停止')
      resolve()
    })
    server.closeAllConnections?.()
  })
}

async function refreshNow(): Promise<void> {
  const settings = getAgentAccess()
  const shouldRun = settings.enabled && Boolean(getLibraryPath())
  if (!shouldRun) {
    await stopAgentGateway()
    return
  }
  try {
    // 每次重启都换新端口与新 token，「已在跑则重启」
    await startAgentGateway()
  } catch (error) {
    void log.warn('agent', '启动外部 Agent 网关失败', { error: errorText(error) })
  }
}

/** 总开关打开且已打开图库 → 启动/重启网关；否则停止并删 discovery 文件 */
export function refreshAgentGateway(): Promise<void> {
  const next = lifecycle.then(refreshNow, refreshNow)
  lifecycle = next.catch(() => undefined)
  return next
}

export function isAgentGatewayRunning(): boolean {
  return running !== null
}
