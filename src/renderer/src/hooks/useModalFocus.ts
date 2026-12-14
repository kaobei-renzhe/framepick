import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * 弹层焦点管理：打开时记住原焦点并移进面板，Tab 在面板内环形循环，
 * 关闭时把焦点还给触发元素。用 keydown 拦 Tab，禁止 inert（规范硬约束）。
 * 返回的 callback ref 直接挂到弹层面板（需同时加 tabIndex={-1}）。
 */
export function useModalFocus<T extends HTMLElement>(active = true): (node: T | null) => void {
  const [panel, setPanel] = useState<T | null>(null)
  const previousRef = useRef<HTMLElement | null>(null)

  // 打开前聚焦的元素：关闭时还回去（元素可能已被卸载，先看 isConnected）
  useEffect(() => {
    if (!active) return
    previousRef.current = document.activeElement as HTMLElement | null
    return () => {
      const previous = previousRef.current
      previousRef.current = null
      if (previous?.isConnected) previous.focus({ preventScroll: true })
    }
  }, [active])

  useEffect(() => {
    if (!active || !panel) return
    panel.focus({ preventScroll: true })
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Tab') return
      const focusables = Array.from(
        panel.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => el.getClientRects().length > 0)
      if (focusables.length === 0) {
        event.preventDefault()
        event.stopPropagation()
        panel.focus({ preventScroll: true })
        return
      }
      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      const current = document.activeElement
      if (event.shiftKey) {
        if (current === first || current === panel || !panel.contains(current)) {
          event.preventDefault()
          event.stopPropagation()
          last.focus()
        }
      } else if (current === last || !panel.contains(current)) {
        event.preventDefault()
        event.stopPropagation()
        first.focus()
      }
    }
    panel.addEventListener('keydown', onKeyDown)
    return () => panel.removeEventListener('keydown', onKeyDown)
  }, [active, panel])

  return useCallback((node: T | null) => setPanel(node), [])
}
