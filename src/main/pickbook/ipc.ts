import { join } from 'node:path'
import type { PickExportFormat } from '../../shared/types'

export { cancelActivePickbook } from './pdf'

export interface PickbookSaveSpecInput {
  format: PickExportFormat
  title: string
  client: string
  token: string
  startDir: string
}

export interface PickbookSaveSpec {
  title: string
  defaultPath: string
  filters: Array<{ name: string; extensions: string[] }>
}

/** 文件名安全化：去掉 Windows 不认的字符与控制字符、去尾部点与空格，空则回退「选片」 */
export function safePickbookName(name: string): string {
  const cleaned = name
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-')
    .replace(/\s+/g, ' ')
    .replace(/[. ]+$/g, '')
    .trim()
  return (cleaned || '选片').slice(0, 60)
}

/** 保存对话框参数：html 与既有行为一致；pdf 标题、filter 与默认名另算 */
export function pickbookSaveSpec({
  format,
  title,
  client,
  token,
  startDir
}: PickbookSaveSpecInput): PickbookSaveSpec {
  if (format === 'pdf') {
    const clientName = client.trim() ? `${safePickbookName(client.trim())}-` : ''
    return {
      title: '保存选片册',
      defaultPath: join(startDir, `选片册-${clientName}${token}.pdf`),
      filters: [{ name: 'PDF 文档', extensions: ['pdf'] }]
    }
  }
  return {
    title: '保存浏览页',
    defaultPath: join(startDir, `${safePickbookName(title || '选片')}-${token}.html`),
    filters: [{ name: '网页', extensions: ['html'] }]
  }
}
