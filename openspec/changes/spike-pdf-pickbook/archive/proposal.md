# Change 提案 · spike-pdf-pickbook（批次 4 · 前置 spike：PDF 选片册技术路线二选一）

> 状态：**待施工（spike）**。建立日期：2026-12-31。
> 来源：《拾帧_综合开工任务单_v2.0_改造版》批次 4·前置 + 第 3 条 + Kill criteria；《拾帧_吸引力判断一页纸》。
> 批次 4 抓手：**本篇（spike）→ 正式「PDF 选片册」change → 项目 + 成片回填 → `pickReply` 编号回传 → 交付增强**。
> 基线：`feat/pc-local` @ 批次 3-C 归档后 HEAD（`9fc33cb`）。
> 定位：**评估型 change（spike）**——不改 `src/**`、不交付产品功能；用可运行原型对比 A/B 两条路线，产出样例 PDF 与实测数据，交主人做微信真机预览，最终落档「选型结论 + 正式 change 的已定输入」。

---

## ① Why（为什么先跑这个 spike）

- 批次 4 的「PDF 选片册」是客户选片 2.0 的交付物核心：本地生成、品牌封面、印样式多图排版、每张清晰编号 + 水印、中英、单文件 PDF；**唯一不可逆的外部依赖是「微信里客户能不能直接打开预览」**——微信内置阅读器对 PDF 的兼容是硬门槛，写完代码才发现打不开就白做。
- 两条候选路线成本结构完全不同：
  - **A · `webContents.printToPDF`**：隐藏 `BrowserWindow` 加载自包含 HTML（内联 CSS + 图片），Chromium 打印成 PDF。零新依赖、排版靠 CSS、和现有 HTML 选片页（`pickHtml.ts`）同栈；代价是隐藏窗口生命周期与系统字体依赖。
  - **B · `pdf-lib` + 内嵌 CJK 字体**：纯 JS 在 Node 侧绘制 PDF（`pdf-lib` + `@pdf-lib/fontkit`，OFL 字体子集嵌入）。无窗口、逐页完全可控、跨平台字形一致；代价是新依赖 + 自建排版引擎 + 字体文件与体积。
- 任务单明写「第 1 周先跑 PDF spike」：用最小原型把「字体许可 / 分页 / 体积 / 微信预览」四个未知量实测出来，避免正式 change 返工。
- 宪章 V（本地优先、零联网）+ II（不动用户数据）：spike 只在本地跑原型、只用合成样例图，不碰真实用户图库、不改数据库。

## ② What Changes（影响范围）

**结论先行：spike 施工阶段对仓库受版本控制的文件 0 改动。**

| 路径 | 改动 | 归属 |
| --- | --- | --- |
| `openspec/changes/spike-pdf-pickbook/{proposal.md,tasks.md,specs/pickbook/spec.md}` | 新增（本四件套） | WorkBuddy（本次提交） |
| `scripts/_spike-pdf/**`（**ignored**，不入库） | 原型脚本：`fixtures.mjs`（合成样例图）、`optA-print.mjs`（方案 A）、`optB-pdflib.mjs`（方案 B）、`README.md`（运行命令与环境） | Trae（本地） |
| `.cache/spike-pdf/**`（**ignored**，不入库） | `fixtures/`（30 + 200 张合成图）、`fonts/`（OFL 字体 + 许可文件）、`pkg/`（隔离安装的 `pdf-lib` / `@pdf-lib/fontkit`，**不改仓库 `package*.json`**）、`out/`（6 份样例 PDF）、`evidence/`（字体嵌入核查输出）、`wechat/`（真机截图） | Trae / 主人 / WorkBuddy |
| `openspec/changes/spike-pdf-pickbook/archive/**` | 归档：四件套移入 `archive/` + `archive/README.md`（实测表、微信记录、矩阵得分、**选型结论**、正式 change 输入） | WorkBuddy（spike 结束后） |
| `openspec/specs/pickbook/spec.md` | 归档时新建能力域 `pickbook`（spike 评估事实）；正式「PDF 选片册」change 落地时重写为产品规格 | WorkBuddy（归档时） |
| `src/**`、`package.json`、`package-lock.json`、`scripts/check-*.mjs`、`openspec/specs/*`（既有 12 域） | **无 diff** | — |

