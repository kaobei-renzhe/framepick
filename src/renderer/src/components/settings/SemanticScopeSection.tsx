import type { Folder } from '@shared/types'
import { useI18n } from '../../hooks/useI18n'
import type { useAiScope } from './useAiScope'
import { Note, Section } from './shared'

interface SemanticScopeSectionProps {
  folders: Folder[]
  state: ReturnType<typeof useAiScope>
}

const CHIP_ACTIVE =
  'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
const CHIP_IDLE = 'border-[var(--border)] bg-[var(--panel)] text-[var(--faint)]'

/** AI 作用的照片：星级范围、文件夹范围与范围计数；保存逻辑与原实现一致 */
export function SemanticScopeSection({ folders, state }: SemanticScopeSectionProps) {
  const { t } = useI18n()
  const {
    scoreMinRating,
    scoreCounts,
    scopeFolders,
    scoreBusy,
    changeScoreRating,
    changeScopeFolders,
    toggleFolder
  } = state
  const count = scoreCounts
    ? t('settings.semantic.scopeCount', { matched: scoreCounts.matched, total: scoreCounts.total })
    : t('settings.semantic.loading')
  const rating = scoreMinRating
    ? t('settings.semantic.scopeRatingAtLeast', { n: scoreMinRating })
    : t('settings.semantic.scopeRatingAny')
  const folderCount = (scopeFolders ?? []).length
  const foldersText =
    folderCount > 0
      ? t('settings.semantic.scopeFolderCount', { count: folderCount })
      : t('settings.semantic.scopeFolderAll')

  return (
    <Section title={t('settings.semantic.scopeSection')}>
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] px-3 py-2.5 space-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {[{ value: 0, label: t('settings.semantic.scopeAllPhotos') }]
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
        <Note>{t('settings.semantic.scopeDesc')}</Note>
        <Note>{t('settings.semantic.scopeVisibleDesc')}</Note>
        <Note>
          {t('settings.semantic.scopeSummary', { count, rating, folders: foldersText })}
        </Note>

        <div className="mt-1 fs-2 text-[var(--faint)]">{t('settings.semantic.scopeFolderSection')}</div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            className={`h-[26px] px-2 rounded-lg border fs-2 transition-colors ${
              (scopeFolders ?? []).length === 0 ? CHIP_ACTIVE : CHIP_IDLE
            }`}
            onClick={() => void changeScopeFolders([])}
            disabled={scopeFolders === null}
          >
            {t('settings.semantic.scopeAllFolders')}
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
                title={t('settings.semantic.folderChipTitle', {
                  name: folder.name,
                  count: folder.count
                })}
              >
                {folder.name}
              </button>
            )
          })}
          {folders.length === 0 && <Note>{t('settings.semantic.scopeNoFolders')}</Note>}
        </div>
        <Note>{t('settings.semantic.scopeFolderDesc')}</Note>
      </div>
    </Section>
  )
}
