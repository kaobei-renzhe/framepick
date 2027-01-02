// 用法：
//   npm run update:screenshots / npm run check:screenshots       中文基线（tests/visual/baseline）
//   npm run update:screenshots:en / npm run check:screenshots:en 英文基线（tests/visual/baseline-en，只含 en: true 场景）
// 可选参数：--locale zh|en（默认 zh）、--theme dark|light（默认 dark）、--scene <id>（只处理单个场景）、--keep-temp（保留临时目录）
// 环境：Electron + CDP，临时 userData / 图库 / fixture 全部落在 .smoke/visual-<ts>/，不碰真实用户配置。
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import net from 'node:net'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import sharp from 'sharp'
import Database from 'better-sqlite3'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const ELECTRON = join(ROOT, 'node_modules', 'electron', 'dist', 'electron.exe')
const VIEWPORT = { width: 1480, height: 920, dpr: 1 }
const CHANNEL_THRESHOLD = 16
const RATIO_THRESHOLD = 0.0005
const FIXTURE_COUNT = 24

const args = process.argv.slice(2)
const argValue = (name, fallback) => {
  const index = args.indexOf(name)
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback
}
const mode = args.includes('--update') ? 'update' : 'check'
const theme = argValue('--theme', 'dark')
const locale = argValue('--locale', 'zh')
const onlyScene = argValue('--scene', null)
const keepTemp = args.includes('--keep-temp')
if (theme !== 'dark' && theme !== 'light') {
  console.error(`不支持的 --theme=${theme}（解释：只支持 dark / light）→ 改用 npm run check:screenshots`)
  process.exit(1)
}
if (locale !== 'zh' && locale !== 'en') {
  console.error(
    `不支持的 --locale=${locale}（解释：只支持 zh / en）→ 改用 --locale zh 或 --locale en（英文用 npm run check:screenshots:en）`
  )
  process.exit(1)
}
const LOCALE_ID = locale === 'en' ? 'en-US' : 'zh-CN'
const BASELINE_REL = locale === 'en' ? 'tests/visual/baseline-en' : 'tests/visual/baseline'
const DIFF_REL = locale === 'en' ? '.cache/screenshot-diff-en' : '.cache/screenshot-diff'
const BASELINE_DIR = join(ROOT, BASELINE_REL)
const DIFF_DIR = join(ROOT, DIFF_REL)
const UPDATE_COMMAND = locale === 'en' ? 'npm run update:screenshots:en' : 'npm run update:screenshots'
const zhMod = await import(pathToFileURL(join(ROOT, 'src', 'shared', 'i18n', 'zh-CN.ts')).href)
const enMod = await import(pathToFileURL(join(ROOT, 'src', 'shared', 'i18n', 'en-US.ts')).href)
const DICT = locale === 'en' ? enMod.enUS : zhMod.zhCN
const WRITE_ITEM_TEXTS = ['tags', 'rating', 'flag', 'folder', 'note', 'smartFolder'].map(
  (key) => DICT[`settings.agent.writeItem.${key}`]
)

/** 用当前语言的字典拼模板（{name} 占位符逐个替换） */
const tpl = (key, params = {}) =>
  Object.entries(params).reduce(
    (text, [name, value]) => text.split(`{${name}}`).join(String(value)),
    DICT[key]
  )

/** 切换设置弹层到指定 tab 并滚回顶部 */
async function openSettingsTab(tab) {
  await cdp.eval(`(() => {
    const dialog = document.querySelector('#settings-title')?.closest('[role="dialog"]')
    const btn = dialog?.querySelector('[data-settings-tab="${tab}"]') ?? null
    if (btn) btn.click()
    const scroller = dialog?.querySelector('.flex-1.min-w-0.overflow-y-auto')
    if (scroller) scroller.scrollTop = 0
    return !!btn
  })()`)
}

/** 鼠标移到视口顶部，避免 hover 浮层进入截图 */
async function moveMouseToTop() {
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: VIEWPORT.width / 2, y: 8 })
}

/** 设置弹层当前 tab 连滚三帧到底，并断言已到最大滚动位 */
async function scrollSettingsToBottom(label) {
  await cdp.eval(`(async () => {
    const dialog = document.querySelector('#settings-title')?.closest('[role="dialog"]')
    const scroller = dialog?.querySelector('.flex-1.min-w-0.overflow-y-auto')
    if (!scroller) return false
    const frame = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    for (let i = 0; i < 3; i++) {
      scroller.scrollTop = scroller.scrollHeight
      await frame()
    }
    return true
  })()`)
  await waitFor(
    cdp,
    `(() => {
      const dialog = document.querySelector('#settings-title')?.closest('[role="dialog"]')
      const scroller = dialog?.querySelector('.flex-1.min-w-0.overflow-y-auto')
      return !!scroller && Math.abs(scroller.scrollTop + scroller.clientHeight - scroller.scrollHeight) <= 1
    })()`,
    label
  )
}