**明确不做（硬边界）**：

- **不改产品代码**：`src/**` 零改动；不接 IPC / preload / 渲染层；不建新表、不动 schema（项目 / 成片回填 / 正式 PDF 都在后续 change）。
- **不把依赖装进仓库**：方案 B 的 `pdf-lib` / `@pdf-lib/fontkit` 只装进 `.cache/spike-pdf/pkg/`（隔离），`package.json` / `package-lock.json` 无 diff；正式实现时再由对应 change 决定是否引入。
- **不提交字体**：OFL 字体文件与许可文本只放 `.cache/spike-pdf/fonts/`；仓库不新增任何字体文件。
- **样例与原型不入库**：`scripts/_*` 与 `.cache/` 均被 `.gitignore` 忽略；仓库里只留规范与（归档时的）结论文档。
- **不碰现有选片链路**：`pick.ts` / `pickHtml.ts` / `pickReply.ts` / `PickExportDialog` 等零 diff（复用其思路可以，但不改它们）。
- 不建 `v*` tag、不 push、不归档（spike 的归档由 WorkBuddy 在真机结果回收后执行）。
- 不在产品文案 / README 对外承诺 PDF 选片册能力（选型落档前）。

---

## ③ 评估口径（施工核对表）

### 3.1 两条路线原型

**方案 A · `webContents.printToPDF`**（`scripts/_spike-pdf/optA-print.mjs`，用仓库 `node_modules/electron` 运行）

- 独立 Electron 主进程脚本：`app.whenReady()` → 生成自包含 HTML 临时文件（`.cache/spike-pdf/tmp/<sample>.html`，**不用 data URL**：200 张 base64 会有几十 MB）→ `new BrowserWindow({ show: false, webPreferences: { /* 最小权限 */ } })` → `loadFile(htmlPath)` → 等 `did-finish-load` → `webContents.printToPDF({ printBackground: true, preferCSSPageSize: true })` → 写盘 → `win.destroy()` + `app.quit()`。
- HTML/CSS：`@page { size: A4; margin: 0 }`；页面容器固定 210×297mm + 内边距 12mm，每页 `break-after: page`；图版网格 3 列 × 4 行；图片 `<img src="data:image/jpeg;base64,…">`（`object-fit: contain`，不裁切）；水印为叠加文字（`position: absolute` + 透明度）；编号 / 页眉 / 页脚用普通文本；`print-color-adjust: exact`。
- 字体：`font-family` 回退链（Windows：`"Microsoft YaHei"`；macOS：`"PingFang SC"`；兜底 `sans-serif`）；不下载字体。**（可选探针）** 若系统字体嵌入有许可顾虑，可另跑一份用 `@font-face` 加载 `.cache/spike-pdf/fonts/` 的 OFL 字体的 A′ 变体，只记录数据，不强制。
- ⚠️ 已知坑（3-B 冒烟踩过）：自动化 shell 可能带 `ELECTRON_RUN_AS_NODE=1`，会导致 `app` 为 `undefined`；运行前清掉（Git Bash：`env -u ELECTRON_RUN_AS_NODE ./node_modules/electron/dist/electron.exe scripts/_spike-pdf/optA-print.mjs`；PowerShell：先 `Remove-Item Env:ELECTRON_RUN_AS_NODE`）。运行命令写进 `scripts/_spike-pdf/README.md`。

**方案 B · `pdf-lib` + OFL CJK 字体**（`scripts/_spike-pdf/optB-pdflib.mjs`，用 `node` 直接跑）

- 隔离依赖：在 `.cache/spike-pdf/pkg/` 里 `npm init -y && npm i pdf-lib @pdf-lib/fontkit`；脚本从该目录加载（不污染仓库依赖）。
- 字体：下载 **Noto Sans SC**（或思源黑体 Source Han Sans SC）— **SIL OFL 1.1**，可免费商用与嵌入 — 到 `.cache/spike-pdf/fonts/`；连同许可文件（`OFL.txt`）保留；`@pdf-lib/fontkit` 注册后 `embedFont(fontBytes, { subset: true })`。
- 排版：A4 = 595.28 × 841.89 pt；手写页面坐标：封面 → 图版页（3×4）；`embedJpg` 直接嵌 JPEG 字节（不重编码）→ `drawImage` 按比例 contain 落框；编号 / 页眉 / 页脚 / 水印（`drawText` + `opacity`）用 `font.widthOfTextAtSize` 量宽；页脚「第 X / Y 页」；写盘走「临时文件 + rename」。

