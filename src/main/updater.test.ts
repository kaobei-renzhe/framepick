import { tmpdir } from 'node:os'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({
  packaged: true,
  handlers: new Map<string, (...args: unknown[]) => void>(),
  checkForUpdates: vi.fn(async () => ({})),
  downloadUpdate: vi.fn(async () => []),
  setFeedURL: vi.fn(),
  logInfo: vi.fn(),
  logWarn: vi.fn()
}))

vi.mock('electron', () => ({
  app: {
    get isPackaged() {
      return state.packaged
    },
    getPath: () => tmpdir()
  }
}))

vi.mock('electron-updater', () => ({
  autoUpdater: {
    autoDownload: true,
    autoInstallOnAppQuit: true,
    allowDowngrade: false,
    on: (event: string, handler: (...args: unknown[]) => void) => {
      state.handlers.set(event, handler)
    },
    setFeedURL: state.setFeedURL,
    checkForUpdates: state.checkForUpdates,
    downloadUpdate: state.downloadUpdate,
    quitAndInstall: vi.fn()
  }
}))

vi.mock('./logger', () => ({
  log: { info: state.logInfo, warn: state.logWarn, error: vi.fn() }
}))

const FEED_ENVS = ['FRAMEPICK_UPDATE_URL', 'PHOTOCOFFER_UPDATE_URL', 'LUNARIS_UPDATE_URL']

async function loadUpdater() {
  return import('./updater')
}

beforeEach(() => {
  vi.resetModules()
  vi.unstubAllEnvs()
  for (const name of FEED_ENVS) delete process.env[name]
  state.packaged = true
  state.handlers.clear()
  state.checkForUpdates.mockClear()
  state.downloadUpdate.mockClear()
  state.setFeedURL.mockClear()
  state.logInfo.mockClear()
  state.logWarn.mockClear()
})

