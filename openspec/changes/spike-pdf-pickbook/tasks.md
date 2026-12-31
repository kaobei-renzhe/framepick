# 施工单 · spike-pdf-pickbook（批次 4 · 前置：PDF 选片册技术路线二选一）

> ⚠️ **待施工（spike，Trae）**。开工前读 `AGENTS.md`、`openspec/project.md`、本 change `proposal.md`（§② 硬边界、§③ 口径）与 `specs/pickbook/spec.md`。
> **性质**：评估型 spike —— **不改仓库任何受版本控制的文件**（`src/**`、`package*.json`、`package-lock.json` 一律零 diff）；原型放 `scripts/_spike-pdf/`，产物放 `.cache/spike-pdf/`（均被 `.gitignore` 忽略，不入库）。
> 基线：HEAD = 批次 3-C 归档后（`9fc33cb`），工作区干净。
> 节奏：Trae 做完 T1–T5、T7、T8 后**停下交样例** → 主人做 T6 微信真机 → WorkBuddy 归档。**没有 Trae 的 commit**（本 change 的提交都由 WorkBuddy 做）。

---

## ⓪ 开工确认

- [ ] **T1 · 基线与环境登记**：确认工作区干净、HEAD=`9fc33cb`；记录 Node 版本、`node_modules/electron` 版本（应 45.x）、`sharp` 版本；在 `scripts/_spike-pdf/README.md` 起头写环境块。不改任何受版本控制文件。完成条件：环境登记写入交付说明。

## ① 原型与样例

- [ ] **T2 · fixtures（合成样例图）**：`scripts/_spike-pdf/fixtures.mjs`：用 `sharp` 生成 `.cache/spike-pdf/fixtures/photo-001.jpg … photo-200.jpg`，1600×1200（4:3）JPEG 质量约 85，画面 = 对比色底/渐变 + 大号「PHOTO 001」文字（清晰可辨），每张色调略不同；**固定种子/确定性**；S1/S3 用 001–030、S2 用 001–200。完成条件：200 张落盘；抽查 3 张编号与画面正确。
- [ ] **T3 · 方案 A 原型** `scripts/_spike-pdf/optA-print.mjs`：Electron 主进程脚本（`app.whenReady()` → 临时 HTML 文件 `.cache/spike-pdf/tmp/<sample>.html`（**不用 data URL**）→ `BrowserWindow({ show:false })` → `loadFile` → `did-finish-load` → `webContents.printToPDF({ printBackground:true, preferCSSPageSize:true })` → 写盘 `out/spike-A-<sample>.pdf` → `destroy()` + `quit()`）。HTML 按 proposal §3.2 版式：`@page { size: A4; margin: 0 }`、210×297mm 页容器 + 12mm padding、`break-after: page`、3×4 grid、`<img>` base64 内联、`object-fit: contain`、叠加水印文字、编号 / 页眉 / 页脚、`print-color-adjust: exact`；字体回退链 `"Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif`。3 份样例（S1/S2/S3）。⚠️ 运行前清 `ELECTRON_RUN_AS_NODE`（命令写进 README）。完成条件：3 份 PDF 落盘、页数 4/18/4、目测版式正确。
- [ ] **T4 · 方案 B 原型** `scripts/_spike-pdf/optB-pdflib.mjs`：`mkdir .cache/spike-pdf/pkg && cd 后 npm init -y && npm i pdf-lib @pdf-lib/fontkit`（**仓库根 `package*.json` 不动**）；下载 Noto Sans SC（或 Source Han Sans SC）Regular + Bold 到 `.cache/spike-pdf/fonts/` + 许可文件 `OFL.txt`；node 运行（`node scripts/_spike-pdf/optB-pdflib.mjs`）：A4 595.28×841.89pt、`@pdf-lib/fontkit` 注册 + `embedFont(bytes, { subset:true })`、封面 / 图版页（3×4）、`embedJpg` + `drawImage`（contain 落框）、编号 / 页眉 / 页脚 / 水印（`drawText` + `opacity`）、`widthOfTextAtSize` 量宽、临时文件 + rename 写盘 `out/spike-B-<sample>.pdf`。3 份样例（S1/S2/S3，S3 中英双语封面）。完成条件：3 份 PDF 落盘、页数 4/18/4、目测版式正确、中文无缺字。
- [ ] **T5 · 字体嵌入核查 + 实测表**：对 6 份 PDF 各跑一次核查（任选可行手段：解析 PDF 找 `/BaseFont` / `/FontFile2` / `/FontFile3` / 对象流枚举；或 `pdffonts`；或 pdf-lib 低层枚举），输出存 `.cache/spike-pdf/evidence/`：字体名、是否内嵌、是否子集（如 `ABCDEF+` 前缀）。实测表（每份一行，**耗时 2 次**，冷启动从读 fixtures 到写盘完成；体积 KB/MB；页数；嵌入字体；达标与否对照「假设，待验证」目标：30 张 ≤3 MB / 200 张 ≤15 MB / 30 张 ≤10 s / 200 张 ≤60 s）；999 张按 200 张**线性外推**（体积/页数/耗时，标「外推，未实测」）。完成条件：表 + 外推 + 证据文件齐全。

