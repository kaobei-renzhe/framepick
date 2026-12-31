# Change 提案 · add-pdf-pickbook（批次 4-C：正式 PDF 选片册——printToPDF 路线 + 完整版式 + `pick:export` format + 进度/取消 + 打包验证）

> 状态：**待施工**。建立日期：2026-12-31。
> 来源：《拾帧_综合开工任务单_v2.0_改造版》批次 4 第 3 条 + 第 6 条 + 交付物 + DoD；《拾帧_产品路线图_v0.1.md》Phase 2「PDF 选片册」；spike 归档 `spike-pdf-pickbook/archive/README.md`「正式 change 输入」10 条 + `openspec/specs/pickbook/spec.md`。
> 批次 4 顺序：spike ✅ → 4-A `add-projects` → 4-B `add-retouched-backfill` → **4-C 本篇**。本 change 不依赖 projects 域，可独立施工（但截图场景序号按届时 `SCENES` 顺延）。
> 基线：`feat/pc-local` @ 4-A / 4-B 归档后的 HEAD（若二者尚未落地，则 @ `97eff63`）。
> 定位：把 spike 选定的 **方案 A（隐藏 `BrowserWindow` + 自包含 HTML + `webContents.printToPDF`）** 做成正式能力——`pick:export` / `pick:exportSession` 增加 `format: 'html' | 'pdf'`（**默认 html 不变**，HTML 保留为电脑端 / 离线兜底）+ PDF 内容语言 `lang: 'zh' | 'en'`；完整 A4 版式（封面 6 要素 + 3×4 图版 + 编号 + 页眉页脚）；进度分段 + 取消 + 临时文件原子写；**打包后（asar）隐藏窗口 + printToPDF 冒烟**；**零新依赖、零字体分发**。

---

## ① Why（为什么改）

- spike 已拍板路线（A 4.28 / B 4.20；主人微信真机通过；200 张 8.95 MB / 2.42 s / 18 页；999 张外推 44.7 MB / 85 页）；现在把原型落成可交付的产品能力——「微信里客户能直接点开的单文件 PDF 选片册」是客户选片 2.0 的主交付物（HTML 选片页降为兜底）。
- 编号必须延续 `pick_sessions.seq` 才能与既有回传（`pickReply.ts`）无缝衔接：**PDF 与 HTML 共用同一套会话生命周期**（token、`pick_sessions`、`pick_items.seq`、`sent_at`、`file_path`），只换产物（HTML → PDF），不另建编号体系。
- 200–999 张是长任务：阶段进度、可取消、临时文件 + rename 原子写、取消 / 失败不留半成品，是正式版必须补齐的体验；打包后隐藏窗口可行性是 spike 明示的留白，本 change 内闭环（打包版冒烟）。

## ② What Changes（影响范围）

