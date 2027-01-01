/** 设置页关键文案集中存放：方便测试断言与避免多处改漏，不改任何业务口径 */

export const APPEARANCE_PURPOSE = '调整拾帧的界面外观与使用方式。'
export const APPEARANCE_THEME_DESC = '选择后立即生效，下次启动沿用本次选择。'
export const APPEARANCE_SKIN_DESC =
  '除「默认」外，其余风格会固定深/浅，上方主题开关对它们不起作用。'
export const APPEARANCE_THUMB_DESC = '只影响瀑布流小图，点开来看的始终是原图。'
export const APPEARANCE_THUMB_DETAIL =
  '选「自动」会按卡片大小与屏幕像素密度挑档，缩略图拉大或竖构图自动上高清；切换后立刻重新加载，偏好自动记住。'
export const APPEARANCE_USECASE_DESC = '切换后只调整入口的摆放位置，功能不会减少。'
export const APPEARANCE_USECASE_DETAIL =
  '「整理照片」只是把摄影工作台入口收进侧栏的「更多」，用过一次后自动回到导航，功能不会少。'

export const LLM_MAIN_SWITCH_DESC =
  '默认关闭。关闭后相册里不出现 AI 按钮，也不会联网；开启后只有你点 AI 按钮才会调用。'
export const LLM_MAIN_SWITCH_TIP = '本机模型不联网，外部模型才会发送图片。'
export const LLM_ROUTE_NOTE =
  '默认全部跟随默认模型；可以给单个功能换成本机或外部模型。看不了图的模型会被标出来。'
export const LLM_CAPABILITY_SHORT: Record<string, string> = {
  'photo.quality': '给构图、曝光、色彩、清晰度打分并写一句总评。',
  'photo.advice': '针对一张照片给出修图方向、参数调整和风格参考。',
  'photo.smartFilter': '用一句话描述想挑什么图，AI 从一批里选出来并说明理由。',
  'photo.socratic': '对着照片提问，AI 先反问引导，最多两轮再讲解。',
  'photo.autoTag': '让当前模型判断照片属于哪个类目；默认分类仍走本机零样本。'
}
export const LLM_TEMPERATURE_LABEL = '回答灵活度（留空用推荐值）'
export const LLM_TEMPERATURE_DESC =
  '越低越稳定，越高越有变化；评分与后期建议这类场景建议保持较低灵活度。'
export const LLM_TEMPERATURE_PLACEHOLDER = '评分 0.2 / 研读 0.65'
export const LLM_MAX_TOKENS_LABEL = '单次回答长度上限（留空用推荐值）'
export const LLM_MAX_TOKENS_DESC =
  '限制模型一次最多生成多少内容；不是照片数量，也不是固定生成字数。'
export const LLM_MAX_TOKENS_PLACEHOLDER = '评分 400 / 建议 800'
export const LLM_DATA_DESTINATIONS = [
  '语义搜图 / 找相似、人像识别：本机运行，不上传。',
  '自动归类：默认本机零样本；自定义模型会上传图片，最多 12 张。',
  '评分 / 建议 / 筛选 / 研读：跟随上面的模型分配；本机不上传，外部会计入额度。'
]
export const LLM_QUOTA_NOTE =
  '只统计外部服务调用；本机语义搜图、分类、人像识别与本机部署的模型不计入。达到今日上限后，需等到明天 0 点或点「重置今日用量」。'
export const LLM_CACHE_NOTE =
  '同一张照片重复评分、生成建议会复用上次结果，不重复扣费。修改照片或切换模型后自动失效。加到批量评分时按整批组合匹配，换一批照片会重新请求。'
export const LLM_CHAIN_NOTE = '支持 OpenAI 兼容接口与 Anthropic。请求在主进程发出，界面拿不到密钥和原图。'
export const LLM_CHAIN_LOCAL_NOTE = '语义搜图、自动归类与人像识别用的是本地模型，照片不会离开这台电脑。'

export const AGENT_PAGE_TITLE = '让 AI 助手管理图库'
export const AGENT_INTRO =
  '这里可以让 Trae、WorkBuddy、Codex 等 AI 助手直接查找和整理你的图库。注意：这和「大模型」设置页是两回事——大模型页配置的是拾帧内部 AI 能力用的模型；本页只控制外部助手能访问图库的哪些内容。'
