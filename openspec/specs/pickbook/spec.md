# 规格 · pickbook（PDF 选片册）

> 当前事实规格（2026-12-31 批次 4-C · `add-pdf-pickbook` 归档时建立；选型来自 `changes/spike-pdf-pickbook/archive/`）。
> 核心不变式：**路线 = 隐藏 `BrowserWindow` + 自包含 HTML + `webContents.printToPDF`；零新依赖、零字体分发；HTML 选片页保持默认与兜底；PDF 与 HTML 共用同一会话 / `pick_items.seq` 编号。**

---

## ① 当前事实

### 生成链路（`src/main/pickbook/`，每文件 ≤350 非空行）

- `copy.ts`（50 非空）：`PickbookLocale = 'zh' | 'en'`；`PICKBOOK_COPY[locale]`（品牌字标「拾帧 framepick」、标题「选片册 / Selection Book」、封面标签（项目 / 客户 / 日期 / 张数）、选片说明、页眉右、页脚品牌、页码 `第 X / Y 页` / `Page X of Y`、张数文案、`docTitle`）；`normalizePickbookLocale`（非 `'en'` 一律 `'zh'`）。
- `html.ts`（130 非空，纯函数）：`PICKBOOK_PER_PAGE = 12`；`pickbookPageCount(count) = 1 + Math.ceil(count / 12)`（1→2 / 30→4 / 200→18 / 999→85）；`escapeHtml`（`& < > " '`）；`buildPickbookHtml({ title, client, date, lang?, shots })` → 自包含 HTML：
  - `@page { size: A4; margin: 0 }`；`.page` 210×297mm + 12mm 内边距、`overflow:hidden`、`break-after: page`；**末页 `.page.last` 无分页**；`print-color-adjust: exact`；
  - **封面**：品牌字标；主标题「选片册」/ `Selection Book`；项目（`title`）；客户（`client`，**空则整行省略**）；日期（`YYYY-MM-DD`）；张数（`共 N 张` / `N photos`）；下部选片说明（按编号回传示例，zh / en 各一份）；
  - **图版页**（第 2 页起）：3 列 × 4 行（列距 6mm、行距 5mm）；图框 58×43.5mm + `object-fit: contain`（不裁切）+ 0.5px 边线；图下编号 `#001` 起三位零填充、**取 `shot.seq`**、左对齐粗体；页眉左 `{title} · {client}`（无客户只 `{title}`）、右 `选片册 · {date}`；页脚左 `拾帧 · framepick`、右 `第 X / Y 页`；末页不足 12 张照常排不补位；
  - **字体**：`font-family: "Microsoft YaHei", "PingFang SC", "Noto Sans SC", "Segoe UI", sans-serif`——不下载 / 不内嵌字体文件（Chromium 打印自动子集嵌入）；纯灰阶（`#111` / `#555` / `#888` / `#ddd` / `#fff`）；
  - 自包含：无 `<link>` / `<script>` / 外链；图片 `data:image/jpeg;base64,…`；`<html lang="zh-CN" | "en">`；**不叠矢量水印**（水印已由 `renderForClient` 烘进 JPEG 像素）。