const SCENES = [
  {
    id: '01-welcome',
    file: '01-welcome.png',
    description: '全新 userData 启动后的欢迎页（尚无图库）',
    state: '空态：尚未创建任何图库',
    en: true
  },
  {
    id: '02-empty-library',
    file: '02-empty-library.png',
    description: '刚创建空图库、尚未导入照片时的空态',
    state: '空态：图库 0 张照片'
  },
  {
    id: '03-gallery',
    file: '03-gallery.png',
    description: '导入 24 张确定性 fixture 后的瀑布流默认视图',
    state: '有数据：24 张（按最新导入排序）；导入后重载回默认视图，无瞬态浮层'
  },
  {
    id: '04-lightbox',
    file: '04-lightbox.png',
    description: '打开排序第一张照片的灯箱，按反引号切出沉浸态（锁定工具条常显）',
    state:
      '锁定常显态（方案 B）：immersive=false，工具条 opacity=1、顶部信息 0.72、右箭头 0.45，不受指针/焦点影响；截图前已断言'
  },
  {
    id: '05-settings',
    file: '05-settings.png',
    description: '设置弹层（默认「外观」tab）',
    state: '弹层打开：已取消灯箱留下的选中态（无详情面板），背景为 24 张瀑布流；外观 tab 在主题下方含语言段（跟随系统 / 中文 / English）',
    en: true
  },
  {
    id: '06-pick-delivery',
    file: '06-pick-delivery.png',
    description: '交付模式（侧栏「选片交付」入口切入，默认「项目」子页签）',
    state: '空态：0 个项目（「还没有项目」+ 未分组 24 张 + 顶部「项目 | 选片单」子页签条）',
    en: true
  },
  {
    id: '07-command-palette',
    file: '07-command-palette.png',
    description: '图库状态下按 Ctrl+K 打开的命令面板',
    state: '空查询：模式 3 项 + 动作 9 项，高亮第一项「切到图库」（英文基线为 Switch to Library）',
    en: true
  },
  {
    id: '08-onboarding-steps',
    file: '08-onboarding-steps.png',
    description: '清空 onboarding 本地键后的欢迎页首启三步引导',
    state: '空态：尚未创建图库；三步都未完成，当前步「建库」高亮',
    en: true
  },
  {
    id: '09-cull-placeholder',
    file: '09-cull-placeholder.png',
    description: '挑片台模式（3-C 工作台空态：尚无分析结果）',
    state: '空态：导入照片并开始分析后，这里会出现挑片建议（开始分析 / 回到图库）',
    en: true
  },
  {
    id: '10-deliver-empty',
    file: '10-deliver-empty.png',
    description: '交付模式默认项目页签空态（顶栏「交付」切入）',
    state: '空态：0 个项目（「还没有项目」+ 未分组 24 张 + 顶部「项目 | 选片单」子页签条）',
    en: true
  },
  {
    id: '11-cull-report',
    file: '11-cull-report.png',
    description: '图库模式顶部的挑片报告卡（确定性注入 cull 结果）',
    state: '24 张：相似 1 组（4 张）/ 建议保留 2 张 / 疑似模糊 1 张 / 连拍 1 组',
    en: true
  },
  {
    id: '12-cull-compare',
    file: '12-cull-compare.png',
    description: '挑片台对比视图（相似组 4 张 → 4-up）',
    state: '4 张并排，含建议保留角标、选这张与采纳推荐按钮',
    en: true
  },
  {
    id: '13-pick-export-pdf',
    file: '13-pick-export-pdf.png',
    description: '选片导出弹窗切到「选片册 PDF」（批次 4-C 新增）',
    state:
      '图库 24 张 fixture 中选 2 张 → 选中操作条「生成浏览页」入口 → 切到「选片册 PDF」：格式选中 PDF、语言中文、PDF 说明、主按钮「生成选片册 PDF」',
    en: true
  },
  {
    id: '14-project-detail',
    file: '14-project-detail.png',
    description: '项目详情（批次 4-E 更新：头部新增打包交付按钮）',
    state:
      '确定性 fixture：项目「冬日街拍」/ 客户「林小满」/ 6 张原片其中 3 张 flag=1；回填后 6 张成片（显式 1 / 基名 2 / EXIF 1 / 人工 1 / 待配对 1）；进度四步 入围 6 · 已修 4 · 已选 3 · 已交付 0，待配对提示条 1 张 + 成片 chip 的 6 张缩略图与来源徽标；头部含回填成片 / 打包交付 / 取消已交付 / 编辑 / 删除',
    en: true
  },
  {
    id: '15-pairing',
    file: '15-pairing.png',
    description: '人工配对页（批次 4-B 新增）',
    state:
      '项目「冬日街拍」1 张待配对成片 → 2 张同名候选原片（其中 1 张带「已有 2 张成片」角标）；顶栏 待配对 1 / 6 + 待配对/已配对页签 + 成片大图 + 匹配线索行',
    en: true
  },
  {
    id: '16-reply-preview',
    file: '16-reply-preview.png',
    description: '编号回传解析预览（批次 4-D 新增：新格式 + 配对同步 + 补修队列）',
    state:
      '选片单 6 张（seq 1..6，其中 1/3/5 各配 1 张成片）→ 交付「选片单」子页签 → 「粘贴反馈」→ 输入「要：1、3-4；要修：5；不要：6」→ 解析预览：要 3 张 / 要修 1 张 / 不要 1 张 / 同时挂到原片与成片：额外 3 张 / 补修队列 1 张原片（要修 1 · 成片加选反查 0）',
    en: true
  },
  {
    id: '17-delivery-bundle',
    file: '17-delivery-bundle.png',
    description: '项目打包交付弹窗（批次 4-E 新增）',
    state:
      '16 fixture 后 Esc 关回传弹窗，DB 把 2 张成片置 flag=1 → 交付「项目」→ 冬日街拍 → 点「打包交付」：交付范围 客户要的成片 · 2 张（默认选中）/ 全部成片 · 3 张 + 导出设置摘要 + 清单说明 + 标记已交付勾选',
    en: true
  },
  {
    id: '18-about-metrics',
    file: '18-about-metrics.png',
    description: '设置 → 关于页「本地使用统计」（批次 5-B 新增）',
    state:
      '启动前写 userData/metrics.json 种子（launches 11 / days 今天-10、-9、-3、今天 / startupSamples 50×900 / imports 2·1·24 / cull 2·1 / pickbook 3·[11,12,13]·[11] / palette 7·4）；应用启动后 launches=12、中位仍 900；25-settings-about 后滚到底，逐行比对 6 条 [data-metrics-line]（字典模板 + 种子值）+ 导出 JSON… / 导出 CSV… / 清空统计三个按钮',
    en: true
  },
  {
    id: '19-agent-write-confirm',
    file: '19-agent-write-confirm.png',
    description: 'AI 助手接入页写权限二次确认弹窗（批次 5-C 新增）',
    state:
      '18-about-metrics 后（设置弹层仍开着）→ 点「AI 助手接入」tab → 开总开关（等生效）→ 点「允许整理照片信息」写开关 → 弹「允许 AI 助手整理照片信息？」Modal：正文含 标签 / 星级 / 旗标 / 文件夹归属 / 备注 / 智能文件夹 与「不动磁盘原图、不写 XMP、不进撤销栈」+ 取消 / 确认开启；截图后点取消断言弹窗关闭且写开关 aria-pressed=false',
    en: true
  },
  {
    id: '20-crash-recovery',
    file: '20-crash-recovery.png',
    description: '崩溃后诊断包引导弹窗（批次 5-D 新增）',
    state:
      '启动前写 userData/session.json 种子 { pid: 424242, startedAt: 2027-01-01T00:00:00.000Z, fatal: true, summary: TypeError: Cannot read properties of undefined (reading "id") } → 欢迎页固定 dark/classic 后断言 [data-crash-guide] 含标题「上次运行异常退出」/「错误摘要」/ 固定摘要 / 导出诊断包… / 打开日志目录 / 知道了 → 截图 → 点「知道了」断言崩溃引导消失（crashAck）→ 继续 01–19 场景（后续 reload crashReport 返回 null，不再出现；背景欢迎页 dark classic 无引导条）',
    en: true
  },
  {
    id: '21-settings-llm',
    file: '21-settings-llm.png',
    description: '设置弹层 · 大模型页（未配置模型状态）',
    state:
      '18-about-metrics 后（设置弹层仍开着）→ 切「大模型」tab 并滚到顶部 → 关闭的 AI 总开关 + 主进程默认模型条目卡片（默认模型 · Default / Vision ✓ / External · metered / No key / No model name / Test·Edit·Delete）+ 5 条功能分配（能力标题与短描述）+ 用量与限额（今日已用 0 / hardDaily 张）+ 结果缓存（0 条）+ 收起的高级设置',
    en: true
  },
  {
    id: '22-settings-agent',
    file: '22-settings-agent.png',
    description: '设置弹层 · AI 助手接入页（未开放连接状态）',
    state:
      '21-settings-llm 后 → 切「AI 助手接入」tab 并滚到顶部 → 标题 / 说明 / 连接状态行（未开放外部连接）+ 两个开关（关）+ 边界说明 + 客户端入口 4 项 + 高级设置折叠 + 最近调用空态',
    en: true
  },
  {
    id: '23-settings-semantic',
    file: '23-settings-semantic.png',
    description: '设置弹层 · 语义搜图页（语义模型 / 人像检测模型）',
    state:
      '05-settings 后切「语义搜图」tab 并滚到顶部 → 语义模型 2 张卡片（Chinese-CLIP 使用中 · 182 MB · 512 维 · 中文 强 / 速度 快 / 适合 中文物体 / 场景 · 已索引 0/24；SigLIP 2 未下载 · 393 MB · 768 维 · 中文 弱 / 速度 中 / 适合 多语言 / 零样本分类 · 已索引 0/24 · 下载并使用）+ 人像检测模型（未导入 · 可选 · 约 43 MB · 选择文件 + .onnx · 43,102,531 字节）+ 视口底部可见的自动索引标题；模型说明 / 取舍标签 / 人像说明为字典文案',
    en: true
  },
  {
    id: '24-settings-storage',
    file: '24-settings-storage.png',
    description: '设置弹层 · 存储位置页（滚到底：写入 .xmp 尾部 / 数据管理与备份恢复 / 高级设置折叠）',
    state:
      '23-settings-semantic 后 → 切「存储位置」tab → 等存储 / 缩略图 / XMP / 数据管理数据读回并稳定 → 连滚三帧到底并断言最大滚动位（顶部「图库目录」含 .smoke/visual-<时间戳> 运行期路径，不纳入像素基线）→ 写入 .xmp 尾部（启用写入 .xmp / 忽略外部修改 / 导出全部 XMP / 检查外部修改 / 短注）+ 数据管理与备份恢复（自动备份 / 自动备份设置 / 导出配置 / 导入配置 / 边界说明）+ 折叠的高级设置',
    en: true
  },
  {
    id: '25-settings-about',
    file: '25-settings-about.png',
    description: '设置弹层 · 关于页顶部（版本与更新 / 诊断日志 / 本地使用统计开头）',
    state:
      '24-settings-storage 后 → 切「关于」tab 并滚到顶部 → 拾帧 / 版本 0.10.1（脚本固定 FRAMEPICK_UPDATE_URL=off，开发态无更新入口）/ 诊断日志（说明 + 导出诊断日志 / 打开日志目录）/ 本地使用统计（说明 + 6 行统计开头）；随后滚到底截取 18-about-metrics',
    en: true
  },
  {
    id: '26-help-dialog',
    file: '26-help-dialog.png',
    description: '帮助弹窗（使用说明：三分钟上手 / 常用快捷键 19 行 / 大图说明 / 常见问题 5 组）',
    state:
      '07-command-palette 后（命令面板仍开着）在输入框填入「打开帮助」（en: Open help）→ 列表首项为该动作 → Enter 执行 → 帮助弹窗打开（滚动区停在顶部）：标题「使用说明」+ 三分钟上手 3 条 + 常用快捷键 19 行（含 {mod} 模板：mac ⌘ / 其他 Ctrl）+ 大图说明段 + 滚动区底部露出的「常见问题」标题 + 底部「在浏览器中打开完整文档 ↗」「关闭」；截图后 Esc 关闭',
    en: true
  }
]
const sceneIds = new Set(SCENES.map((scene) => scene.id))
if (onlyScene && !sceneIds.has(onlyScene)) {
  console.error(
    `未知场景 --scene=${onlyScene}（解释：只支持 ${[...sceneIds].join(' / ')}）→ 去掉 --scene 全量执行`
  )
  process.exit(1)
}
const EN_SCENE_IDS = new Set(SCENES.filter((scene) => scene.en).map((scene) => scene.id))
if (onlyScene && locale === 'en' && !EN_SCENE_IDS.has(onlyScene)) {
  console.error(
    `场景 ${onlyScene} 没有英文基线（解释：--locale en 当前只支持 ${[...EN_SCENE_IDS].join(' / ')}）→ 去掉 --locale en 或改用上述场景`
  )
  process.exit(1)
}
const shouldCapture = (id) =>
  (!onlyScene || onlyScene === id) && (locale === 'zh' || EN_SCENE_IDS.has(id))

const js = (value) => JSON.stringify(value)

/** 本地日期 YYYY-MM-DD（offset 为相对今天的天数） */
function localDayKey(offset) {
  const date = new Date()
  date.setHours(12, 0, 0, 0)
  date.setDate(date.getDate() + offset)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function hslToHex(h, s, l) {
  const a = s * Math.min(l, 1 - l)
  const channel = (n) => {
    const k = (n + h / 30) % 12
    const color = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, '0')
  }
  return `#${channel(0)}${channel(8)}${channel(4)}`
}

