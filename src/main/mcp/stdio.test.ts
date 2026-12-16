import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { createServer as createNetServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PassThrough } from 'node:stream'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { listAgentToolMetas } from '../agent/catalog'
import { readDiscovery, resolveUserDataDir } from '../agent/discovery'
import { forwardToGateway, handleMcpLine, runMcpStdio, type McpIo } from './stdio'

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

function makeIo(overrides: Partial<McpIo> = {}): McpIo {
  return {
    version: '9.9.9',
    listTools: () =>
      listAgentToolMetas().map(({ name, description, inputSchema }) => ({
        name,
        description,
        inputSchema
      })),
    callTool: async () => ({ ok: true }),
    ...overrides
  }
}

function request(id: number, method: string, params?: unknown): string {
  return JSON.stringify({ jsonrpc: '2.0', id, method, params })
}

describe('MCP 帧协议', () => {
  it('initialize 返回协议版本、tools 能力与 serverInfo', async () => {
    const response = await handleMcpLine(
      request(1, 'initialize', { protocolVersion: '2024-11-05', capabilities: {} }),
      makeIo()
    )
    expect(response).toMatchObject({
      jsonrpc: '2.0',
      id: 1,
      result: {
        protocolVersion: '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: { name: 'cunzhao', version: '9.9.9' }
      }
    })
  })

  it('notifications/initialized 不回包，ping 回空对象', async () => {
    expect(
      await handleMcpLine(
        JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }),
        makeIo()
      )
    ).toBeNull()
    expect(await handleMcpLine(request(2, 'ping'), makeIo())).toMatchObject({
      jsonrpc: '2.0',
      id: 2,
      result: {}
    })
  })

  it('tools/list 返回 13 个 M1 工具，每个都有合法 JSON Schema', async () => {
    const response = await handleMcpLine(request(3, 'tools/list'), makeIo())
    const tools = (response?.result as { tools: Array<Record<string, unknown>> }).tools
    expect(tools).toHaveLength(13)
    expect(tools.map((tool) => tool.name).sort()).toEqual([...M1_TOOLS].sort())
    for (const tool of tools) {
      expect(typeof tool.name).toBe('string')
      expect(typeof tool.description).toBe('string')
      const schema = tool.inputSchema as { type?: string; properties?: unknown }
      expect(schema.type).toBe('object')
      expect(schema.properties).toBeTruthy()
    }
    expect(tools.some((tool) => String(tool.name).includes('import'))).toBe(false)
    expect(tools.some((tool) => String(tool.name).includes('purge'))).toBe(false)
  })

  it('tools/call 成功包成 content 文本，失败包成 isError 文本', async () => {
    const success = await handleMcpLine(
      request(4, 'tools/call', { name: 'list_tags', arguments: {} }),
      makeIo({ callTool: async () => ({ tags: [] }) })
    )
    const okResult = success?.result as {
      isError?: boolean
      content: Array<{ type: string; text: string }>
    }
    expect(okResult.isError).toBeUndefined()
    expect(okResult.content[0].type).toBe('text')
    expect(JSON.parse(okResult.content[0].text)).toEqual({ tags: [] })

    const failure = await handleMcpLine(
      request(5, 'tools/call', { name: 'set_rating', arguments: { ids: [1], rating: 9 } }),
      makeIo({
        callTool: async () => {
          throw new Error('invalid_params: rating 不能大于 5')
        }
      })
    )
    const failResult = failure?.result as {
      isError?: boolean
      content: Array<{ type: string; text: string }>
    }
    expect(failResult.isError).toBe(true)
    expect(failResult.content[0].text).toContain('invalid_params')
  })

  it('未知方法 -32601，坏 JSON -32700，缺少 name 给可读错误', async () => {
    const unknown = await handleMcpLine(request(6, 'resources/list'), makeIo())
    expect(unknown?.error?.code).toBe(-32601)

    const bad = await handleMcpLine('{not-json', makeIo())
    expect(bad).toMatchObject({ jsonrpc: '2.0', id: null, error: { code: -32700 } })

    const missingName = await handleMcpLine(request(7, 'tools/call', { arguments: {} }), makeIo())
    const result = missingName?.result as { isError: boolean; content: Array<{ text: string }> }
    expect(result.isError).toBe(true)
    expect(result.content[0].text).toContain('invalid_params')
  })

  it('runMcpStdio 按行输出 JSON-RPC，通知不回包且顺序稳定', async () => {
    const input = new PassThrough()
    const output = new PassThrough()
    let text = ''
    output.on('data', (chunk: Buffer) => {
      text += chunk.toString('utf8')
    })
    const done = runMcpStdio({
      input,
      output,
      version: '1.2.3',
      readDiscovery: () => ({ port: 1234, token: 't' }),
      forwardToolCall: async (discovery, name, args) => ({
        port: discovery?.port,
        name,
        args
      })
    })
    input.write(`${request(1, 'initialize', { protocolVersion: '2024-11-05' })}\n`)
    input.write(`${JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' })}\n`)
    input.write(`${request(2, 'tools/list')}\n`)
    input.write(`${request(3, 'tools/call', { name: 'list_tags', arguments: {} })}\n`)
    input.end()
    await done

    const lines = text.trim().split('\n').map((line) => JSON.parse(line) as Record<string, unknown>)
    expect(lines).toHaveLength(3)
    expect(lines.map((line) => line.id)).toEqual([1, 2, 3])
    const call = lines[2].result as { content: Array<{ text: string }> }
    expect(JSON.parse(call.content[0].text)).toEqual({
      port: 1234,
      name: 'list_tags',
      args: {}
    })
  })

  it('存照未开启时 tools/call 返回可读错误而不是裸 ECONNREFUSED', async () => {
    const input = new PassThrough()
    const output = new PassThrough()
    let text = ''
    output.on('data', (chunk: Buffer) => {
      text += chunk.toString('utf8')
    })
    const done = runMcpStdio({
      input,
      output,
      readDiscovery: () => null
    })
    input.write(`${request(1, 'tools/call', { name: 'list_tags', arguments: {} })}\n`)
    input.end()
    await done

    const line = JSON.parse(text.trim()) as { result: { isError: boolean; content: Array<{ text: string }> } }
    expect(line.result.isError).toBe(true)
    expect(line.result.content[0].text).toContain('请先打开存照')
    expect(line.result.content[0].text).toContain('外部 Agent 接入')
  })

  it('网关连接被拒时给出可读提示', async () => {
    const server = createNetServer()
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()))
    const port = (server.address() as { port: number }).port
    await new Promise<void>((resolve) => server.close(() => resolve()))
    await expect(forwardToGateway({ port, token: 'x' }, 'list_tags', {})).rejects.toThrow(
      /存照网关未运行/
    )
  })
})

