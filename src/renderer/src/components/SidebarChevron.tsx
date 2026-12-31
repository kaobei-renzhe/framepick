import { ChevronDown, ChevronRight } from 'lucide-react'

/**
 * 侧栏折叠箭头：视觉 8×8（批次 2-B）。
 * 热区由调用方保证：行内展开按钮用 h-6 w-6，分组标题整行可点（.section-title 高 30）。
 * 单独成文件是为了不改动 Sidebar.tsx 的非空行数（架构 R3 快照文件只许降不许升）。
 */
export default function SidebarChevron({ open }: { open: boolean }) {
  return open ? (
    <ChevronDown size={8} strokeWidth={2} className="shrink-0" />
  ) : (
    <ChevronRight size={8} strokeWidth={2} className="shrink-0" />
  )
}
