import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync } from 'node:fs'
import { request as httpRequest } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({
  userData: '',
  sent: [] as Array<{ channel: string; payload: unknown }>
}))
vi.mock('electron', () => ({
  app: { getPath: () => state.userData },
  BrowserWindow: {
    getAllWindows: () => [
      {
        isDestroyed: () => false,
        webContents: {
          send: (channel: string, payload: unknown) => state.sent.push({ channel, payload })
        }
      }
    ]
  }
}))
vi.mock('../logger', () => ({
  log: { info: vi.fn(), warn: vi.fn(), error: vi.fn() }
}))

const { closeLibrary, getDb, openLibrary } = await import('../db')
const { getAgentAccess, saveAgentAccess } = await import('../settings')
const { startAgentGateway, stopAgentGateway, refreshAgentGateway } = await import('./gateway')
const { resolveAgentConfirm } = await import('./confirm')
const { forwardToGateway } = await import('../mcp/stdio')

const M1_TOOLS = [
  'search_photos',
  'get_photo',
  'list_tags',
  'list_folders',
  'list_smart_folders',
  'stats_overview',
  'find_duplicates',
  'tag_photos',
  'set_rating',
  'set_flag',
  'add_to_folder',
  'set_note',
  'save_smart_folder'
]

let root = ''
let info: { port: number; token: string }

function discoveryFile(): string {
  return join(state.userData, 'agent-gateway.json')
}

function auditFile(): string {
  return join(state.userData, 'agent-audit.jsonl')
}

function readAudit(): Array<Record<string, unknown>> {
  if (!existsSync(auditFile())) return []
  return readFileSync(auditFile(), 'utf8')
    .trim()
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line) as Record<string, unknown>)
}

function rawRequest(options: {
  port: number
  method?: string
  path?: string
  headers?: Record<string, string>
  body?: string
}): Promise<{ status: number; body: Record<string, unknown> | null }> {
  return new Promise((resolve, reject) => {
    const req = httpRequest(
      {
        host: '127.0.0.1',
        port: options.port,
        method: options.method ?? 'GET',
        path: options.path ?? '/health',
        headers: options.headers
      },
      (res) => {
        let data = ''
        res.setEncoding('utf8')
        res.on('data', (chunk: string) => {
          data += chunk
        })
        res.on('end', () => {
          let parsed: Record<string, unknown> | null = null
          try {
            parsed = data ? (JSON.parse(data) as Record<string, unknown>) : null
          } catch {
            parsed = null
          }
          resolve({ status: res.statusCode ?? 0, body: parsed })
        })
      }
    )
    req.on('error', reject)
    if (options.body) req.write(options.body)
    req.end()
  })
}

async function rpc(
  method: string,
  params: unknown,
  token = info.token
): Promise<{ status: number; body: Record<string, unknown> }> {
  const response = await fetch(`http://127.0.0.1:${info.port}/rpc`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ method, params })
  })
  return { status: response.status, body: (await response.json()) as Record<string, unknown> }
}