| 模块 / 文件 | 改动 |
| --- | --- |
| **新增** `src/main/pickbook/copy.ts` | `PickbookLocale = 'zh' \| 'en'`；`PICKBOOK_COPY[locale]`（品牌字标、标题、封面标签、选片说明、页眉 / 页脚、页码模板、张数文案）；`normalizePickbookLocale`（纯函数） |
| **新增** `src/main/pickbook/html.ts` | `PICKBOOK_PER_PAGE = 12`；`pickbookPageCount(count)`；`escapeHtml`；`buildPickbookHtml({ title, client, date, lang, shots })` → 自包含 HTML（A4 版式，见 §3.2）；纯函数 |
| **新增** `src/main/pickbook/print.ts` | `printHtmlToPdf(html)`：临时 HTML 文件（`os.tmpdir()`）→ 隐藏 `BrowserWindow`（最小权限、禁导航 / 新窗口）→ `loadFile` → `printToPDF({ printBackground: true, preferCSSPageSize: true })` → `destroy()` + 删临时文件（见 §3.3） |
| **新增** `src/main/pickbook/pdf.ts` | 单飞锁 + 取消状态（`beginPickbookExport` / `cancelActivePickbook` / `isPickbookExporting`）；`writePickbookPdf(outPath, meta, opts)`：构建 HTML → `renderPdf(html)`（默认 `printHtmlToPdf`，可注入供测试）→ 进度分段 → 临时文件 + rename 写盘（见 §3.4） |
| **新增** `src/main/pickbook/ipc.ts` | `pickbookSaveSpec({ format, title, client, token, startDir })`（保存对话框 title / defaultPath / filters，见 §3.5）+ 再导出 `cancelActivePickbook` |
| `src/main/pick.ts`（快照 **527**） | `renderShots(ids, input, onProgress, opts?: { isCancelled?: () => boolean })`：每张前检查取消，抛 `EXPORT_CANCELLED`；`exportPickSession` / `exportPickSessionById` 按 `input.format === 'pdf'` 分流到 `writePickbookPdf`（session 创建 / `pick_items` / `sent_at` / 失败 `deleteSession` 逻辑与 HTML 完全相同）；结果加 `format` / `pages`。**非空行不增**（等量置换） |
| `src/main/ipc.ts`（快照 **1601**） | `normalizePickExportInput` 增 `format` / `lang` / `savePath`（见 §3.1）；`pick:export` 与 `pick:exportSession` 用 `pickbookSaveSpec(...)` 计算保存对话框参数（html 与现状完全一致；pdf 标题「保存选片册」、`.pdf`、默认名 `选片册-<客户>-<token>.pdf`）；`savePath` 存在时跳过对话框直接写盘；新增 `pick:exportCancel` handler（返回 `boolean`）。**非空行不增**（等量置换） |
| `src/preload/index.ts`（快照 **366**） | `pickExportCancel: () => ipcRenderer.invoke('pick:exportCancel')`（+1 行，等量置换） |
| `src/shared/types.ts`（快照 **1307**） | `PickExportFormat`、`PickbookLocale`；`PickExportInput` 增 `format?` / `lang?` / `savePath?`；`PickExportResult` 增 `format?` / `pages?`；`PickExportProgress` 增 `phase?: 'render' \| 'compose' \| 'write'`（等量置换） |
| **新增** `src/renderer/src/features/pickbook/` | `copy.ts`（`PICKBOOK_UI_COPY`：格式名、语言名、按钮、阶段文案、取消、结果、提示）；`view.ts`（纯函数：`pickExportNotice(result)`、`progressText(progress)`、`resultSummary(result)`、`isExportCancelled(err)`、`shouldSuggestSplit(count, bytes)` + 测试）；`ExportFormatPicker.tsx`（格式两选一 + PDF 语言 + PDF 说明 + >300 张分册提示）；`ExportRunPanel.tsx`（导出中：阶段文案 + 进度 + PDF 取消按钮）；`ExportResultPanel.tsx`（结果：页数 / 体积 / 路径 / 分册提示 / 失败列表） |
| `src/renderer/src/components/PickExportDialog.tsx`（快照 **409**） | 接入格式切换（默认 html）/ PDF 语言 / 阶段进度 / 取消 / PDF 结果；**非空行不增**：新增 UI 用 `features/pickbook/` 新组件，允许把既有 JSX 片段抽到 `features/pickbook/` 等量置换 |
| `src/renderer/src/App.tsx`（快照 **2434**）与 `features/shell/DeliverMode.tsx` | 导出成功 notice 改用 `pickExportNotice(result)`（html 原文案不变；pdf →「已生成选片册 · N 张 · X MB · P 页」）；**App.tsx 非空行不增**（用 1 行函数调用替换多行模板字面量） |
| `scripts/check-screenshots.mjs` + `tests/visual/baseline/` | 新增场景 `pick-export-pdf`（序号按届时 `SCENES` 顺延：4-A/4-B 未落地时 `13-pick-export-pdf`，已占用 13/14 则 `15-pick-export-pdf`）：图库选 2 张 → 打开导出弹窗 → 切到「选片册 PDF」→ 截图；既有场景 0 差异（导出弹窗不在既有场景中） |
| `tests/**` | `src/main/pickbook/html.test.ts`（≥12）、`src/main/pickbook/pdf.test.ts`（≥8，注入 fake `renderPdf`）、`src/renderer/src/features/pickbook/view.test.ts`（≥4）→ 合计 **≥24 新用例** |

**明确不做（硬边界）**：