- `print.ts`（67 非空）：`printHtmlToPdf(html)` —— 临时 HTML 写 `os.tmpdir()`（唯一名）→ 隐藏 `BrowserWindow`（`show:false`、`nodeIntegration:false`、`contextIsolation:true`、`sandbox:true`、`webSecurity:true`；`setWindowOpenHandler` deny；`will-navigate` 阻止）→ `loadFile` → 等 `document.fonts.ready` + 图片解码 + 双 rAF（防末页缺图）→ `printToPDF({ printBackground:true, preferCSSPageSize:true })` → `finally` 销毁窗口 + 删临时 HTML；非取消失败包装为 `Error('生成 PDF 失败：…')`；`cancelActivePrint()` 销毁正在打印的隐藏窗口。
- `pdf.ts`（100 非空）：单飞锁 `beginPickbookExport()`（在跑再调抛「已有选片册正在生成，请稍候」）/ `releasePickbookExport(handle)` / `isPickbookExporting()`；`cancelActivePickbook(): boolean`（无活动 `false`；有活动置 cancelled + `cancelActivePrint()`）；`EXPORT_CANCELLED = 'EXPORT_CANCELLED'`；`writePickbookPdf(outPath, { token, title, client, date, lang, shots }, { onProgress?, isCancelled?, renderPdf?, handle? })` —— compose `0/1` → `buildPickbookHtml` → `renderPdf(html)`（缺省 `printHtmlToPdf`，测试可注入）→ compose `1/1` → write `0/1` → `${outPath}.tmp` + `rename` → write `1/1`；取消 / 失败抛 `Error('EXPORT_CANCELLED')` 或「写入选片册失败：…」；`finally` 释放锁并清 `.tmp`。
- `ipc.ts`（46 非空）：`pickbookSaveSpec({ format, title, client, token, startDir })` —— `html`：`保存浏览页` / `<标题>-<token>.html` / `网页` filter（与既有行为一致）；`pdf`：`保存选片册` / `选片册-<客户>-<token>.pdf`（客户为空 `选片册-<token>.pdf`）/ `PDF 文档` filter；`safePickbookName`（清 `<>:"/\|?*` 与控制字符、压空格、去尾点空格、空回退「选片」、截 60）；再导出 `cancelActivePickbook`。

### 导出入口（`pick.ts` / `ipc.ts` / `preload` / `types.ts`）

- `PickExportInput`：`format?: 'html' | 'pdf'`（缺省 `html`）、`lang?: 'zh' | 'en'`（缺省 `zh`，html 忽略）、`savePath?: string`（存在时跳过保存对话框直接写盘；测试 / 打包冒烟用，界面不传）；`normalizePickExportInput` 收口：`format = pdf | html`、`lang = en | zh`、`savePath = trim 非空 ? : undefined`。
- `PickExportResult` + `format?` / `pages?`（仅 PDF：`pickbookPageCount(count)`）；`PickExportProgress` + `phase?: 'render' | 'compose' | 'write'`（仅 PDF 发出；HTML 路径不带）。
- `pick.ts`（**527** 非空）：`renderShots(ids, input, onProgress, opts?: { isCancelled? })`——pdf 路径进度带 `phase:'render'`；每张前检查取消抛 `EXPORT_CANCELLED`；`exportPickSession`（新建）与 `exportPickSessionById`（草稿）按 `format === 'pdf'` 分流：
  - 渲染阶段先 `beginPickbookExport()` 持锁（取消可在 render 阶段生效），失败 / 取消释放锁；
  - 新建：`createSession`（token / `pick_sessions` / `pick_items.seq`）→ `writePickbookPdf` 失败 / 取消 `deleteSession` → 成功 `sent_at = now`；结果带 `format:'pdf'` + `pages`；
  - 草稿：先写产物（失败 / 取消草稿原样：`sent_at` 空、`pick_items` / `file_path` 不动）→ 成功后同事务写回 `pick_items`（seq 1..N）/ `title` / `client` / `photo_count` / `watermark` / `file_path` / `sent_at`；
  - HTML 路径与改造前完全一致（`buildPickHtml` + `writePickHtml`，结果不带 `format`/`pages`）。
- `ipc.ts`（**1599** 非空）：`pick:export` 与 `pick:exportSession` 用 `pickbookSaveSpec` 计算保存对话框参数；`savePath` 存在时跳过对话框；新增 `ipcMain.handle('pick:exportCancel', () => cancelActivePickbook())`；`preload`（**366**）`pickExportCancel`；`types.ts`（**1307**）`PickExportFormat` / `PickbookLocale` 及上述字段。
- 进度事件：`pick:export-progress` —— PDF 序列 `render 0..N` → `compose 0/1` → `1/1` → `write 0/1` → `1/1`；HTML 不变。

### 渲染层（`src/renderer/src/features/pickbook/`）