beforeEach(async () => {
  root = mkdtempSync(join(tmpdir(), 'lunaris-agent-gateway-'))
  state.userData = join(root, 'userData')
  state.sent.length = 0
  mkdirSync(state.userData, { recursive: true })
  openLibrary(join(root, 'Library'))
  const db = getDb()
  db.prepare(
    `INSERT INTO items(path, name, ext, size, added_at, mtime, rating, flag, note)
     VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run('C:\\lib\\a.jpg', 'a.jpg', '.jpg', 100, 1, 1, 0, 0, '')
  saveAgentAccess({ enabled: true, allowWrite: false })
  info = await startAgentGateway()
})

afterEach(async () => {
  await stopAgentGateway()
  closeLibrary()
  rmSync(root, { recursive: true, force: true })
})

describe('本机网关鉴权', () => {
  it('启动写 discovery 文件，停止后删除并释放端口', async () => {
    const raw = JSON.parse(readFileSync(discoveryFile(), 'utf8')) as {
      port: number
      token: string
    }
    expect(raw.port).toBe(info.port)
    expect(raw.token).toBe(info.token)
    expect(info.token).toMatch(/^[0-9a-f]{64}$/)

    await stopAgentGateway()
    expect(existsSync(discoveryFile())).toBe(false)
    await expect(
      fetch(`http://127.0.0.1:${info.port}/health`, {
        headers: { Authorization: `Bearer ${info.token}` }
      })
    ).rejects.toThrow()
  })

  it('缺/错 token 返回 401，合法 token /health 返回 200 {}', async () => {
    const missing = await fetch(`http://127.0.0.1:${info.port}/health`)
    expect(missing.status).toBe(401)

    const wrong = await fetch(`http://127.0.0.1:${info.port}/health`, {
      headers: { Authorization: 'Bearer wrong-token' }
    })
    expect(wrong.status).toBe(401)

    const ok = await fetch(`http://127.0.0.1:${info.port}/health`, {
      headers: { Authorization: `Bearer ${info.token}` }
    })
    expect(ok.status).toBe(200)
    expect(await ok.json()).toEqual({})
  })

  it('Host 不是本机地址返回 403，且先于鉴权', async () => {
    const evil = await rawRequest({
      port: info.port,
      headers: { Host: 'evil.example:1234', Authorization: `Bearer ${info.token}` }
    })
    expect(evil.status).toBe(403)

    const noAuth = await rawRequest({
      port: info.port,
      headers: { Host: 'evil.example:1234' }
    })
    expect(noAuth.status).toBe(403)

    const localhost = await rawRequest({
      port: info.port,
      headers: { Host: `localhost:${info.port}`, Authorization: `Bearer ${info.token}` }
    })
    expect(localhost.status).toBe(200)
  })

  it('请求体超过 64KB 返回 413', async () => {
    const body = JSON.stringify({ method: 'tools/list', params: { pad: 'x'.repeat(70 * 1024) } })
    const response = await fetch(`http://127.0.0.1:${info.port}/rpc`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${info.token}`
      },
      body
    })
    expect(response.status).toBe(413)
  })
})

describe('网关 /rpc', () => {
  it('tools/list 返回 13 个 M1 工具与合法 schema', async () => {
    const { status, body } = await rpc('tools/list', undefined)
    expect(status).toBe(200)
    const tools = (body.result as { tools: Array<{ name: string; description: string; inputSchema: { type: string } }> }).tools
    expect(tools).toHaveLength(13)
    expect(tools.map((tool) => tool.name).sort()).toEqual([...M1_TOOLS].sort())
    for (const tool of tools) {
      expect(tool.description.length).toBeGreaterThan(4)
      expect(tool.inputSchema.type).toBe('object')
    }
  })

  it('tools/call 转发只读工具成功，并写审计（不含 token）', async () => {
    const { status, body } = await rpc('tools/call', {
      name: 'search_photos',
      arguments: { query: 'a' }
    })
    expect(status).toBe(200)
    const result = body.result as { total: number; items: Array<{ id: number }> }
    expect(result.total).toBe(1)
    expect(result.items[0].id).toBe(1)

    const entries = readAudit()
    expect(entries).toHaveLength(1)
    expect(entries[0]).toMatchObject({ tool: 'search_photos', ok: true })
    expect(typeof entries[0].durationMs).toBe('number')
    expect(String(entries[0].args).length).toBeLessThanOrEqual(200)
    expect(readFileSync(auditFile(), 'utf8')).not.toContain(info.token)
  })

  it('unknown 工具 / 参数错 / 写权限关都返回明确错误且不改库', async () => {
    const unknown = await rpc('tools/call', { name: 'purge_all_trashed', arguments: {} })
    expect(unknown.status).toBe(404)
    expect((unknown.body.error as { code: string }).code).toBe('unknown_tool')
    expect((unknown.body.error as { message: string }).message).toContain('purge_all_trashed')

    const invalid = await rpc('tools/call', {
      name: 'search_photos',
      arguments: { limit: 500 }
    })
    expect(invalid.status).toBe(400)
    expect((invalid.body.error as { code: string }).code).toBe('invalid_params')

    const forbidden = await rpc('tools/call', {
      name: 'set_rating',
      arguments: { ids: [1], rating: 5 }
    })
    expect(forbidden.status).toBe(403)
    expect((forbidden.body.error as { code: string }).code).toBe('forbidden')
    expect((forbidden.body.error as { message: string }).message).toBe('forbidden: write disabled')

    const row = getDb().prepare('SELECT rating FROM items WHERE id = 1').get() as { rating: number }
    expect(row.rating).toBe(0)
    const entries = readAudit()
    expect(entries.map((entry) => entry.ok)).toEqual([false, false, false])
  })

  it('允许写入后写工具成功落库并通知渲染层刷新', async () => {
    saveAgentAccess({ enabled: true, allowWrite: true })
    const { status, body } = await rpc('tools/call', {
      name: 'set_rating',
      arguments: { ids: [1], rating: 5 }
    })
    expect(status).toBe(200)
    expect(body.result).toEqual({ updated: 1, rating: 5 })
    const row = getDb().prepare('SELECT rating FROM items WHERE id = 1').get() as { rating: number }
    expect(row.rating).toBe(5)
    expect(state.sent).toContainEqual({
      channel: 'library:changed',
      payload: { added: 0, missing: 0 }
    })

    const failure = await rpc('tools/call', {
      name: 'set_rating',
      arguments: { ids: [404], rating: 5 }
    })
    expect(failure.status).toBe(400)
    expect((failure.body.error as { code: string }).code).toBe('not_found')

    const entries = readAudit()
    expect(entries).toHaveLength(2)
    expect(entries[1]).toMatchObject({ tool: 'set_rating', ok: false })
    expect(String(entries[1].error)).toContain('404')
  })

  it('总开关关时网关即使还在跑也返回 agent access disabled', async () => {
    saveAgentAccess({ enabled: false, allowWrite: true })
    const { status, body } = await rpc('tools/call', {
      name: 'list_tags',
      arguments: {}
    })
    expect(status).toBe(403)
    expect((body.error as { code: string }).code).toBe('disabled')
    expect((body.error as { message: string }).message).toBe('agent access disabled')
  })

  it('MCP 桥的 forwardToGateway 经真实 HTTP 转发 tools/call', async () => {
    const result = (await forwardToGateway(
      { port: info.port, token: info.token },
      'stats_overview',
      {}
    )) as { total: number }
    expect(result.total).toBe(1)

    await expect(
      forwardToGateway({ port: info.port, token: 'wrong-token' }, 'list_tags', {})
    ).rejects.toThrow(/认证失败/)
  })
})

async function waitConfirmRequest(): Promise<{ id: string; tool: string; summary: string }> {
  for (let attempt = 0; attempt < 200; attempt++) {
    const hit = state.sent.find((item) => item.channel === 'agent:confirm-request')
    if (hit) return hit.payload as { id: string; tool: string; summary: string }
    await new Promise((resolve) => setTimeout(resolve, 10))
  }
  throw new Error('未收到 agent:confirm-request')
}

function noteOf(id = 1): string {
  return (getDb().prepare('SELECT note FROM items WHERE id = ?').get(id) as { note: string }).note
}

const CONFIRM_DENIED_MESSAGE = 'confirm_denied: 破坏性操作需要在拾帧应用内确认，未获允许'

describe('破坏性写操作逐次确认', () => {
  it('set_note：先发确认请求且未确认前不落库；允许这一次后成功并写审计', async () => {
    saveAgentAccess({ enabled: true, allowWrite: true })
    state.sent.length = 0
    const pending = rpc('tools/call', {
      name: 'set_note',
      arguments: { id: 1, note: '新备注' }
    })
    const request = await waitConfirmRequest()
    expect(request.tool).toBe('set_note')
    expect(request.summary).toContain('新备注')
    await new Promise((resolve) => setTimeout(resolve, 30))
    expect(noteOf()).toBe('')
    expect(resolveAgentConfirm(request.id, true)).toBe(true)
    const response = await pending
    expect(response.status).toBe(200)
    expect(response.body.result).toEqual({ id: 1, updated: 1 })
    expect(noteOf()).toBe('新备注')
    expect(readAudit().at(-1)).toMatchObject({ tool: 'set_note', ok: true })
  })

  it('set_note：拒绝确认 → 403 confirm_denied，备注不变，审计 ok:false', async () => {
    saveAgentAccess({ enabled: true, allowWrite: true })
    state.sent.length = 0
    const pending = rpc('tools/call', {
      name: 'set_note',
      arguments: { id: 1, note: '拒绝的备注' }
    })
    const request = await waitConfirmRequest()
    expect(resolveAgentConfirm(request.id, false)).toBe(true)
    expect(resolveAgentConfirm(request.id, true)).toBe(false)
    const response = await pending
    expect(response.status).toBe(403)
    const error = response.body.error as { code: string; message: string }
    expect(error).toEqual({ code: 'confirm_denied', message: CONFIRM_DENIED_MESSAGE })
    expect(noteOf()).toBe('')
    const last = readAudit().at(-1)
    expect(last).toMatchObject({ tool: 'set_note', ok: false, error: CONFIRM_DENIED_MESSAGE })
  })

  it('确认超时（confirmTimeoutMs 缩短）→ 403 confirm_denied 且不落库', async () => {
    saveAgentAccess({ enabled: true, allowWrite: true })
    state.sent.length = 0
    info = await startAgentGateway({ confirmTimeoutMs: 60 })
    const response = await rpc('tools/call', {
      name: 'set_note',
      arguments: { id: 1, note: '超时不落库' }
    })
    expect(response.status).toBe(403)
    expect((response.body.error as { code: string }).code).toBe('confirm_denied')
    expect(noteOf()).toBe('')
    expect(readAudit().at(-1)).toMatchObject({ tool: 'set_note', ok: false })
  })

  it('tag_photos add 不发确认直接成功', async () => {
    saveAgentAccess({ enabled: true, allowWrite: true })
    state.sent.length = 0
    const response = await rpc('tools/call', {
      name: 'tag_photos',
      arguments: { ids: [1], tag: '走查标签', action: 'add', create: true }
    })
    expect(response.status).toBe(200)
    expect(state.sent.some((item) => item.channel === 'agent:confirm-request')).toBe(false)
    const result = response.body.result as { tag: string; action: string }
    expect(result).toMatchObject({ tag: '走查标签', action: 'add' })
  })

  it('tag_photos remove 发确认，允许后执行', async () => {
    saveAgentAccess({ enabled: true, allowWrite: true })
    const added = await rpc('tools/call', {
      name: 'tag_photos',
      arguments: { ids: [1], tag: '待移除标签', action: 'add', create: true }
    })
    expect(added.status).toBe(200)
    state.sent.length = 0
    const pending = rpc('tools/call', {
      name: 'tag_photos',
      arguments: { ids: [1], tag: '待移除标签', action: 'remove' }
    })
    const request = await waitConfirmRequest()
    expect(request.tool).toBe('tag_photos')
    expect(request.summary).toContain('remove')
    expect(resolveAgentConfirm(request.id, true)).toBe(true)
    const response = await pending
    expect(response.status).toBe(200)
    expect((response.body.result as { action: string }).action).toBe('remove')
  })

  it('save_smart_folder 发确认，允许后保存成功', async () => {
    saveAgentAccess({ enabled: true, allowWrite: true })
    state.sent.length = 0
    const pending = rpc('tools/call', {
      name: 'save_smart_folder',
      arguments: { name: '走查智能文件夹', filter: {} }
    })
    const request = await waitConfirmRequest()
    expect(request.tool).toBe('save_smart_folder')
    expect(request.summary).toContain('走查智能文件夹')
    expect(resolveAgentConfirm(request.id, true)).toBe(true)
    const response = await pending
    expect(response.status).toBe(200)
    expect((response.body.result as { name: string }).name).toBe('走查智能文件夹')
  })

  it('未开写权限时 set_note 直接 forbidden，不发送确认请求', async () => {
    saveAgentAccess({ enabled: true, allowWrite: false })
    state.sent.length = 0
    const response = await rpc('tools/call', {
      name: 'set_note',
      arguments: { id: 1, note: 'x' }
    })
    expect(response.status).toBe(403)
    expect((response.body.error as { code: string }).code).toBe('forbidden')
    expect((response.body.error as { message: string }).message).toBe('forbidden: write disabled')
    expect(state.sent.some((item) => item.channel === 'agent:confirm-request')).toBe(false)
  })

  it('stopAgentGateway 取消在途确认：审计记 confirm_denied 且不落库', async () => {
    saveAgentAccess({ enabled: true, allowWrite: true })
    state.sent.length = 0
    const pending = rpc('tools/call', {
      name: 'set_note',
      arguments: { id: 1, note: '停止网关时取消' }
    })
    const request = await waitConfirmRequest()
    await stopAgentGateway()
    await pending.catch(() => null)
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(resolveAgentConfirm(request.id, true)).toBe(false)
    expect(noteOf()).toBe('')
    const last = readAudit().at(-1)
    expect(last).toMatchObject({ tool: 'set_note', ok: false, error: CONFIRM_DENIED_MESSAGE })
  })
})

describe('网关超时（T14 补测）', () => {
  it('慢工具超过 timeoutMs → 504 timeout，审计记 ok=false 且带超时原因', async () => {
    // 真实工具都是同步实现、没有慢注入点；用 startAgentGateway 的 callTool 测试缝
    // 注入一个 400ms 才返回的慢工具，timeoutMs 压到 30ms → 必然走超时分支
    const slow = (): Promise<unknown> =>
      new Promise((resolve) => setTimeout(() => resolve({ slow: true }), 400))
    const slowInfo = await startAgentGateway({ timeoutMs: 30, callTool: slow })
    const started = Date.now()
    const res = await fetch(`http://127.0.0.1:${slowInfo.port}/rpc`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${slowInfo.token}`
      },
      body: JSON.stringify({
        method: 'tools/call',
        params: { name: 'list_tags', arguments: {} }
      })
    })
    const elapsed = Date.now() - started
    expect(res.status).toBe(504)
    const body = (await res.json()) as { error?: { code?: string; message?: string } }
    expect(body.error?.code).toBe('timeout')
    expect(body.error?.message).toContain('超时')
    // 在慢工具返回（400ms）之前就已收到 504，证明确实是 withTimeout 生效而不是等工具跑完
    expect(elapsed).toBeLessThan(300)

    const last = readAudit().at(-1)
    expect(last).toMatchObject({ tool: 'list_tags', ok: false })
    expect(String(last?.error)).toContain('超时')
  })
})

describe('网关生命周期 refreshAgentGateway', () => {
  it('开关开+有图库 → 重启并换新 token；开关关或无图库 → 停止并删文件', async () => {
    const firstToken = info.token
    saveAgentAccess({ enabled: true, allowWrite: false })
    await refreshAgentGateway()
    expect(existsSync(discoveryFile())).toBe(true)
    const second = JSON.parse(readFileSync(discoveryFile(), 'utf8')) as { token: string }
    expect(second.token).not.toBe(firstToken)
    expect(getAgentAccess().enabled).toBe(true)

    saveAgentAccess({ enabled: false, allowWrite: false })
    await refreshAgentGateway()
    expect(existsSync(discoveryFile())).toBe(false)

    saveAgentAccess({ enabled: true, allowWrite: false })
    await refreshAgentGateway()
    expect(existsSync(discoveryFile())).toBe(true)

    closeLibrary()
    await refreshAgentGateway()
    expect(existsSync(discoveryFile())).toBe(false)
  })
})