/** 24 张完全确定的 fixture：固定渐变 + 色块，无随机数与时间戳，文件名按序固定 */
async function buildFixtures(incomingDir) {
  const files = []
  for (let index = 1; index <= FIXTURE_COUNT; index++) {
    const hue = (index * 29) % 360
    const x = ((index - 1) % 5) * 36 + 24
    const y = ((index - 1) % 3) * 46 + 30
    const cx = 360 - ((index - 1) % 4) * 36
    const cy = 86 + ((index - 1) % 3) * 48
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="320">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${hslToHex(hue, 0.44, 0.43)}"/>
      <stop offset="1" stop-color="${hslToHex((hue + 64) % 360, 0.4, 0.22)}"/>
    </linearGradient>
  </defs>
  <rect width="480" height="320" fill="url(#g)"/>
  <rect x="${x}" y="${y}" width="168" height="112" fill="${hslToHex((hue + 180) % 360, 0.36, 0.56)}" opacity="0.55"/>
  <circle cx="${cx}" cy="${cy}" r="42" fill="${hslToHex((hue + 120) % 360, 0.42, 0.66)}" opacity="0.5"/>
</svg>`
    const name = `vshot-${String(index).padStart(2, '0')}.jpg`
    const file = join(incomingDir, name)
    await sharp(Buffer.from(svg)).jpeg({ quality: 82 }).toFile(file)
    files.push(file)
  }
  return files
}

async function freePort() {
  return new Promise((resolve) => {
    const server = net.createServer()
    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port
      server.close(() => resolve(port))
    })
  })
}

class Cdp {
  constructor(ws) {
    this.ws = ws
    this.id = 0
    this.pending = new Map()
    ws.onmessage = (event) => {
      const message = JSON.parse(event.data)
      if (!message.id || !this.pending.has(message.id)) return
      const { resolve, reject } = this.pending.get(message.id)
      this.pending.delete(message.id)
      if (message.error) reject(new Error(message.error.message))
      else resolve(message.result)
    }
  }

  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++this.id
      this.pending.set(id, { resolve, reject })
      this.ws.send(JSON.stringify({ id, method, params }))
    })
  }

  async eval(expression, timeoutMs = 60000) {
    const result = await Promise.race([
      this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }),
      delay(timeoutMs).then(() => {
        throw new Error(`页面脚本超时（${timeoutMs}ms）`)
      })
    ])
    if (result.exceptionDetails) {
      throw new Error(
        result.exceptionDetails.exception?.description ?? result.exceptionDetails.text ?? '页面脚本异常'
      )
    }
    return result.result.value
  }
}

async function connectWs(url, attempts = 160) {
  for (let attempt = 0; attempt < attempts; attempt++) {
    try {
      const list = await (await fetch(url)).json()
      const target = list.find((item) => item.webSocketDebuggerUrl)
      if (target) {
        const ws = new WebSocket(target.webSocketDebuggerUrl)
        await new Promise((resolve, reject) => {
          ws.onopen = resolve
          ws.onerror = reject
        })
        return new Cdp(ws)
      }
    } catch {
      /* 继续等 */
    }
    await delay(200)
  }
  throw new Error('CDP 连接超时')
}

async function waitFor(cdp, expression, label, timeout = 30000) {
  const started = Date.now()
  while (Date.now() - started < timeout) {
    try {
      if (await cdp.eval(expression)) return
    } catch {
      /* 重载中 */
    }
    await delay(150)
  }
  throw new Error(`等待超时：${label}`)
}

/** 等字体、两帧渲染与额外静置时间，保证截图时页面状态稳定 */
async function settle(cdp, extraMs = 300) {
  await cdp.eval(`(async () => {
    await document.fonts.ready
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    await new Promise((resolve) => setTimeout(resolve, ${extraMs}))
    return true
  })()`)
}

/** 等页面文字连续 stableMs 不变，用于弹层等异步数据回填完后截图 */
async function waitStableText(cdp, stableMs = 400, timeout = 6000) {
  const started = Date.now()
  let last = null
  let lastChange = Date.now()
  while (Date.now() - started < timeout) {
    let text = ''
    try {
      text = await cdp.eval('document.body.innerText')
    } catch {
      /* 页面重载中 */
    }
    if (text !== last) {
      last = text
      lastChange = Date.now()
    } else if (Date.now() - lastChange >= stableMs) {
      return
    }
    await delay(150)
  }
}

/**
 * 截图跑在 out/ 构建产物上：先重新构建，否则只改 src/ 会拿旧产物误判「一致」
 * （负向验证实测：改 styles.css 不 build 时 --check 仍通过）。
 */
function buildApp() {
  const bin = join(ROOT, 'node_modules', 'electron-vite', 'bin', 'electron-vite.js')
  const result = spawnSync(process.execPath, [bin, 'build'], { cwd: ROOT, encoding: 'utf8' })
  if (result.status !== 0) {
    const tail = `${result.stdout ?? ''}${result.stderr ?? ''}`
      .trim()
      .split('\n')
      .slice(-12)
      .join('\n')
    throw new Error(
      `构建未通过，截图检查中止（解释：截图跑在 out/ 产物上，必须先 build）→ 先跑 npm run build 修好再重试。\n${tail}`
    )
  }
}

async function applyEmulation(cdp) {
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: VIEWPORT.width,
    height: VIEWPORT.height,
    deviceScaleFactor: VIEWPORT.dpr,
    mobile: false
  })
  await cdp.send('Emulation.setEmulatedMedia', {
    media: 'screen',
    features: [
      { name: 'prefers-reduced-motion', value: 'reduce' },
      { name: 'prefers-color-scheme', value: theme }
    ]
  })
  // 降低窗口焦点/前后台差异：把页面置前并仿真「窗口有焦点」，避免焦点状态影响可见性/透明度
  try {
    await cdp.send('Page.bringToFront')
  } catch {
    /* 个别环境不支持就跳过 */
  }
  try {
    await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: true })
  } catch {
    /* 个别环境不支持就跳过 */
  }
}

/**
 * 只对截图会话注入的布局稳定样式（不落盘、不进产品代码）：
 * 24 张 fixture 的瀑布流总高恰好卡在视口边界，自定义 8px 滚动条「出现 → 列宽变窄 → 高度变小」会来回抖，
 * 两次运行可能落到「有滚动条 / 无滚动条」两种布局（列宽差 8px，整页位移）。
 * 把图库滚动容器钉成 overflow-y: scroll 后滚动条常驻，布局与截图才可复现。
 */
async function stabilizeGalleryScroll(cdp) {
  await cdp.eval(`(() => {
    if (document.getElementById('visual-stabilize')) return true
    const style = document.createElement('style')
    style.id = 'visual-stabilize'
    style.textContent = '.flex-1.overflow-y-auto.relative { overflow-y: scroll !important; }'
    document.documentElement.appendChild(style)
    return true
  })()`)
}

async function screenshot(cdp, label) {
  let lastError = null
  // CDP 截图在个别机器状态下会阻塞或返回不完整帧：限时 30 秒并重试，避免整轮卡死
  for (let attempt = 1; attempt <= 3; attempt++) {
    const captureStarted = Date.now()
    try {
      const shot = await Promise.race([
        cdp.send('Page.captureScreenshot', { format: 'png', fromSurface: true }),
        delay(30000).then(() => {
          throw new Error('Page.captureScreenshot 超时（30s）')
        })
      ])
      const buffer = Buffer.from(shot.data, 'base64')
      step(
        `截图 ${label}：CDP captureScreenshot ${((Date.now() - captureStarted) / 1000).toFixed(1)}s，` +
          `PNG ${(buffer.length / 1024).toFixed(0)}KB`
      )
      const meta = await sharp(buffer).metadata()
      if (meta.width !== VIEWPORT.width || meta.height !== VIEWPORT.height) {
        throw new Error(
          `场景 ${label} 截图尺寸 ${meta.width}×${meta.height} 不是 ${VIEWPORT.width}×${VIEWPORT.height}（解释：视口模拟未生效）→ 检查 Emulation.setDeviceMetricsOverride`
        )
      }
      return buffer
    } catch (error) {
      lastError = error
      step(
        `截图 ${label} 第 ${attempt} 次失败：${error instanceof Error ? error.message : String(error)}`
      )
      await delay(500)
    }
  }
  throw new Error(
    `截图 ${label} 连续 3 次失败（${lastError instanceof Error ? lastError.message : String(lastError)}）`
  )
}

async function pressKey(cdp, key, code, virtualKeyCode, text = '', modifiers = 0) {
  const params = {
    key,
    code,
    windowsVirtualKeyCode: virtualKeyCode,
    nativeVirtualKeyCode: virtualKeyCode,
    modifiers
  }
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', ...params, ...(text ? { text } : {}) })
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', ...params })
}

async function pressEscape(cdp) {
  await pressKey(cdp, 'Escape', 'Escape', 27)
}

async function quit(proc, cdp) {
  try {
    // 关闭窗口后页面上下文消失，CDP 响应可能永远不回来，必须限时
    await Promise.race([cdp?.eval('window.close()', 3000), delay(3000)])
  } catch {
    /* 已经关了 */
  }
  await Promise.race([new Promise((resolve) => proc.once('exit', resolve)), delay(8000)])
  if (proc.exitCode === null) proc.kill()
  await delay(200)
}

async function diffScene(baselinePath, currentPath, diffPath) {
  const [base, cur] = await Promise.all([
    sharp(baselinePath).ensureAlpha().raw().toBuffer({ resolveWithObject: true }),
    sharp(currentPath).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  ])
  if (
    base.info.width !== cur.info.width ||
    base.info.height !== cur.info.height ||
    base.info.channels !== 4 ||
    cur.info.channels !== 4
  ) {
    return {
      changed: true,
      diffPixels: -1,
      totalPixels: 0,
      diffRatio: 1,
      error: `尺寸或通道不一致（基线 ${base.info.width}×${base.info.height}，当前 ${cur.info.width}×${cur.info.height}）`
    }
  }
  const width = base.info.width
  const height = base.info.height
  const totalPixels = width * height
  const baseData = base.data
  const curData = cur.data
  let diffPixels = 0
  for (let pixel = 0; pixel < totalPixels; pixel++) {
    const offset = pixel * 4
    if (
      Math.abs(baseData[offset] - curData[offset]) > CHANNEL_THRESHOLD ||
      Math.abs(baseData[offset + 1] - curData[offset + 1]) > CHANNEL_THRESHOLD ||
      Math.abs(baseData[offset + 2] - curData[offset + 2]) > CHANNEL_THRESHOLD ||
      Math.abs(baseData[offset + 3] - curData[offset + 3]) > CHANNEL_THRESHOLD
    ) {
      diffPixels++
    }
  }
  const diffRatio = diffPixels / totalPixels
  const changed = diffRatio > RATIO_THRESHOLD
  if (changed) {
    // 差异图：背景半透明灰，差异像素纯红
    const overlay = Buffer.alloc(totalPixels * 4)
    for (let pixel = 0; pixel < totalPixels; pixel++) {
      const offset = pixel * 4
      const diff =
        Math.abs(baseData[offset] - curData[offset]) > CHANNEL_THRESHOLD ||
        Math.abs(baseData[offset + 1] - curData[offset + 1]) > CHANNEL_THRESHOLD ||
        Math.abs(baseData[offset + 2] - curData[offset + 2]) > CHANNEL_THRESHOLD ||
        Math.abs(baseData[offset + 3] - curData[offset + 3]) > CHANNEL_THRESHOLD
      if (diff) {
        overlay[offset] = 255
        overlay[offset + 1] = 0
        overlay[offset + 2] = 0
        overlay[offset + 3] = 255
      } else {
        overlay[offset] = 128
        overlay[offset + 1] = 128
        overlay[offset + 2] = 128
        overlay[offset + 3] = 96
      }
    }
    await sharp(overlay, { raw: { width, height, channels: 4 } }).png().toFile(diffPath)
  }
  return { changed, diffPixels, totalPixels, diffRatio }
}

const startedAt = Date.now()
const stamp = new Date().toISOString().replace(/[:.]/g, '-')
const runDir = join(ROOT, '.smoke', `visual-${stamp}`)
const userData = join(runDir, 'userData')
const library = join(userData, 'Library')
const incoming = join(runDir, 'incoming')
for (const dir of [userData, incoming, BASELINE_DIR]) mkdirSync(dir, { recursive: true })
// 18-about-metrics 种子：必须在启动 Electron 前写好（应用启动时 recordLaunch 使 launches 11 → 12）
writeFileSync(
  join(userData, 'metrics.json'),
  JSON.stringify({
    schema: 1,
    firstLaunchAt: 1766400000000,
    launches: 11,
    days: [localDayKey(-10), localDayKey(-9), localDayKey(-3), localDayKey(0)],
    startupSamples: Array.from({ length: 50 }, () => 900),
    imports: { started: 2, completed: 1, itemsAdded: 24 },
    cull: { started: 2, completed: 1 },
    pickbook: { exports: 3, exportedSessions: [11, 12, 13], repliedSessions: [11] },
    palette: { opened: 7, executed: 4 }
  }),
  'utf8'
)
// 20-crash-recovery 种子：上次运行致命退出（fatal + 固定摘要）；须在启动 Electron 前写好
writeFileSync(
  join(userData, 'session.json'),
  JSON.stringify({
    pid: 424242,
    startedAt: '2027-01-01T00:00:00.000Z',
    fatal: true,
    summary: 'TypeError: Cannot read properties of undefined (reading "id")'
  }),
  'utf8'
)
// 语言确定性：en 模式写死 en-US；zh 模式保持 system（默认态）——写 zh-CN 会把 05-settings 的语言卡从「跟随系统」切到「中文」，破坏中文基线 0 差异；后续 saveTheme/saveSkin/saveUseCase 走 updateConfig 合并不会覆盖 language
writeFileSync(
  join(userData, 'config.json'),
  JSON.stringify({ language: locale === 'en' ? 'en-US' : 'system' }, null, 2),
  'utf8'
)

let proc = null
let cdp = null
let scriptError = null
let checkFailed = false
const captured = new Map()
const step = (message) =>
  console.log(`[visual] +${((Date.now() - startedAt) / 1000).toFixed(1)}s ${message}`)

try {
  step('构建应用（截图跑在 out/ 产物上）')
  buildApp()
  step('生成 24 张确定性 fixture')
  const images = await buildFixtures(incoming)
  step('启动 Electron')
  const pagePort = await freePort()
  // 自动化 shell 可能带 ELECTRON_RUN_AS_NODE=1：Electron 会以纯 Node 模式启动，窗口与 CDP 都不出现。
  // 必须从子进程环境里删掉（Windows 环境变量大小写不敏感，按大写比较逐个删）。
  const childEnv = {
    ...process.env,
    IMAGENEST_USER_DATA: userData,
    IMAGENEST_DEBUG_PORT: String(pagePort),
    // 更新入口固定关闭（updatesEnabled() 恒 false）：是否打包 / 宿主环境变量在不同执行环境可能不同，
    // 6-E 验收时曾出现一端显示「检查更新」按钮、另一端不显示的 25-settings-about 环境差异；off 让关于页顶部恒定。
    FRAMEPICK_UPDATE_URL: 'off'
    // 不设 LUNARIS_HEADLESS：隐藏窗口下遇到全屏弹层叠加时 CDP 截图实测会阻塞上百秒，
    // 可见窗口（show: true）出帧稳定，单次全流程可压到 1 分钟内。
  }
  for (const key of Object.keys(childEnv)) {
    if (key.toUpperCase() === 'ELECTRON_RUN_AS_NODE') delete childEnv[key]
  }
  proc = spawn(
    ELECTRON,
    [
      `--remote-debugging-port=${pagePort}`,
      '.',
      '--force-device-scale-factor=1',
      // Windows 11 的覆盖式滚动条会随空闲时间淡入淡出，还决定是否占布局宽度，导致同页两次截图差一条竖带/整页位移；
      // 关掉它，滚动条固定为经典形态，截图才可复现。
      '--disable-features=OverlayScrollbar',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows'
    ],
    {
      cwd: ROOT,
      stdio: 'ignore',
      env: childEnv
    }
  )
  cdp = await connectWs(`http://127.0.0.1:${pagePort}/json`)
  step('CDP 已连接，设置视口与 reduced-motion')
  await applyEmulation(cdp)
  await waitFor(cdp, `document.body.innerText.includes(${js(DICT['welcome.newLibrary'])})`, '欢迎页')
  step('欢迎页就绪，固定外观（dark / classic / pro）并重载')

  // 固定外观与使用方式，reload 后确认主题/皮肤已按固定值生效（不跟随系统）
  await cdp.eval(
    `(async () => {
      await window.api.saveUseCase('pro')
      await window.api.saveTheme(${js(theme)})
      await window.api.saveSkin('classic')
    })()`
  )
  await cdp.send('Page.reload')
  await applyEmulation(cdp)
  await waitFor(cdp, `document.body.innerText.includes(${js(DICT['welcome.newLibrary'])})`, '欢迎页（固定外观后）')
  await waitFor(
    cdp,
    `document.documentElement.dataset.theme === ${js(theme)} && !document.documentElement.hasAttribute('data-skin')`,
    '主题与皮肤生效'
  )
  // 01 只验证顶栏变化：先把首启引导标成已消费，避免引导条干扰旧基线归因
  await cdp.eval(
    `localStorage.setItem('lunaris:onboarding:v1', JSON.stringify({ steps: [true, true, true], done: true }))`
  )
  await cdp.send('Page.reload')
  await applyEmulation(cdp)
  await waitFor(cdp, `document.body.innerText.includes(${js(DICT['welcome.newLibrary'])})`, '欢迎页（固定外观 + 引导已消费）')
  await waitFor(
    cdp,
    `document.documentElement.dataset.theme === ${js(theme)} && !document.documentElement.hasAttribute('data-skin')`,
    '主题与皮肤生效（引导已消费）'
  )
  await waitFor(cdp, `!document.querySelector('[data-onboarding]')`, '引导条已隐藏')

  // 20：崩溃后诊断包引导（session.json 种子 fatal:true）——在 01-welcome 前截图并点「知道了」关闭
  await waitFor(
    cdp,
    `!!document.querySelector('[data-crash-guide]') && document.body.innerText.includes(${js(DICT['flow.crash.title'])})`,
    '崩溃恢复引导弹窗'
  )
  await waitFor(
    cdp,
    `(() => {
      const text = document.body.innerText
      return text.includes(${js(DICT['flow.crash.summaryLabel'])}) &&
        text.includes('TypeError: Cannot read properties of undefined (reading "id")') &&
        text.includes(${js(DICT['flow.crash.exportAction'])}) &&
        text.includes(${js(DICT['flow.crash.openLogDir'])}) &&
        text.includes(${js(DICT['flow.crash.close'])})
    })()`,
    '崩溃引导正文 / 错误摘要 / 三按钮'
  )
  await waitStableText(cdp, 300, 4000)
  await cdp.send('Input.dispatchMouseEvent', {
    type: 'mouseMoved',
    x: VIEWPORT.width / 2,
    y: 8
  })
  await settle(cdp, 300)
  if (shouldCapture('20-crash-recovery')) {
    captured.set('20-crash-recovery', await screenshot(cdp, '20-crash-recovery'))
  }
  await cdp.eval(`(() => {
    const host = document.querySelector('[data-crash-guide]')
    const btn = host ? [...host.querySelectorAll('button')].find((b) => b.textContent.trim() === ${js(DICT['flow.crash.close'])}) : null
    if (btn) btn.click()
    return !!btn
  })()`)
  await waitFor(cdp, `!document.querySelector('[data-crash-guide]')`, '点「知道了」关闭崩溃引导')
  step('场景 20-crash-recovery 完成，开始 01-welcome')

  await settle(cdp, 300)
  if (shouldCapture('01-welcome')) captured.set('01-welcome', await screenshot(cdp, '01-welcome'))
  step('场景 01-welcome 完成，清空首启引导并截取 08-onboarding-steps')

  // 08：清掉 onboarding 本地键回到欢迎页，三步引导应完整显示且不自动消失
  await cdp.eval(`localStorage.removeItem('lunaris:onboarding:v1')`)
  await cdp.send('Page.reload')
  await applyEmulation(cdp)
  await waitFor(cdp, `document.body.innerText.includes(${js(DICT['welcome.newLibrary'])})`, '欢迎页（清空引导后）')
  await waitFor(cdp, `!!document.querySelector('[data-onboarding]')`, '首启三步引导出现')
  await settle(cdp, 300)
  if (shouldCapture('08-onboarding-steps')) {
    captured.set('08-onboarding-steps', await screenshot(cdp, '08-onboarding-steps'))
  }
  // 点 × 关闭：写入 done，后续场景不再被引导条干扰
  await cdp.eval(`(() => {
    const close = document.querySelector('[data-onboarding] [data-onboarding-close]')
    if (!close) return false
    close.click()
    return true
  })()`)
  await waitFor(cdp, `!document.querySelector('[data-onboarding]')`, '首启引导点 × 后消失')
  await waitFor(
    cdp,
    `(JSON.parse(localStorage.getItem('lunaris:onboarding:v1') || '{}').done === true)`,
    '首启引导已写入 done'
  )
  step('场景 08-onboarding-steps 完成，创建空图库')

  // 创建空图库并重新载入
  await cdp.eval(`window.api.createLibrary(${js(library)})`)
  await cdp.send('Page.reload')
  await applyEmulation(cdp)
  await waitFor(cdp, `!!document.querySelector('input[data-search-input]')`, '图库打开')
  await stabilizeGalleryScroll(cdp)
  await waitFor(cdp, `document.body.innerText.includes('图库还是空的')`, '空图库空态')
  await settle(cdp, 300)
  if (shouldCapture('02-empty-library')) {
    captured.set('02-empty-library', await screenshot(cdp, '02-empty-library'))
  }
  step('场景 02-empty-library 完成，导入 24 张 fixture')

  // 导入 24 张 fixture。直接调 api 不经过 UI 的 bump()，重载一次让瀑布流拿到新数据；
  // 重载也顺带清掉首导提示与导入结果卡片这类瞬态浮层，页面回到干净的默认视图。
  await cdp.eval(`window.api.importPaths(${js(images)})`, 120000)
  await waitFor(
    cdp,
    `(async () => (await window.api.listItems({ sort: 'added' }, 0, 10)).total === ${FIXTURE_COUNT})()`,
    '24 张 fixture 导入'
  )
  await cdp.send('Page.reload')
  await applyEmulation(cdp)
  await waitFor(cdp, `!!document.querySelector('input[data-search-input]')`, '导入后图库打开')
  await stabilizeGalleryScroll(cdp)
  await waitFor(cdp, `!!document.querySelector('[data-gallery-id]')`, '卡片渲染')
  await waitFor(
    cdp,
    `(() => {
      const imgs = [...document.querySelectorAll('[data-gallery-id] img')]
      return imgs.length > 0 && imgs.every((img) => img.complete && img.naturalWidth > 0)
    })()`,
    '缩略图加载完成'
  )
  await settle(cdp, 300)
  if (shouldCapture('03-gallery')) captured.set('03-gallery', await screenshot(cdp, '03-gallery'))
  step('场景 03-gallery 完成，截取 13-pick-export-pdf（选 2 张 → 导出弹窗切 PDF）')

  // 13：选 2 张 → 导出弹窗 → 切到「选片册 PDF」→ 截图；随后关闭弹窗并清空选区，恢复干净状态给后续场景
  await cdp.eval(`(() => {
    const cards = [...document.querySelectorAll('[data-gallery-id]')]
    if (cards.length < 2) return false
    cards[0].dispatchEvent(new MouseEvent('click', { bubbles: true }))
    cards[1].dispatchEvent(new MouseEvent('click', { bubbles: true, ctrlKey: true }))
    return true
  })()`)
  await waitFor(cdp, `document.body.innerText.includes(${js(tpl('shell.toolbar.selected', { count: 2 }))})`, '已选 2 张')
  await cdp.eval(`(() => {
    const btn = [...document.querySelectorAll('button')].find((b) => b.title === ${js(DICT['shell.toolbar.exportPickTitle'])})
    if (!btn) return false
    btn.click()
    return true
  })()`)
  await waitFor(cdp, `!!document.querySelector('#pick-export-title')`, '导出弹窗打开')
  await cdp.eval(`(() => {
    const btn = document.querySelector('[data-pickbook-format="pdf"]')
    if (!btn) return false
    btn.click()
    return true
  })()`)
  await waitFor(
    cdp,
    `(document.querySelector('#pick-export-title')?.textContent ?? '').includes(${js(DICT['flow.pickbook.dialogTitlePdf'])})`,
    '切到选片册 PDF'
  )
  await waitStableText(cdp, 300, 4000)
  await cdp.send('Input.dispatchMouseEvent', {
    type: 'mouseMoved',
    x: VIEWPORT.width / 2,
    y: 8
  })
  await settle(cdp, 300)
  if (shouldCapture('13-pick-export-pdf')) {
    captured.set('13-pick-export-pdf', await screenshot(cdp, '13-pick-export-pdf'))
  }
  await cdp.eval(`(() => {
    const dialog = document.querySelector('#pick-export-title')?.closest('[role="dialog"]')
    const cancel = dialog ? [...dialog.querySelectorAll('button')].find((b) => b.textContent.trim() === ${js(DICT['flow.pickexport.cancel'])}) : null
    if (cancel) cancel.click()
    return true
  })()`)
  await waitFor(cdp, `!document.querySelector('#pick-export-title')`, '导出弹窗关闭')
  await cdp.eval(`(() => {
    const clear = document.querySelector('button[title="${DICT['shell.toolbar.clearSelection']}"]')
    if (clear) clear.click()
    return true
  })()`)
  await waitFor(cdp, `!document.querySelector('button[title="${DICT['shell.toolbar.clearSelection']}"]')`, '选区已清空（13 之后）')
  step('场景 13-pick-export-pdf 完成，打开灯箱')

  // 打开第一张卡片的大图。沉浸态下 chromeVisible 取决于焦点/指针位置（不同环境会得到退隐或常显两种画面），
  // 这里按反引号切到「锁定常显」态（immersive=false → chromeLocked=true），透明度变成确定值，
  // 再循环断言 [data-lb-chrome] 的 computed opacity 达标后才截图。
  await cdp.eval(`(() => {
    const card = document.querySelector('[data-gallery-id]')
    if (!card) return false
    card.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))
    return true
  })()`)
  await waitFor(cdp, `!!document.querySelector('.lightbox-fixed-dark')`, '灯箱打开')
  await waitFor(
    cdp,
    `(() => {
      const img = document.querySelector('.lightbox-fixed-dark img')
      return !!img && img.complete && img.naturalWidth > 0
    })()`,
    '灯箱图片加载完成'
  )
  // 指针移到视口中心：不落在四边唤回带，也不悬停在左右箭头/按钮上
  await cdp.send('Input.dispatchMouseEvent', {
    type: 'mouseMoved',
    x: VIEWPORT.width / 2,
    y: VIEWPORT.height / 2
  })
  // 根节点焦点不算「抓住控件」，但清掉其它焦点更稳妥
  await cdp.eval(`(() => {
    const active = document.activeElement
    if (active && active !== document.body && typeof active.blur === 'function') active.blur()
    return true
  })()`)
  const lockedChromeExpr = `(() => {
    const root = document.querySelector('.lightbox-fixed-dark')
    if (!root) return false
    const all = [...root.querySelectorAll('[data-lb-chrome]')]
    const toolbar = all.find((el) => el.querySelector('button[title*="适应窗口"]'))
    const info = all.find((el) => el.textContent.includes('vshot-') && el.textContent.includes('/'))
    const arrow = all.find((el) => el.getAttribute('title') === '下一张')
    if (!toolbar || !info || !arrow) return false
    const opacity = (el) => Math.round(Number(getComputedStyle(el).opacity) * 100) / 100
    return opacity(toolbar) === 1 && opacity(info) === 0.72 && opacity(arrow) === 0.45
  })()`
  let chromeLocked = false
  for (let attempt = 1; attempt <= 3 && !chromeLocked; attempt++) {
    // 反引号：切出沉浸态 → immersive=false → chromeLocked=true（工具条 1 / 顶部 0.72 / 箭头 0.45）
    await pressKey(cdp, '`', 'Backquote', 192, '`')
    try {
      await waitFor(cdp, lockedChromeExpr, '灯箱锁定常显态的 chrome 透明度', 1500)
      chromeLocked = true
    } catch {
      /* 按键可能没送达，重试一次 */
    }
  }
  if (!chromeLocked) {
    throw new Error(
      '灯箱未能切到锁定常显态（解释：反引号未让 [data-lb-chrome] 的透明度达到 1/0.72/0.45）→ 检查 Lightbox 的沉浸切换'
    )
  }
  step('已断言灯箱锁定常显态：工具条 1 / 顶部 0.72 / 右箭头 0.45')
  await settle(cdp, 100)
  if (shouldCapture('04-lightbox')) captured.set('04-lightbox', await screenshot(cdp, '04-lightbox'))
  step('场景 04-lightbox 完成，Esc 退出灯箱并打开设置')

  // Esc 退出灯箱 → 侧栏「更多操作」→ 设置（默认外观 tab）
  step('按下 Esc 退出灯箱')
  await pressEscape(cdp)
  step('等待灯箱关闭')
  await waitFor(cdp, `!document.querySelector('.lightbox-fixed-dark')`, '灯箱关闭')
  // 退出灯箱后仍处于选中态，右侧详情面板会露出导入时间与临时路径；截图前取消选择并关闭详情面板
  step('取消选择并关闭右侧详情面板')
  await cdp.eval(`(() => {
    const clear = document.querySelector('button[title="${DICT['shell.toolbar.clearSelection']}"]')
    if (clear) clear.click()
    const panelClose = document.querySelector('button[title="关闭"]')
    if (panelClose) panelClose.click()
    return true
  })()`)
  await waitFor(cdp, `!document.querySelector('button[title="${DICT['shell.toolbar.clearSelection']}"]')`, '选区已清空')
  await waitFor(cdp, `!document.querySelector('button[title="关闭"]')`, '详情面板已关闭')
  await settle(cdp, 200)
  step('点击「更多操作」')
  await cdp.eval(`(() => {
    const more = document.querySelector('button[title="${DICT['shell.sidebar.moreActions']}"]')
    if (!more) return false
    more.click()
    return true
  })()`)
  step('等待更多菜单展开')
  await waitFor(
    cdp,
    `[...document.querySelectorAll('button.menu-item')].some((b) => b.textContent.trim() === ${js(DICT['shell.sidebar.more.settings'])})`,
    '更多菜单展开'
  )
  step('点击菜单里的「设置」')
  await cdp.eval(`(() => {
    const item = [...document.querySelectorAll('button.menu-item')].find((b) => b.textContent.trim() === ${js(DICT['shell.sidebar.more.settings'])})
    if (!item) return false
    item.click()
    return true
  })()`)
  step('等待设置弹层打开')
  await waitFor(cdp, `!!document.querySelector('#settings-title')`, '设置弹层打开')
  step('等待外观 tab 内容')
  await waitFor(cdp, `document.body.innerText.includes(${js(DICT['settings.appearance.skinSection'])})`, '外观 tab 内容')
  step('等待文字稳定')
  await waitStableText(cdp, 400, 6000)
  step('等待渲染静置')
  await settle(cdp, 300)
  step('截取 05-settings')
  if (shouldCapture('05-settings')) captured.set('05-settings', await screenshot(cdp, '05-settings'))
  step('场景 05-settings 完成，切到语义搜图 tab 截取 23-settings-semantic')

  // 23：设置弹层仍开着（外观 tab）→ 切「语义搜图」tab 并滚到顶部 → 等模型与索引读回
  await openSettingsTab('semantic')
  await waitFor(
    cdp,
    `(() => {
      const text = document.body.innerText
      return text.includes(${js(DICT['settings.semantic.modelSection'])}) &&
        text.includes(${js(DICT['settings.semantic.portraitSection'])}) &&
        text.includes(${js(tpl('settings.semantic.indexedCount', { indexed: 0, total: 24 }))})
    })()`,
    '语义搜图页模型与索引读回'
  )
  await waitStableText(cdp, 400, 6000)
  await moveMouseToTop()
  await settle(cdp, 300)
  if (shouldCapture('23-settings-semantic')) {
    captured.set('23-settings-semantic', await screenshot(cdp, '23-settings-semantic'))
  }
  step('场景 23-settings-semantic 完成，切到存储位置 tab 截取 24-settings-storage')

  // 24：切「存储位置」tab 并滚到顶部 → 等存储 / 缩略图 / XMP / 数据管理数据读回 → 滚到底截尾部
  await openSettingsTab('storage')
  await waitFor(
    cdp,
    `(() => {
      const text = document.body.innerText
      return text.includes(${js(DICT['settings.storage.changeLocation'])}) &&
        text.includes(${js(DICT['settings.storage.highLimitLabel'])}) &&
        text.includes(${js(DICT['settings.storage.xmpEnableLabel'])}) &&
        text.includes(${js(DICT['settings.storage.dataSection'])})
    })()`,
    '存储位置页数据读回'
  )
  await waitStableText(cdp, 400, 6000)
  await scrollSettingsToBottom('存储位置页滚到底')
  await moveMouseToTop()
  await settle(cdp, 300)
  if (shouldCapture('24-settings-storage')) {
    captured.set('24-settings-storage', await screenshot(cdp, '24-settings-storage'))
  }
  step('场景 24-settings-storage 完成，切到关于 tab 截取 25-settings-about')

  // 25 / 18：切「关于」tab 并滚到顶部 → 等种子统计 6 行（字典模板逐行比对）→ 截顶部 → 再滚到底截 18
  await openSettingsTab('about')
  await waitFor(cdp, `!!document.querySelector('[data-metrics-line="launches"]')`, '关于页本地使用统计')
  const metricLines = [
    tpl('settings.about.metricsLaunches', { total: 12, activeDays: 4, d1: DICT['settings.about.metricsYes'], d7: DICT['settings.about.metricsYes'] }),
    tpl('settings.about.metricsStartup', { firstMs: 900, medianMs: 900 }),
    tpl('settings.about.metricsImports', { started: DICT['settings.about.metricsStarted'], completed: DICT['settings.about.metricsCompleted'], itemsAdded: 48 }),
    tpl('settings.about.metricsCull', { started: 2, completed: 1 }),
    tpl('settings.about.metricsPickbook', { exports: 3, replyRate: '33%' }),
    tpl('settings.about.metricsPalette', { opened: 7, executed: 4 })
  ]
  await waitFor(
    cdp,
    `(() => {
      const lines = [...document.querySelectorAll('[data-metrics-line]')].map((el) => el.textContent.trim())
      const text = document.body.innerText
      return lines.length === 6 &&
        JSON.stringify(lines) === ${js(JSON.stringify(metricLines))} &&
        text.includes(${js(DICT['settings.about.versionSection'])}) &&
        text.includes(${js(DICT['settings.about.diagSection'])})
    })()`,
    '本地使用统计 6 行文案'
  )
  await waitStableText(cdp, 300, 4000)
  await moveMouseToTop()
  await settle(cdp, 300)
  if (shouldCapture('25-settings-about')) {
    captured.set('25-settings-about', await screenshot(cdp, '25-settings-about'))
  }
  step('场景 25-settings-about 完成，滚到底截取 18-about-metrics')

  // 关于页内容超过弹层高度：等布局稳定后再滚到底并连滚三帧（统计 6 行加载前后高度会变，Chromium 滚动锚定会留 1px 偏差）
  await scrollSettingsToBottom('关于页滚到底')
  await moveMouseToTop()
  await settle(cdp, 300)
  if (shouldCapture('18-about-metrics')) {
    captured.set('18-about-metrics', await screenshot(cdp, '18-about-metrics'))
  }
  step('场景 18-about-metrics 完成，切到大模型页截取 21-settings-llm')

  // 21：设置弹层仍开着 → 切「大模型」tab 并滚到顶部 → 等 AI 总开关出现
  await openSettingsTab('llm')
  await waitFor(
    cdp,
    `document.body.innerText.includes(${js(DICT['settings.llm.enableLabel'])})`,
    '大模型页与总开关'
  )
  await waitStableText(cdp, 400, 6000)
  await cdp.send('Input.dispatchMouseEvent', {
    type: 'mouseMoved',
    x: VIEWPORT.width / 2,
    y: 8
  })
  await settle(cdp, 300)
  if (shouldCapture('21-settings-llm')) {
    captured.set('21-settings-llm', await screenshot(cdp, '21-settings-llm'))
  }
  step('场景 21-settings-llm 完成，切到 AI 助手接入截取 22-settings-agent')

  // 22：切「AI 助手接入」tab 并滚到顶部 → 等标题与总开关出现
  await openSettingsTab('agent')
  await waitFor(
    cdp,
    `(() => {
      const text = document.body.innerText
      return text.includes(${js(DICT['settings.agent.pageTitle'])}) &&
        text.includes(${js(DICT['settings.agent.enableLabel'])})
    })()`,
    'AI 助手接入页与总开关'
  )
  await waitStableText(cdp, 400, 6000)
  await cdp.send('Input.dispatchMouseEvent', {
    type: 'mouseMoved',
    x: VIEWPORT.width / 2,
    y: 8
  })
  await settle(cdp, 300)
  if (shouldCapture('22-settings-agent')) {
    captured.set('22-settings-agent', await screenshot(cdp, '22-settings-agent'))
  }
  step('场景 22-settings-agent 完成，截取 19-agent-write-confirm')

  // 19：设置弹层仍开着（当前 AI 助手接入 tab）→ 开总开关 → 点写开关 → 写确认弹窗
  await waitFor(
    cdp,
    `[...document.querySelectorAll('button')].some((b) => b.getAttribute('title') === ${js(DICT['settings.agent.toggleEnableOn'])})`,
    'AI 助手接入页与总开关'
  )
  await cdp.eval(`(() => {
    const btn = [...document.querySelectorAll('button')].find((b) => b.getAttribute('title') === ${js(DICT['settings.agent.toggleEnableOn'])})
    if (!btn) return false
    btn.click()
    return true
  })()`)
  await waitFor(
    cdp,
    `(() => {
      const total = [...document.querySelectorAll('button')].find((b) => b.getAttribute('title') === ${js(DICT['settings.agent.toggleEnableOff'])})
      const write = [...document.querySelectorAll('button')].find((b) => b.getAttribute('title') === ${js(DICT['settings.agent.toggleWriteOn'])})
      return !!total && total.getAttribute('aria-pressed') === 'true' && !!write && write.disabled === false
    })()`,
    '总开关打开生效且写开关可点'
  )
  await waitStableText(cdp, 300, 4000)
  await cdp.eval(`(() => {
    const btn = [...document.querySelectorAll('button')].find((b) => b.getAttribute('title') === ${js(DICT['settings.agent.toggleWriteOn'])})
    if (!btn) return false
    btn.click()
    return true
  })()`)
  await waitFor(
    cdp,
    `(() => {
      const text = document.body.innerText
      const items = ${js(WRITE_ITEM_TEXTS)}
      return text.includes(${js(DICT['settings.agent.writeConfirmTitle'])}) &&
        text.includes(${js(DICT['settings.agent.writeConfirmOk'])}) &&
        items.every((word) => text.includes(word)) &&
        text.includes(${js(DICT['settings.agent.writeConfirmBody'])})
    })()`,
    '写权限二次确认弹窗与 6 类写能力'
  )
  await waitStableText(cdp, 300, 4000)
  await cdp.send('Input.dispatchMouseEvent', {
    type: 'mouseMoved',
    x: VIEWPORT.width / 2,
    y: 8
  })
  await settle(cdp, 300)
  if (shouldCapture('19-agent-write-confirm')) {
    captured.set('19-agent-write-confirm', await screenshot(cdp, '19-agent-write-confirm'))
  }
  await cdp.eval(`(() => {
    const btn = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === ${js(DICT['settings.agent.writeConfirmCancel'])})
    if (!btn) return false
    btn.click()
    return true
  })()`)
  await waitFor(
    cdp,
    `(() => {
      const text = document.body.innerText
      const write = [...document.querySelectorAll('button')].find((b) => b.getAttribute('title') === ${js(DICT['settings.agent.toggleWriteOn'])})
      return !text.includes(${js(DICT['settings.agent.writeConfirmTitle'])}) && !!write && write.getAttribute('aria-pressed') === 'false'
    })()`,
    '取消后弹窗关闭且写开关保持关'
  )
  step('场景 19-agent-write-confirm 完成，打开选片交付')

  // 关闭设置 → 侧栏「选片交付」（空态：0 条选片单）
  step('关闭设置弹层')
  await cdp.eval(`(() => {
    const close = document.querySelector('#settings-title')?.closest('[role="dialog"]')?.querySelector('#settings-close')
    if (close) close.click()
    return !!close
  })()`)
  step('设置弹层关闭脚本已返回')
  await waitFor(cdp, `!document.querySelector('#settings-title')`, '设置弹层关闭')
  step('设置弹层已关闭，点击选片交付')
  await cdp.eval(`(() => {
    const entry = [...document.querySelectorAll('aside button')].find((b) => b.textContent.includes(${js(DICT['shell.sidebar.nav.delivery'])}))
    if (!entry) return false
    entry.click()
    return true
  })()`)
  step('选片交付点击已返回')
  await waitFor(cdp, `!!document.querySelector('[data-deliver-tab="projects"]')`, '交付模式项目页签')
  await waitFor(cdp, `document.body.innerText.includes(${js(DICT['flow.projects.listEmptyTitle'])})`, '项目空态')
  await waitFor(cdp, `document.body.innerText.includes(${js(tpl('flow.projects.ungroupedTitle', { count: 24 }))})`, '未分组行')
  step('交付模式空态出现')
  await waitStableText(cdp, 300, 4000)
  step('交付模式文字稳定')
  await settle(cdp, 300)
  if (shouldCapture('06-pick-delivery')) {
    captured.set('06-pick-delivery', await screenshot(cdp, '06-pick-delivery'))
  }
  step('场景 06-pick-delivery 完成，回图库并用 Ctrl+K 打开命令面板')

  // 07：顶栏切回图库 → Ctrl+K 打开命令面板（空查询高亮第一项）
  await cdp.eval(`(() => {
    const tab = document.querySelector('nav button[data-mode="library"]')
    if (!tab) return false
    tab.click()
    return true
  })()`)
  await waitFor(cdp, `!!document.querySelector('[data-gallery-id]')`, '回到图库模式')
  await waitFor(cdp, `!document.querySelector('[data-deliver-tab="projects"]')`, '交付视图已卸载')
  // 指针移到标题栏空白处：既不触发卡片/按钮 hover，也避免悬停改变命令面板高亮项
  await cdp.send('Input.dispatchMouseEvent', {
    type: 'mouseMoved',
    x: VIEWPORT.width / 2,
    y: 8
  })
  await pressKey(cdp, 'k', 'KeyK', 75, '', 2)
  await waitFor(cdp, `!!document.querySelector('[data-command-palette]')`, '命令面板打开')
  await waitFor(
    cdp,
    `document.activeElement?.getAttribute('role') === 'combobox'`,
    '命令面板输入框聚焦'
  )
  await settle(cdp, 300)
  if (shouldCapture('07-command-palette')) {
    captured.set('07-command-palette', await screenshot(cdp, '07-command-palette'))
  }
  step('场景 07-command-palette 完成，切到帮助弹窗截取 26-help-dialog')

  // 26：命令面板输入框填入「打开帮助」→ 列表首项为该动作 → Enter 打开帮助弹窗
  await cdp.eval(`(() => {
    const input = document.querySelector('[data-command-palette] input[role="combobox"]')
    if (!input) return false
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
    setter.call(input, ${js(DICT['shell.palette.item.help'])})
    input.dispatchEvent(new Event('input', { bubbles: true }))
    return true
  })()`)
  await waitFor(
    cdp,
    `(() => {
      const rows = [...document.querySelectorAll('[data-command-palette] [role="option"]')]
      return rows.length >= 1 && rows[0].textContent.trim() === ${js(DICT['shell.palette.item.help'])}
    })()`,
    '命令面板首项为「打开帮助」'
  )
  await pressKey(cdp, 'Enter', 'Enter', 13)
  await waitFor(cdp, `!!document.querySelector('#help-title')`, '帮助弹窗打开')
  await waitFor(
    cdp,
    `(document.querySelector('#help-title')?.textContent ?? '').includes(${js(DICT['shell.help.title'])})`,
    '帮助弹窗标题'
  )
  await waitStableText(cdp, 300, 4000)
  await cdp.send('Input.dispatchMouseEvent', {
    type: 'mouseMoved',
    x: VIEWPORT.width / 2,
    y: 8
  })
  await settle(cdp, 300)
  if (shouldCapture('26-help-dialog')) {
    captured.set('26-help-dialog', await screenshot(cdp, '26-help-dialog'))
  }
  await pressEscape(cdp)
  await waitFor(cdp, `!document.querySelector('#help-title')`, '帮助弹窗关闭')
  step('场景 26-help-dialog 完成，Esc 关闭帮助并切到挑片台')

  // 09：Esc 关面板 → 顶栏「挑片台」工作台空态（尚无分析结果）
  await pressEscape(cdp)
  await waitFor(cdp, `!document.querySelector('[data-command-palette]')`, '命令面板关闭')
  await cdp.eval(`(() => {
    const tab = document.querySelector('nav button[data-mode="cull"]')
    if (!tab) return false
    tab.click()
    return true
  })()`)
  await waitFor(cdp, `!!document.querySelector('[data-cull-workspace]')`, '挑片台工作台')
  await waitFor(
    cdp,
    `document.body.innerText.includes(${js(DICT['flow.cull.emptyText'])})`,
    '挑片台空态'
  )
  await settle(cdp, 300)
  if (shouldCapture('09-cull-placeholder')) {
    captured.set('09-cull-placeholder', await screenshot(cdp, '09-cull-placeholder'))
  }
  step('场景 09-cull-placeholder 完成，切到交付空态')

  // 10：顶栏「交付」→ 无选片单空态
  await cdp.eval(`(() => {
    const tab = document.querySelector('nav button[data-mode="deliver"]')
    if (!tab) return false
    tab.click()
    return true
  })()`)
  await waitFor(cdp, `!!document.querySelector('[data-deliver-tab="projects"]')`, '交付模式项目页签')
  await waitFor(
    cdp,
    `document.body.innerText.includes(${js(DICT['flow.projects.listEmptyTitle'])}) && document.body.innerText.includes(${js(tpl('flow.projects.ungroupedTitle', { count: 24 }))})`,
    '交付空态'
  )
  await waitStableText(cdp, 300, 4000)
  await settle(cdp, 300)
  if (shouldCapture('10-deliver-empty')) {
    captured.set('10-deliver-empty', await screenshot(cdp, '10-deliver-empty'))
  }
  step('场景 10-deliver-empty 完成，回图库注入确定性 cull 结果并截取 11/12')

  // 11/12：切回图库，往测试库写入确定性 cull 结果（similar 1 组 4 张 / burst 1 组 2 张 / blur 1 张）
  await cdp.eval(`(() => {
    const tab = document.querySelector('nav button[data-mode="library"]')
    if (!tab) return false
    tab.click()
    return true
  })()`)
  await waitFor(cdp, `!!document.querySelector('[data-gallery-id]')`, '回到图库准备注入 cull 数据')
  {
    const db = new Database(join(library, 'library.db'))
    const ids = (db.prepare('SELECT id FROM items ORDER BY id LIMIT 6').all()).map((row) => row.id)
    const analyzedAt = 1760000000000
    db.exec('DELETE FROM cull_group_items; DELETE FROM cull_groups; DELETE FROM cull_item_flags; DELETE FROM cull_meta;')
    const insertGroup = db.prepare(
      'INSERT INTO cull_groups(kind, keep_item_id, created_at) VALUES(?, ?, ?)'
    )
    const insertItem = db.prepare(
      'INSERT INTO cull_group_items(group_id, item_id, score, suggested) VALUES(?, ?, NULL, ?)'
    )
    const similarGroup = Number(insertGroup.run('similar', ids[0], analyzedAt).lastInsertRowid)
    for (const id of ids.slice(0, 4)) insertItem.run(similarGroup, id, id === ids[0] ? 1 : 0)
    const burstGroup = Number(insertGroup.run('burst', ids[4], analyzedAt).lastInsertRowid)
    for (const id of ids.slice(4, 6)) insertItem.run(burstGroup, id, id === ids[4] ? 1 : 0)
    db.prepare(
      "INSERT INTO cull_item_flags(item_id, kind, score, created_at) VALUES(?, 'blur', 4.2, ?)"
    ).run(ids[5], analyzedAt)
    const setMeta = db.prepare(
      'INSERT INTO cull_meta(key, value) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
    )
    setMeta.run('lastAnalyzedAt', String(analyzedAt))
    setMeta.run('total', String(FIXTURE_COUNT))
    db.close()
  }
  await cdp.send('Page.reload')
  await applyEmulation(cdp)
  await waitFor(cdp, `!!document.querySelector('input[data-search-input]')`, '注入后图库打开')
  await waitFor(cdp, `!!document.querySelector('[data-cull-report]')`, '报告卡出现')
  await waitFor(cdp, `document.body.innerText.includes(${js(tpl('flow.cull.report.headline', { total: 24 }))})`, '报告卡汇总文案')
  await waitStableText(cdp, 300, 4000)
  await settle(cdp, 300)
  if (shouldCapture('11-cull-report')) {
    captured.set('11-cull-report', await screenshot(cdp, '11-cull-report'))
  }
  step('场景 11-cull-report 完成，进入挑片台并打开对比视图')

  await cdp.eval(`(() => {
    const btn = [...document.querySelectorAll('[data-cull-report] button')].find((b) => b.textContent.includes(${js(DICT['flow.cull.reportCard.enter'])}))
    btn?.click()
    return true
  })()`)
  await waitFor(cdp, `!!document.querySelector('[data-cull-workspace] img')`, '挑片台大图就绪')
  await waitFor(
    cdp,
    `(() => {
      const img = document.querySelector('[data-cull-workspace] img')
      return !!img && img.complete && img.naturalWidth > 0
    })()`,
    '挑片台大图加载完成'
  )
  await cdp.send('Input.dispatchMouseEvent', {
    type: 'mouseMoved',
    x: VIEWPORT.width / 2,
    y: 8
  })
  await pressKey(cdp, ' ', 'Space', 32, ' ')
  await waitFor(cdp, `!!document.querySelector('[data-cull-compare]')`, '对比视图打开')
  await waitFor(
    cdp,
    `(() => {
      const imgs = [...document.querySelectorAll('[data-cull-compare] img')]
      return imgs.length === 4 && imgs.every((img) => img.complete && img.naturalWidth > 0)
    })()`,
    '对比图片加载完成'
  )
  await cdp.send('Input.dispatchMouseEvent', {
    type: 'mouseMoved',
    x: VIEWPORT.width / 2,
    y: 8
  })
  await settle(cdp, 300)
  if (shouldCapture('12-cull-compare')) {
    captured.set('12-cull-compare', await screenshot(cdp, '12-cull-compare'))
  }
  step('场景 12-cull-compare 完成，注入项目 fixture 并截取 14-project-detail / 15-pairing')

  // 14/15：确定性项目 fixture（直插 DB）——6 原片（含 DSC001/DSC001_成片，供多候选）+ 6 成片（显式/基名/EXIF/人工/待配对）
  {
    const db = new Database(join(library, 'library.db'))
    const allIds = db.prepare('SELECT id FROM items ORDER BY id LIMIT 12').all().map((row) => row.id)
    const originals = allIds.slice(0, 6)
    const retouched = allIds.slice(6, 12)
    const createdAt = 1760000000000
    db.exec('DELETE FROM project_items; DELETE FROM projects;')
    const projectId = Number(
      db
        .prepare(
          "INSERT INTO projects(name, client, note, created_at, updated_at, delivered_at) VALUES('冬日街拍', '林小满', '', ?, ?, NULL)"
        )
        .run(createdAt, createdAt).lastInsertRowid
    )
    const rename = db.prepare('UPDATE items SET name = ?, flag = ? WHERE id = ?')
    const originalNames = ['DSC001.jpg', 'DSC002.jpg', 'DSC003.jpg', 'DSC001_成片.jpg', 'vshot-05.jpg', 'vshot-06.jpg']
    originals.forEach((id, index) => rename.run(originalNames[index], index < 3 ? 1 : 0, id))
    const retouchedNames = [
      'DSC001.jpg',
      'DSC002_成片.jpg',
      '客户-003.jpg',
      '客户-005.jpg',
      'DSC001_final.jpg',
      'DSC001-Edit.jpg'
    ]
    retouched.forEach((id, index) => rename.run(retouchedNames[index], 0, id))
    const insertItem = db.prepare(
      'INSERT INTO project_items(project_id, item_id, role, derived_from, link_method, confidence, added_at) VALUES(?, ?, ?, ?, ?, ?, ?)'
    )
    originals.forEach((id, index) => insertItem.run(projectId, id, 'original', null, null, null, createdAt + index))
    insertItem.run(projectId, retouched[0], 'retouched', originals[0], 'explicit', 1, createdAt + 100)
    insertItem.run(projectId, retouched[1], 'retouched', originals[1], 'basename', 0.85, createdAt + 101)
    insertItem.run(projectId, retouched[2], 'retouched', originals[2], 'exif', 0.8, createdAt + 102)
    insertItem.run(projectId, retouched[3], 'retouched', originals[4], 'manual', 1, createdAt + 103)
    insertItem.run(projectId, retouched[4], 'retouched', null, null, null, createdAt + 104)
    insertItem.run(projectId, retouched[5], 'retouched', originals[0], 'basename', 0.85, createdAt + 105)
    db.close()
  }
  await cdp.eval(`(() => {
    const tab = document.querySelector('nav button[data-mode="deliver"]')
    if (!tab) return false
    tab.click()
    return true
  })()`)
  await waitFor(cdp, `!!document.querySelector('[data-deliver-tab="projects"]')`, '切到交付模式（项目）')
  await waitFor(cdp, `document.body.innerText.includes('冬日街拍')`, '项目列表出现冬日街拍')
  await cdp.eval(`(() => {
    const row = document.querySelector('[data-project-id]')
    if (!row) return false
    row.click()
    return true
  })()`)
  await waitFor(
    cdp,
    `document.querySelectorAll('[data-project-chip]').length === 4 && document.body.innerText.includes(${js(DICT['flow.projects.steps.originals'])})`,
    '项目详情与四 chips'
  )
  await waitFor(
    cdp,
    `(() => {
      const imgs = [...document.querySelectorAll('img')].filter((img) => img.src.startsWith('thumb://'))
      return imgs.length >= 6 && imgs.every((img) => img.complete && img.naturalWidth > 0)
    })()`,
    '项目详情缩略图加载完成'
  )
  await cdp.eval(`document.querySelector('[data-project-chip="retouched"]').click()`)
  await waitFor(
    cdp,
    `document.body.innerText.includes(${js(DICT['flow.projects.sourceBadges.explicit'])}) && document.body.innerText.includes(${js(DICT['flow.projects.sourceBadges.basename'])}) && document.body.innerText.includes(${js(DICT['flow.projects.sourceBadges.exif'])}) && document.body.innerText.includes(${js(DICT['flow.projects.sourceBadges.manual'])}) && document.body.innerText.includes(${js(DICT['flow.projects.sourceBadges.pending'])}) && document.body.innerText.includes(${js(tpl('flow.projects.pendingBanner', { count: 1 }))})`,
    '成片来源徽标与待配对提示'
  )
  await waitFor(
    cdp,
    `(() => {
      const imgs = [...document.querySelectorAll('img')].filter((img) => img.src.startsWith('thumb://'))
      return imgs.length >= 6 && imgs.every((img) => img.complete && img.naturalWidth > 0)
    })()`,
    '成片缩略图加载完成'
  )
  await cdp.send('Input.dispatchMouseEvent', {
    type: 'mouseMoved',
    x: VIEWPORT.width / 2,
    y: 8
  })
  await waitStableText(cdp, 300, 4000)
  await settle(cdp, 300)
  if (shouldCapture('14-project-detail')) {
    captured.set('14-project-detail', await screenshot(cdp, '14-project-detail'))
  }
  step('场景 14-project-detail 完成，打开配对页截取 15-pairing')

  await cdp.eval(`(() => {
    const buttons = [...document.querySelectorAll('button')]
    const btn = buttons.find((b) => b.textContent.trim() === ${js(DICT['flow.projects.goPairing'])})
    if (!btn) return false
    btn.click()
    return true
  })()`)
  await waitFor(cdp, `!!document.querySelector('#pairing-title')`, '配对页打开')
  await waitFor(
    cdp,
    `document.querySelectorAll('[data-pairing-pending]').length === 1 && document.querySelectorAll('[data-pairing-candidate]').length === 2`,
    '待配对成片与两张候选原片'
  )
  await waitFor(
    cdp,
    `document.body.innerText.includes(${js(tpl('flow.projects.pairingCandidateExisting', { count: 2 }))}) && document.body.innerText.includes(${js(tpl('flow.projects.pairingProgress', { remaining: 1, total: 6 }))})`,
    '候选角标与配对进度'
  )
  await waitFor(
    cdp,
    `(() => {
      const imgs = [...document.querySelectorAll('img')]
      return imgs.length >= 4 && imgs.every((img) => img.complete && img.naturalWidth > 0)
    })()`,
    '配对页图片加载完成'
  )
  await cdp.send('Input.dispatchMouseEvent', {
    type: 'mouseMoved',
    x: VIEWPORT.width / 2,
    y: 8
  })
  await waitStableText(cdp, 300, 4000)
  await settle(cdp, 300)
  if (shouldCapture('15-pairing')) {
    captured.set('15-pairing', await screenshot(cdp, '15-pairing'))
  }
  step('场景 15-pairing 完成，注入回传 fixture 并截取 16-reply-preview')

  // 16：确定性回传 fixture（pick_sessions + pick_items seq1..6；项目内 seq 1/3/5 各配 1 张成片）
  await cdp.eval(`document.querySelector('#pairing-title')?.closest('[role="dialog"]')?.querySelector('button[aria-label="${DICT['flow.projects.pairingClose']}"]')?.click()`)
  await waitFor(cdp, `!document.querySelector('#pairing-title')`, '关闭配对页')
  {
    const db = new Database(join(library, 'library.db'))
    const ids = db.prepare('SELECT id FROM items ORDER BY id LIMIT 9').all().map((row) => row.id)
    const originals = ids.slice(0, 6)
    const retouched = ids.slice(6, 9)
    const createdAt = 1760000002000
    db.exec('DELETE FROM pick_reply_marks; DELETE FROM pick_items; DELETE FROM pick_sessions; DELETE FROM project_items; DELETE FROM projects;')
    const projectId = Number(
      db
        .prepare(
          "INSERT INTO projects(name, client, note, created_at, updated_at, delivered_at) VALUES('冬日街拍', '林小满', '', ?, ?, NULL)"
        )
        .run(createdAt, createdAt).lastInsertRowid
    )
    const insertProjectItem = db.prepare(
      'INSERT INTO project_items(project_id, item_id, role, derived_from, link_method, confidence, added_at) VALUES(?, ?, ?, ?, ?, ?, ?)'
    )
    originals.forEach((id, index) =>
      insertProjectItem.run(projectId, id, 'original', null, null, null, createdAt + index)
    )
    ;[0, 2, 4].forEach((slotIndex, index) => {
      insertProjectItem.run(
        projectId,
        retouched[index],
        'retouched',
        originals[slotIndex],
        'manual',
        1,
        createdAt + 100 + index
      )
    })
    const sessionId = Number(
      db
        .prepare(
          "INSERT INTO pick_sessions(token, title, client, photo_count, watermark, file_path, created_at, updated_at, sent_at) VALUES('demo4d0001', '冬日街拍选片', '林小满', 6, '', NULL, ?, ?, ?)"
        )
        .run(createdAt, createdAt, createdAt + 1).lastInsertRowid
    )
    const insertPickItem = db.prepare(
      'INSERT INTO pick_items(session_id, seq, item_id, action, note) VALUES(?, ?, ?, NULL, NULL)'
    )
    originals.forEach((itemId, index) => insertPickItem.run(sessionId, index + 1, itemId))
    db.close()
  }
  await cdp.eval(`document.querySelector('[data-deliver-tab="sessions"]').click()`)
  await waitFor(
    cdp,
    `document.body.innerText.includes('冬日街拍选片') && [...document.querySelectorAll('button')].some((b) => b.textContent.trim() === ${js(DICT['flow.pick.pasteReply'])})`,
    '选片单子页签与粘贴反馈入口'
  )
  await cdp.eval(`(() => {
    const btn = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === ${js(DICT['flow.pick.pasteReply'])})
    if (!btn) return false
    btn.click()
    return true
  })()`)
  await waitFor(cdp, `!!document.querySelector('#pick-import-title')`, '回传弹窗打开')
  await waitFor(cdp, `document.querySelector('select')?.innerText.includes('冬日街拍选片')`, '回传弹窗选中该单')
  await cdp.eval(`(() => {
    const area = document.querySelector('[role="dialog"] textarea')
    if (!area) return false
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set
    setter.call(area, '要：1、3-4；要修：5；不要：6')
    area.dispatchEvent(new Event('input', { bubbles: true }))
    return true
  })()`)
  await cdp.eval(`(() => {
    const btn = [...document.querySelectorAll('[role="dialog"] button')].find((b) => b.textContent.trim() === ${js(DICT['flow.pickimport.parse'])})
    if (!btn) return false
    btn.click()
    return true
  })()`)
  await waitFor(
    cdp,
    `document.body.innerText.includes(${js(tpl('flow.pickimport.keepCount', { count: 3 }))}) && document.body.innerText.includes(${js(tpl('flow.pickimport.fixCount', { count: 1 }))}) && document.body.innerText.includes(${js(tpl('flow.pickimport.rejectCount', { count: 1 }))}) && document.body.innerText.includes(${js(tpl('flow.pickimport.pairedNote', { count: 3 }))}) && document.body.innerText.includes(${js(tpl('flow.pickimport.fixQueueNote', { total: 1, fix: 1, keepRetouched: 0 }))})`,
    '回传预览卡文案'
  )
  await waitStableText(cdp, 300, 4000)
  await cdp.send('Input.dispatchMouseEvent', {
    type: 'mouseMoved',
    x: VIEWPORT.width / 2,
    y: 8
  })
  await settle(cdp, 300)
  if (shouldCapture('16-reply-preview')) {
    captured.set('16-reply-preview', await screenshot(cdp, '16-reply-preview'))
  }
  step('场景 16-reply-preview 完成，Esc 关回传弹窗并截取 17-delivery-bundle')

  await cdp.send('Input.dispatchKeyEvent', {
    type: 'keyDown',
    key: 'Escape',
    code: 'Escape',
    windowsVirtualKeyCode: 27,
    nativeVirtualKeyCode: 27
  })
  await cdp.send('Input.dispatchKeyEvent', {
    type: 'keyUp',
    key: 'Escape',
    code: 'Escape',
    windowsVirtualKeyCode: 27,
    nativeVirtualKeyCode: 27
  })
  await waitFor(cdp, `!document.querySelector('#pick-import-title')`, 'Esc 关闭回传弹窗')
  {
    const db = new Database(join(library, 'library.db'))
    const retouchedIds = db
      .prepare("SELECT item_id FROM project_items WHERE role = 'retouched' ORDER BY added_at, item_id LIMIT 2")
      .all()
      .map((row) => row.item_id)
    const setFlag = db.prepare('UPDATE items SET flag = 1 WHERE id = ?')
    for (const id of retouchedIds) setFlag.run(id)
    db.close()
  }
  await cdp.eval(`document.querySelector('[data-deliver-tab="projects"]').click()`)
  await waitFor(
    cdp,
    `!!document.querySelector('[data-project-id]') || [...document.querySelectorAll('header button')].some((b) => b.textContent.trim() === ${js(DICT['flow.projects.tabProjects'])})`,
    '项目子页签就绪'
  )
  const alreadyOnList = await cdp.eval(`!!document.querySelector('[data-project-id]')`)
  if (!alreadyOnList) {
    await cdp.eval(`(() => {
      const btn = [...document.querySelectorAll('header button')].find((b) => b.textContent.trim() === ${js(DICT['flow.projects.tabProjects'])})
      if (btn) btn.click()
      return true
    })()`)
    await waitFor(cdp, `!!document.querySelector('[data-project-id]')`, '回到项目列表')
  }
  await waitFor(cdp, `document.body.innerText.includes('冬日街拍')`, '项目列表出现冬日街拍')
  await cdp.eval(`document.querySelector('[data-project-id]').click()`)
  await waitFor(
    cdp,
    `!!document.querySelector('[data-project-action="bundle"]') && document.querySelectorAll('[data-project-chip]').length === 4`,
    '项目详情与打包交付按钮'
  )
  await cdp.eval(`document.querySelector('[data-project-action="bundle"]').click()`)
  await waitFor(cdp, `!!document.querySelector('#project-deliver-title')`, '打包交付弹窗')
  await waitFor(
    cdp,
    `document.body.innerText.includes(${js(tpl('flow.delivery.scopeSelectedLabel', { count: 2 }))}) && document.body.innerText.includes(${js(tpl('flow.delivery.scopeAllLabel', { count: 3 }))})`,
    '交付范围选项'
  )
  await waitFor(cdp, `document.body.innerText.includes(${js(DICT['flow.delivery.modeLabels.jpeg'] + ' · ' + DICT['flow.delivery.originalSize'])})`, '导出设置摘要加载')
  await waitStableText(cdp, 300, 4000)
  await cdp.send('Input.dispatchMouseEvent', {
    type: 'mouseMoved',
    x: VIEWPORT.width / 2,
    y: 8
  })
  await settle(cdp, 300)
  if (shouldCapture('17-delivery-bundle')) {
    captured.set('17-delivery-bundle', await screenshot(cdp, '17-delivery-bundle'))
  }
  step('场景 17-delivery-bundle 完成，退出 Electron')

  await quit(proc, cdp)
  proc = null

  const sceneList = SCENES.filter((scene) => captured.has(scene.id))
  const manifestScenes = locale === 'en' ? SCENES.filter((scene) => scene.en) : SCENES
  const manifest = {
    version: 1,
    locale: LOCALE_ID,
    viewport: VIEWPORT,
    theme,
    skin: 'classic',
    scenes: manifestScenes.map(({ id, file, description, state }) => ({
      id,
      file,
      description,
      state
    }))
  }

  if (mode === 'update') {
    for (const scene of sceneList) {
      writeFileSync(join(BASELINE_DIR, scene.file), captured.get(scene.id))
    }
    writeFileSync(join(BASELINE_DIR, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8')
    console.log(`已更新视觉基线：${sceneList.map((scene) => scene.id).join('、')}`)
    console.log(`基线目录：${BASELINE_REL}（${sceneList.length} 张 + manifest.json）`)
  } else {
    const currentDir = join(DIFF_DIR, 'current')
    mkdirSync(currentDir, { recursive: true })
    const manifestPath = join(BASELINE_DIR, 'manifest.json')
    if (!existsSync(manifestPath)) {
      throw new Error(
        `找不到 ${manifestPath}（解释：--check 需要先有基线）→ 运行 ${UPDATE_COMMAND} 生成基线`
      )
    }
    const results = []
    for (const scene of sceneList) {
      const currentPath = join(currentDir, scene.file)
      writeFileSync(currentPath, captured.get(scene.id))
      const baselinePath = join(BASELINE_DIR, scene.file)
      if (!existsSync(baselinePath)) {
        results.push({
          id: scene.id,
          file: scene.file,
          baseline: `${BASELINE_REL}/${scene.file}`,
          current: `${DIFF_REL}/current/${scene.file}`,
          changed: true,
          diffPixels: -1,
          totalPixels: 0,
          diffRatio: 1,
          threshold: RATIO_THRESHOLD,
          error: '基线图缺失'
        })
        continue
      }
      const result = await diffScene(
        baselinePath,
        currentPath,
        join(DIFF_DIR, `${scene.id}.diff.png`)
      )
      results.push({
        id: scene.id,
        file: scene.file,
        baseline: `${BASELINE_REL}/${scene.file}`,
        current: `${DIFF_REL}/current/${scene.file}`,
        ...result,
        threshold: RATIO_THRESHOLD
      })
    }
    const changedScenes = results.filter((item) => item.changed).map((item) => item.id)
    checkFailed = changedScenes.length > 0
    const report = {
      generatedAt: new Date().toISOString(),
      mode: 'check',
      viewport: VIEWPORT,
      theme,
      skin: 'classic',
      channelThreshold: CHANNEL_THRESHOLD,
      ratioThreshold: RATIO_THRESHOLD,
      elapsedMs: Date.now() - startedAt,
      passed: !checkFailed,
      scenes: results
    }
    writeFileSync(join(DIFF_DIR, 'report.json'), `${JSON.stringify(report, null, 2)}\n`, 'utf8')
    for (const item of results) {
      const percent = (item.diffRatio * 100).toFixed(4)
      if (item.changed) {
        console.log(
          `✗ ${item.id} 变化：差异像素 ${item.diffPixels} / ${item.totalPixels}（${percent}%）超过阈值 0.05%` +
            `${item.error ? ` · ${item.error}` : ''}`
        )
      } else {
        console.log(`✓ ${item.id} 一致：差异像素 ${item.diffPixels}（${percent}%）`)
      }
    }
    if (checkFailed) {
      console.error(`\n✗ 视觉回归未通过：${changedScenes.join('、')} 有变化`)
      console.error(`  → 报告：${DIFF_REL}/report.json；差异图：${DIFF_REL}/<scene>.diff.png`)
      console.error(`  → 确认是预期改动后运行 ${UPDATE_COMMAND} 重写基线并人工复核`)
      process.exitCode = 1
    } else {
      console.log(`\n视觉回归通过 ✓（${results.length} 个场景均与基线一致）`)
    }
  }
} catch (error) {
  scriptError = error
  console.error(`截图脚本失败：${error instanceof Error ? error.message : String(error)}`)
  if (proc) await quit(proc, cdp)
} finally {
  if (scriptError || checkFailed || keepTemp) {
    console.log(`临时目录保留：${runDir}`)
  } else {
    rmSync(runDir, { recursive: true, force: true })
  }
  if (scriptError) process.exitCode = 1
}
