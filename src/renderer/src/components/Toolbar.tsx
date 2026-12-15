import { useEffect, useState } from 'react'
import {
  Archive,
  ChevronDown,
  ChevronUp,
  Download,
  FileImage,
  Folder as FolderIcon,
  FolderPlus,
  LayoutGrid,
  Layers,
  NotebookPen,
  RefreshCw,
  Save,
  SlidersHorizontal,
  Sparkles,
  Star,
  Tag,
  Trash2,
  X
} from 'lucide-react'
import type { ClipStatus, FilterState, Folder, SemanticCapMode } from '@shared/types'
import { FLAG_FILTER_NOT_PICKED, FLAG_FILTER_NOT_REJECTED } from '@shared/types'
import { COLOR_OPTIONS } from '../lib/format'
import SearchInput from './SearchInput'
import { activeFilterCount, clearFilter, hasActiveFilter } from '@shared/filters'

interface ToolbarProps {
  filter: FilterState
  onFilter: (filter: FilterState) => void
  total: number
  loading: boolean
  selectedIds: number[]
  folders: Folder[]
  thumbSize: number
  onThumbSize: (size: number) => void
  onRateSelected: (rating: number) => void
  onFlagSelected: (flag: number) => void
  onStackSelected: () => void
  onScoreSelected: () => void
  /** 用大模型判断选中照片的类目 */
  onAutoTagSelected?: () => void
  canAutoTag?: boolean
  aiAutoTagging?: boolean
  aiScoring: boolean
  /** AI 智能筛选用到的自然语言规则（仅用于显示 chip） */
  aiRule: string | null
  onOpenSmartFilter: () => void
  onClearAi: () => void
  /** 大模型总开关是否就绪；没就绪时相册里不出现任何 AI 入口 */
  aiReady: boolean
  /** 能力级开关：只有总开关就绪且该能力开启时才渲染入口 */
  canScore: boolean
  /** 当前模型看不了图：AI 入口不可用，但要在工具栏上说清楚 */
  aiVisionBlocked: boolean
  canSmartFilter: boolean
  semanticMode: boolean
  /** 当前列表是否由语义搜图驱动：决定是否显示结果档位条 */
  semanticSearch: boolean
  semanticCap: SemanticCapMode
  onSemanticCap: (mode: SemanticCapMode) => void
  /** cap 之前的完整候选数 */
  semanticMatched: number
  clipStatus: ClipStatus | null
  onToggleSemantic: () => void
  onAddToFolder: (folderId: number) => void
  onDeleteSelected: () => void
  /** 丢失视图里一次性清理所有丢失记录 */
  onClearMissing: () => void
  /** 重试所有导入失败的记录 */
  onRetryErrors: () => void
  /** 当前是否在回收站视图 */
  trashView: boolean
  onRestoreSelected: () => void
  onPurgeSelected: () => void
  onPurgeAllTrashed: () => void
  onClearSelection: () => void
  /** 批量备注：append = 接在原备注后面，false = 整体替换 */
  onBulkNote: (text: string, append: boolean) => Promise<void> | void
  onSaveSmart: (name: string) => void
  /** 把选中的照片存成「待交付」草稿，之后在选片交付里生成 */
  onSaveDraft: () => void
  /** 客户选片：把选中的照片导出成客户能直接点开的网页 */
  onExportPick: () => void
  /** 导出成品：按尺寸/质量转 JPEG 或原样复制到文件夹 */
  onExportFinals: () => void
}