### 3.2 样例矩阵与版式规格（两方案共用）

| 样例 | 文件（A / B 各一份） | 张数 | 语言 | 预期页数 |
| --- | --- | --- | --- | --- |
| S1 · 30 张中文 | `spike-A-30-zh.pdf` / `spike-B-30-zh.pdf` | 30 | 中文 | 4（封面 1 + 图版 3：12+12+6） |
| S2 · 200 张中文 | `spike-A-200-zh.pdf` / `spike-B-200-zh.pdf` | 200 | 中文 | 18（封面 1 + 图版 17：16×12+8） |
| S3 · 30 张中英封面 | `spike-A-30-bi.pdf` / `spike-B-30-bi.pdf` | 30 | 中英 | 4（封面中英双语 + 图版 3） |

**版式规格（两方案尽量按同一套参数做，便于对照）**：

- **页面**：A4 竖版 210 × 297 mm；页边距 12 mm（内容区 186 × 273 mm）。
- **封面（第 1 页）**：品牌字标「拾帧 framepick」（纯文字、灰阶；正式实现再用 `brand-identity` 的 Logo 资产，spike 不带图）；主标题「选片册」（S3 加英文副标 “Selection Book”）；客户名、项目/批次名、日期、共 N 张；一段选片说明（怎么回传：按编号 `#001` 的格式回复）；S3 的说明为中英双语。
- **图版页**：页眉左「项目名 · 客户名」、右「选片册 · 日期」（小字、灰）；页脚左「拾帧 · framepick」、右「第 X / Y 页」；正文 3 列 × 4 行 = 每页最多 12 张；列距 6 mm、行距约 5 mm；图片框 58 × 43.5 mm（4:3 横图，contain 不裁切）；图片下编号 `#001`（3 位零填充，跨页连续）；图片上叠半透明水印文字（如「拾帧 framepick」或客户名，opacity 0.18–0.25；**两方案必须用同一种位置/角度**，并在交付说明写明）。
- **不允许**：图片跨页断裂、溢出页边、编号跳号/重复、页眉页脚缺失。
- **合成样例图（fixtures）**：`.cache/spike-pdf/fixtures/photo-001.jpg … photo-200.jpg`，1600 × 1200（4:3）JPEG 质量约 85，画面 = 对比色底/渐变 + 大号 “PHOTO 001” 文字（用仓库已有 `sharp` 合成），每张色调略不同便于肉眼核序；**固定种子、确定性**。S1/S3 用 `photo-001…030`；S2 用 `photo-001…200`。

### 3.3 字体许可与嵌入核查

- 每份 PDF 记录：**实际字体名**（如 `MicrosoftYaHei` / `PingFangSC` / `NotoSansSC`）、**是否内嵌（子集）**、**来源**、**许可判断**。
- 方案 A：Chromium `printToPDF` 预期会把所用字体**子集嵌入** PDF（待核实）；Windows 上大概率是微软雅黑（系统字体，嵌入子集属常见做法但 EULA 层面需注明注意点）；macOS 上是苹方。核查手段任选（解析 PDF 找 `/BaseFont`、`/FontFile2`、`/FontFile3`、对象流枚举；或 `pdffonts` 等），把「证据输出」存 `.cache/spike-pdf/evidence/`。
- 方案 B：字体来自 `.cache/spike-pdf/fonts/`（OFL 1.1，附 `OFL.txt`），`embedFont(..., { subset: true })` 子集嵌入；记录字体文件大小与子集后 PDF 内字体流大小的量级。
- 结论段要回答：**正式实现用哪种字体策略、是否要随应用分发字体文件（体积代价）、许可是否干净**。
- 禁止：使用许可不明的字体文件；把字体提交进仓库。

### 3.4 实测口径（目标为假设，待验证）

