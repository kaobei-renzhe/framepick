import { useEffect, useState } from 'react'
import type { XmpProgress, XmpSettings } from '@shared/types'
import { explainError } from '../../lib/errorHint'


/** 写入照片信息（.xmp）：开关与全量导出 / 检查外部修改，逻辑与原实现一致 */
export function useXmpSettings() {
  const [xmp, setXmp] = useState<XmpSettings | null>(null)
  const [xmpBusy, setXmpBusy] = useState(false)
  const [xmpMsg, setXmpMsg] = useState<string | null>(null)
  const [xmpProgress, setXmpProgress] = useState<XmpProgress | null>(null)

  useEffect(() => {
    void window.api
      .getXmpSettings()
      .then(setXmp)
      .catch(() => setXmp({ enabled: false, ignoreExternal: false }))
  }, [])

  // 下载进度由主进程推送，设置页打开时保持同步
  useEffect(() => window.api.onXmpProgress(setXmpProgress), [])

  /** 存 XMP 开关；关闭只影响后续自动写入，不删已有侧车 */
  const changeXmp = async (patch: Partial<XmpSettings>): Promise<void> => {
    if (!xmp) return
    try {
      const next = await window.api.saveXmpSettings(patch)
      setXmp(next)
      setXmpMsg(
        patch.enabled === false
          ? '已关闭，已有 .xmp 文件不会删除'
          : patch.enabled === true
            ? '已开启，之后改星级/旗标/标签会自动写入'
            : '设置已保存'
      )
    } catch {
      setXmpMsg('保存 XMP 设置失败')
    }
  }

  const exportAllXmp = async (): Promise<void> => {
    if (xmpBusy) return
    const ok = await window.api.confirm(
      '为所有照片写入 .xmp 文件？',
      '会在原图旁边生成 .xmp 文件，不改原图；RAW + JPEG 配对只写 RAW。图库很大时需要等一会儿。'
    )
    if (!ok) return
    setXmpBusy(true)
    setXmpMsg(null)
    setXmpProgress(null)
    try {
      const result = await window.api.xmpExportAll()
      setXmpMsg(
        `已写 ${result.written} 张${result.skipped ? ` · 跳过 ${result.skipped} 张` : ''}${
          result.failed ? ` · 失败 ${result.failed} 张（多为只读盘）` : ''
        }`
      )
    } catch (error) {
      setXmpMsg(`导出 XMP 失败：${explainError(error)}`)
    } finally {
      setXmpBusy(false)
      setXmpProgress(null)
    }
  }

  const checkXmp = async (): Promise<void> => {
    if (xmpBusy) return
    setXmpBusy(true)
    setXmpMsg(null)
    setXmpProgress(null)
    try {
      const result = await window.api.xmpCheckConflicts()
      if (result.ignored) {
        setXmpMsg('已设置忽略外部修改，不再检查')
        return
      }
      if (result.conflicts.length === 0) {
        setXmpMsg(`检查了 ${result.scanned} 张，没有发现外部修改`)
        return
      }
      const ok = await window.api.confirm(
        `发现 ${result.conflicts.length} 张在别的软件里改过，要导入吗？`,
        '会覆盖星级、旗标、备注，标签只增不减；不导入就保持拾帧现在的判断。'
      )
      if (!ok) {
        setXmpMsg(`发现 ${result.conflicts.length} 张外部修改，已跳过`)
        return
      }
      const imported = await window.api.xmpImportConflicts(
        result.conflicts.map((item) => item.itemId)
      )
      setXmpMsg(
        `已导入 ${imported.imported} 张${imported.failed ? ` · ${imported.failed} 张失败` : ''}`
      )
    } catch (error) {
      setXmpMsg(`检查外部修改失败：${explainError(error)}`)
    } finally {
      setXmpBusy(false)
      setXmpProgress(null)
    }
  }

  return { xmp, xmpBusy, xmpMsg, xmpProgress, changeXmp, exportAllXmp, checkXmp }
}