## ② 人工 gate 与结论

- [ ] **T6 · 微信真机预览（⚠️ 主人人工执行 · 不由 Trae 做）**：Trae 在 T5 完成后把 `out/` 路径与「建议测试顺序（先 S1 后 S2、A/B 交替）」写进交付说明；WorkBuddy 转交主人。主人在 **iPhone 微信** 与 **Android 微信** 各打开 S1 与 S2（A/B 共 4 份；S3 可选），按 proposal §3.5 记录字段并截图到 `.cache/spike-pdf/wechat/<方案>-<样例>-<iphone|android>.png`。通过标准：能直接打开预览、中文渲染正常、页数正确、水印无缺失/错位、编号清晰。**任一失败 → 该方案不通过**（走 Kill criteria）。完成条件：≥4 组记录 + 截图文件名。
- [ ] **T7 · 决策矩阵打分（Trae 初评 + 理由）**：按 proposal §3.6：先硬门槛（微信通过 + 字体许可可接受）→ 都过则按权重打分（1–5 分 × 6 维）→ 给出**推荐方案 1 个**与理由（每条理由引实测数据/证据）；若触发 Kill criteria → 写明「否决 PDF 路线，转图片长图备选」及证据。初评先按「微信通过为前提」给分，T6 回来由 WorkBuddy 定稿。
- [ ] **T8 · 正式 change 输入初答**：对 proposal §3.7 的 10 个问题逐条给出结论或「建议 + 仍需正式 change 决策」；特别是：路线 + 依赖（是否入 `package.json`）、字体策略、压缩口径、999 上限建议、水印口径（矢量叠加 vs 烘像素）、与 `pick:export` 的关系（新增格式 or 新通道）。

## ③ 交付与边界

- [ ] **T9 · 交付说明**：写清 ① 运行命令（两条路线 + fixtures）与环境；② 6 行实测表 + 999 外推；③ 字体证据摘要（字体名/内嵌/许可）；④ 矩阵打分与推荐；⑤ 开放问题初答；⑥ 产物清单（`.cache/spike-pdf/` 目录结构、截图待主人补）；⑦ 确认 `git status` 干净、`src/**` / `package*.json` 零 diff。**没有 commit**（本 change 的提交由 WorkBuddy 做）。

---

## 施工边界（本 change 内不允许）

- **不改任何受版本控制的文件**：`src/**`、`package.json`、`package-lock.json`、`scripts/check-*.mjs`、`openspec/specs/*` 零 diff；不建表、不动 schema、不接 IPC / preload / 渲染层。
- 不把 `pdf-lib` / `@pdf-lib/fontkit` 装进仓库根依赖；不把字体文件 / PDF 样例 / 截图 / 隔离 `node_modules` 提交进仓库（都被 `.gitignore` 覆盖：`.cache/`、`scripts/_*`）。
- 不用许可不明的字体；不使用用户真实照片（只用合成 fixtures）；不联网取图（下载字体仅限 `.cache/spike-pdf/fonts/`）。
- 不修改 `pick.ts` / `pickHtml.ts` / `pickReply.ts` 等既有选片代码。
- 不在产品文案 / README 里承诺 PDF 能力；实测前不把目标数字当承诺（宪章 5.6）。
- 不建 `v*` tag、不 push、不归档。
