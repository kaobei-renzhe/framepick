import { readFileSync, rmSync, statSync } from 'node:fs'
import { basename, join } from 'node:path'
import { app } from 'electron'
import type { DiagnosticExportResult } from '../shared/types'
import { currentLogFile, redact } from './logger'
import { ZipWriter } from './zip'

/** 与 logger 的轮转份数保持一致；日志是纯文本，不涉及用户照片 */
const ROTATED_LOGS = 4

/**
 * 诊断包只收运行环境与日志。
 * 路径统一走 logger 的脱敏，避免把系统用户名带进发给开发者的压缩包。
 */
function buildDiagnosticInfo(): Record<string, string> {
  const userData = app.getPath('userData')
  return {
    version: app.getVersion(),
    userData: redact(userData),
    modelsDir: redact(join(userData, 'models')),
    exportedAt: new Date().toISOString(),
    platform: process.platform,
    arch: process.arch,
    electron: process.versions.electron ?? '',
    node: process.versions.node
  }
}

function readIfExists(file: string): Buffer | null {
  try {
    return readFileSync(file)
  } catch {
    // 日志不存在、被占用都只意味着少一份文件，不影响导出
    return null
  }
}

/**
 * 导出脱敏诊断包：当前日志 + 轮转日志 + diagnostic.json。
 * 日志读失败就跳过；写 zip 失败必须抛出，这是用户主动点的操作，不能静默吞掉。
 */
export function exportDiagnostic(targetZip: string): DiagnosticExportResult {
  const logFile = currentLogFile()
  const files: Array<{ name: string; data: Buffer }> = []

  const current = readIfExists(logFile)
  if (current) files.push({ name: basename(logFile), data: current })
  for (let index = 1; index <= ROTATED_LOGS; index++) {
    const rotated = readIfExists(`${logFile}.${index}`)
    if (rotated) files.push({ name: `${basename(logFile)}.${index}`, data: rotated })
  }

  const writer = new ZipWriter(targetZip)
  try {
    for (const file of files) writer.addFile(file.name, file.data, true)
    writer.addFile(
      'diagnostic.json',
      Buffer.from(JSON.stringify(buildDiagnosticInfo(), null, 2), 'utf8'),
      true
    )
    writer.finish()
  } catch (error) {
    // 先关句柄再删：Windows 上 fd 未关时 rmSync 删不掉半截 zip
    writer.abort()
    try {
      rmSync(targetZip, { force: true })
    } catch {
      /* 清理失败不掩盖原始错误 */
    }
    throw error
  }

  return { path: targetZip, bytes: statSync(targetZip).size }
}