- `copy.ts`（40）：`PICKBOOK_UI_COPY`（格式名 / 语言名 / 说明 / 提示 / 阶段文案 / 取消 / 已取消 / 结果 / notice / 失败文案）。
- `view.ts`（46，纯函数）：`isExportCancelled(err)`（message 含 `EXPORT_CANCELLED`）、`progressText`（render「正在处理照片 done / total」/ compose「正在生成 PDF…」/ write「正在写入文件…」/ HTML 原「正在压缩并加水印」）、`exportPercent`（render 0–70 / compose 70–90 / write 90–100，HTML 原算法）、`resultSummary`、`pickExportNotice`（HTML 原文案；PDF「已生成选片册 · N 张 · X MB · P 页」+ 失败后缀）、`shouldSuggestSplit`（`count > 300 || bytes > 20 MB`）。
- `ExportFormatPicker.tsx`（94）：导出格式两选一（浏览页 HTML「默认」/ 选片册 PDF）`aria-pressed`；PDF 语言「中文（默认）/ English」+ 提示；PDF 说明「A4 竖版 · 每页 12 张 · 编号 #001 起，与选片单编号一致」；>300 张分册提示（不禁用提交）。
- `ExportRunPanel.tsx`（57）：阶段文案 + 进度条 + **PDF 导出中「取消」**（→ `window.api.pickExportCancel()`，点击后「正在取消…」）。
- `ExportResultPanel.tsx`（53）：PDF「已生成 N 张的选片册 · X MB · P 页」+ 路径 + 分册提示（`shouldSuggestSplit`）+ 失败列表；HTML 结果同现状。
- `PickExportDialog.tsx`（**394** 非空）：格式（默认 html）/ 语言（默认 zh）状态，`payload` 传 `format` / `lang`；取消按 `isExportCancelled` 不报红、提示「已取消」回到可导出；弹层既有约束不变（`role="dialog"` + `aria-modal` + `useModalFocus` + Esc，导出中不可关）。
- `App.tsx`（**2431**）与 `DeliverMode.tsx`：导出成功 notice 改 `pickExportNotice(result)`。

### 选型与实测（spike · 2026-12-31，详见 `changes/spike-pdf-pickbook/archive/README.md`）

- 路线对比：方案 A（`printToPDF`）**4.28** vs 方案 B（`pdf-lib` + OFL 字体）4.20 → 选 A（零依赖、HTML/CSS 迭代快、与 `pickHtml.ts` 同栈）；B 留备选（官方 `@pdf-lib/fontkit@1.1.1` 对 CFF OTF 子集后 Chromium 中文缺字，需 `fontkit@3.1.1` 适配器，未采用）。
- 版式样例：A4 3×4 12 张/页；A 200 张 8.95 MB / 2.42 s / 18 页；30 张 1.40 MB / 0.29 s；999 张外推 44.7 MB / 85 页 / 12.2 s（**外推，未实测**）。字体子集：微软雅黑 Regular+Bold ≈ 1.17 MB（FontFile2 内嵌）。
- 微信真机：主人 2026-12-31 反馈「选片册暂时没问题」→ 通过（逐项记录从简）。
- **正式实现实测**（4-C）：3 张样例 zh 80.1 KB（2 页，含微软雅黑子集）、en 45.0 KB（2 页）；页尺寸 594.96×841.92 pt；dev 与打包版（`release/win-unpacked/拾帧.exe`）冒烟产物一致（81996 B）；冒烟脚本 `scripts/_pickbook-smoke.mjs`（ignored，不入库）、产物 `.cache/pickbook-smoke/`。

### 硬约束