describe('updater', () => {
  it('没配地址时走默认源（打包版启用）', async () => {
    const updater = await loadUpdater()
    expect(updater.DEFAULT_FEED_URL).toBe(
      'https://github.com/kaobei-renzhe/framepick/releases/latest/download'
    )
    expect(updater.updatesEnabled()).toBe(true)
    const status = await updater.checkForUpdates()
    expect(state.setFeedURL).toHaveBeenCalledWith({
      provider: 'generic',
      url: updater.DEFAULT_FEED_URL
    })
    expect(state.checkForUpdates).toHaveBeenCalledTimes(1)
    expect(status.state).toBe('checking')
  })

  it('环境变量覆盖默认源', async () => {
    vi.stubEnv('FRAMEPICK_UPDATE_URL', 'https://mirror.example.com/framepick')
    const updater = await loadUpdater()
    expect(updater.updatesEnabled()).toBe(true)
    const status = await updater.checkForUpdates()
    expect(state.setFeedURL).toHaveBeenCalledWith({
      provider: 'generic',
      url: 'https://mirror.example.com/framepick'
    })
    expect(status.state).toBe('checking')
  })

  it.each(['off', 'none', '0', 'OFF'])(
    'FRAMEPICK_UPDATE_URL=%s 时显式关闭更新检查',
    async (value) => {
      vi.stubEnv('FRAMEPICK_UPDATE_URL', value)
      const updater = await loadUpdater()
      expect(updater.updatesEnabled()).toBe(false)
      const status = await updater.checkForUpdates()
      expect(status.state).toBe('disabled')
      expect(status.message).toBe('更新检查已关闭（FRAMEPICK_UPDATE_URL=off）')
      expect(state.setFeedURL).not.toHaveBeenCalled()
      expect(state.checkForUpdates).not.toHaveBeenCalled()
    }
  )

  it('新变量显式关闭时不再看旧变量', async () => {
    vi.stubEnv('FRAMEPICK_UPDATE_URL', 'off')
    vi.stubEnv('PHOTOCOFFER_UPDATE_URL', 'https://updates.example.com/photocoffer')
    const updater = await loadUpdater()
    expect(updater.updatesEnabled()).toBe(false)
    const status = await updater.checkForUpdates()
    expect(status.state).toBe('disabled')
    expect(state.setFeedURL).not.toHaveBeenCalled()
  })

  it('拒绝非 https 的更新源', async () => {
    vi.stubEnv('LUNARIS_UPDATE_URL', 'http://evil.example.com')
    const updater = await loadUpdater()
    const status = await updater.checkForUpdates()
    expect(status.state).toBe('disabled')
    expect(status.message).toContain('https')
    expect(state.checkForUpdates).not.toHaveBeenCalled()
  })

  it('新变量名 FRAMEPICK_UPDATE_URL 生效', async () => {
    vi.stubEnv('FRAMEPICK_UPDATE_URL', 'https://updates.example.com/framepick')
    const updater = await loadUpdater()
    const status = await updater.checkForUpdates()
    expect(state.setFeedURL).toHaveBeenCalledWith({
      provider: 'generic',
      url: 'https://updates.example.com/framepick'
    })
    expect(status.state).toBe('checking')
  })

  it('旧变量名 PHOTOCOFFER_UPDATE_URL 仍兼容', async () => {
    vi.stubEnv('PHOTOCOFFER_UPDATE_URL', 'https://updates.example.com/photocoffer')
    const updater = await loadUpdater()
    const status = await updater.checkForUpdates()
    expect(state.setFeedURL).toHaveBeenCalledWith({
      provider: 'generic',
      url: 'https://updates.example.com/photocoffer'
    })
    expect(status.state).toBe('checking')
  })

  it('三个变量同时存在时按 新 > 旧 取值；新变量留白时退回旧变量', async () => {
    vi.stubEnv('FRAMEPICK_UPDATE_URL', 'https://updates.example.com/framepick')
    vi.stubEnv('PHOTOCOFFER_UPDATE_URL', 'https://updates.example.com/photocoffer')
    vi.stubEnv('LUNARIS_UPDATE_URL', 'https://updates.example.com/lunaris')
    let updater = await loadUpdater()
    await updater.checkForUpdates()
    expect(state.setFeedURL).toHaveBeenLastCalledWith({
      provider: 'generic',
      url: 'https://updates.example.com/framepick'
    })

    vi.resetModules()
    state.setFeedURL.mockClear()
    vi.stubEnv('FRAMEPICK_UPDATE_URL', '   ')
    updater = await loadUpdater()
    await updater.checkForUpdates()
    expect(state.setFeedURL).toHaveBeenLastCalledWith({
      provider: 'generic',
      url: 'https://updates.example.com/photocoffer'
    })
  })

  it('旧变量名 LUNARIS_UPDATE_URL 仍兼容（已装用户设过）', async () => {
    vi.stubEnv('LUNARIS_UPDATE_URL', 'https://updates.example.com/lunaris')
    const updater = await loadUpdater()
    const status = await updater.checkForUpdates()
    expect(state.setFeedURL).toHaveBeenCalledWith({
      provider: 'generic',
      url: 'https://updates.example.com/lunaris'
    })
    expect(status.state).toBe('checking')
  })

  it('https 地址会发起检查', async () => {
    vi.stubEnv('LUNARIS_UPDATE_URL', 'https://updates.example.com/lunaris')
    const updater = await loadUpdater()
    const status = await updater.checkForUpdates()
    expect(state.setFeedURL).toHaveBeenCalledWith({
      provider: 'generic',
      url: 'https://updates.example.com/lunaris'
    })
    expect(state.checkForUpdates).toHaveBeenCalledTimes(1)
    expect(status.state).toBe('checking')
  })

  it('发现新版本后自动下载并推进状态', async () => {
    vi.stubEnv('LUNARIS_UPDATE_URL', 'https://updates.example.com/lunaris')
    const updater = await loadUpdater()
    updater.installUpdater()

    state.handlers.get('update-available')?.({ version: '0.4.0' })
    expect(state.downloadUpdate).toHaveBeenCalledTimes(1)

    state.handlers.get('download-progress')?.({ percent: 42.4 })
    expect(updater.updateStatus()).toMatchObject({ state: 'downloading', percent: 42 })

    state.handlers.get('update-downloaded')?.({ version: '0.4.0' })
    expect(updater.updateStatus()).toMatchObject({ state: 'downloaded', version: '0.4.0' })
  })

  it('状态机 available → downloading → downloaded 并只在状态切换时写日志', async () => {
    const updater = await loadUpdater()
    updater.installUpdater()

    state.handlers.get('update-available')?.({ version: '0.11.0' })
    expect(state.downloadUpdate).toHaveBeenCalledTimes(1)
    expect(updater.updateStatus()).toMatchObject({ state: 'available', version: '0.11.0' })

    state.handlers.get('download-progress')?.({ percent: 10 })
    state.handlers.get('download-progress')?.({ percent: 42.4 })
    state.handlers.get('download-progress')?.({ percent: 99 })
    expect(updater.updateStatus()).toMatchObject({ state: 'downloading', percent: 99 })

    state.handlers.get('update-downloaded')?.({ version: '0.11.0' })
    expect(updater.updateStatus()).toMatchObject({ state: 'downloaded', version: '0.11.0' })
    expect(state.logInfo.mock.calls).toEqual([
      ['update', '更新状态', { state: 'available', version: '0.11.0' }],
      ['update', '更新状态', { state: 'downloading', version: '' }],
      ['update', '更新状态', { state: 'downloaded', version: '0.11.0' }]
    ])
    expect(JSON.stringify(state.logInfo.mock.calls)).not.toContain('http')
  })

  it('同状态重复检查不重复写状态日志', async () => {
    const updater = await loadUpdater()
    await updater.checkForUpdates()
    await updater.checkForUpdates()
    expect(state.checkForUpdates).toHaveBeenCalledTimes(2)
    expect(state.logInfo).toHaveBeenCalledTimes(1)
    expect(state.logInfo).toHaveBeenCalledWith('update', '更新状态', {
      state: 'checking',
      version: ''
    })
  })

  it('开发模式不检查更新', async () => {
    state.packaged = false
    vi.stubEnv('LUNARIS_UPDATE_URL', 'https://updates.example.com/lunaris')
    const updater = await loadUpdater()
    const status = await updater.checkForUpdates()
    expect(status.state).toBe('disabled')
  })

  it('开发模式即使未设环境变量也不检查', async () => {
    state.packaged = false
    const updater = await loadUpdater()
    expect(updater.updatesEnabled()).toBe(false)
    const status = await updater.checkForUpdates()
    expect(status.state).toBe('disabled')
    expect(status.message).toBe('开发模式下不检查更新')
    expect(state.setFeedURL).not.toHaveBeenCalled()
  })
})
