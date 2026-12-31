/**
 * 开发者组件图鉴页（不进入主应用导航，不改 App.tsx）。
 * 访问方式：npm run build 后打开 out/renderer/kit.html；开发模式下访问 /kit.html。
 * 只展示 components/ui 原语状态，不接 IPC、不依赖图库数据。
 */
import { useEffect, useState, type ReactNode } from 'react'
import { FolderOpen, Settings, Trash2, X } from 'lucide-react'
import {
  Button,
  Field,
  FieldRow,
  IconButton,
  Menu,
  Modal,
  SearchInput,
  Select,
  SwitchRow,
  Toast,
  useToast,
  type ButtonSize,
  type ButtonVariant
} from '../components/ui'

const VARIANTS: Array<{ value: ButtonVariant; label: string }> = [
  { value: 'primary', label: 'primary' },
  { value: 'ghost', label: 'ghost' },
  { value: 'danger', label: 'danger' },
  { value: 'danger-solid', label: 'danger-solid' }
]

const SIZES: ButtonSize[] = ['sm', 'md', 'lg']

const SELECT_OPTIONS = [
  { value: '', label: '跟随默认' },
  { value: 'local', label: '本机模型（本机）' },
  { value: 'external', label: '外部模型（外部）' }
]

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="space-y-2.5">
      <div>
        <h2 className="fs-4 font-bold">{title}</h2>
        {hint ? <div className="mt-1 fs-2 leading-[1.55] text-[var(--faint)]">{hint}</div> : null}
      </div>
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] p-3">
        {children}
      </div>
    </section>
  )
}

