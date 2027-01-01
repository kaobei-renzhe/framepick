/** 更新胶囊全部用户可见文案 */
export const UPDATE_COPY = {
  available: (version?: string) =>
    version ? `发现新版本 v${version}，正在下载…` : '发现新版本，正在下载…',
  downloading: (percent: number) => `正在下载新版本 ${percent}%`,
  downloaded: (version?: string) =>
    version ? `新版本 v${version} 已就绪 · 重启安装` : '新版本已就绪 · 重启安装',
  restartHint: '重启并安装新版本'
}