- **零新依赖**：`package*.json` 无 diff；不引入 `pdf-lib` / 任何字体文件（仓库零字体新增）；不改 `electron.vite.config.ts`。
- **不改 HTML 选片页**：`pickHtml.ts` 0 diff（仍是默认格式与兜底，行为不变）；不改 `pickReply.ts` / `finals.ts` / `importer.ts` / `repo.ts` / `xmp.ts` / `settings.ts` / `sync.ts` / `embeddings.ts` / projects 域（`src/main/projects/**`、`features/projects/**`）/ `PickDelivery.tsx` / `Sidebar.tsx` / `Toolbar.tsx` / `Gallery.tsx` / `paletteItems.ts`。
- **不改 schema**：`db.ts` 0 diff；`pick_sessions` / `pick_items` 用法不变（不新增列 / 表）。
- **不新增设置项 / 设置键**：格式与语言是每次导出选项，不持久化；不改 `pick:defaults` 结构 / `PickDefaults`。
- **不改上限**：`MAX_PHOTOS = 999` 维持；PDF 不设硬上限，仅 >300 张或 >20 MB 提示「建议分册」。
- 不改 `theme-token` / 不引彩色 / 蓝色；动效仅 L1（`prefers-reduced-motion`）；弹窗结构 / `role="dialog"` 等既有约束不变。
- A′ 字体探针（`@font-face` OFL）为**可选**（不做不扣分；做了把数据写交付说明）。
- 快照文件非空行不增（`pick.ts` 527 / `ipc.ts` 1601 / `preload` 366 / `types.ts` 1307 / `PickExportDialog` 409 / `App.tsx` 2434）；新文件每个 ≤350 非空行；`--snapshot` 不上升。
- 不建 `v*` tag、不 push、不归档。

---

## ③ 目标口径（施工核对表）

### 3.1 输入 / 结果类型（`shared/types.ts`）

```ts
export type PickExportFormat = 'html' | 'pdf'
export type PickbookLocale = 'zh' | 'en'

export interface PickExportInput {
  itemIds: number[]
  title: string
  client: string
  watermark: string
  maxEdge: number
  watermarkStyle: PickWatermarkStyle
  /** 缺省 'html'（现有调用方不传 → 行为不变） */
  format?: PickExportFormat
  /** PDF 内容语言，缺省 'zh'（html 忽略） */
  lang?: PickbookLocale
  /** 可选：跳过保存对话框直接写该路径（测试 / 打包冒烟用；界面不传） */
  savePath?: string
}

export interface PickExportResult {
  /* 既有：sessionId / token / path / bytes / count / failed */
  format?: PickExportFormat
  /** 仅 PDF：总页数 = 1 + ceil(count / 12) */
  pages?: number
}

export interface PickExportProgress {
  done: number
  total: number
  current: string
  /** 仅 PDF 发出；HTML 路径不带（或为 undefined） */
  phase?: 'render' | 'compose' | 'write'
}
```

`normalizePickExportInput`（`ipc.ts`）：`format = raw.format === 'pdf' ? 'pdf' : 'html'`；`lang = raw.lang === 'en' ? 'en' : 'zh'`；`savePath = typeof raw.savePath === 'string' && raw.savePath.trim() ? raw.savePath.trim() : undefined`。

### 3.2 版式（`src/main/pickbook/html.ts` + `copy.ts`）

- **页面**：A4 竖版 210×297mm、边距 12mm（内容区 186×273mm）；`@page { size: A4; margin: 0 }`；`-webkit-print-color-adjust: exact; print-color-adjust: exact`；页面容器 `.page { width: 210mm; height: 297mm; padding: 12mm; overflow: hidden; display: flex; flex-direction: column; break-after: page }`；**最后一页 `.page.last { break-after: auto }`**（不得出现尾页空白）。
- **字体**：`font-family: "Microsoft YaHei", "PingFang SC", "Noto Sans SC", "Segoe UI", sans-serif`（不下载 / 不内嵌字体文件；Chromium 打印自动子集嵌入，spike 实测 A 方案 200 张 ≈ 1.17 MB 字体子集）。**纯灰阶**：主文字 `#111`、次级 `#555`、弱 `#888`、分隔线 `#ddd`、底 `#fff`；不引蓝色 / 品牌色。
- **封面（第 1 页 · 6 要素 + 选片说明）**（静态文案取自 `PICKBOOK_COPY[lang]`）：
  1. 品牌字标 `拾帧 framepick`（左上，小号、字距拉开）；
  2. 主标题 `选片册`（zh）/ `Selection Book`（en）（大号粗体，封面中部偏上）；
  3. 项目行：`项目` / `Project` + `title`；
  4. 客户行：`客户` / `Client` + `client`（**为空时整行省略**）；
  5. 日期行：`日期` / `Date` + `YYYY-MM-DD`（导出当天）；
  6. 张数行：`张数` / `Photos` + `共 N 张` / `N photos`；
  - 选片说明（封面下部）：zh「记下喜欢的编号，回复如「要：3、7、12；要修：5；不要：2」；其余的可以说「不要的：其余」。」/ en 对应英文（key `howto`）。
