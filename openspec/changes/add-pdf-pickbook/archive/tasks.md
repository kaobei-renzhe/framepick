# 施工单 · add-pdf-pickbook（批次 4-C：正式 PDF 选片册——printToPDF + 完整版式 + `pick:export` format + 进度/取消 + 打包验证）

> ⚠️ **待施工（Trae）**。开工前读 `AGENTS.md`、`openspec/project.md`、`openspec/specs/pickbook/spec.md`、本 change `proposal.md`（§② 硬边界、§③ 口径）与 3 份 specs delta（`pickbook` / `workspace-ux` / `platform-packaging`）。
> 基线：HEAD = 4-A / 4-B 归档后（若二者尚未落地，则 @ `97eff63`）；开工前确认工作区干净。
> 原则：**零新依赖**、**HTML 选片页行为不变（默认格式）**、**PDF 与 HTML 共用同一会话 / seq 编号**；进度分段 + 取消 + 临时文件 + rename；快照文件非空行不增（`pick.ts` 527 / `ipc.ts` 1601 / `preload` 366 / `types.ts` 1307 / `PickExportDialog` 409 / `App.tsx` 2434）；新文件每个 ≤350 非空。
> 不做：PDF 回传解析扩展、交付打包、项目（4-A/4-B 范围）、A′ 字体探针（可选）、新依赖、schema 改动。

---

## ⓪ 开工确认

- [ ] **T1 · 基线登记 + 现状核对**：确认 HEAD / 工作区干净；记录快照非空行：`pick.ts` 527、`ipc.ts` 1601、`preload/index.ts` 366、`types.ts` 1307、`PickExportDialog.tsx` 409、`App.tsx` 2434；通读 `src/main/pick.ts` 的 `renderForClient` / `renderShots` / `writePickHtml` / `exportPickSession` / `exportPickSessionById`；`ipc.ts` 的 `normalizePickExportInput` / `pick:export` / `pick:exportSession`；`preload` 的 `pickExport` / `pickExportSession` / `onPickProgress`；`PickExportDialog.tsx` 的状态与结果区；`App.tsx:2525-2545` 与 `DeliverMode.tsx` 的 `onExported` notice 文案；`scripts/check-screenshots.mjs` 的 CDP 启动与选场景手法。不改代码；记录写入交付说明。

## ① 主进程：pickbook 模块（新文件）

- [ ] **T2 · `src/main/pickbook/copy.ts` + `html.ts` + `html.test.ts`**：按 proposal §3.2 实现——`PICKBOOK_PER_PAGE = 12`、`pickbookPageCount`、`escapeHtml`、`PICKBOOK_COPY`（zh / en 全量文案：品牌、标题、封面标签、选片说明、页眉右、页脚品牌、页码 `第 X / Y 页` / `Page X of Y`、张数）、`buildPickbookHtml({ title, client, date, lang, shots })`；`html.test.ts` ≥12 用例（页数公式 1/30/200/999、编号 `#001` 取 `shot.seq`、12 张/页切片与末页不足、转义、zh/en 文案、自包含无外链、`@page A4`、末页无分页、封面 6 要素）。完成条件：`npx vitest run src/main/pickbook/html.test.ts` 通过。
- [ ] **T3 · `src/main/pickbook/print.ts`**：`printHtmlToPdf(html)`：临时 HTML 文件（`os.tmpdir()`，唯一名）→ 隐藏 `BrowserWindow`（`nodeIntegration:false` / `contextIsolation:true` / `sandbox:true` / `webSecurity:true`；`setWindowOpenHandler` deny；`will-navigate` 阻止）→ `loadFile` → `printToPDF({ printBackground:true, preferCSSPageSize:true })` → `finally` 销毁窗口 + 删临时 HTML；错误包装。完成条件：dev 冒烟能出 PDF。
- [ ] **T4 · `src/main/pickbook/pdf.ts` + `pdf.test.ts`**：单飞锁 / 取消状态（`beginPickbookExport`、`cancelActivePickbook`、`isPickbookExporting`）；`writePickbookPdf(outPath, meta, opts)`（`opts.renderPdf` 可注入 + `onProgress` + `isCancelled`；compose 0/1 → 1/1 → write 0/1 → 1/1；临时文件 `${outPath}.tmp` → rename；失败 / 取消清理；取消错误 `Error('EXPORT_CANCELLED')`）；`pdf.test.ts` ≥8 用例（成功写盘无 `.tmp`、进度顺序、render 取消、compose 取消、失败清理、单飞锁、取消复位、renderPdf 收到正确 HTML）。完成条件：vitest 通过。
- [ ] **T5 · `src/main/pickbook/ipc.ts`**：`pickbookSaveSpec({ format, title, client, token, startDir })`（html 与现状一致；pdf：`保存选片册` / `选片册-<客户>-<token>.pdf` / `PDF 文档` filter；`safe` 文件名清理）；导出 `cancelActivePickbook`。

