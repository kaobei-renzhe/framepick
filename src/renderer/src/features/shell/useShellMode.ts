import { useCallback, useState } from 'react'

export type ShellMode = 'library' | 'cull' | 'deliver'

const SHELL_MODE_KEY = 'lunaris:shell-mode'

/** 非法或缺失一律回图库：壳层状态坏了不能让用户落在未知视图 */
export function parseShellMode(raw: string | null | undefined): ShellMode {
  return raw === 'cull' || raw === 'deliver' || raw === 'library' ? raw : 'library'
}

function readShellMode(): ShellMode {
  try {
    return parseShellMode(localStorage.getItem(SHELL_MODE_KEY))
  } catch {
    return 'library'
  }
}

/** 三模式壳层状态：初始读本地偏好，切换写回，刷新/重启回到上次模式 */
export function useShellMode(): { mode: ShellMode; setMode: (mode: ShellMode) => void } {
  const [mode, setModeState] = useState<ShellMode>(readShellMode)
  const setMode = useCallback((next: ShellMode): void => {
    setModeState(next)
    try {
      localStorage.setItem(SHELL_MODE_KEY, next)
    } catch {
      // 存储不可用时只影响下次启动的恢复，本次会话照常切换
    }
  }, [])
  return { mode, setMode }
}
