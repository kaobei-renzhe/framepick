/** 设置页关键文案集中存放：方便测试断言与避免多处改漏，不改任何业务口径 */

export const AGENT_ERROR_CODES = [
  'disabled',
  'forbidden',
  'unknown_tool',
  'invalid_params',
  'not_found',
  'timeout',
  'internal',
  'confirm_denied'
]
export const SEMANTIC_PURPOSE = '管理本机语义模型、人像检测与自动归类范围。'
export const SEMANTIC_MODEL_DESC = '语义搜图与找相似用本机模型完成，照片不上传。'
export const SEMANTIC_MODEL_DETAIL =
  '换模型不会删旧索引，但要重建后才能搜图和分类。SigLIP 2 的中文分类实测更弱，建议先小范围对比。'
export const SEMANTIC_PORTRAIT_DESC =
  '不导入也能用人像工作台：跑过一次「自动归类」后，会按「人像」类目做粗筛；导入专用检测模型后判断更精确。'
export const SEMANTIC_PORTRAIT_SCOPE =
  '人像检测只筛选并使用 person（人像）类结果，不做 person 之外的其他类别识别；即使模型权重支持更多类别，也不会扩展产品功能范围，上传其他模型同样只取 person 类结果。'
export const SEMANTIC_AUTO_INDEX_DESC = '空闲且插电后自动开始，你一操作就暂停。'
export const SEMANTIC_AUTO_INDEX_DETAIL =
  '插电且空闲 2 分钟后开始，每批 16 张，只占 2 个 CPU 线程；手动点侧栏「语义搜图」会一次跑完剩余的，随时可以停。'
export const SEMANTIC_CATEGORY_DESC = '管理自动归类使用的摄影分类。'
export const SEMANTIC_CATEGORY_DETAIL =
  '类目按图库隔离，上限 30 个、名称最多 12 字；改名会同步已有标注；删除只删配置与自动关联，手动打的同名标签保留；至少要保留一个类目。'
export const SEMANTIC_SCOPE_DESC = '只处理达到这个星级的照片，没标星的算不达标；选「全部照片」就不限星级。'
export const SEMANTIC_SCOPE_FOLDER_DESC = '不选就是所有文件夹；选了以后，只有这些文件夹里的照片能用到 AI。'
export const SEMANTIC_SCOPE_VISIBLE_DESC = '范围内的照片才会出现 AI 按钮；已有的评分和笔记照常能看。'

export const STORAGE_PURPOSE = '管理索引与缓存位置、照片信息写入和备份恢复。'
export const STORAGE_INDEX_DESC = '只移动索引和缩略图，原图不动；索引大时要等一会儿，期间不要关闭程序。'
export const STORAGE_THUMB_DESC = '高清档按需生成，清掉最划算；超过上限会自动淘汰最久没看的。原图始终不动。'
export const STORAGE_THUMB_DETAIL =
  '低 260px / 中 720px / 高 1440px 三档：清理高清缓存只删 1440px 档，日常浏览不受影响；全部重建会把三档全删，之后按需重新生成，首次浏览会重新生成缓存；任何清理都不动原图。'
export const STORAGE_XMP_DESC =
  '把星级、旗标、标签、短备注写到原图旁边的 .xmp；只写人的判断，不写 AI 评分。默认关闭。'
export const STORAGE_XMP_DETAIL = '开启后导入新照片会读取同名 XMP；已有 .xmp 文件在关闭开关后不会删除。'
export const STORAGE_AUTO_BACKUP_DESC =
  '自动备份只打包图库数据文件（标签、评分、备注、文件夹、堆叠），不含原图与缩略图，体积很小。'
export const STORAGE_CONFIG_DESC =
  '备份主题、布局、缩略图偏好、AI 能力开关与设备清单。API Key、图库路径和照片不会写进文件。'
export const STORAGE_BACKUP_BOUNDARY =
  '图库 zip 备份与从备份恢复仍在侧栏维护菜单里，设置页不重复放；XMP 导出见上方「写入照片信息」组。'

export const ABOUT_PURPOSE = '查看版本更新、数据目录与诊断日志。'
export const ABOUT_DIAG_DESC =
  '出问题时把这份压缩包发给开发者，里面是脱敏的运行日志；不含照片、图库路径、API Key 与数据库文件。'
export const ABOUT_UNINSTALL_NOTE =
  '卸载拾帧不会删除以上任何文件。整理成果（标签、分类、笔记、评分）保存在图库索引里，备份图库目录就等于备份了全部整理结果。'

export const ABOUT_METRICS_TITLE = '本地使用统计'
export const ABOUT_METRICS_DESC =
  '以下数字只保存在这台电脑的 metrics.json，不会上传；导出的报告只含统计数字，不含照片、文件名、路径、账号或会话内容。'
export const ABOUT_METRICS_LOADING = '正在读取本地统计…'
export const ABOUT_METRICS_EXPORT_JSON = '导出 JSON…'
export const ABOUT_METRICS_EXPORT_CSV = '导出 CSV…'
export const ABOUT_METRICS_CLEAR = '清空统计'
export const ABOUT_METRICS_CLEAR_CONFIRM = '确认清空？'
export const ABOUT_METRICS_EXPORTED = (path: string, size: string): string => `已导出到 ${path}（${size}）`
export const ABOUT_METRICS_EXPORT_FAILED = (message: string): string => `导出失败：${message}`
export const ABOUT_METRICS_CLEARED = '已清空本地统计'
export const ABOUT_METRICS_CLEAR_FAILED = (message: string): string => `清空失败：${message}`
export const ABOUT_METRICS_TIP = '点「导出」才会写出文件；导出的 JSON / CSV 只含汇总数字与版本 / 平台信息，不含会话编号或日期。'
export const ABOUT_METRICS_LAUNCHES = (total: number, activeDays: number, d1: string, d7: string): string => `启动 ${total} 次 · 使用 ${activeDays} 天 · 回访 D1 ${d1} · D7 ${d7}`
export const ABOUT_METRICS_YES = '是'
export const ABOUT_METRICS_NO = '否'
export const ABOUT_METRICS_PENDING = '待观察'
export const ABOUT_METRICS_STARTUP_EMPTY = '启动耗时：尚未记录'
export const ABOUT_METRICS_STARTUP = (firstMs: number, medianMs: number): string => `启动耗时：首次 ${firstMs} ms · 中位 ${medianMs} ms`
export const ABOUT_METRICS_IMPORTS = (started: boolean, completed: boolean, itemsAdded: number): string => `首次导入：${started ? '已开始' : '未开始'} · ${completed ? '已完成' : '未完成'}（累计导入 ${itemsAdded} 张）`
export const ABOUT_METRICS_CULL = (started: number, completed: number): string => `挑片分析：开始 ${started} 次 · 完成 ${completed} 次`
export const ABOUT_METRICS_PICKBOOK = (exports: number, replyRate: string): string => `选片册：生成 ${exports} 次 · 回传率 ${replyRate}`
export const ABOUT_METRICS_REPLY_NONE = '暂无'
export const ABOUT_METRICS_PALETTE = (opened: number, executed: number): string => `命令面板：打开 ${opened} 次 · 执行 ${executed} 次`
