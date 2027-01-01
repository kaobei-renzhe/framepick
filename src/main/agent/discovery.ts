import { chmodSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'

export const AGENT_DISCOVERY_FILE = 'agent-gateway.json'

export interface AgentGatewayDiscovery {
  port: number
  token: string
}

/**
 * MCP 桥进程跑在 ELECTRON_RUN_AS_NODE 下，没有 Electron 的 app.getPath，
 * 这里按主进程一致的口径还原 userData 目录（环境变量覆盖 + appData/framepick）。
 */
export function resolveUserDataDir(
  env: NodeJS.ProcessEnv = process.env,
  platform: NodeJS.Platform = process.platform
): string {
  const override = env.IMAGENEST_USER_DATA ?? env.LUNARIS_USER_DATA
  if (override) return override
  const home = env.USERPROFILE || env.HOME || homedir()
  if (platform === 'win32') {
    const appData = env.APPDATA || join(home, 'AppData', 'Roaming')
    return join(appData, 'framepick')
  }
  if (platform === 'darwin') {
    return join(home, 'Library', 'Application Support', 'framepick')
  }
  const configRoot = env.XDG_CONFIG_HOME || join(home, '.config')
  return join(configRoot, 'framepick')
}

/** 写 discovery 文件（含 token）：目录自动创建；mode 0o600 只对新建生效，再 chmod 复核收紧旧文件 */
export function writeDiscoveryFile(file: string, data: AgentGatewayDiscovery): void {
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, JSON.stringify(data, null, 2), { encoding: 'utf8', mode: 0o600 })
  try {
    chmodSync(file, 0o600)
  } catch {
    /* Windows 无 POSIX 权限位，忽略 */
  }
}

/** 读 discovery 文件；不存在或内容不合法返回 null */
export function readDiscovery(userDataDir: string): AgentGatewayDiscovery | null {
  try {
    const raw = JSON.parse(readFileSync(join(userDataDir, AGENT_DISCOVERY_FILE), 'utf8')) as {
      port?: unknown
      token?: unknown
    }
    if (
      !raw ||
      typeof raw.port !== 'number' ||
      !Number.isInteger(raw.port) ||
      raw.port <= 0 ||
      typeof raw.token !== 'string' ||
      !raw.token
    ) {
      return null
    }
    return { port: raw.port, token: raw.token }
  } catch {
    return null
  }
}
