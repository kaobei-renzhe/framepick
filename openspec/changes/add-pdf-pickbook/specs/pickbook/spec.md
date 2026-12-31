# Delta 规格 · pickbook（add-pdf-pickbook）

> 变更类型：**ADDED**（在 spike 选型事实之上建立正式产品能力）。完整当前事实见 `openspec/specs/pickbook/spec.md`。
> 状态：待施工（批次 4-C）。把方案 A（隐藏 `BrowserWindow` + 自包含 HTML + `webContents.printToPDF`）落成正式「PDF 选片册」：完整版式、`pick:export` 的 `format` / `lang`、进度分段与取消、临时文件原子写；零新依赖。

---

## ADDED Requirements

### Requirement: PDF 选片册版式与内容（`src/main/pickbook/html.ts` + `copy.ts`）

`buildPickbookHtml({ title, client, date, lang, shots })` SHALL 输出自包含 HTML（A4 竖版）：

- `PICKBOOK_PER_PAGE = 12`；`pickbookPageCount(count) = 1 + Math.ceil(count / 12)`；`@page { size: A4; margin: 0 }`；页面容器 `210mm × 297mm` + `12mm` 内边距、`overflow: hidden`、`break-after: page`，**最后一页不加分页**（无尾页空白）；`-webkit-print-color-adjust: exact`；
- **封面（第 1 页）** 6 要素 + 选片说明：品牌字标「拾帧 framepick」；主标题「选片册」/ `Selection Book`；项目（`title`）；客户（`client`，**为空时整行省略**）；日期（`YYYY-MM-DD`）；张数（共 N 张 / N photos）；下部选片说明（按编号回传示例）；
- **图版页（第 2 页起）**：3 列 × 4 行（每页 ≤12 张，列距 6mm、行距 5mm）；每格图片框 58 × 43.5mm、`object-fit: contain`（不裁切）；图下编号 `#001` 起三位零填充、**取 `shot.seq`**（选片单序号，跨页连续）；页眉左 `{title} · {client}`（无客户只 `{title}`）、右 `选片册 · {date}`；页脚左 `拾帧 · framepick`、右 `第 X / Y 页`；末页不足 12 张照常排不补位；
- **语言**：`lang ∈ 'zh' | 'en'`（缺省 `zh`）决定全部静态文案（标题、封面标签、选片说明、页眉 / 页脚、页码 `Page X of Y`、张数）；`<html lang>` 跟随；`title` / `client` 原样输出不翻译；
- **字体**：`font-family: "Microsoft YaHei", "PingFang SC", "Noto Sans SC", "Segoe UI", sans-serif`——不下载、不内嵌字体文件、仓库零字体新增（Chromium 打印自动子集嵌入）；纯灰阶（`#111` / `#555` / `#888` / `#ddd` / `#fff`）；
- **自包含**：无 `<link>` / `<script>` / `http(s)://` 外链；图片 `data:image/jpeg;base64,…`；全部文本经 `escapeHtml`（`& < > " '`）；**不叠加矢量水印**（水印已由 `renderForClient` 烘进 JPEG 像素）。

#### Scenario: 版式、页数与编号

- **WHEN** 以 30 张 shots（seq 1..30）调用 `buildPickbookHtml`（zh 与 en 各一次）
- **THEN** 页数为 4（封面 1 + 图版 3：12 + 12 + 6）；编号 `#001`–`#030` 连续且取自 `shot.seq`；封面含 6 要素与选片说明（client 为空时缺客户行）；页脚「第 2 / 4 页」（en：`Page 2 of 4`）；无外链、图片为 data URL；`pickbookPageCount(1)=2`、`(200)=18`、`(999)=85`

### Requirement: 隐藏窗口打印（`src/main/pickbook/print.ts`）

`printHtmlToPdf(html)` SHALL：

- 把 HTML 写入 `os.tmpdir()` 的唯一临时文件（UTF-8），用 `loadFile` 加载；
- 创建**隐藏** `BrowserWindow`：`show: false`，`webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true, webSecurity: true }`；`setWindowOpenHandler(() => ({ action: 'deny' }))`，`will-navigate` 阻止导航；
- 调 `webContents.printToPDF({ printBackground: true, preferCSSPageSize: true })` 返回 `Buffer`；
- `finally` SHALL 销毁窗口并删除临时 HTML（失败忽略）；非取消失败包装为 `Error('生成 PDF 失败：…')`。

#### Scenario: 打印产物

- **WHEN** 在 Electron 主进程对任一样例 HTML 调 `printHtmlToPdf`
- **THEN** 返回 `%PDF-` 开头的 Buffer；隐藏窗口已销毁、临时 HTML 已删除；无外链请求（HTML 自包含）

### Requirement: 编排、进度、取消与原子写（`src/main/pickbook/pdf.ts`）

