import { join } from 'node:path'

export interface McpSnippetContext {
  isPackaged: boolean
  /** 当前可执行文件：开发期是 electron.exe，打包后是拾帧.exe */
  execPath: string
  /** 打包后的 resources 目录 */
  resourcesPath: string
  /** 开发期项目根目录 */
  appPath: string
}

/**
 * MCP 客户端配置片段。T1 结论：直接 --mcp 分流在 Windows 上 stdin 不可用，
 * 统一走 ELECTRON_RUN_AS_NODE=1 执行打包内的 mcp-bridge.cjs（开发期是 out/main/mcp-bridge.js）。
 */
export function buildMcpClientConfig(ctx: McpSnippetContext): string {
  const bridge = ctx.isPackaged
    ? join(ctx.resourcesPath, 'mcp-bridge.cjs')
    : join(ctx.appPath, 'out', 'main', 'mcp-bridge.js')
  return JSON.stringify(
    {
      mcpServers: {
        framepick: {
          command: ctx.execPath,
          args: [bridge],
          env: { ELECTRON_RUN_AS_NODE: '1' }
        }
      }
    },
    null,
    2
  )
}
