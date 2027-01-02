import { useEffect, useRef } from 'react'
import type { CullWorkspaceGroup, CullWorkspaceItem } from '@shared/types'
import { translate } from '@shared/i18n'
import { getLocale } from '../../lib/i18n'
import { groupOf, navigateIndex } from './cullView'

export interface CullKeyOptions {
  enabled: boolean
  compareOpen: boolean
  current: CullWorkspaceItem | null
  currentIndex: number
  items: CullWorkspaceItem[]
  groups: CullWorkspaceGroup[]
  setRating: (id: number, rating: number) => void
  setFlag: (id: number, flag: number) => void
  onNavigate: (id: number) => void
  onOpenCompare: () => void
  onCloseCompare: () => void
  onExit: () => void
  onHint: (text: string) => void
}

/**
 * 挑片台专注键位：0–5 星级 / P 保留 / X 淘汰 / U 清除 / J 下一张 / K 上一张 /
 * Space 单张⇄对比 / Esc 退对比或退出挑片台。带修饰键的留给 useGlobalKeys（mod+1/2/3、mod+K）。
 */
export function useCullKeys(options: CullKeyOptions): void {
  const latest = useRef(options)
  latest.current = options

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      const o = latest.current
      if (!o.enabled || event.defaultPrevented) return
      if (event.ctrlKey || event.metaKey || event.altKey) return
      const target = event.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }
      if (o.compareOpen) {
        if (event.key === ' ' || event.key === 'Escape') {
          event.preventDefault()
          o.onCloseCompare()
        }
        return
      }
      if (!o.current) {
        if (event.key === 'Escape') {
          event.preventDefault()
          o.onExit()
        }
        return
      }
      const current = o.current
      if (/^[0-5]$/.test(event.key)) {
        event.preventDefault()
        o.setRating(current.id, Number(event.key))
        return
      }
      const lower = event.key.toLowerCase()
      if (lower === 'p' || lower === 'x' || lower === 'u') {
        event.preventDefault()
        o.setFlag(current.id, lower === 'p' ? 1 : lower === 'x' ? -1 : 0)
        return
      }
      if (lower === 'j' || lower === 'k') {
        event.preventDefault()
        const next = navigateIndex(o.currentIndex, lower === 'j' ? 1 : -1, o.items.length)
        if (next >= 0) o.onNavigate(o.items[next].id)
        return
      }
      if (event.key === ' ') {
        event.preventDefault()
        const group = groupOf(current.id, o.groups)
        if (group && group.memberIds.length >= 2) o.onOpenCompare()
        else o.onHint(translate(getLocale(), 'flow.cull.notInGroup'))
        return
      }
      if (event.key === 'Escape') {
        event.preventDefault()
        o.onExit()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
