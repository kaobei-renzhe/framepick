/**
 * MCP 桥独立入口（打包为 out/main/mcp-bridge.js → resources/mcp-bridge.cjs）。
 * T1 结论：Windows 上 Electron 主进程的 process.stdin 会立刻 EOF，直接 --mcp 不可用；
 * 因此由 MCP 客户端以 ELECTRON_RUN_AS_NODE=1 运行本脚本（纯 Node，不依赖 electron）。
 * stdout 只输出 JSON-RPC，出错信息只写 stderr。
 */
import { runMcpStdio } from './stdio'

declare const __APP_VERSION__: string | undefined

const version = typeof __APP_VERSION__ === 'string' && __APP_VERSION__ ? __APP_VERSION__ : '0.0.0'

void runMcpStdio({ version }).catch((error) => {
  process.stderr.write(
    `[拾帧 MCP] 启动失败：${error instanceof Error ? error.message : String(error)}\n`
  )
  process.exit(1)
})
