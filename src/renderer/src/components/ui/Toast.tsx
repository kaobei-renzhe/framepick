import { useEffect, useState } from 'react'

export type ToastTone = 'info' | 'success' | 'error'

const TONE_COLOR: Record<ToastTone, string> = {
  info: 'var(--text)',
  success: 'var(--success)',
  error: 'var(--danger-text)'
}

export interface ToastProps {
  message: string
  tone?: ToastTone
  className?: string
}

/** Toast 呈现原语：只负责显示，不改 App.tsx 既有 toast 调用路径 */
export function Toast({ message, tone = 'info', className }: ToastProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-none inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--panel-2)] px-3 py-2 fs-2 shadow-[var(--shadow-2)] ${
        className ?? ''
      }`}
      style={{ color: TONE_COLOR[tone] }}
    >
      {message}
    </div>
  )
}

export interface ToastState {
  message: string
  tone: ToastTone
}

/** 轻量 toast 状态：供图鉴页与后续页面复用，不依赖任何 IPC */
export function useToast(durationMs = 2000) {
  const [toast, setToast] = useState<ToastState | null>(null)

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), durationMs)
    return () => window.clearTimeout(timer)
  }, [toast, durationMs])

  const show = (message: string, tone: ToastTone = 'info'): void => setToast({ message, tone })
  const hide = (): void => setToast(null)
  return { toast, show, hide }
}