## ② 主进程：接入既有导出链路（快照持平）

- [ ] **T6 · `src/main/pick.ts`（527 持平）**：`renderShots` 加 `opts?: { isCancelled?: () => boolean }`（每张前检查 → 抛 `EXPORT_CANCELLED`）；`exportPickSession` / `exportPickSessionById` 按 `input.format === 'pdf'` 分流到 `writePickbookPdf`（新建路径：先 `createSession` → 写失败 / 取消 `deleteSession` 再抛；草稿路径：先写、后同事务写回，失败 / 取消草稿不动）；成功结果带 `format`（pdf）/ `pages`（pdf：`pickbookPageCount(count)`）。**等量置换保持 527**。
- [ ] **T7 · `src/main/ipc.ts`（1601 持平）+ `preload/index.ts`（366 持平）+ `shared/types.ts`（1307 持平）**：
  - `normalizePickExportInput` 增 `format` / `lang` / `savePath`；
  - `pick:export` 与 `pick:exportSession`：`savePath` 存在 → 跳过 `showSaveDialog`；否则 `showSaveDialog(pickbookSaveSpec(...))`（html 与现状完全一致）；其余流程（progress 广播 / `savePickDefaults` / 返回）不变；
  - 新增 `ipcMain.handle('pick:exportCancel', () => cancelActivePickbook())`；
  - `types.ts` 按 proposal §3.1 增字段与类型；`preload` 加 `pickExportCancel`。
  - 完成条件：前后非空行数写进交付说明（必须不增）。

## ③ 渲染层：导出弹窗 + `features/pickbook/`

- [ ] **T8 · `src/renderer/src/features/pickbook/`**：`copy.ts`（`PICKBOOK_UI_COPY`：格式名 / 语言名 / 按钮 / 流程文案 / 阶段文案 / 取消 / 已取消 / 结果 / 提示）；`view.ts`（`pickExportNotice` / `progressText` / `resultSummary` / `isExportCancelled` / `shouldSuggestSplit`）+ `view.test.ts` ≥4；`ExportFormatPicker.tsx`（格式两选一 + PDF 语言 + PDF 说明 + >300 张分册提示）；`ExportRunPanel.tsx`（导出中：阶段文案 + 进度 + PDF 取消）；`ExportResultPanel.tsx`（结果：页数 / 体积 / 路径 / 分册提示 / 失败列表）。
- [ ] **T9 · `PickExportDialog.tsx`（409 持平）接线**：新增格式状态（默认 `html`）/ PDF 语言状态（默认 `zh`）；`payload` 传 `format` / `lang`；导出中渲染 `ExportRunPanel`（PDF 时取消 → `window.api.pickExportCancel()`）；结果渲染 `ExportResultPanel` / 现有结果区；`catch` 里 `isExportCancelled` → 「已取消」不报红；**非空行不增**（新增 UI 用新组件；必要时把既有 JSX 片段抽到 `features/pickbook/` 等量置换）。
- [ ] **T10 · `App.tsx`（2434 持平）与 `DeliverMode.tsx`**：两处 `onExported` 的 notice 改调 `pickExportNotice(result)`（html 原文案不变；pdf「已生成选片册 · N 张 · X MB · P 页」）；App.tsx 非空行不增。