export const AGENT_ENABLE_LABEL = '允许外部助手连接拾帧'
export const AGENT_ENABLE_DESC =
  '打开后，已支持 MCP 的 AI 助手可以查找和查看你的图库；关闭时不监听任何连接。需要先在拾帧里打开一个图库，连接才生效。'
export const AGENT_WRITE_LABEL = '允许整理照片信息'
export const AGENT_WRITE_DESC =
  '允许助手修改星级、旗标、标签、文件夹归属、备注和智能文件夹。这些改动只记录在图库索引里，不会改动磁盘原图，也不能用撤销键回退。'
export const AGENT_WRITE_OFF_NOTICE = '当前仅可查看和搜索；整理类操作会被拒绝。'
export const AGENT_BOUNDARY =
  '共 13 个工具：7 个只读 + 6 个整理。只改图库索引（星级、旗标、标签、文件夹归属、备注、智能文件夹），不动磁盘原图、不写 XMP、不进撤销栈，每次调用记入审计。不提供导入、同步、删除、导出、文件读写与大模型调用。'
export const AGENT_EMPTY_AUDIT = '还没有 AI 助手调用记录。连接成功后，这里会显示最近 20 条调用。'
export const AGENT_CLIENTS: Array<{ name: string; text: string }> = [
  {
    name: 'Trae',
    text: '在 Trae 的 MCP / 工具配置中粘贴高级设置里的配置片段，保存后重启连接。'
  },
  { name: 'WorkBuddy', text: '在 WorkBuddy 的 MCP 配置中粘贴同一段配置片段，保存后重启连接。' },
  { name: 'Codex', text: '按 Codex 自身的配置格式接入；本页片段可作为参数来源，格式需要转换。' },
  {
    name: '其他支持 MCP 的客户端',
    text: '均可使用同一段片段；要求客户端能以 ELECTRON_RUN_AS_NODE=1 启动桥进程（片段内已带该环境变量）。'
  }
]
export const AGENT_OLD_KEY_NOTE =
  '0.10.0 以前的旧配置（键名 cunzhao）需要重新复制一次片段；0.10.0 起配置键名为 framepick。'
export const AGENT_LOCAL_NOTE =
  '连接只在这台电脑内部通信，不经过互联网；关闭开关后不再监听任何连接。'
export const AGENT_PORT_TOKEN_NOTE =
  '端口与 token 每次启动都会重新生成，客户端配置不用改；token 不显示在界面上。'
export const AGENT_SWITCH_MACHINE_NOTE =
  '片段里包含本机应用安装路径；把配置复制到另一台电脑前，需要在那台电脑上重新打开本页复制片段，路径不能照抄。'
export const AGENT_WRITE_CONFIRM_TITLE = '允许 AI 助手整理照片信息？'
export const AGENT_WRITE_CONFIRM_BODY =
  '开启后外部 AI 助手可以修改 6 类图库信息。只改图库索引，不动磁盘原图、不写 XMP、不进撤销栈；每次调用记审计。移除标签 / 覆盖备注 / 保存或覆盖智能文件夹这类破坏性操作还会每次在应用内单独确认。'
export const AGENT_WRITE_CONFIRM_LIST = ['标签', '星级', '旗标', '文件夹归属', '备注', '智能文件夹']
export const AGENT_WRITE_CONFIRM_CANCEL = '取消'
export const AGENT_WRITE_CONFIRM_OK = '确认开启'
export const AGENT_AUDIT_EXPORT = '导出审计日志…'
export const AGENT_AUDIT_EXPORTED = (path: string, size: string, count: number): string =>
  `已导出到 ${path}（${size} · ${count} 条）`
export const AGENT_AUDIT_EXPORT_FAILED = (message: string): string => `导出失败：${message}`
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
export const AGENT_ERROR_LABELS: Record<string, string> = {
  disabled: '接入总开关没有开启',
  forbidden: '整理权限没有开启，只读模式下写操作会被拒绝',
  unknown_tool: '客户端请求了不存在的工具',
  invalid_params: '参数不符合工具要求',
  not_found: '找不到对应的照片、标签或文件夹',
  timeout: '工具执行超时',
  internal: '拾帧内部处理出错',
  confirm_denied: '破坏性操作没有在应用内确认（被拒绝、超时或未打开窗口）'
}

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