export function KitGallery() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark')
  const [switchOn, setSwitchOn] = useState(true)
  const [selectValue, setSelectValue] = useState('')
  const [searchValue, setSearchValue] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [menuMessage, setMenuMessage] = useState('尚未选择菜单项')
  const { toast, show } = useToast(1800)

  useEffect(() => {
    if (theme === 'dark') delete document.documentElement.dataset.theme
    else document.documentElement.dataset.theme = theme
  }, [theme])

  return (
    <div className="h-screen overflow-auto bg-[var(--bg)] text-[var(--text)]">
      <div className="mx-auto max-w-[920px] space-y-6 p-6">
        <header className="flex items-start justify-between gap-4">
          <div>
            <h1 className="fs-6 font-bold">拾帧 · 组件图鉴</h1>
            <div className="mt-1 fs-2 leading-[1.55] text-[var(--faint)]">
              UI kit 1.0 原语状态一览；不接 IPC、不依赖图库数据。
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <Button size="sm" variant={theme === 'dark' ? 'primary' : 'ghost'} onClick={() => setTheme('dark')}>
              深色预览
            </Button>
            <Button size="sm" variant={theme === 'light' ? 'primary' : 'ghost'} onClick={() => setTheme('light')}>
              浅色预览
            </Button>
          </div>
        </header>

        <Section title="Button" hint="4 种变体 × 3 档高度（sm 28 / md 32 / lg 38）+ 禁用态">
          <div className="space-y-3">
            {VARIANTS.map((variant) => (
              <div key={variant.value} className="flex flex-wrap items-center gap-2">
                <span className="w-[92px] shrink-0 fs-2 text-[var(--faint)]">{variant.label}</span>
                {SIZES.map((size) => (
                  <Button key={size} variant={variant.value} size={size}>
                    {size} 按钮
                  </Button>
                ))}
                <Button variant={variant.value} size="md" disabled>
                  禁用
                </Button>
              </div>
            ))}
            <div className="flex flex-wrap items-center gap-2">
              <span className="w-[92px] shrink-0 fs-2 text-[var(--faint)]">基础按钮</span>
              {SIZES.map((size) => (
                <Button key={size} size={size}>
                  {size}
                </Button>
              ))}
              <Button size="md" disabled>
                禁用
              </Button>
            </div>
          </div>
        </Section>

        <Section title="IconButton" hint="方形三档高度，必须带 aria-label">
          <div className="flex flex-wrap items-center gap-2">
            <IconButton aria-label="打开目录" size="sm">
              <FolderOpen size={14} />
            </IconButton>
            <IconButton aria-label="设置" size="md">
              <Settings size={15} />
            </IconButton>
            <IconButton aria-label="删除" size="lg">
              <Trash2 size={16} />
            </IconButton>
            <IconButton aria-label="关闭示例" size="md" disabled>
              <X size={15} />
            </IconButton>
          </div>
        </Section>

        <Section title="Field / FieldRow / SwitchRow" hint="说明文字 12px、行高 1.55；开关沿用 button[aria-pressed]">
          <div className="space-y-4">
            <Field label="显示名称" description="例如 DeepSeek V3" htmlFor="kit-field-input">
              <input id="kit-field-input" className="input h-7 w-full fs-2" placeholder="输入模型显示名" />
            </Field>
            <FieldRow title="高清上限" description="超过上限时自动删除最久没看的高清图。">
              <Select
                className="w-[140px]"
                value={selectValue}
                onChange={setSelectValue}
                options={SELECT_OPTIONS}
                aria-label="高清上限示例"
              />
            </FieldRow>
            <SwitchRow
              label="空闲时自动建立索引"
              description="空闲且插电后自动开始，你一操作就暂停。"
              checked={switchOn}
              onChange={setSwitchOn}
              size="sm"
              toggleTitle={switchOn ? '关闭示例开关' : '开启示例开关'}
            />
          </div>
        </Section>

        <Section title="Select" hint="自绘下拉：↑↓ / Enter / Space / Esc / Home / End；选中与悬停只用中性灰 token">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <Select
                className="w-[240px]"
                value={selectValue}
                onChange={setSelectValue}
                options={SELECT_OPTIONS}
                aria-label="模型路由示例"
              />
              <span className="fs-2 text-[var(--faint)]">当前值：{selectValue || '（跟随默认）'}</span>
              <Select
                className="w-[180px]"
                value=""
                onChange={() => undefined}
                options={[
                  { value: '', label: '禁用示例' },
                  { value: 'x', label: '不可选项', disabled: true }
                ]}
                aria-label="禁用下拉示例"
                disabled
              />
            </div>
            <div className="flex flex-wrap gap-4">
              <div className="w-[200px] rounded-xl border border-[var(--border)] bg-[var(--panel-2)] p-1 shadow-[var(--shadow-2)]">
                <div
                  className="flex h-7 items-center rounded-lg px-2 fs-2"
                  style={{ background: 'var(--select-selected)', color: 'var(--select-selected-text)' }}
                >
                  选中项（--select-selected）
                </div>
                <div
                  className="flex h-7 items-center rounded-lg px-2 fs-2 text-[var(--text)]"
                  style={{ background: 'var(--select-hover)' }}
                >
                  悬停项（--select-hover）
                </div>
                <div className="flex h-7 items-center rounded-lg px-2 fs-2 text-[var(--text)]">普通项</div>
              </div>
              <div className="fs-2 leading-[1.55] text-[var(--faint)]">
                收起态只显示当前选项与箭头；展开后键盘高亮跟随方向键移动，Esc 关闭并把焦点还给触发按钮。
              </div>
            </div>
          </div>
        </Section>

        <Section title="Menu" hint="弹出菜单与 Select 共用定位与键盘状态机">
          <div className="flex flex-wrap items-center gap-3">
            <Menu
              aria-label="更多操作"
              items={[
                { id: 'copy', label: '复制配置', onSelect: () => setMenuMessage('已选择：复制配置') },
                { id: 'default', label: '设为默认', onSelect: () => setMenuMessage('已选择：设为默认') },
                { id: 'disabled', label: '不可用项', disabled: true, onSelect: () => undefined },
                { id: 'delete', label: '删除', danger: true, onSelect: () => setMenuMessage('已选择：删除') }
              ]}
            />
            <Menu
              label="操作"
              items={[
                { id: 'a', label: '导出配置', onSelect: () => setMenuMessage('已选择：导出配置') },
                { id: 'b', label: '导入配置', onSelect: () => setMenuMessage('已选择：导入配置') }
              ]}
            />
            <span className="fs-2 text-[var(--faint)]">{menuMessage}</span>
          </div>
        </Section>

        <Section title="Modal" hint="role=dialog + aria-modal + useModalFocus；Esc / 遮罩可关闭">
          <Button size="sm" onClick={() => setModalOpen(true)}>
            打开示例弹层
          </Button>
          <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="示例弹层">
            <div className="space-y-3">
              <div className="fs-2 leading-[1.55] text-[var(--faint)]">
                弹层打开时焦点移入面板，Tab 在面板内循环，关闭后焦点归还触发按钮。
              </div>
              <div className="flex justify-end gap-1.5">
                <Button size="sm" variant="ghost" onClick={() => setModalOpen(false)}>
                  取消
                </Button>
                <Button size="sm" variant="primary" onClick={() => setModalOpen(false)}>
                  知道了
                </Button>
              </div>
            </div>
          </Modal>
        </Section>

        <Section title="Toast" hint="呈现原语 + useToast：只负责显示，不接 App.tsx 既有 toast 路径">
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={() => show('已复制配置片段')}>
              普通提示
            </Button>
            <Button size="sm" onClick={() => show('设置已保存', 'success')}>
              成功提示
            </Button>
            <Button size="sm" onClick={() => show('导出失败：磁盘已满', 'error')}>
              错误提示
            </Button>
          </div>
        </Section>

        <Section title="SearchInput" hint="既有搜索框登记为 UI kit 原语">
          <SearchInput
            className="max-w-[420px]"
            value={searchValue}
            onChange={setSearchValue}
            ariaLabel="搜索示例"
            placeholder="搜索文件名、标签、备注…"
            inputClassName="h-8 fs-2"
          />
        </Section>

        <Section title="焦点环样例" hint="全局 2px 中性灰 outline + offset 2；输入框为 1px 描边 + 12% 外发光">
          <div className="flex flex-wrap items-center gap-3">
            <input className="input h-8 w-[240px] fs-2" autoFocus placeholder="此输入框自动聚焦，直接看焦点态" />
            <Button size="md">Tab 到我查看焦点环</Button>
            <Button size="md" variant="primary">
              主按钮焦点环
            </Button>
          </div>
        </Section>
      </div>

      {toast ? (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2">
          <Toast message={toast.message} tone={toast.tone} />
        </div>
      ) : null}
    </div>
  )
}
