import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { translate } from '@shared/i18n'
import { errorText, explainError, friendlyError } from './errorHint'

describe('friendlyError', () => {
  it('HEIC/HEVC 报错指向系统解码器安装位置', () => {
    const raw =
      "Error invoking remote method 'import:paths': Error: 无法解码 HEIC（系统缺少 HEVC 图像扩展）"
    const hint = friendlyError(raw)
    expect(hint).toContain('HEIF 图像扩展')
    expect(hint).toContain('设置 → 应用 → 可选功能')
  })

  it('空间不足 / 权限 / 网络 / 下载失败各有对应人话', () => {
    expect(friendlyError('ENOSPC: no space left on device')).toContain('磁盘空间不够')
    expect(friendlyError('EACCES: permission denied')).toContain('没有权限')
    expect(friendlyError('请求失败：ECONNRESET')).toContain('连不上服务')
    expect(friendlyError('模型下载失败：404')).toContain('模型下载失败')
  })

  it('用户主动取消保持原文', () => {
    expect(friendlyError('下载已取消')).toBe('下载已取消')
  })

  it('未知错误原样返回，不吞信息', () => {
    expect(friendlyError('某个没见过的错误')).toBe('某个没见过的错误')
  })

  it('已经是人话时不重复套话', () => {
    const heic = friendlyError('无法解码 HEIC')
    expect(friendlyError(heic)).toBe(heic)
    const network = friendlyError('ECONNRESET')
    expect(friendlyError(network)).toBe(network)
  })

  it('下载失败的人话二次映射保持稳定', () => {
    // download 规则必须先于 network：下载人话里含"网络"，否则二次映射会被换成网络提示
    expect(friendlyError(friendlyError('模型下载失败：404'))).toBe(friendlyError('模型下载失败：404'))
  })

  it('returns English hints when locale is en-US', () => {
    expect(friendlyError('EACCES: permission denied', 'en-US')).toContain('No permission')
    expect(friendlyError('ENOSPC: no space left on device', 'en-US')).toContain('Not enough disk space')
    const downloadHint = translate('zh-CN', 'error.hint.modelDownload')
    expect(friendlyError(downloadHint, 'en-US')).toContain('Model download failed')
    expect(friendlyError('ECONNRESET', 'en-US')).toContain('Cannot reach the service')
    expect(friendlyError('HEIC decode failed', 'en-US')).toContain('HEIF Image Extensions')
    const cancelled = translate('zh-CN', 'shell.toolbar.clearSelection')
    expect(friendlyError(cancelled, 'en-US')).toBe(cancelled)
    expect(friendlyError('boom', 'en-US')).toBe('boom')
  })
})

describe('errorText / explainError', () => {
  it('剥掉 IPC 前缀与 Error: 前缀', () => {
    expect(errorText(new Error("Error invoking remote method 'x': Error: boom"))).toBe('boom')
  })

  it('非 Error 输入也能取出文本', () => {
    expect(errorText('直接字符串')).toBe('直接字符串')
    expect(errorText(undefined)).toBe('')
  })

  it('explainError 组合清洗与映射', () => {
    expect(
      explainError(new Error("Error invoking remote method 'import:paths': Error: 无法解码 HEIC"))
    ).toContain('HEIF 图像扩展')
    expect(explainError(new Error('boom'))).toBe('boom')
  })
})

describe('渲染层错误处理守卫', () => {
  it('不再手写错误清洗或直出 Error.message', () => {
    const root = fileURLToPath(new URL('..', import.meta.url))
    const files: string[] = []
    const walk = (dir: string): void => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = join(dir, entry.name)
        if (entry.isDirectory()) walk(full)
        else if (/\.(tsx|ts)$/.test(entry.name) && !/\.test\./.test(entry.name)) files.push(full)
      }
    }
    walk(root)
    const offenders: string[] = []
    for (const file of files) {
      if (file.endsWith(`${join('lib', 'errorHint.ts')}`)) continue
      const text = readFileSync(file, 'utf8')
      if (
        /as Error\)\??\.message/.test(text) ||
        text.includes('Error invoking remote method') ||
        /function (?:errorText|cleanError|explainError)\(/.test(text)
      ) {
        offenders.push(file.slice(root.length + 1))
      }
    }
    expect(offenders).toEqual([])
  })
})