## ④ 冒烟、截图与回归

- [ ] **T11 · dev 真机冒烟**：临时脚本 `scripts/_pickbook-smoke.mjs`（ignored，不入库）：按 proposal §3.7 用 CDP 连 dev Electron → 建库 → 导入 3 张 fixture → `window.api.pickExport({ …, format:'pdf', lang:'zh', savePath })` → 断言 `format/pages/file/%PDF-/会话/photoCount/seq 1..3`；样例落 `.cache/pickbook-smoke/`。结果（命令 + 输出摘要）写交付说明。
- [ ] **T12 · 打包后冒烟**：`npm run dist` → `release/win-unpacked/拾帧.exe`；同一脚本 `--exe` 指向打包版重跑 → 断言同上；`npm run verify:dist` 通过；结果与方法写交付说明（mac 未实机注明）。若打包版 CDP 不可用 → 用等效方式并说明。
- [ ] **T13 · 截图**：`check-screenshots.mjs` 新增场景 `pick-export-pdf`（序号按届时 `SCENES` 顺延：13 或 15）：图库选 2 张 → 打开导出弹窗 → 切到「选片册 PDF」→ 截图；既有场景 0 差异；`update:screenshots` 后复跑 0 差异。
- [ ] **T14 · 全套回归 + 守卫**：`typecheck` / `test` / `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture` / `check:screenshots` / `build` 全过；快照核对列前后；禁改文件 0 diff（`pickHtml.ts` / `pickReply.ts` / `finals.ts` / `importer.ts` / `repo.ts` / `xmp.ts` / `settings.ts` / `sync.ts` / `db.ts` / `PickDelivery.tsx`）；`package*.json` 无 diff；新 `.tsx` 无裸中文字面量（grep 贴结果）。
- [ ] **T15 · 走查 + 交付**：走查按 proposal §④.14（导出 PDF → 打开检查封面 / 编号 / 页脚 / 水印 / 页码 → 取消流程 → 草稿单 PDF → HTML 仍正常 → 英文一份）；交付说明：commit hash、文件、行数前后、通道列表、测试数、冒烟命令与结果（dev + 打包）、截图归因、走查记录；一个 commit（「批次 4-C」）；不建 `v*` tag、不 push、不归档。

---

## 施工边界（本 change 内不允许）

- 零新依赖 / 零字体文件；不引入 pdf 库；不改 `electron.vite.config.ts`；不改 schema / `db.ts`；不改 `pickHtml.ts` / `pickReply.ts` / `finals.ts` / `importer.ts` / `repo.ts` / `xmp.ts` / `settings.ts` / `sync.ts` / `PickDelivery.tsx` / `projects` 域文件。
- HTML 选片页默认行为不变（格式缺省 `'html'`；保存对话框 / 文件名 / 结果 / 会话行为与现状一致）。
- 不新增设置项 / 设置键；不改 `PickDefaults` / `pick:defaults` 结构；格式与语言仅每次导出选项。
- 不改 `MAX_PHOTOS = 999`；不做硬上限；只提示「建议分册」（>300 张 / >20 MB）。
- 取消 / 失败不留半成品（无输出文件、无 `.tmp`、临时 HTML 已删）；草稿单导出失败 / 取消草稿原样；不删 / 不改照片。
- 快照文件非空行不增（`pick.ts` 527 / `ipc.ts` 1601 / `preload` 366 / `types.ts` 1307 / `PickExportDialog` 409 / `App.tsx` 2434）；新文件每个 ≤350 非空行；`--snapshot` 不上升。
- 不动 `theme-token`；不引彩色 / 蓝色；动效仅 L1；新 UI 文案全部 `features/pickbook/copy.ts`。
- 不建 `v*` tag、不 push、不归档。