- **每份记录**：生成耗时 ms（**至少 2 次**：冷启动、从读 fixtures 到写盘完成；表里记两次值并注明口径）+ 文件体积（KB/MB，保留 1 位小数）+ 页数 + 嵌入字体。
- **假设，待验证 的目标**：体积 30 张 ≤ 3 MB、200 张 ≤ 15 MB；耗时 30 张 ≤ 10 s、200 张 ≤ 60 s。（**这些数字在实测前只是假设，不得写进产品文案或对外说明**——宪章 5.6。）超目标如实记录 + 原因与优化方向（如降分辨率 / 降 JPEG 质量 / 并行 / 换 water）。
- **999 张外推**：现有 `MAX_PHOTOS = 999`；按 200 张实测线性外推「999 张的体积 / 页数 / 耗时」并明确标注「**外推，未实测**」；给出「单次上限是否需要调整 / 是否分册」的建议。
- 机器口径：同一台开发机；Node / Electron 版本记进表头。

### 3.5 微信真机预览（人工 gate —— 主人执行）

- **怎么测**：把 `.cache/spike-pdf/out/` 里的样例 PDF 用微信（PC 端）发到「文件传输助手」→ 手机上点开 → 等加载 → 上下滑翻页。**必测**：S1（30 张中文）与 S2（200 张中文）× iPhone 微信 与 Android 微信 = 4 组；S3 可选。
- **记录字段**：设备 + 系统 + 微信版本 / 样例（A·S1、B·S1、A·S2、B·S2…）/ 能否直接打开预览（是·否·仅能下载）/ 首屏加载（体感秒，估）/ 页数显示是否正确 / 中文渲染（正常 / 乱码 / 缺字方框）/ 水印是否可见 / 编号是否清晰 / 翻页是否顺畅 / 异常提示原文。
- **截图**：存 `.cache/spike-pdf/wechat/<方案>-<样例>-<iphone|android>.png`，归档 README 引用文件名。
- **通过标准**：能直接打开预览、中文渲染正常、页数正确、水印无缺失/错位、编号清晰可读 → 通过；否则该方案 **不通过**。
- ⚠️ **这是人工 gate**：Trae 不代做；由 WorkBuddy 把样例与测试步骤交给主人，回收结果与截图后写入归档。

### 3.6 决策矩阵与分支

**第一层 · 硬门槛**（任一不过 → 该方案淘汰）：

1. iPhone 微信 + Android 微信均可直接打开预览、渲染正确、页数正确（3.5 通过）；
2. 字体许可可接受（3.3 结论无阻塞）。

**第二层 · 权重打分**（两方案都过硬门槛时；每项 1–5 分，加权求和）：

| 维度 | 权重 | 说明 |
| --- | --- | --- |
| 中英渲染与跨平台一致性 | 20% | 中英混排、字重、换行、Win/mac 出图差异 |
| 体积 | 20% | 200 张实测体积 + 999 外推；越小越好 |
| 生成耗时 | 15% | 200 张冷启动耗时；两次差值 |
| 分页 / 编号 / 水印可控性 | 15% | 页数准确、无跨页、编号连续、水印位置稳定 |
| 实现复杂度与维护成本 | 20% | 依赖数、窗口/进程管理、样式调试成本、与现有 `pickHtml.ts` 的复用度 |
| 依赖与许可影响 | 10% | 新依赖体积/维护、字体许可干净度 |

**Kill criteria（任务单）**：PDF 在微信预览失败、或页数 / 水印异常 → 换另一方案再测；**两方案都不通过 → 否决 PDF 路线，转「图片长图」备选（另行开 change 评估）**，归档记录否决证据。**不允许「两个方案都留着做」**：正式 change 只实现被选中的一条路线。

### 3.7 正式 change 的待定输入（spike 报告要回答的问题）