- **图版页**（第 2 页起；每页 ≤12 张，3 列 × 4 行）：
  - 页眉：左 `{title} · {client}`（client 为空只 `{title}`）/ 右 `选片册 · {date}`（en：`Selection Book · {date}`）；小字弱色；下 1px 分隔线；
  - 网格 `grid-template-columns: repeat(3, 1fr)`；列距 6mm、行距 5mm；每格：图片框 `58mm × 43.5mm`（`img { width: 100%; height: 100%; object-fit: contain; display: block }`，**contain 不裁切**；框 0.5px `#e5e5e5` 边线）+ 图下编号 `#{seq}`（`String(seq).padStart(3, '0')` → `#001`；粗体、左对齐、`#111`）；**编号取 `shot.seq`**（选片单序号，1 起），不是页内序号；
  - 页脚（`margin-top: auto` 贴底）：左 `拾帧 · framepick` / 右 `第 X / Y 页`（en：`Page X of Y`）；小字弱色；
  - 图片按 `shots` 顺序切 12 张/页；末页不足 12 张照常排（不补位、不拉伸）；**水印不再用矢量叠加**（水印已由 `renderForClient` 烘进 JPEG 像素，模板只排版）。
- **页数**：`pickbookPageCount(count) = 1 + Math.ceil(count / 12)`（1 → 2 页；30 → 4；200 → 18；999 → 85）。
- **自包含**：无 `<link>` / `<script>` / `http(s)://` 外链；图片 `data:image/jpeg;base64,…`；`<title>{title} · 选片册</title>`（en 用对应标题）；所有文本经 `escapeHtml`（`& < > " '`）；`<html lang="zh-CN" | "en">` 跟随 `lang`。
- **用户数据**：`title` / `client` 原样输出（只转义，不翻译）；所有静态文案由 `PICKBOOK_COPY[lang]` 提供（`zh` 与 `en` 两套完整；`PICKBOOK_COPY` 结构建议：`{ brand, brandShort, title, labels: { project, client, date, photos }, howto, plateRight, footerBrand, pageNo(page, total), photoCount(n), docTitle(title) }`）。

### 3.3 打印（`src/main/pickbook/print.ts`）

- `printHtmlToPdf(html: string): Promise<Buffer>`：
  1. 临时 HTML 文件写入 `os.tmpdir()`（文件名含随机串 / token：`framepick-pickbook-<stamp>-<rand>.html`，UTF-8）；
  2. `new BrowserWindow({ show: false, width: 794, height: 1123, webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true, webSecurity: true } })`；`webContents.setWindowOpenHandler(() => ({ action: 'deny' }))`；`webContents.on('will-navigate', (e) => e.preventDefault())`；`await win.loadFile(tempHtmlPath)`；
  3. `const pdf = await win.webContents.printToPDF({ printBackground: true, preferCSSPageSize: true })`（spike 实测参数）→ 返回 `Buffer`；
  4. `finally`：窗口未销毁则 `win.destroy()`；删除临时 HTML（失败忽略）。
- 非取消失败包装为 `Error('生成 PDF 失败：' + message)`；取消造成的拒绝由 `pdf.ts` 归一为 `EXPORT_CANCELLED`（§3.4）。
- 仅主进程调用（`app.isReady()` 之后）。

### 3.4 编排、进度、取消与原子写（`src/main/pickbook/pdf.ts`）