export default function Toolbar({
  filter,
  onFilter,
  total,
  loading,
  selectedIds,
  folders,
  thumbSize,
  onThumbSize,
  onRateSelected,
  onFlagSelected,
  onStackSelected,
  onScoreSelected,
  aiScoring,
  aiRule,
  onOpenSmartFilter,
  onClearAi,
  aiReady,
  canScore,
  onAutoTagSelected,
  canAutoTag,
  aiAutoTagging,
  aiVisionBlocked,
  canSmartFilter,
  semanticMode,
  semanticSearch,
  semanticCap,
  onSemanticCap,
  semanticMatched,
  clipStatus,
  onToggleSemantic,
  onAddToFolder,
  onDeleteSelected,
  onClearMissing,
  onRetryErrors,
  trashView,
  onRestoreSelected,
  onPurgeSelected,
  onPurgeAllTrashed,
  onClearSelection,
  onBulkNote,
  onSaveSmart,
  onSaveDraft,
  onExportPick,
  onExportFinals
}: ToolbarProps) {
  const [saving, setSaving] = useState(false)
  const [smartName, setSmartName] = useState('')
  /** 筛选条件收进抽屉，默认不占高度 */
  const [filtersOpen, setFiltersOpen] = useState(false)
  /** 主色筛选再收一层，展开才显示色块 */
  const [colorOpen, setColorOpen] = useState(false)
  /** 筛选行同一时间只开一个下拉（原生 select 的高亮不受主题控制，这里统一成自绘） */
  const [filterMenu, setFilterMenu] = useState<string | null>(null)
  /** 视图菜单：缩略图大小与连拍展开都放这里 */
  const [viewOpen, setViewOpen] = useState(false)
  /** 批量备注：展开输入行，避免一直占着选中条 */
  const [noteOpen, setNoteOpen] = useState(false)
  const [noteText, setNoteText] = useState('')
  const [noteAppend, setNoteAppend] = useState(true)
  const [noteBusy, setNoteBusy] = useState(false)
  /** 缩略图滑杆先走本地值，150ms 后再提交，拖动时不要连续重排 */
  const [thumbDraft, setThumbDraft] = useState(thumbSize)

  useEffect(() => {
    setThumbDraft(thumbSize)
  }, [thumbSize])

  useEffect(() => {
    if (thumbDraft === thumbSize) return
    const timer = setTimeout(() => onThumbSize(thumbDraft), 150)
    return () => clearTimeout(timer)
  }, [thumbDraft, thumbSize, onThumbSize])

  useEffect(() => {
    if (selectedIds.length === 0) {
      setNoteOpen(false)
      setNoteText('')
    }
  }, [selectedIds.length])

  const applyNote = async (): Promise<void> => {
    const value = noteText.trim()
    if (!value || noteBusy) return
    setNoteBusy(true)
    try {
      await onBulkNote(value, noteAppend)
      setNoteText('')
      setNoteOpen(false)
    } finally {
      setNoteBusy(false)
    }
  }

  const patch = (next: Partial<FilterState>): void => onFilter({ ...filter, ...next })
  const hasFilter = hasActiveFilter(filter)

  /** 折叠后用它提示还有几个条件在生效 */
  const activeCount = activeFilterCount(filter)

  /** 当前选中的主色，用来在折叠按钮上点一个色点 */
  const activeColor = COLOR_OPTIONS.find((option) => option.value === filter.colorFamily)

  const commitSmart = (): void => {
    if (smartName.trim()) onSaveSmart(smartName.trim())
    setSmartName('')
    setSaving(false)
  }

  const pending = clipStatus ? Math.max(0, clipStatus.total - clipStatus.indexed) : 0
  const semanticTitle = semanticMode
    ? `正在用画面语义搜索${clipStatus && pending > 0 ? `（已索引 ${clipStatus.indexed}/${clipStatus.total}）` : ''}，点此切回普通搜索`
    : '用自然语言描述画面来找图（本地模型，不上传）'

  return (
    <div className="relative z-20 shrink-0 bg-[var(--panel)] px-4 py-2">
      <div className="flex items-center gap-2">
        <SearchInput
          className="flex-1 max-w-[420px]"
          inputClassName="pr-9"
          dataSearchInput
          ariaLabel={semanticMode ? '描述画面搜图' : '搜索照片'}
          placeholder={
            semanticMode ? '描述画面，比如「海边的日落」…' : '搜索文件名、标签、备注…'
          }
          value={filter.query ?? ''}
          onChange={(value) => patch({ query: value })}
          rightSlot={
            <button
              className={`absolute right-1 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-lg transition-colors ${
                semanticMode
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-emphasis)]'
                  : 'text-[var(--faint)] hover:text-[var(--text)]'
              }`}
              onClick={onToggleSemantic}
              title={semanticTitle}
              aria-pressed={semanticMode}
            >
              <Sparkles size={16} strokeWidth={1.75} />
            </button>
          }
        />

        <span className="tb-sep" />

        <button
          className={`btn px-2.5 shrink-0 ${
            filtersOpen || activeCount > 0
              ? 'border-transparent bg-[var(--accent-soft)] text-[var(--accent-text)]'
              : ''
          }`}
          onClick={() => {
            setFiltersOpen((open) => !open)
            setFilterMenu(null)
          }}
          title={filtersOpen ? '收起筛选条件' : '展开筛选条件'}
        >
          <SlidersHorizontal size={16} strokeWidth={1.75} /> 筛选
          {activeCount > 0 && (
            <span className="ml-1 grid h-[16px] min-w-[16px] place-items-center rounded-full bg-[var(--accent)] px-1 fs-1 font-normal tabular-nums text-[var(--on-accent)]">
              {activeCount}
            </span>
          )}
          {filtersOpen ? <ChevronUp size={16} strokeWidth={1.75} /> : <ChevronDown size={16} strokeWidth={1.75} />}
        </button>

        {aiReady && aiVisionBlocked && (
          <span
            className="rounded-lg border border-[var(--warn)]/40 px-2 py-[3px] fs-1 leading-4 text-[var(--warn)]"
            title="当前模型看不了图。到设置 → 大模型里换一个视觉模型后，AI 入口会恢复。"
          >
            当前模型看不了图
          </span>
        )}

        <select
          className="input h-8 shrink-0 fs-3"
          value={filter.sort ?? 'added'}
          onChange={(e) => patch({ sort: e.target.value as FilterState['sort'] })}
          title="排序方式"
        >
          <option value="added">最新导入</option>
          <option value="mtime">拍摄时间</option>
          <option value="name">名称</option>
          <option value="rating">星级</option>
          <option value="size">文件大小</option>
          {aiReady && canScore && <option value="ai">AI 评分</option>}
        </select>

        <span className="tb-sep" />

        <div className="relative shrink-0">
          <button
            className={`btn px-2.5 ${
              viewOpen ? 'border-[var(--accent)] text-[var(--accent-emphasis)]' : ''
            }`}
            onClick={() => setViewOpen((open) => !open)}
            title="视图设置：缩略图大小与连拍展开"
          >
            <LayoutGrid size={16} strokeWidth={1.75} /> 视图
            {viewOpen ? <ChevronUp size={16} strokeWidth={1.75} /> : <ChevronDown size={16} strokeWidth={1.75} />}
          </button>
          {viewOpen && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setViewOpen(false)} />
              <div className="absolute right-0 top-9 z-40 w-[226px] rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-3 shadow-[var(--shadow-3)]">
                <label className="block fs-1 text-[var(--faint)]">缩略图大小</label>
                <input
                  type="range"
                  min={150}
                  max={340}
                  step={10}
                  value={thumbDraft}
                  onChange={(e) => setThumbDraft(Number(e.target.value))}
                  className="mt-1.5 w-full accent-[var(--accent)]"
                />
                <button
                  className={`btn btn-sm mt-3 w-full justify-center ${
                    filter.expandBursts ? 'border-[var(--accent)] text-[var(--accent-emphasis)]' : ''
                  }`}
                  onClick={() => patch({ expandBursts: !filter.expandBursts })}
                  title="把连拍组拆开显示"
                >
                  {filter.expandBursts ? '收起连拍' : '展开连拍'}
                </button>
              </div>
            </>
          )}
        </div>

        <span className="ml-auto fs-2 text-[var(--muted)] tabular-nums">
          {loading ? (
            <span className="inline-block h-3 w-10 animate-pulse rounded bg-[var(--panel-2)]" />
          ) : semanticSearch && semanticCap !== 'all' && semanticMatched > total ? (
            `最相关的 ${total} 张`
          ) : (
            `${total} 张`
          )}
        </span>
      </div>

      {semanticSearch && (
        <div className="mt-2 flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] px-2.5 py-1.5 fs-2 text-[var(--muted)]">
          <span className="text-[var(--faint)]">结果范围</span>
          {[
            { id: 'precise' as const, label: '精确', hint: '最像的 50 张' },
            { id: 'normal' as const, label: '标准', hint: '最相关的 200 张' },
            { id: 'all' as const, label: '全部', hint: '不限条数' }
          ].map((opt) => (
            <button
              key={opt.id}
              className={`rounded-lg px-2 py-0.5 transition-colors ${
                semanticCap === opt.id
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                  : 'hover:bg-[var(--panel-3)]'
              }`}
              onClick={() => onSemanticCap(opt.id)}
              title={opt.hint}
              aria-pressed={semanticCap === opt.id}
            >
              {opt.label}
            </button>
          ))}
          <span className="ml-auto tabular-nums text-[var(--faint)]">
            {semanticCap !== 'all' && semanticMatched > total
              ? `展示最相关的 ${total} 张 · 候选 ${semanticMatched} 张`
              : `候选 ${semanticMatched} 张`}
          </span>
        </div>
      )}

      {trashView && (
        <div className="mt-2 flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] px-2.5 py-1.5 fs-2 text-[var(--muted)]">
          <Trash2 size={16} strokeWidth={1.75} className="shrink-0 text-[var(--faint)]" />
          回收站里的照片可以恢复；彻底删除只删记录和缩略图，原图不动。
          <button className="btn btn-sm px-2 ml-auto" onClick={onPurgeAllTrashed}>
            清空回收站
          </button>
        </div>
      )}

      {filtersOpen && (
        <div className="mt-2 rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] px-3 py-2.5">
          <div className="flex flex-wrap items-center gap-2">
        <FilterSelect
          id="rating"
          label="星级"
          value={filter.minRating ?? 0}
          defaultValue={0}
          options={[
            { value: 0, label: '星级' },
            { value: 1, label: '星级 · 1★以上' },
            { value: 2, label: '星级 · 2★以上' },
            { value: 3, label: '星级 · 3★以上' },
            { value: 4, label: '星级 · 4★以上' },
            { value: 5, label: '星级 · 5★' }
          ]}
          onChange={(value) => patch({ minRating: value })}
          open={filterMenu === 'rating'}
          onOpen={setFilterMenu}
          title="按星级筛选"
        />

        {aiReady && canScore && (
          <FilterSelect
            id="aiScore"
            label="AI 评分"
            value={filter.unscored ? 'unscored' : String(filter.minAiScore ?? 0)}
            defaultValue="0"
            options={[
              { value: '0', label: 'AI 评分' },
              { value: '60', label: 'AI 评分 · ≥60' },
              { value: '70', label: 'AI 评分 · ≥70' },
              { value: '80', label: 'AI 评分 · ≥80' },
              { value: '90', label: 'AI 评分 · ≥90' },
              { value: 'unscored', label: 'AI 评分 · 未评' }
            ]}
            onChange={(value) => {
              if (value === 'unscored') patch({ unscored: true, minAiScore: 0 })
              else patch({ unscored: false, minAiScore: Number(value) })
            }}
            open={filterMenu === 'aiScore'}
            onOpen={setFilterMenu}
            title="按大模型质量评分筛选"
          />
        )}

        <FilterSelect
          id="orientation"
          label="构图"
          value={filter.orientation ?? ''}
          defaultValue=""
          options={[
            { value: '', label: '构图' },
            { value: 'landscape', label: '构图 · 横向' },
            { value: 'portrait', label: '构图 · 纵向' },
            { value: 'square', label: '构图 · 方形' }
          ]}
          onChange={(value) => patch({ orientation: (value || null) as FilterState['orientation'] })}
          open={filterMenu === 'orientation'}
          onOpen={setFilterMenu}
          title="按画面构图筛选"
        />

        <FilterSelect
          id="flag"
          label="旗标"
          value={filter.flag ?? 0}
          defaultValue={0}
          options={[
            { value: 0, label: '旗标' },
            { value: 1, label: '旗标 · 留用' },
            { value: -1, label: '旗标 · 淘汰' },
            { value: FLAG_FILTER_NOT_REJECTED, label: '旗标 · 非淘汰' },
            { value: FLAG_FILTER_NOT_PICKED, label: '旗标 · 非留用' }
          ]}
          onChange={(value) => patch({ flag: value })}
          open={filterMenu === 'flag'}
          onOpen={setFilterMenu}
          title="按旗标筛选"
        />

        {filter.missing && (
          <button
            className="btn btn-sm px-2"
            onClick={onClearMissing}
            title="把文件已丢失的索引记录移出图库；磁盘上的原图不受影响，可撤销"
          >
            <Trash2 size={16} strokeWidth={1.75} /> 清理丢失记录
          </button>
        )}

        {aiReady && canSmartFilter && (
          <button
            className={`btn btn-sm px-2 ${
              aiRule ? 'border-transparent bg-[var(--accent-soft)] text-[var(--accent-text)]' : ''
            }`}
            onClick={onOpenSmartFilter}
            title="用一句话描述要挑哪些图，让大模型帮你筛（会调用模型）"
          >
            <Sparkles size={16} strokeWidth={1.75} /> AI 筛选
          </button>
        )}

        <div
          className={`inline-flex h-7 items-center rounded-lg transition-colors ${
            filter.colorFamily ? 'bg-[var(--accent-soft)]' : 'bg-[var(--panel)]'
          }`}
        >
          <button
            type="button"
            className={`inline-flex h-7 items-center gap-1 rounded-lg pl-2 fs-2 ${
              filter.colorFamily
                ? 'pr-0.5 text-[var(--accent-text)]'
                : 'pr-2 text-[var(--text)] hover:bg-[var(--panel-3)]'
            }`}
            onClick={() => setColorOpen((open) => !open)}
            aria-expanded={colorOpen}
            title="按照片画面的主色筛图，点开选一个色块"
          >
            <span
              className="w-[10px] h-[10px] rounded-full shrink-0"
              style={{
                background: activeColor?.hex ?? 'var(--panel-3)',
                boxShadow: '0 0 0 1px rgba(255,255,255,0.18)'
              }}
            />
            主色
            {colorOpen ? <ChevronUp size={14} strokeWidth={1.75} /> : <ChevronDown size={14} strokeWidth={1.75} />}
          </button>
          {filter.colorFamily && (
            <button
              type="button"
              className="mr-1 grid h-5 w-5 place-items-center rounded-full text-[var(--accent-text)] opacity-60 transition-opacity hover:opacity-100"
              onClick={() => {
                patch({ colorFamily: null })
                setColorOpen(false)
              }}
              title="清除主色筛选"
              aria-label="清除主色筛选"
            >
              <X size={12} strokeWidth={2} />
            </button>
          )}
        </div>

        {filter.dir && (
          <button
            className="btn btn-sm px-2 max-w-[260px] border-transparent bg-[var(--accent-soft)] text-[var(--accent-text)]"
            onClick={() => patch({ dir: null })}
            title={filter.dir}
          >
            <FolderIcon size={16} strokeWidth={1.75} />
            <span className="truncate">{filter.dir.split(/[\\/]/).filter(Boolean).pop()}</span>
            <X size={16} strokeWidth={1.75} />
          </button>
        )}

        {aiRule && (
          <button
            className="btn btn-sm px-2 max-w-[260px] border-transparent bg-[var(--accent-soft)] text-[var(--accent-text)]"
            onClick={onClearAi}
            title={`AI 筛选：${aiRule}（点击取消）`}
          >
            <Sparkles size={16} strokeWidth={1.75} />
            <span className="truncate">{aiRule}</span>
            <X size={16} strokeWidth={1.75} />
          </button>
        )}

        {filter.errors && (
          <>
            {total > 0 && (
              <button
                className="btn btn-sm px-2"
                onClick={onRetryErrors}
                title="重新读取这批文件，修好的会自动回到图库"
              >
                <RefreshCw size={16} strokeWidth={1.75} /> 重试这 {total} 张
              </button>
            )}
            <button
              className="btn btn-sm px-2 border-[var(--danger-border)] text-[var(--danger-text)]"
              onClick={() => patch({ errors: false })}
            >
              导入异常
              <X size={16} strokeWidth={1.75} />
            </button>
          </>
        )}

        {hasFilter && (
          <button
            className="btn btn-sm btn-ghost px-2"
            onClick={() => {
              onClearAi()
              onFilter(clearFilter(filter))
            }}
          >
            <X size={16} strokeWidth={1.75} /> 清除筛选
          </button>
        )}

        <div className="ml-auto flex items-center gap-1">
          {saving ? (
            <>
              <input
                autoFocus
                className="input h-7 w-[150px] fs-2"
                placeholder="智能文件夹名称"
                value={smartName}
                onChange={(e) => setSmartName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitSmart()
                  if (e.key === 'Escape') {
                    setSmartName('')
                    setSaving(false)
                  }
                }}
              />
              <button className="btn btn-sm px-2" onClick={commitSmart}>
                保存
              </button>
            </>
          ) : (
            <button
              className="btn btn-sm btn-ghost px-2"
              disabled={!hasFilter}
              onClick={() => setSaving(true)}
              title="把当前筛选条件保存成智能文件夹"
            >
              <Save size={16} strokeWidth={1.75} /> 保存筛选
            </button>
          )}
        </div>
          </div>

          {colorOpen && (
            <div className="mt-2 rounded-2xl border border-[var(--border)] bg-[var(--panel)] px-3 py-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="fs-1 text-[var(--faint)]">按照片画面的主色筛图：</span>
                <button
                  className={`h-[24px] px-2 rounded-lg border fs-2 transition-colors ${
                    filter.colorFamily
                      ? 'border-[var(--border)] bg-[var(--panel)] text-[var(--faint)]'
                      : 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                  }`}
                  onClick={() => patch({ colorFamily: null })}
                >
                  不限
                </button>
                {COLOR_OPTIONS.map((option) => {
                  const active = filter.colorFamily === option.value
                  return (
                    <button
                      key={option.value}
                      title={option.label}
                      aria-pressed={active}
                      onClick={() => patch({ colorFamily: active ? null : option.value })}
                      className="w-[16px] h-[16px] rounded-full transition-transform hover:scale-110"
                      style={{
                        background: option.hex,
                        boxShadow: active
                          ? '0 0 0 2px var(--panel-2), 0 0 0 3.5px var(--accent)'
                          : '0 0 0 1px rgba(255,255,255,0.14)'
                      }}
                    />
                  )
                })}
              </div>
              <div className="mt-1.5 fs-1 leading-4 text-[var(--faint)]">
                主色是导入照片时从画面里提取的。点一个色块，只留下以这个色系为主的照片；再点同一个色块或「不限」就取消。这个条件也会一起存进智能文件夹。
              </div>
            </div>
          )}
        </div>
      )}

      {selectedIds.length > 0 && (
        <div
          className="flex flex-wrap items-center gap-2 mt-2 rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] px-2.5 py-1.5"
          style={{ boxShadow: 'inset 2px 0 0 var(--accent)' }}
        >
          <span className="fs-2 text-[var(--accent-text)]">已选 {selectedIds.length} 张</span>
          {trashView ? (
            <div className="ml-auto flex items-center gap-1">
              <button
                className="btn btn-sm btn-ghost px-2"
                onClick={onRestoreSelected}
                title="把选中的照片恢复到主图库"
              >
                <RefreshCw size={16} strokeWidth={1.75} /> 恢复
              </button>
              <button
                className="btn btn-sm btn-ghost btn-danger px-2"
                onClick={onPurgeSelected}
                title="删除记录与缩略图缓存；磁盘上的原图不受影响，且无法撤销"
              >
                <Trash2 size={16} strokeWidth={1.75} /> 彻底删除
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-0.5 pl-2 border-l border-[var(--border)]">
                <Star size={16} strokeWidth={1.75} className="text-[var(--muted)]" />
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    className="w-[16px] fs-2 text-[var(--muted)] hover:text-[var(--star)]"
                    onClick={() => onRateSelected(n)}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <button
                className={`btn btn-sm btn-ghost px-2 ${
                  noteOpen ? 'border-[var(--accent)] text-[var(--accent-emphasis)]' : ''
                }`}
                onClick={() => setNoteOpen((open) => !open)}
                title="给选中的照片批量写备注"
              >
                <NotebookPen size={16} strokeWidth={1.75} /> 备注
              </button>
              {folders.length > 0 && (
                <div className="flex items-center gap-1 pl-2 border-l border-[var(--border)]">
                  <FolderPlus size={16} strokeWidth={1.75} className="text-[var(--muted)]" />
                  <select
                    className="input h-6 fs-2 bg-transparent border-0"
                    value=""
                    onChange={(e) => {
                      if (e.target.value) onAddToFolder(Number(e.target.value))
                    }}
                  >
                    <option value="">加入文件夹</option>
                    {folders.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="flex items-center gap-1 pl-2 border-l border-[var(--border)]">
                <button
                  className="w-[20px] fs-2 text-[var(--success)] hover:text-[var(--text)]"
                  title="标为留用"
                  onClick={() => onFlagSelected(1)}
                >
                  ✓
                </button>
                <button
                  className="w-[20px] fs-2 text-[var(--danger-text)] hover:text-[var(--text)]"
                  title="标为淘汰"
                  onClick={() => onFlagSelected(-1)}
                >
                  ✕
                </button>
                <button
                  className="w-[20px] fs-2 text-[var(--muted)] hover:text-white"
                  title="清除旗标"
                  onClick={() => onFlagSelected(0)}
                >
                  –
                </button>
              </div>
              <div className="ml-auto flex items-center gap-1">
                <button
                  className="btn btn-sm btn-ghost px-2"
                  onClick={onSaveDraft}
                  title="先存成「待交付」，之后在侧栏「选片交付」里生成浏览页"
                >
                  <Archive size={16} strokeWidth={1.75} /> 存为待交付
                </button>
                <button
                  className="btn btn-sm btn-ghost px-2"
                  onClick={onExportPick}
                  title="把选中的照片生成一个能直接点开的浏览页"
                >
                  <FileImage size={16} strokeWidth={1.75} /> 生成浏览页
                </button>
                <button
                  className="btn btn-sm btn-ghost px-2"
                  onClick={onExportFinals}
                  title="按尺寸/质量导出 JPEG，或原样复制原件到文件夹"
                >
                  <Download size={16} strokeWidth={1.75} /> 导出成品
                </button>
                {aiReady && canScore && (
                  <button
                    className="btn btn-sm btn-ghost px-2"
                    disabled={aiScoring}
                    onClick={onScoreSelected}
                    title="用 AI 给选中的图评分（一次最多 12 张），结果会存进图库；本机模型不计额度"
                  >
                    <Sparkles size={16} strokeWidth={1.75} /> {aiScoring ? '评分中…' : 'AI 评分'}
                  </button>
                )}
                {aiReady && canAutoTag && onAutoTagSelected && (
                  <button
                    className="btn btn-sm btn-ghost px-2"
                    disabled={aiAutoTagging}
                    onClick={onAutoTagSelected}
                    title="AI 分类（自定义模型，最多 12 张）。比本地零样本准；本机模型不计额度，外部服务会计入额度。"
                  >
                    <Tag size={16} strokeWidth={1.75} /> {aiAutoTagging ? '分类中…' : 'AI 分类'}
                  </button>
                )}
                {selectedIds.length >= 2 && (
                  <button
                    className="btn btn-sm btn-ghost px-2"
                    onClick={onStackSelected}
                    title="把选中的照片堆成一组"
                  >
                    <Layers size={16} strokeWidth={1.75} /> 堆叠
                  </button>
                )}
                <button
                  className="btn btn-sm btn-ghost btn-danger px-2"
                  onClick={onDeleteSelected}
                >
                  <Trash2 size={16} strokeWidth={1.75} /> 移除
                </button>
              </div>
            </>
          )}
          {noteOpen && !trashView && (
            <div className="flex w-full items-center gap-2 border-t border-[var(--border)] pt-1.5">
              <input
                className="input h-7 min-w-[160px] flex-1 fs-2"
                placeholder={`写给这 ${selectedIds.length} 张的备注…`}
                value={noteText}
                onChange={(event) => setNoteText(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    void applyNote()
                  }
                  if (event.key === 'Escape') {
                    event.preventDefault()
                    event.stopPropagation()
                    setNoteOpen(false)
                    setNoteText('')
                  }
                }}
                autoFocus
                disabled={noteBusy}
              />
              <div className="flex shrink-0 rounded-lg border border-[var(--border)] p-0.5">
                {[
                  { value: true, label: '追加' },
                  { value: false, label: '替换' }
                ].map((entry) => (
                  <button
                    key={entry.label}
                    className={`h-6 rounded-lg px-2 fs-2 transition-colors ${
                      noteAppend === entry.value
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                        : 'text-[var(--faint)] hover:text-[var(--text)]'
                    }`}
                    onClick={() => setNoteAppend(entry.value)}
                    disabled={noteBusy}
                    title={entry.value ? '接在已有备注后面，空备注直接写入' : '覆盖原有备注'}
                  >
                    {entry.label}
                  </button>
                ))}
              </div>
              <button
                className="btn btn-sm shrink-0 px-2.5"
                disabled={!noteText.trim() || noteBusy}
                onClick={() => void applyNote()}
              >
                {noteBusy ? '写入中…' : '应用'}
              </button>
            </div>
          )}
          <button className="btn btn-sm btn-ghost px-1.5" onClick={onClearSelection} title="取消选择">
            <X size={16} strokeWidth={1.75} />
          </button>
        </div>
      )}
    </div>
  )
}