- **单飞**：同一时刻仅允许一个 PDF 导出；在跑时再次调用 SHALL 抛 `Error('已有选片册正在生成，请稍候')`；结束（成功 / 失败 / 取消）后释放；
- `writePickbookPdf(outPath, meta: { token, title, client, date, lang, shots }, opts?: { onProgress?, isCancelled?, renderPdf? })` SHALL：登记 active → compose 进度 `0/1` → 构建 HTML → `renderPdf(html)`（缺省 `printHtmlToPdf`，测试可注入）→ compose `1/1` → write `0/1` → 写 `${outPath}.tmp` → `rename` 成 `outPath` → write `1/1`；`finally` 释放 active 并清理 `.tmp`；
- **进度**（`pick:export-progress`）：PDF 依次发 `{ phase:'render', done, total, current }`（`renderShots` 节奏）→ compose `0/1`、`1/1` → write `0/1`、`1/1`；HTML 路径不变（不带 `phase`）；
- **取消**：`cancelActivePickbook(): boolean`——有活动 PDF 导出时置 cancelled（打印阶段同时销毁隐藏窗口使 `printToPDF` 结束）返回 `true`，无活动返回 `false`；`renderShots` 每张前检查 `isCancelled()` 抛取消；取消错误 SHALL 为 `Error('EXPORT_CANCELLED')`（message 恰为 `EXPORT_CANCELLED`）；
- **取消 / 失败后**：无输出文件、无 `.tmp` 残留、临时 HTML 已删；锁已释放可立即重跑；新会话路径不残留 `pick_sessions` / `pick_items` 行；草稿路径草稿原样（`sent_at` 空、`pick_items` / `file_path` 不变）。

#### Scenario: 取消与清理

- **WHEN** 注入 `renderPdf` 于 compose 阶段挂起时调用 `cancelActivePickbook()`；另一次在 render 阶段（`isCancelled()` 为真）取消
- **THEN** 两次均以 `EXPORT_CANCELLED` 拒绝；`outPath` 不存在、无 `.tmp`；单飞锁释放（再次调用可成功）；无活动时 `cancelActivePickbook()` 返回 `false`

### Requirement: 导出入口与编号（`pick:export` / `pick:exportSession` 增 `format` / `lang` / `savePath`）

- `PickExportInput` 增 `format?: 'html' | 'pdf'`（缺省 `html`）、`lang?: 'zh' | 'en'`（缺省 `zh`，html 忽略）、`savePath?: string`（存在时跳过保存对话框直接写该路径，供测试 / 打包冒烟；界面不传）；`PickExportResult` 增 `format?` / `pages?`（PDF 返回 `format:'pdf'` 与 `pages = pickbookPageCount(count)`）；
- **HTML 行为 SHALL 与现状完全一致**：保存对话框（「保存浏览页」/ `<标题>-<token>.html` / 网页 filter）、结果结构、会话行为、notice 文案不变；
- **PDF**：保存对话框标题「保存选片册」、filter `PDF 文档 (*.pdf)`、默认名 `选片册-<客户>-<token>.pdf`（客户为空 `选片册-<token>.pdf`）；
- **PDF 与 HTML 共用会话生命周期**：新建（`pick:export`）→ `createSession`（token / `pick_sessions` / `pick_items.seq`）→ 写产物（失败 / 取消 `deleteSession`）→ `sent_at = now`；草稿（`pick:exportSession`）→ 先写产物，成功后同事务写回 `pick_items`（seq 1..N）/ `title` / `client` / `photo_count` / `watermark` / `file_path` / `sent_at`；
- **编号**：PDF 的 `#NNN` 即 `shot.seq`，与回传（`pickReply.ts`）同一序列，不新建编号体系；
- 新增 `pick:exportCancel` 通道（preload `pickExportCancel`）→ `cancelActivePickbook()` 的 `boolean`。

#### Scenario: 同一单 HTML / PDF 语义一致

- **WHEN** 用 3 张照片调 `pick:export({ …, format: 'pdf', lang: 'zh', savePath })`，随后查 `listPickSessions()` / `listPickSessionItems(id)`
- **THEN** 返回 `format:'pdf'`、`pages:2`、文件存在；新增 1 条会话 `photoCount=3`，`pick_items` seq = 1..3；`title` / `client` / `watermark` / `file_path` 写入同 HTML 路径的字段；不传 `format` 的调用行为与改造前一致

### Requirement: i18n 预留（PDF 内容与导出弹窗文案）

- PDF 内容文案 SHALL 全部来自 `src/main/pickbook/copy.ts` 的 `PICKBOOK_COPY[lang]`（zh / en 两套完整）；
- 渲染层新增文案 SHALL 全部来自 `src/renderer/src/features/pickbook/copy.ts`（`PICKBOOK_UI_COPY`）；`features/pickbook/*.tsx` 内 SHALL NOT 出现裸中文字符串字面量（注释可中文）；
- 不改既有 i18n 策略（批次 6 统一类型化字典）；本 change 不引入设置项（格式 / 语言为每次导出选项，不持久化）。

#### Scenario: 无裸中文

- **WHEN** 对 `features/pickbook/*.tsx` 做中文正则 grep（排除注释）
- **THEN** 无裸中文字面量；新增文案全部来自 copy 键

### Requirement: 上限与分册提示

`MAX_PHOTOS = 999` SHALL 维持不变；PDF 不设额外硬上限；张数 > 300 时导出弹窗 SHALL 提示「建议分册导出（每册 ≤300 张）」且**不禁用提交**；结果阶段 `count > 300 || bytes > 20 MB` 时提示「文件较大 / 照片较多，建议分册导出」。

#### Scenario: 300 张阈值

- **WHEN** 选 301 张进入导出弹窗（PDF 格式）
- **THEN** 出现分册提示、提交按钮仍可用；选 100 张无提示；结果 `bytes > 20MB` 或 `count > 300` 时结果区出现分册提示
