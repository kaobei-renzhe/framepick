import { request as httpRequest } from 'node:http'
import { createInterface } from 'node:readline'
import { listAgentToolMetas } from '../agent/catalog'
import { readDiscovery, resolveUserDataDir, type AgentGatewayDiscovery } from '../agent/discovery'
import { errorText } from '../agent/errors'

/** MCP 桥进程（ELECTRON_RUN_AS_NODE）使用：不 import electron / SQLite */
export interface McpToolView {
  name: string
  description: string
  inputSchema: unknown
}

export interface McpIo {
  version: string
  listTools: () => McpToolView[]
  callTool: (name: string, args: unknown) => Promise<unknown>
}

export interface McpStdioOptions {
  input?: NodeJS.ReadableStream
  output?: NodeJS.WritableStream
  version?: string
  readDiscovery?: () => AgentGatewayDiscovery | null
  forwardToolCall?: (
    discovery: AgentGatewayDiscovery | null,
    name: string,
    args: unknown
  ) => Promise<unknown>
}

interface JsonRpcResponse {
  jsonrpc: '2.0'
  id: string | number | null
  result?: unknown
  error?: { code: number; message: string }
}

const GATEWAY_HINT = '请先打开拾帧，并在 设置 → 外部 Agent 接入 中开启总开关并打开图库'

function ok(id: string | number | null, result: unknown): JsonRpcResponse {
  return { jsonrpc: '2.0', id, result }
}

function rpcError(
  id: string | number | null,
  code: number,
  message: string
): JsonRpcResponse {
  return { jsonrpc: '2.0', id, error: { code, message } }
}

async function callTool(
  id: string | number | null,
  params: unknown,
  io: McpIo
): Promise<JsonRpcResponse> {
  const record =
    params && typeof params === 'object' && !Array.isArray(params)
      ? (params as Record<string, unknown>)
      : {}
  const name = typeof record.name === 'string' ? record.name : ''
  if (!name) {
    return ok(id, {
      isError: true,
      content: [{ type: 'text', text: 'invalid_params: 缺少工具名 name' }]
    })
  }
  const args = record.arguments === undefined ? {} : record.arguments
  try {
    const result = await io.callTool(name, args)
    return ok(id, { content: [{ type: 'text', text: JSON.stringify(result) }] })
  } catch (error) {
    return ok(id, { isError: true, content: [{ type: 'text', text: errorText(error) }] })
  }
}

/** 处理一行 JSON-RPC；通知（没有 id）返回 null，不回包 */
export async function handleMcpLine(line: string, io: McpIo): Promise<JsonRpcResponse | null> {
  const trimmed = line.trim()
  if (!trimmed) return null
  let message: unknown
  try {
    message = JSON.parse(trimmed)
  } catch {
    return rpcError(null, -32700, 'Parse error')
  }
  if (!message || typeof message !== 'object' || Array.isArray(message)) {
    return rpcError(null, -32600, 'Invalid Request')
  }
  const record = message as Record<string, unknown>
  const hasId = Object.prototype.hasOwnProperty.call(record, 'id')
  const rawId = record.id
  const id =
    typeof rawId === 'string' || typeof rawId === 'number' || rawId === null ? rawId : null
  if (typeof record.method !== 'string') {
    return hasId ? rpcError(id, -32600, 'Invalid Request') : null
  }
  const method = record.method
  const params = record.params
  if (!hasId) return null

  switch (method) {
    case 'initialize': {
      const requested =
        params && typeof params === 'object' && !Array.isArray(params)
          ? (params as Record<string, unknown>).protocolVersion
          : undefined
      return ok(id, {
        protocolVersion:
          typeof requested === 'string' && requested ? requested : '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: { name: 'framepick', version: io.version }
      })
    }
    case 'ping':
      return ok(id, {})
    case 'tools/list':
      return ok(id, { tools: io.listTools() })
    case 'tools/call':
      return await callTool(id, params, io)
    default:
      return rpcError(id, -32601, `Method not found: ${method}`)
  }
}

/** 默认转发：拿 discovery 里的 port/token 打本机网关的 POST /rpc */
export async function forwardToGateway(
  discovery: AgentGatewayDiscovery | null,
  name: string,
  args: unknown
): Promise<unknown> {
  if (!discovery) throw new Error(`未找到拾帧网关：${GATEWAY_HINT}`)
  const body = JSON.stringify({ method: 'tools/call', params: { name, arguments: args } })
  return await new Promise<unknown>((resolve, reject) => {
    const req = httpRequest(
      {
        host: '127.0.0.1',
        port: discovery.port,
        path: '/rpc',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(body),
          Authorization: `Bearer ${discovery.token}`
        },
        timeout: 35_000
      },
      (res) => {
        let data = ''
        res.setEncoding('utf8')
        res.on('data', (chunk: string) => {
          data += chunk
        })
        res.on('end', () => {
          let parsed: unknown = null
          try {
            parsed = data ? JSON.parse(data) : null
          } catch {
            parsed = null
          }
          const record =
            parsed && typeof parsed === 'object'
              ? (parsed as {
                  result?: unknown
                  error?: { code?: unknown; message?: unknown }
                })
              : null
          if (res.statusCode === 200 && record && 'result' in record) {
            resolve(record.result)
            return
          }
          if (res.statusCode === 401) {
            reject(new Error('拾帧网关认证失败：拾帧可能刚重启导致 token 刷新，请重启当前 MCP 客户端'))
            return
          }
          const message =
            typeof record?.error?.message === 'string'
              ? record.error.message
              : `拾帧网关返回 HTTP ${res.statusCode}`
          reject(new Error(message))
        })
      }
    )
    req.on('timeout', () => {
      req.destroy(new Error('拾帧网关响应超时（35 秒）'))
    })
    req.on('error', (error: NodeJS.ErrnoException) => {
      if (error.code === 'ECONNREFUSED' || error.code === 'ECONNRESET' || error.code === 'ENOTFOUND') {
        reject(new Error(`拾帧网关未运行：${GATEWAY_HINT}`))
        return
      }
      reject(new Error(`连接拾帧网关失败：${error.message}`))
    })
    req.write(body)
    req.end()
  })
}

function defaultIo(options: McpStdioOptions): McpIo {
  const read =
    options.readDiscovery ?? (() => readDiscovery(resolveUserDataDir()))
  const forward = options.forwardToolCall ?? forwardToGateway
  return {
    version: options.version ?? '0.0.0',
    listTools: () =>
      listAgentToolMetas().map(({ name, description, inputSchema }) => ({
        name,
        description,
        inputSchema
      })),
    callTool: async (name, args) => await forward(read(), name, args)
  }
}

/** 按行读 JSON-RPC 并把响应写到 output；每行一条，串行处理保证顺序 */
export function runMcpStdio(options: McpStdioOptions = {}): Promise<void> {
  const input = options.input ?? process.stdin
  const output = options.output ?? process.stdout
  const io = defaultIo(options)
  const rl = createInterface({ input, crlfDelay: Infinity })
  let queue: Promise<void> = Promise.resolve()
  rl.on('line', (line) => {
    queue = queue
      .then(async () => {
        const response = await handleMcpLine(line, io)
        if (response) output.write(`${JSON.stringify(response)}\n`)
      })
      .catch(() => undefined)
  })
  return new Promise((resolve) => {
    rl.on('close', () => {
      void queue.then(() => resolve())
    })
  })
}
