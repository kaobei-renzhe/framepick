import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildMcpClientConfig } from './snippet'

describe('MCP 客户端配置片段', () => {
  it('打包后用 framepick 键与 resources/mcp-bridge.cjs', () => {
    const text = buildMcpClientConfig({
      isPackaged: true,
      execPath: 'C:\\Program Files\\拾帧\\拾帧.exe',
      resourcesPath: 'C:\\Program Files\\拾帧\\resources',
      appPath: 'C:\\repo'
    })
    const config = JSON.parse(text) as {
      mcpServers: Record<string, { command: string; args: string[]; env: Record<string, string> }>
    }
    expect(config.mcpServers.framepick).toBeDefined()
    expect(config.mcpServers.cunzhao).toBeUndefined()
    expect(config.mcpServers.framepick.command).toBe('C:\\Program Files\\拾帧\\拾帧.exe')
    expect(config.mcpServers.framepick.args).toEqual([
      join('C:\\Program Files\\拾帧\\resources', 'mcp-bridge.cjs')
    ])
    expect(config.mcpServers.framepick.env).toEqual({ ELECTRON_RUN_AS_NODE: '1' })
  })

  it('开发期用 out/main/mcp-bridge.js', () => {
    const text = buildMcpClientConfig({
      isPackaged: false,
      execPath: 'C:\\repo\\node_modules\\electron\\dist\\electron.exe',
      resourcesPath: 'C:\\repo\\node_modules\\electron\\dist\\resources',
      appPath: 'C:\\repo'
    })
    const config = JSON.parse(text) as {
      mcpServers: Record<string, { command: string; args: string[] }>
    }
    expect(config.mcpServers.framepick.args).toEqual([join('C:\\repo', 'out', 'main', 'mcp-bridge.js')])
  })
})
