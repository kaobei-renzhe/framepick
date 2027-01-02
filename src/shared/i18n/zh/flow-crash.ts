// 中文界面字典 · flow-crash 分片（6-G1）：纯数据分片，无任何 import
export const zhFlowCrash = {
  'flow.crash.title': '上次运行异常退出',
  'flow.crash.bodyFatal': '上次运行遇到未处理的错误并已退出。图库数据仍在磁盘上，可以照常继续使用。',
  'flow.crash.bodyGeneric': '上次运行没有正常关闭（可能崩溃、被强制结束或断电）。图库数据仍在磁盘上，可以照常继续使用。',
  'flow.crash.summaryLabel': '错误摘要',
  'flow.crash.hint': '导出诊断包发给开发者，能帮助定位问题：里面是脱敏的运行日志，不含照片、图库路径、API Key 与数据库文件。',
  'flow.crash.exportAction': '导出诊断包…',
  'flow.crash.exporting': '导出中…',
  'flow.crash.openLogDir': '打开日志目录',
  'flow.crash.close': '知道了',
  'flow.crash.exported': '已导出到 {path}（{size}）',
  'flow.crash.exportFailed': '导出失败：{message}',
  'flow.crash.openFailed': '打开日志目录失败：{message}'
} as const