- **单飞锁**：同一时刻只允许一个 PDF 导出运行中；已有在跑时新调用抛 `Error('已有选片册正在生成，请稍候')`；结束后（成功 / 失败 / 取消）释放。
- **`writePickbookPdf(outPath, meta: { token, title, client, date, lang, shots }, opts?: { onProgress?, isCancelled?, renderPdf? })`**：
  1. 登记 active（锁 + 取消句柄；把 `print.ts` 的隐藏窗口销毁函数挂在 active 上，供 compose 阶段取消用）；`opts.renderPdf` 缺省 `printHtmlToPdf`（测试注入）；
  2. `onProgress({ phase: 'compose', done: 0, total: 1, current: '' })` → `buildPickbookHtml(meta)` → `await renderPdf(html)` → 若被取消（`isCancelled?.()` 或 active 已标记）抛取消错误 → `onProgress({ phase: 'compose', done: 1, total: 1, current: '' })`；
  3. `onProgress({ phase: 'write', done: 0, total: 1, current: '' })` → `mkdirSync(dirname(outPath), { recursive: true })` → 写 `${outPath}.tmp`（`writeFile`）→ `rename` 到 `outPath` → `onProgress({ phase: 'write', done: 1, total: 1, current: '' })`；
  4. `finally`：释放 active；失败 / 取消时清 `${outPath}.tmp`（若存在）。
- **取消**：`cancelActivePickbook(): boolean` —— 有活动 PDF 导出：置 cancelled，若已进入打印阶段则销毁隐藏窗口（使 `printToPDF` 的 Promise 结束），返回 `true`；无活动返回 `false`。
  - **render 阶段**（在 `pick.ts` 的 `renderShots` 循环里）：每张前检查 `isCancelled()` → 抛取消错误；已渲染中间结果丢弃；
  - **compose 阶段**：销毁隐藏窗口 → `printToPDF` reject（或 race）→ 归一为取消；
  - **取消错误**：`Error('EXPORT_CANCELLED')`（message 恰为 `EXPORT_CANCELLED`；经 IPC 透传到渲染层后被包裹为 `Error invoking remote method … EXPORT_CANCELLED`，渲染层按 `includes('EXPORT_CANCELLED')` 判定）。
  - **取消后状态**：无输出文件、无 `.tmp`、临时 HTML 已删；新会话路径（`pick:export`）→ 不残留会话行（`pick_sessions` / `pick_items` 无新增）；草稿路径（`pick:exportSession`）→ 草稿原样（`sent_at` 仍空、`pick_items` / `file_path` 不变）；锁已释放、可立即重跑。
- **进度事件**（`pick:export-progress` 通道）：**PDF 序列** = render `{ phase:'render', done: 0..N, total: N, current: name }`（`renderShots` 既有节奏）→ compose `0/1` → `1/1` → write `0/1` → `1/1`；**HTML 路径不变**（不带 `phase` 或忽略；取消不作用于 HTML，`pick:exportCancel` 返回 `false`）。

### 3.5 导出入口（`ipc.ts` + `pick.ts` + `pickbook/ipc.ts`）

- **`pickbookSaveSpec({ format, title, client, token, startDir })`** → `{ title, defaultPath, filters }`：
  - `html`：`{ title: '保存浏览页', defaultPath: join(startDir, `${safe(title || '选片')}-${token}.html`), filters: [{ name: '网页', extensions: ['html'] }] }`（与现状完全一致）；
  - `pdf`：`{ title: '保存选片册', defaultPath: join(startDir, `选片册-${client ? `${safe(client)}-` : ''}${token}.pdf`), filters: [{ name: 'PDF 文档', extensions: ['pdf'] }] }`；
  - `safe` = 文件名安全化（清 `<>:"/\|?*` 与控制字符、去尾点空格，空则回退 `'选片'`；`pickbook/ipc.ts` 自带实现，不改 `ipc.ts` 的 `safeFileName`）。