1. 路线 SHALL 为 `printToPDF`（隐藏窗口 + 自包含 HTML）；不引入 `pdf-lib` 等新依赖（`package*.json` 无 diff）；仓库零字体文件。
2. HTML 选片页保持默认格式与兜底（`format` 缺省 `html`，保存对话框 / 文件名 / 结果 / 会话行为不变）；`pickHtml.ts` / `pickReply.ts` / `finals.ts` 不改。
3. PDF 与 HTML 共用同一会话生命周期与编号（`pick_items.seq`，`#001` 三位零填充）；不新建编号体系；`MAX_PHOTOS = 999` 维持；不设硬上限，>300 张 / >20 MB 仅提示「建议分册」。
4. 取消 / 失败不留半成品：无输出、无 `.tmp`、临时 HTML 已删、锁释放；新会话不残留行；草稿原样。取消错误 message 恰为 `EXPORT_CANCELLED`。
5. 隐藏窗口最小权限（`nodeIntegration:false` / `contextIsolation:true` / `sandbox:true` / `webSecurity:true`）、禁导航 / 新窗口、`show:false`、用完 `destroy()`；临时文件在 `os.tmpdir()` 并清理。
6. 水印沿 `renderForClient` 烘进 JPEG 像素；模板不叠矢量水印；纯灰阶；`theme-token` 不动。
7. 快照文件非空行不增（`pick.ts` 527 / `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `PickExportDialog` 394 / `App.tsx` 2431）；新文件 ≤350；`--snapshot` 不上升。
8. 文案 key 化：主进程 `pickbook/copy.ts`（zh/en），渲染层 `features/pickbook/copy.ts`（新 tsx 无裸中文字面量）；格式 / 语言为每次导出选项，不持久化、不新增设置项。
9. 打包后（asar / 生产）隐藏窗口 + `printToPDF` SHALL 经冒烟验证（`npm run dist` → 打包版 exe 冒烟 + `verify:dist`）；macOS 未实机需注明。
10. 改动 `pickbook/print.ts` / `pdf.ts` 或隐藏窗口策略后 SHALL 重跑 dev + 打包版冒烟（脚本模板 `scripts/_pickbook-smoke.mjs`，ignored）。

---

## ② 判定 / 验收

- [x] 版式（`html.ts`）：页数公式、编号 `shot.seq`、12 张/页切片、末页无分页、封面 6 要素（client 空省略）、zh/en、自包含无外链、`escapeHtml` —— `html.test.ts` 16 用例（2026-12-31 批次 4-C）。
- [x] 打印（`print.ts`）：最小权限隐藏窗口、禁导航 / 新窗口、`printToPDF` 参数、`finally` 销毁 + 删临时文件；dev 冒烟 PDF `%PDF-`（2026-12-31）。
- [x] 编排 / 进度 / 取消 / 原子写（`pdf.ts`）：单飞锁、compose → write 进度、`EXPORT_CANCELLED`、`.tmp`+rename、`finally` 清理 —— `pdf.test.ts` 10 用例；真机走查取消（render / compose）+ 重跑 + 草稿取消草稿原样（`.cache/pickbook-smoke/walkthrough-result.json`）（2026-12-31）。
- [x] 导出入口：`format` / `lang` / `savePath`；HTML 行为不变；PDF 保存对话框 `保存选片册` / `选片册-<客户>-<token>.pdf` / `PDF 文档`；会话 / seq / sent_at / file_path 共用；`format` + `pages` —— `ipc.test.ts` 5 用例 + 冒烟（2026-12-31）。
- [x] 取消通道：`pickExportCancel` → `pick:exportCancel` → `cancelActivePickbook()` boolean（无活动 false；活动 true 并拒绝）（2026-12-31 冒烟 + 走查）。
- [x] 渲染层：格式 / 语言 / 说明 / 分册提示 / 阶段进度 / 取消 / 结果（页数）/ notice —— `view.test.ts` 7 用例；基线 `13-pick-export-pdf.png` 人工复核（2026-12-31）。
- [x] 行数与守卫：`check:architecture` 全绿（快照下调 ipc 1599 / App 2431 / PickExportDialog 394）；`typecheck` / `test` **72 文件 / 444 用例** / `check:contrast` / `check:ui-guards` / `check:icon` / `build` 全过（2026-12-31）。
- [x] dev 冒烟 + 打包后冒烟：`result-dev.json` / `result-packaged.json` 全 ok（`pages:2`、`%PDF-`、会话 `photoCount:3`、seq 1..3、取消无活动 false、en 版 2 页）；`verify:dist` ✓；macOS 未实机（2026-12-31）。
- [x] 截图：新增 `13-pick-export-pdf`（13 场景），其余 12 场景 0 差异；复跑 13 场景通过（2026-12-31）。
- [ ] **未做 / 留白**：999 张实测（外推 44.7 MB / 85 页 / 12.2 s）；A′（`@font-face` OFL 字体）探针；macOS 打包冒烟；回传解析扩展与交付打包（后续 change）。
