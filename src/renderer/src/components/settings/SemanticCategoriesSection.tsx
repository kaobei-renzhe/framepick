import { TAG_CATEGORY_LIMIT, TAG_CATEGORY_NAME_LIMIT } from '@shared/tagCategories'
import { Button } from '../ui'
import type { useSemanticCategories } from './useSemanticCategories'
import { Note, Section } from './shared'
import { SEMANTIC_CATEGORY_DESC } from './copy'

interface SemanticCategoriesSectionProps {
  state: ReturnType<typeof useSemanticCategories>
}

/** 分类类目：列表、改名、删除、新增；上限 / 隔离 / 同步等细节在高级设置 */
export function SemanticCategoriesSection({ state }: SemanticCategoriesSectionProps) {
  const {
    tagCategories,
    categoryDraft,
    categoryEditing,
    categoryBusy,
    categoryMsg,
    categoryError,
    setCategoryDraft,
    setCategoryEditing,
    addCategory,
    commitCategoryRename,
    removeCategory
  } = state

  return (
    <Section
      title="分类类目"
      hint={
        <>
          {tagCategories ? `${tagCategories.length} / ${TAG_CATEGORY_LIMIT}` : '…'} · 按当前图库保存
        </>
      }
    >
      <Note>{SEMANTIC_CATEGORY_DESC}</Note>
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] divide-y divide-[var(--border)]">
        {!tagCategories ? (
          <div className="px-3 py-2">
            <Note>正在读取…</Note>
          </div>
        ) : (
          tagCategories.map((category) => (
            <div key={category.name} className="px-3 py-2">
              {categoryEditing?.from === category.name ? (
                <div className="flex items-center gap-1.5">
                  <input
                    className="input h-7 min-w-0 flex-1 fs-2"
                    aria-label="新类目名"
                    value={categoryEditing.to}
                    autoFocus
                    maxLength={TAG_CATEGORY_NAME_LIMIT}
                    onChange={(event) =>
                      setCategoryEditing((current) =>
                        current ? { ...current, to: event.target.value } : current
                      )
                    }
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') void commitCategoryRename()
                      if (event.key === 'Escape') setCategoryEditing(null)
                    }}
                  />
                  <Button
                    size="sm"
                    className="px-2"
                    disabled={categoryBusy}
                    onClick={() => void commitCategoryRename()}
                  >
                    保存
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="px-2"
                    onClick={() => setCategoryEditing(null)}
                  >
                    取消
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ background: category.color }}
                  />
                  <span className="min-w-0 flex-1 truncate fs-2 text-[var(--text)]">
                    {category.name}
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="px-2 fs-1"
                    disabled={categoryBusy}
                    onClick={() => setCategoryEditing({ from: category.name, to: category.name })}
                  >
                    改名
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    className="px-2 fs-1"
                    disabled={categoryBusy || (tagCategories?.length ?? 0) <= 1}
                    title={
                      (tagCategories?.length ?? 0) <= 1 ? '至少要保留一个类目' : '删除类目'
                    }
                    onClick={() => void removeCategory(category.name)}
                  >
                    删除
                  </Button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
      <div className="flex items-center gap-1.5">
        <input
          className="input h-7 min-w-0 flex-1 fs-2"
          aria-label="新类目名"
          placeholder={`新类目名（最多 ${TAG_CATEGORY_NAME_LIMIT} 字）`}
          value={categoryDraft}
          maxLength={TAG_CATEGORY_NAME_LIMIT}
          disabled={categoryBusy || (tagCategories?.length ?? 0) >= TAG_CATEGORY_LIMIT}
          onChange={(event) => setCategoryDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') void addCategory()
          }}
        />
        <Button
          size="sm"
          className="px-2"
          disabled={
            categoryBusy || !categoryDraft.trim() || (tagCategories?.length ?? 0) >= TAG_CATEGORY_LIMIT
          }
          title={
            (tagCategories?.length ?? 0) >= TAG_CATEGORY_LIMIT
              ? `最多 ${TAG_CATEGORY_LIMIT} 个类目`
              : '新增类目'
          }
          onClick={() => void addCategory()}
        >
          新增
        </Button>
      </div>
      {categoryMsg && (
        <Note tone={categoryError ? 'danger' : 'accent'}>{categoryMsg}</Note>
      )}
    </Section>
  )
}