- **`pick:export`**（新建选片单）：`normalizePickExportInput` → 若 `request.savePath` 存在直接用；否则 `dialog.showSaveDialog(pickbookSaveSpec({ format, title: request.title || '选片', client: request.client, token, startDir }))`（`token = newPickToken()`，沿用现有取 token 方式）→ 调 `exportPickSession(request, filePath, onProgress)` → `savePickDefaults(...)` 同现状。
- **`pick:exportSession`**（草稿单）：同法——`savePath` 存在直接用；否则 `pickbookSaveSpec`（html 默认名保持现状 `${safe(title || session.title || '选片')}-${session.token}.html`；pdf 默认名 `选片册-${client ? `${safe(client)}-` : ''}${session.token}.pdf`，其中 `client` 取 `request.client`，为空则回退 `session.client`）。
- **`exportPickSession` / `exportPickSessionById`（`pick.ts`）**：
  - 渲染阶段复用 `renderShots(ids, input, onProgress, { isCancelled })`（仅 pdf 传 `isCancelled`）；
  - `pdf`：写产物改为 `await writePickbookPdf(outPath, { token, title, client, date: today(), lang, shots }, { onProgress, isCancelled })`；
  - 会话生命周期与 HTML 完全一致：新建路径先 `createSession(token, input, label, shots, outPath)`，写失败 / 取消 `deleteSession(sessionId)` 再抛出；成功后 `UPDATE pick_sessions SET sent_at = now`；草稿路径先写文件（失败 / 取消 → 草稿不动），成功后同事务写回 `pick_items`（seq 1..N）、`title` / `client` / `photo_count` / `watermark` / `file_path` / `sent_at`；
  - 返回 `{ sessionId, token, path, bytes: statSync(outPath).size, count, failed, format, pages? }`（pdf 带 `format: 'pdf'` 与 `pages: pickbookPageCount(count)`；html 保持原样）。
- **`pick:exportCancel`**：`ipcMain.handle('pick:exportCancel', () => cancelActivePickbook())`；preload `pickExportCancel`。
- 行数：`ipc.ts` 1601 / `pick.ts` 527 / `preload` 366 / `types.ts` 1307 非空行不增。

### 3.6 渲染层（导出弹窗 + `features/pickbook/`）

- **格式**：导出弹窗新增两选一「浏览页 HTML（默认）/ 选片册 PDF」（分段按钮；`aria-pressed` 或 radio 语义）；切换后主按钮文案：「生成浏览页」/「生成选片册 PDF」；标题随之（copy 键）。
- **语言**（仅 PDF 显示）：「中文 / English」（默认中文）+ 小字说明（选片册的封面 / 页眉页脚 / 说明使用所选语言）。
- **PDF 说明**（仅 PDF 显示，小字）：「A4 竖版 · 每页 12 张 · 编号 #001 起，与选片单编号一致」。
- **分册提示**（PDF 且 `itemIds.length > 300`）：提示「照片较多（N 张），建议分册导出（每册 ≤300 张），微信里打开更快」——只提示，不禁用提交。
- **导出中**：阶段文案（`progressText(progress)`：render →「正在处理照片 done / total」；compose →「正在生成 PDF…」；write →「正在写入文件…」）+ 进度条（沿用现有 `Progress` 组件或既有进度 UI）；**PDF 时显示「取消」按钮** → `window.api.pickExportCancel()`；点后显示「正在取消…」直至 promise settle。
- **取消的拒绝**：`isExportCancelled(err)`（`String(err?.message ?? '').includes('EXPORT_CANCELLED')`）→ 不显示红色错误，回到可导出状态并提示「已取消」。
- **结果**：html 维持现有结果区与文案；pdf 显示「已生成 N 张的选片册 · X MB · P 页」+ 路径 + 分册提示（`shouldSuggestSplit(count, bytes)`：`count > 300 || bytes > 20 * 1024 * 1024` →「文件较大 / 照片较多，建议分册导出」）+ 失败列表（同现状）。
- **成功 notice**（`App.tsx` / `DeliverMode.tsx`）：改用 `pickExportNotice(result)`：html → 现有文案不变（「已生成浏览页 · N 张 · X MB（…）」「已生成浏览页 · N 张 · X MB（…）」保持原样）；pdf →「已生成选片册 · N 张 · X MB · P 页（…失败已跳过）」。
- **i18n 预留**：新增渲染层文案全部 `features/pickbook/copy.ts`（`PICKBOOK_UI_COPY`），新 `.tsx` 无裸中文字面量（注释可中文；测试可引用 copy）；主进程 PDF 文案在 `pickbook/copy.ts`（zh/en）。
- 弹窗既有约束保持：`role="dialog"` + `aria-modal` + `useModalFocus` + Esc（导出中不可关，现逻辑保留）；纯灰阶；L1 动效；`prefers-reduced-motion`。

### 3.7 打包后验证（必做，记入交付说明）

