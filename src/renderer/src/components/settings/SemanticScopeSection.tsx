import type { Folder } from '@shared/types'
import type { useAiScope } from './useAiScope'
import { Note, Section } from './shared'
import {
  SEMANTIC_SCOPE_DESC,
  SEMANTIC_SCOPE_FOLDER_DESC,
  SEMANTIC_SCOPE_VISIBLE_DESC
} from './copy'

interface SemanticScopeSectionProps {
  folders: Folder[]
  state: ReturnType<typeof useAiScope>
}

const CHIP_ACTIVE =
  'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
const CHIP_IDLE = 'border-[var(--border)] bg-[var(--panel)] text-[var(--faint)]'

/** AI 作用的照片：星级范围、文件夹范围与范围计数；保存逻辑与原实现一致 */
export function SemanticScopeSection({ folders, state }: SemanticScopeSectionProps) {
  const {
    scoreMinRating,
    scoreCounts,
    scopeFolders,
    scoreBusy,
    changeScoreRating,
    changeScopeFolders,
    toggleFolder
  } = state

  return (
    <Section title="AI 作用的照片">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] px-3 py-2.5 space-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {[{ value: 0, label: '全部照片' }]
            .concat([1, 2, 3, 4, 5].map((n) => ({ value: n, label: '★'.repeat(n) })))
            .map((option) => {
              const active = (scoreMinRating ?? 0) === option.value
              return (
                <button
                  key={option.value}
                  type="button"
                  className={`h-[26px] px-2 rounded-lg border fs-2 transition-colors ${
                    active ? CHIP_ACTIVE : CHIP_IDLE
                  }`}
                  disabled={scoreBusy || scoreMinRating === null}
                  aria-pressed={active}
                  onClick={() => void changeScoreRating(option.value)}
                >
                  {option.label}
                </button>
              )
            })}
        </div>
        <Note>{SEMANTIC_SCOPE_DESC}</Note>
        <Note>{SEMANTIC_SCOPE_VISIBLE_DESC}</Note>
        <Note>
          当前有 {scoreCounts ? `${scoreCounts.matched} / ${scoreCounts.total} 张` : '正在读取…'}
          在范围内（星级：{scoreMinRating ? `≥ ${scoreMinRating} 星` : '不限'}；文件夹：
          {(scopeFolders ?? []).length > 0 ? `${(scopeFolders ?? []).length} 个` : '全部'}）
        </Note>

        <div className="mt-1 fs-2 text-[var(--faint)]">文件夹范围</div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            className={`h-[26px] px-2 rounded-lg border fs-2 transition-colors ${
              (scopeFolders ?? []).length === 0 ? CHIP_ACTIVE : CHIP_IDLE
            }`}
            onClick={() => void changeScopeFolders([])}
            disabled={scopeFolders === null}
          >
            全部文件夹
          </button>
          {folders.map((folder) => {
            const active = (scopeFolders ?? []).includes(folder.id)
            return (
              <button
                key={folder.id}
                type="button"
                className={`h-[26px] px-2 rounded-lg border fs-2 transition-colors ${
                  active ? CHIP_ACTIVE : CHIP_IDLE
                }`}
                onClick={() => void changeScopeFolders(toggleFolder(folder.id))}
                disabled={scopeFolders === null}
                title={`${folder.name} · ${folder.count} 张`}
              >
                {folder.name}
              </button>
            )
          })}
          {folders.length === 0 && (
            <Note>还没有文件夹。先在左侧新建文件夹，就能在这里限定范围</Note>
          )}
        </div>
        <Note>{SEMANTIC_SCOPE_FOLDER_DESC}</Note>
      </div>
    </Section>
  )
}
