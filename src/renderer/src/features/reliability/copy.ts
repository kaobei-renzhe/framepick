export const CRASH_GUIDE_COPY = {
  title: '上次运行异常退出',
  bodyFatal: '上次运行遇到未处理的错误并已退出。图库数据仍在磁盘上，可以照常继续使用。',
  bodyGeneric: '上次运行没有正常关闭（可能崩溃、被强制结束或断电）。图库数据仍在磁盘上，可以照常继续使用。',
  summaryLabel: '错误摘要',
  hint: '导出诊断包发给开发者，能帮助定位问题：里面是脱敏的运行日志，不含照片、图库路径、API Key 与数据库文件。',
  exportAction: '导出诊断包…',
  exporting: '导出中…',
  openLogDir: '打开日志目录',
  close: '知道了',
  exported: (path: string, size: string) => `已导出到 ${path}（${size}）`,
  exportFailed: (message: string) => `导出失败：${message}`,
  openFailed: (message: string) => `打开日志目录失败：${message}`
}
