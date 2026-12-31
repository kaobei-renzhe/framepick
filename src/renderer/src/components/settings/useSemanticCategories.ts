import { useEffect, useState } from 'react'
import type { AutoTagCategory } from '@shared/types'
import { explainError } from '../../lib/errorHint'

interface CategoryParams {
  /** 当前是否停在语义搜图页 */
  active: boolean
  library: string | null
}

/** 分类类目：按图库隔离，进入语义搜图页或换图库时重新读（与原 useEffect 依赖一致） */
export function useSemanticCategories({ active, library }: CategoryParams) {
  const [tagCategories, setTagCategories] = useState<AutoTagCategory[] | null>(null)
  const [categoryDraft, setCategoryDraft] = useState('')
  const [categoryEditing, setCategoryEditing] = useState<{ from: string; to: string } | null>(null)
  const [categoryBusy, setCategoryBusy] = useState(false)
  const [categoryMsg, setCategoryMsg] = useState('')
  const [categoryError, setCategoryError] = useState(false)

  useEffect(() => {
    if (!active) return
    let alive = true
    void window.api
      .autoTagCategories()
      .then((list) => {
        if (alive) setTagCategories(list)
      })
      .catch(() => {
        if (alive) setTagCategories([])
      })
    return () => {
      alive = false
    }
  }, [active, library])

  const addCategory = async (): Promise<void> => {
    const name = categoryDraft.trim()
    if (!name || categoryBusy) return
    setCategoryBusy(true)
    setCategoryMsg('')
    setCategoryError(false)
    try {
      setTagCategories(await window.api.addTagCategory(name))
      setCategoryDraft('')
    } catch (error) {
      setCategoryError(true)
      setCategoryMsg(explainError(error))
    } finally {
      setCategoryBusy(false)
    }
  }

  const commitCategoryRename = async (): Promise<void> => {
    if (!categoryEditing || categoryBusy) return
    const to = categoryEditing.to.trim()
    if (!to) return
    setCategoryBusy(true)
    setCategoryMsg('')
    setCategoryError(false)
    try {
      setTagCategories(await window.api.renameTagCategory(categoryEditing.from, to))
      setCategoryEditing(null)
    } catch (error) {
      setCategoryError(true)
      setCategoryMsg(explainError(error))
    } finally {
      setCategoryBusy(false)
    }
  }

  const removeCategory = async (name: string): Promise<void> => {
    if (categoryBusy) return
    setCategoryBusy(true)
    setCategoryMsg('')
    setCategoryError(false)
    try {
      const count = await window.api.countTagCategory(name)
      const ok = await window.api.confirm(
        `删除类目「${name}」？`,
        count > 0
          ? `「${name}」下有 ${count} 张自动标注照片，删除后它们会变成未分类；手动打的同名标签会保留。自动标注数据仍保留在库里。`
          : '删除后这个类目会从列表里消失；手动打的同名标签会保留。'
      )
      if (!ok) return
      const result = await window.api.removeTagCategory(name)
      setTagCategories(result.categories)
      setCategoryMsg(
        result.removed > 0
          ? `已删除「${name}」，${result.removed} 张自动标注照片显示为未分类`
          : `已删除「${name}」`
      )
    } catch (error) {
      setCategoryError(true)
      setCategoryMsg(explainError(error))
    } finally {
      setCategoryBusy(false)
    }
  }

  return {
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
  }
}