describe('discovery 与 userData 路径', () => {
  let root = ''

  afterEach(() => {
    if (root) rmSync(root, { recursive: true, force: true })
    root = ''
  })

  it('resolveUserDataDir 优先环境变量，其余按平台默认目录', () => {
    expect(resolveUserDataDir({ IMAGENEST_USER_DATA: '/custom' } as NodeJS.ProcessEnv, 'win32')).toBe(
      '/custom'
    )
    expect(
      resolveUserDataDir(
        { APPDATA: '/appdata' } as NodeJS.ProcessEnv,
        'win32'
      )
    ).toBe(join('/appdata', 'photocoffer'))
    expect(
      resolveUserDataDir({ HOME: '/home/u' } as NodeJS.ProcessEnv, 'darwin')
    ).toBe(join('/home/u', 'Library', 'Application Support', 'photocoffer'))
    expect(
      resolveUserDataDir({ XDG_CONFIG_HOME: '/cfg' } as NodeJS.ProcessEnv, 'linux')
    ).toBe(join('/cfg', 'photocoffer'))
  })

  it('readDiscovery 对缺失/坏文件返回 null，合法文件返回 port/token', () => {
    root = mkdtempSync(join(tmpdir(), 'lunaris-discovery-'))
    expect(readDiscovery(root)).toBeNull()
    mkdirSync(join(root, 'agent-gateway.json'), { recursive: true })
    expect(readDiscovery(root)).toBeNull()
    rmSync(join(root, 'agent-gateway.json'), { recursive: true, force: true })
    writeFileSync(join(root, 'agent-gateway.json'), '{bad', 'utf8')
    expect(readDiscovery(root)).toBeNull()
    writeFileSync(
      join(root, 'agent-gateway.json'),
      JSON.stringify({ port: 4321, token: 'abc' }),
      'utf8'
    )
    expect(readDiscovery(root)).toEqual({ port: 4321, token: 'abc' })
  })
})
