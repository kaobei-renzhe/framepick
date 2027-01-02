import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { translate } from '@shared/i18n'
import { LLM_CAPABILITY_IDS } from '@shared/llm'
import { AGENT_ERROR_CODES, agentErrorKey } from './agentConnection'
import { CAPABILITY_SHORT_KEY, CAPABILITY_TITLE_KEY } from './llmText'

const SETTINGS_DIR = fileURLToPath(new URL('.', import.meta.url))
const COMPONENTS_DIR = fileURLToPath(new URL('..', import.meta.url))

function settingsSources(): Array<{ file: string; text: string }> {
  const files = readdirSync(SETTINGS_DIR)
    .filter((name) => /\.(tsx?|ts)$/.test(name) && !/\.test\.ts$/.test(name))
    .map((name) => join(SETTINGS_DIR, name))
  files.push(join(COMPONENTS_DIR, 'SettingsDialog.tsx'))
  return files.map((file) => ({ file, text: readFileSync(file, 'utf8') }))
}

describe('设置页关键文案与边界', () => {
  it('大模型参数展示名使用人话术语，说明与占位保留', () => {
    expect(translate('zh-CN', 'settings.llm.temperatureLabel')).toContain('回答灵活度')
    expect(translate('zh-CN', 'settings.llm.temperatureDesc')).toContain('越低越稳定，越高越有变化')
    expect(translate('zh-CN', 'settings.llm.temperaturePlaceholder')).toBe('评分 0.2 / 研读 0.65'); expect(translate('zh-CN', 'settings.llm.maxTokensLabel')).toContain('单次回答长度上限')
    expect(translate('zh-CN', 'settings.llm.maxTokensDesc')).toContain('不是照片数量，也不是固定生成字数'); expect(translate('zh-CN', 'settings.llm.maxTokensPlaceholder')).toBe('评分 400 / 建议 800')
    for (const id of LLM_CAPABILITY_IDS) {
      expect(translate('zh-CN', CAPABILITY_SHORT_KEY[id]).length).toBeGreaterThan(0)
      expect(translate('zh-CN', CAPABILITY_TITLE_KEY[id]).length).toBeGreaterThan(0)
    }
  })

  it('AI 助手接入页主区、空态与边界口径统一', () => {
    expect(translate('zh-CN', 'settings.agent.pageTitle')).toBe('让 AI 助手管理图库')
    expect(translate('zh-CN', 'settings.agent.intro')).toContain('这和「大模型」设置页是两回事')
    expect(translate('zh-CN', 'settings.agent.enableLabel')).toBe('允许外部助手连接拾帧'); expect(translate('zh-CN', 'settings.agent.writeLabel')).toBe('允许整理照片信息')
    expect(translate('zh-CN', 'settings.agent.writeOffNotice')).toBe('当前仅可查看和搜索；整理类操作会被拒绝。')
    expect(translate('zh-CN', 'settings.agent.emptyAudit')).toBe('还没有 AI 助手调用记录。连接成功后，这里会显示最近 20 条调用。')
    const boundary = translate('zh-CN', 'settings.agent.boundary'); expect(boundary).toContain('13 个工具：7 个只读 + 6 个整理'); expect(boundary).toContain('不动磁盘原图、不写 XMP、不进撤销栈')
    const oldKeyNote = translate('zh-CN', 'settings.agent.oldKeyNote'); expect(oldKeyNote).toContain('cunzhao'); expect(oldKeyNote).toContain('framepick')
    expect([translate('zh-CN', 'settings.agent.client.trae.name'), translate('zh-CN', 'settings.agent.client.workbuddy.name'),
      translate('zh-CN', 'settings.agent.client.codex.name'), translate('zh-CN', 'settings.agent.client.other.name')
    ]).toEqual(['Trae', 'WorkBuddy', 'Codex', '其他支持 MCP 的客户端'])
    expect(AGENT_ERROR_CODES).toHaveLength(8)
    for (const code of AGENT_ERROR_CODES) expect(translate('zh-CN', agentErrorKey(code))).toBeTruthy()
  })

  it('设置页范围内无原生 select，无旧称呼，人像文案不承诺通用物体检测', () => {
    for (const { file, text } of settingsSources()) {
      expect(text, `${file} 不应含原生 <select`).not.toMatch(/<select[\s>]/)
      expect(text, `${file} 不应出现「外部 Agent」`).not.toContain('外部 Agent')
    }
    const portraitCopy = `${translate('zh-CN', 'settings.semantic.portraitDesc')}${translate('zh-CN', 'settings.semantic.portraitScope')}`
    expect(portraitCopy).toContain('person'); expect(portraitCopy).not.toMatch(/车辆|动物|家具|通用物体/)
    expect(translate('zh-CN', 'settings.semantic.categoryDetail')).toContain('上限 30 个'); expect(translate('zh-CN', 'settings.semantic.categoryDetail')).toContain('12 字')
    expect(translate('zh-CN', 'settings.about.uninstallNote')).toContain('卸载拾帧不会删除以上任何文件')
  })

  it('本地使用统计说明、按钮与匿名口径文案齐全', () => {
    expect(translate('zh-CN', 'settings.about.metricsDesc')).toContain('不会上传'); expect(translate('zh-CN', 'settings.about.metricsDesc')).toContain('不含照片、文件名、路径、账号或会话内容')
    expect(translate('zh-CN', 'settings.about.metricsLoading')).toBe('正在读取本地统计…'); expect(translate('zh-CN', 'settings.about.metricsExportJson')).toBe('导出 JSON…')
    expect(translate('zh-CN', 'settings.about.metricsExportCsv')).toBe('导出 CSV…'); expect(translate('zh-CN', 'settings.about.metricsClear')).toBe('清空统计')
    expect(translate('zh-CN', 'settings.about.metricsClearConfirm')).toBe('确认清空？')
    expect(translate('zh-CN', 'settings.about.metricsExported', { path: '/tmp/a.json', size: '1 KB' })).toBe('已导出到 /tmp/a.json（1 KB）'); expect(translate('zh-CN', 'settings.about.metricsCleared')).toBe('已清空本地统计')
  })

  it('写权限二次确认与审计导出文案齐全，confirm_denied 有明确说明', () => {
    expect(translate('zh-CN', 'settings.agent.writeConfirmTitle')).toBe('允许 AI 助手整理照片信息？'); expect(translate('zh-CN', 'settings.agent.writeConfirmTitle')).toContain('允许')
    expect(translate('zh-CN', 'settings.agent.writeConfirmBody')).toContain('不动磁盘原图、不写 XMP、不进撤销栈')
    expect([translate('zh-CN', 'settings.agent.writeItem.tags'), translate('zh-CN', 'settings.agent.writeItem.rating'),
      translate('zh-CN', 'settings.agent.writeItem.flag'), translate('zh-CN', 'settings.agent.writeItem.folder'),
      translate('zh-CN', 'settings.agent.writeItem.note'), translate('zh-CN', 'settings.agent.writeItem.smartFolder')]).toEqual(['标签', '星级', '旗标', '文件夹归属', '备注', '智能文件夹'])
    expect(translate('zh-CN', 'settings.agent.writeConfirmCancel')).toBe('取消'); expect(translate('zh-CN', 'settings.agent.writeConfirmOk')).toBe('确认开启')
    expect(translate('zh-CN', 'settings.agent.auditExport')).toBe('导出审计日志…')
    expect(translate('zh-CN', 'settings.agent.auditExported', { path: '/tmp/a.jsonl', size: '2 KB', count: 3 })).toBe('已导出到 /tmp/a.jsonl（2 KB · 3 条）')
    expect(AGENT_ERROR_CODES).toContain('confirm_denied')
    expect(translate('zh-CN', agentErrorKey('confirm_denied'))).toContain('应用内确认')
  })
})