/**
 * 筛选行专用下拉：原生 select 的弹层高亮由系统画（Windows 是蓝灰），和暖黄强调色不统一，
 * 这里改成自绘。选中项与按钮激活态都用同一套 accent-soft / accent-text，和侧栏选中一致。
 */
function FilterSelect<T extends string | number>({
  id,
  label,
  value,
  defaultValue,
  options,
  onChange,
  open,
  onOpen,
  title
}: {
  id: string
  label: string
  value: T
  defaultValue: T
  options: Array<{ value: T; label: string }>
  onChange: (value: T) => void
  open: boolean
  onOpen: (id: string | null) => void
  title?: string
}) {
  const active = value !== defaultValue
  const current = options.find((option) => option.value === value) ?? options[0]
  return (
    <div className="relative inline-flex items-center">
      <div
        className={`inline-flex h-7 items-center rounded-lg transition-colors ${
          active ? 'bg-[var(--accent-soft)]' : 'bg-[var(--panel)]'
        }`}
      >
        <button
          type="button"
          className={`inline-flex h-7 items-center gap-1 rounded-lg pl-2 fs-2 ${
            active
              ? 'pr-0.5 text-[var(--accent-text)]'
              : 'pr-2 text-[var(--text)] hover:bg-[var(--panel-3)]'
          }`}
          onClick={() => onOpen(open ? null : id)}
          title={title}
          aria-haspopup="listbox"
          aria-expanded={open}
        >
          {active ? current.label : label}
          {open ? (
            <ChevronUp size={14} strokeWidth={1.75} />
          ) : (
            <ChevronDown size={14} strokeWidth={1.75} />
          )}
        </button>
        {/* 单项清除：只清这一项，不牵动其它筛选 */}
        {active && (
          <button
            type="button"
            className="mr-1 grid h-5 w-5 place-items-center rounded-full text-[var(--accent-text)] opacity-60 transition-opacity hover:opacity-100"
            onClick={() => {
              onChange(defaultValue)
              onOpen(null)
            }}
            title={`清除${label}筛选`}
            aria-label={`清除${label}筛选`}
          >
            <X size={12} strokeWidth={2} />
          </button>
        )}
      </div>
      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => onOpen(null)} />
          <div
            role="listbox"
            className="absolute left-0 top-full z-40 mt-1 min-w-[176px] rounded-xl border border-[var(--border)] bg-[var(--panel)] p-1 shadow-[var(--shadow-3)]"
          >
            {options.map((option) => {
              const selected = option.value === value
              return (
                <button
                  key={String(option.value)}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  className={`flex h-7 w-full items-center rounded-lg px-2 text-left fs-2 transition-colors ${
                    selected
                      ? 'bg-[var(--accent-soft)] font-semibold text-[var(--accent-text)]'
                      : 'text-[var(--text)] hover:bg-[var(--panel-2)]'
                  }`}
                  onClick={() => {
                    onChange(option.value)
                    onOpen(null)
                  }}
                >
                  {option.label}
                </button>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