- **dev 真机冒烟**：临时脚本 `scripts/_pickbook-smoke.mjs`（`scripts/_*` 被忽略，不入库）：CDP 连 dev Electron（`electron.exe .` + `IMAGENEST_USER_DATA=<temp>` + `--remote-debugging-port` + 清除 `ELECTRON_RUN_AS_NODE`，沿用 `check-screenshots.mjs` 的 CDP 手法）→ `window.api.createLibrary(<tempLib>)` → 用 sharp 生成 3 张 fixture → `window.api.importPaths([fixtureDir])` → `window.api.listItems({}, 0, 10)` 取 id → `window.api.pickExport({ itemIds, title, client, watermark, maxEdge: 1200, watermarkStyle, format: 'pdf', lang: 'zh', savePath: <temp.pdf> })` → 断言：`result.format === 'pdf'`、`result.pages === 2`（3 张 → 1 + ceil(3/12)）、文件存在且以 `%PDF-` 开头、`bytes` 合理（> 10 KB）、`listPickSessions()` 新增 1 条且 `photoCount === 3`、`listPickSessionItems(newId)` 的 seq 为 1..3。（可选再来一份 `lang: 'en'`。）
- **打包后冒烟**：`npm run dist` 产出 `release/win-unpacked/拾帧.exe`；同一脚本 `--exe "release/win-unpacked/拾帧.exe"` 重跑 → 断言同上（**asar / 生产模式下隐藏窗口 + `printToPDF` 可用**）；`npm run verify:dist` 通过。若打包版 CDP 调试端口不可用，可用等效方式（例如临时环境变量自检入口）并在交付说明写明方式与证据；自检入口若残留需说明其开关与影响（默认关闭）。
- 样例 PDF 落 `.cache/pickbook-smoke/*.pdf`（不入库）；**macOS 未实机验证**（交付说明注明）。

### 3.8 截图

- 新增场景 `pick-export-pdf`：图库选 2 张 → 打开导出弹窗（选中操作条「生成浏览页」入口）→ 切到「选片册 PDF」→ 截图（格式切换选中 PDF、语言选择、PDF 说明、主按钮「生成选片册 PDF」）。序号按届时 `SCENES` 顺延（未落地 4-A/4-B 时 `13-pick-export-pdf`；13/14 已被占用则 `15-pick-export-pdf`）。
- 既有场景 0 差异（导出弹窗不在既有 12/14 场景中）；`manifest.json` 更新。

---

## ④ Acceptance Criteria（验收标准 · 14 条）

