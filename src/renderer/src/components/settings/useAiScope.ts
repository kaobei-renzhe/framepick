import { useEffect, useState } from 'react'

/** 「AI 作用的照片」范围：星级门槛与文件夹范围，保存逻辑与原实现一致 */
export function useAiScope() {
  const [scoreMinRating, setScoreMinRating] = useState<number | null>(null)
  const [scoreCounts, setScoreCounts] = useState<{ matched: number; total: number } | null>(null)
  /** AI 作用的照片的文件夹范围；null = 还没读回来 */
  const [scopeFolders, setScopeFolders] = useState<number[] | null>(null)
  const [scoreBusy, setScoreBusy] = useState(false)

  useEffect(() => {
    void window.api
      .getAiScoreMinRating()
      .then(setScoreMinRating)
      .catch(() => setScoreMinRating(0))
    void window.api
      .getAiFolderIds()
      .then(setScopeFolders)
      .catch(() => setScopeFolders([]))
    void window.api
      .aiScoreCandidates()
      .then(setScoreCounts)
      .catch(() => setScoreCounts(null))
  }, [])

  /** 改 AI 评分的星级门槛：存主进程配置，顺手刷新当前范围内可评分的张数 */
  const changeScoreRating = async (value: number): Promise<void> => {
    if (scoreBusy) return
    setScoreBusy(true)
    try {
      const saved = await window.api.saveAiScoreMinRating(value)
      setScoreMinRating(saved)
      setScoreCounts(await window.api.aiScoreCandidates())
    } catch {
      /* 保存失败保持原值，下次打开设置再读 */
    } finally {
      setScoreBusy(false)
    }
  }

  /** 改 AI 作用的照片的文件夹范围：空数组表示全部文件夹 */
  const changeScopeFolders = async (next: number[]): Promise<void> => {
    if (scoreBusy) return
    setScoreBusy(true)
    try {
      const saved = await window.api.saveAiFolderIds(next)
      setScopeFolders(saved)
      setScoreCounts(await window.api.aiScoreCandidates())
    } catch {
      /* 保存失败保持原值 */
    } finally {
      setScoreBusy(false)
    }
  }

  /** 点一下切换选中：已选就取消，没选就加上 */
  const toggleFolder = (id: number): number[] => {
    const current = scopeFolders ?? []
    return current.includes(id) ? current.filter((value) => value !== id) : [...current, id]
  }

  return {
    scoreMinRating,
    scoreCounts,
    scopeFolders,
    scoreBusy,
    changeScoreRating,
    changeScopeFolders,
    toggleFolder
  }
}