1. **路线**：A（printToPDF）还是 B（pdf-lib）？依赖是否进 `package.json`（A 零新依赖 / B 加 `pdf-lib` + `@pdf-lib/fontkit`）？
2. **字体**：系统字体嵌入（A 默认）还是 OFL 字体（A 用 `@font-face` / B 嵌入）？是否随应用分发字体文件、体积代价多大？
3. **版式**：A4 竖版 + 3×4 = 12 张/页是否合适？200 张 18 页是否嫌长？每页张数 / 页眉页脚 / 封面元素要不要简化？
4. **压缩口径**：样例用 1600×1200 / JPEG 85；正式实现的长边 px、JPEG 质量（现有 `JPEG_QUALITY = 72` 等可对齐）取多少 → 体积与清晰度平衡。
5. **上限**：`MAX_PHOTOS = 999` 是否维持？999 张的体积/耗时外推是否可接受？不可接受 → 降上限 / 分册 / 降质？
6. **水印口径**：矢量文字叠加（半透明）还是烘进像素（复用 `watermark.ts` / `renderForClient` 的现有管线）？PDF 水印文字可选中/复制是否要避免？
7. **编号与回传**：PDF 编号 `#001`… 与 `pick_sessions` 的 `seq` 是否同一序列（`pickReply.ts` 直接沿用）？
8. **与现有导出关系**：`pick:export` 增加格式参数（HTML | PDF）还是新通道？HTML 选片页保留为电脑端/离线兜底（任务单要求）；默认格式、文件名规范、默认保存目录。
9. **生成体验**：进度事件（每页/每张）、取消、失败回滚（临时文件 + rename，参考 `writePickHtml`）；200/999 张的内存策略（A 的临时 HTML 文件 / B 逐页 embed）。
10. **打包可行性**：A 的隐藏窗口在打包后（asar、生产模式）是否可行、`webPreferences` 最小权限怎么写。

---

## ④ Acceptance Criteria（验收标准 · 10 条）

1. **原型可复现**：`scripts/_spike-pdf/` 两条路线脚本可独立运行，`README.md` 写明命令与环境（Node / Electron 版本）；fixtures 固定种子可重建；**`git status` 无受版本控制文件变化**（`src/**`、`package*.json`、`package-lock.json` 零 diff）。
2. **样例矩阵齐**：6 份 PDF（A/B × S1/S2/S3）在 `.cache/spike-pdf/out/`；页数正确（4 / 18 / 4）；满足 3.2 版式要素（封面 6 要素、3×4 网格、编号 3 位连续、水印、页眉页脚、无跨页溢出）；图片内烘入编号与图下编号逐张对应。
3. **渲染正确**：中文无乱码 / 方框 / 缺字；S3 英文正常；两方案页数一致。
4. **字体证据**：每份记录字体名 + 是否内嵌子集 + 来源 + 许可判断；B 的 OFL 字体与许可文件可指认；A 注明系统字体许可注意点与 OFL 替代路径；仓库无字体文件。
5. **实测数据**：6 行数据表（耗时 2 次 / 体积 / 页数 / 字体 / 达标与否）+ 999 张外推（标「外推，未实测」）；超目标如实说明；目标标注「假设，待验证」。
6. **微信真机**：iPhone + Android 微信 × S1 + S2（≥4 组记录）+ 截图文件名；逐组通过/不通过；失败有异常描述。
7. **决策落档**：硬门槛判定 → 加权矩阵得分（1–5 分逐项 + 加权合计）→ **推荐 1 个方案**（或触发 Kill criteria 转图片长图）；理由用数据说话。
8. **正式 change 输入**：3.7 的 10 个问题逐条给出结论或「仍需正式 change 决策（附建议）」。
9. **边界**：无新依赖进 `package.json`；不改 `src/**` 与既有 specs；不建 tag / 不 push；样例 / 字体 / 隔离 `node_modules` / 截图都在被忽略目录。
10. **交付与归档**：Trae 交付说明（命令、环境、数据表、字体证据、矩阵打分、开放问题初答）→ 主人真机结果 → WorkBuddy 写 `archive/README.md`（结论 + 全部证据 + 观察）并提交归档（`archive/` 四件套 + `openspec/specs/pickbook/spec.md` 新建域 + `openspec/project.md` 按需更新），一个 commit（「批次 4 · PDF spike」），由 WorkBuddy push。

---

## ⑤ 与宪章的对应

- I 边界透明：spike 只用合成样例、不碰用户图库、不联网；结论落档前不承诺能力。
- II 用户数据：不改 schema / 不写库 / 不动原图。
- III 迁移：不涉及。
- IV 验证：实测定量（体积 / 耗时 / 嵌入字体）+ 真机 gate + 决策矩阵。
- V 本地优先：两路线都纯本地生成；B 的新依赖只在隔离目录试验，正式引入与否由选型结论决定。