1. **零新依赖 / 边界**：`package*.json` 无 diff；仓库无字体 / 无 pdf 库；`db.ts` 0 diff；`pickHtml.ts` / `pickReply.ts` / `finals.ts` / `importer.ts` / `repo.ts` / `xmp.ts` / `settings.ts` / `sync.ts` / `PickDelivery.tsx` / `projects` 域 0 diff。
2. **版式（`html.ts`）**：`PICKBOOK_PER_PAGE = 12`；`pickbookPageCount`：1→2 / 30→4 / 200→18 / 999→85；`@page size: A4; margin: 0`、页面 210×297mm + 12mm 内边距、末页无多余分页；封面 6 要素（品牌 / 标题 / 项目 / 客户（空则省略）/ 日期 / 张数）+ 选片说明；图版 3×4、图下 `#001` 起 3 位零填充取 `shot.seq`、跨页连续；页眉左右 / 页脚（品牌 + 第 X / Y 页）；zh / en 两套文案（标题、标签、说明、页眉页脚、页码）；自包含（无外链、`data:image/jpeg;base64`）；`escapeHtml` 覆盖 `< > & " '` —— 单测 ≥12。
3. **打印（`print.ts`）**：隐藏窗口最小权限（`nodeIntegration:false` / `contextIsolation:true` / `sandbox:true` / `webSecurity:true`）、禁导航（`will-navigate`）与新窗口（`setWindowOpenHandler` deny）、`show:false`、`printToPDF({ printBackground:true, preferCSSPageSize:true })`、`finally` 销毁窗口 + 删临时 HTML；dev 真机冒烟产出可打开的 PDF。
4. **编排 / 进度 / 取消 / 原子写（`pdf.ts`）**：单飞锁（在跑再调抛错）；进度序列 render → compose 0/1→1/1 → write 0/1→1/1；取消在 render 与 compose 阶段均生效（`EXPORT_CANCELLED`）；取消 / 失败后无输出、无 `.tmp`、临时 HTML 已删、锁释放；临时文件 + rename；注入 `renderPdf` 单测 ≥8（成功写盘 / 无 `.tmp` 残留 / 进度顺序 / render 取消 / compose 取消 / 失败清理 / 单飞锁 / 取消标志复位）。
5. **导出入口**：`pick:export` 与 `pick:exportSession` 均支持 `format` / `lang` / `savePath`；**html 行为与现状完全一致**（保存对话框标题 / 默认名 / filter / 结果结构 / 会话行为）；pdf 保存对话框标题「保存选片册」、filter PDF、默认名 `选片册-<客户>-<token>.pdf`（客户为空 `选片册-<token>.pdf`）；`savePath` 存在时跳过对话框；PDF 与 HTML 共用会话 / `pick_items.seq` / `sent_at` / `file_path`；返回 `format: 'pdf'` 与 `pages`。
6. **取消通道**：preload `pickExportCancel` → `pick:exportCancel` → `cancelActivePickbook()` boolean；无活动返回 `false`；取消运行中的 PDF 导出返回 `true` 并使其以 `EXPORT_CANCELLED` 拒绝。
7. **渲染层**：导出弹窗可选格式（默认 html）/ PDF 语言（默认 zh）/ PDF 说明 / >300 张分册提示 / 阶段进度文案 / PDF 导出中「取消」/ 取消不显示红色错误 / PDF 结果（页数 + 分册提示）；成功 notice 按 format 区分（html 原文案不变）；新增文案全部 `features/pickbook/copy.ts`，新 `.tsx` 无裸中文字面量（grep 验证）。
8. **行数 / 快照**：`pick.ts` 527 / `ipc.ts` 1601 / `preload` 366 / `types.ts` 1307 / `PickExportDialog` 409 / `App.tsx` 2434 非空行不增（列前后）；新文件 ≤350 非空；`--snapshot` 不上升；`check:architecture` 全绿。
9. **测试**：新增 ≥24 用例（`html.test.ts` ≥12 / `pdf.test.ts` ≥8 / `view.test.ts` ≥4）；`npm test` 全过、总数只增、不删不跳过；`typecheck` / `check:contrast` / `check:ui-guards` / `check:icon` / `build` 全绿。
10. **dev 真机冒烟**：CDP 脚本经 `window.api.pickExport({ format:'pdf', savePath })` 成功生成 PDF；断言 `format` / `pages` / 文件 / `%PDF-` / 会话新增 / `photoCount` / seq 1..3；命令与结果写交付说明。
11. **打包后冒烟**：`npm run dist` 后打包版 exe 同一冒烟通过（asar 下隐藏窗口 + `printToPDF` 可用）；`npm run verify:dist` 通过；交付说明写结果与方法（mac 未实机注明）。
12. **截图**：新增 `pick-export-pdf` 场景（序号顺延）；基线更新后复跑全场景 0 差异；其余场景 0 差异。
13. **回传兼容**：PDF 导出的会话 `pick_items.seq` 与渲染编号一致（`#001` ↔ seq 1）；既有 `pick:preview` / `pick:apply` 对该会话可用（冒烟或测试至少确认 seq 对应；回传解析扩展属后续 change）。
14. **走查与交付**：真机走查（图库选片 → 导出 PDF → 打开 PDF 检查封面 / 编号 / 页脚 / 水印 / 页码 → 取消流程（render 或 compose 阶段）→ 草稿单导出 PDF → HTML 导出仍正常 → 英文语言一份）；交付说明：commit hash、文件清单、行数前后、通道列表、测试数、冒烟命令与结果（dev + 打包）、截图归因、走查记录；一个 commit（「批次 4-C」）；不建 `v*` tag、不 push、不归档。

---

## ⑤ 与宪章的对应

- I 边界透明：PDF 全本地生成、不联网、HTML 自包含无外链；编号与回传同一序列；能力边界写入文案（「建议分册」只是建议）。
- II 用户数据：不删 / 不改 / 不移动照片；会话写入沿用既有逻辑；取消 / 失败不留半成品、草稿不变。
- III 迁移：无 schema 变更（`db.ts` 0 diff）。
- IV 验证：单测（html / pdf 注入）/ dev 真机冒烟 / 打包后冒烟 / 截图新场景 / 全套守卫 / 走查。
- V 本地优先：零新依赖、零字体分发（系统字体子集嵌入）、零联网。
