import type { AppUseCase, Folder, ThemeMode } from '@shared/types'
import type { SkinId } from '@shared/skins'
import type { ThumbQualityPref } from '@shared/thumbs'

/** 设置面板的左侧分类 */
export type SettingsTab = 'appearance' | 'llm' | 'agent' | 'semantic' | 'storage' | 'about'

export interface SettingsDialogProps {
  theme: ThemeMode
  onChange: (mode: ThemeMode) => void
  skin: SkinId
  onSkin: (id: SkinId) => void
  /** 使用方式：整理照片 / 拍片接单 */
  useCase: AppUseCase
  onUseCase: (value: AppUseCase) => void
  /** 瀑布流缩略图清晰度，改完立即生效 */
  thumbQuality: ThumbQualityPref
  onThumbQuality: (pref: ThumbQualityPref) => void
  /** 全部文件夹，用来选 AI 作用的照片的文件夹范围 */
  folders: Folder[]
  /** 当前图库路径；切换图库后分类类目要重新读 */
  library: string | null
  /** 顶部轻提示（例如复制 MCP 配置成功） */
  onNotify?: (text: string) => void
  onClose: () => void
  /** 打开时默认停在哪个分类（AI 弹窗的「去设置」直接落到大模型） */
  initialTab?: SettingsTab
}
