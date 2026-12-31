# 归档说明 · spike-pdf-pickbook（批次 4 · 前置：PDF 选片册技术路线二选一）

**归档日期**：2026-12-31
**施工方**：Trae（本地产物：`scripts/_spike-pdf/` 7 文件 + `.cache/spike-pdf/`；**无 commit**——评估型 spike 不改受版本控制文件）
**提案方 / 验收方**：WorkBuddy（四件套 `2fe020b`；验收含产物核对、独立页数/体积复验、抽看渲染截图、字体证据核阅）
**结果**：**10/10 条验收通过**。硬门槛：A、B 均过（主人 2026-12-31 21:01 微信真机反馈「选片册暂时没问题」；逐项设备记录从简，见观察）
**选型结论**：**采用方案 A —— Electron `webContents.printToPDF`（隐藏 `BrowserWindow` 渲染自包含 HTML）** 作为正式「PDF 选片册」实现路线；方案 B 留作备选（仅当 A 在打包环境受阻时回退）。

---

## 结论摘要（先看这个）

- **硬门槛**：A、B 均过。微信真机：主人反馈「没问题」；字体许可：A = 系统字体子集嵌入（微软雅黑 Regular+Bold，注意点见下，可切 OFL 变体）；B = Noto Sans SC（OFL 1.1）干净。
- **实测**：两方案体积几乎相同（图片主导）——200 张 8.95 vs 8.99 MB、30 张 1.40 vs 1.45 MB；耗时 B 快约 7 倍（200 张 2.42 s vs 0.34 s，墙钟 3.0 s vs 0.55 s），**但两者都远低于「假设目标」**（≤15 MB / ≤60 s），差距不构成决策因素。
- **决胜点在复杂度与依赖**：A 零新依赖、HTML/CSS 迭代快、与现有自包含 HTML 选片页（`pickHtml.ts`）同栈；B 要加 `pdf-lib` + `fontkit` 两个依赖、自建整套坐标排版引擎（原型 353 行 vs A 240 行），且官方 `@pdf-lib/fontkit@1.1.1` 对 Noto Sans SC OTF（CFF）子集嵌入有 bug（Chromium 中文全缺字），需用 `fontkit@3.1.1` + 15 行实验适配器绕过，并需随应用分发 CJK 字体（Regular + Bold 16.8 MB，或预子集承担缺字风险）。
- **矩阵**（WorkBuddy 定稿）：**A 4.28 vs B 4.20**（6 维加权，见下）。
- 正式 change 的 10 个待定输入已逐条定稿（见「正式 change 输入」）。

---

## 本地产物（均不入库：`scripts/_*` 与 `.cache/` 被 `.gitignore` 忽略）

| 路径 | 内容 |
| --- | --- |
| `scripts/_spike-pdf/` | `README.md`（环境/命令/版式参数）、`layout.mjs`（84 行：共用样例矩阵与版式常量）、`fixtures.mjs`（76：200 张确定性合成图，SEED=20261231）、`optA-print.mjs`（240：方案 A）、`optB-pdflib.mjs`（353：方案 B）、`check-fonts.mjs`（150：字体内嵌核查）、`measure.mjs`（200：实测采集） |
| `.cache/spike-pdf/fixtures/` | `photo-001.jpg … photo-200.jpg`（1600×1200 q85，烘「PHOTO nnn」+ 右下 `#nnn`） |
| `.cache/spike-pdf/fonts/` | `NotoSansSC-Regular.otf`（8,331,336 B）/ `NotoSansSC-Bold.otf`（8,543,168 B）/ `OFL.txt`（4,388 B） |
| `.cache/spike-pdf/pkg/` | 隔离依赖：`pdf-lib@1.17.1`、`@pdf-lib/fontkit@1.1.1`、`fontkit@3.1.1`（仓库 `package*.json` 无 diff） |
| `.cache/spike-pdf/out/` | 6 份样例 PDF：`spike-{A,B}-{30-zh,200-zh,30-bi}.pdf` |
| `.cache/spike-pdf/evidence/` | `measure.md` / `measure.json`、`fonts-summary.json`、6 份 `*.fonts.txt`、`run-*.json`（各次计时原始数据） |
| `.cache/spike-pdf/wechat/` | 真机截图目录（**空**——主人反馈从简，未留截图） |
| 桌面 `拾帧_PDF选片册spike_4份.zip` | 送测用 4 份 PDF 的打包副本（17.6 MB，本地副本不入库） |

**环境**：Node v24.16.0 · Electron 45.0.0 · sharp 0.35.5 · win32 x64 · 20 逻辑核（i7-12700KF）；固定样例元数据：客户「林小满」、项目「冬日街拍」、日期「2026-12-31」。

**统一版式参数（两方案共用）**：A4 竖版 210×297mm、边距 12mm；封面 1 页（品牌字标「拾帧 framepick」、标题「选片册」/ S3 加 “Selection Book”、客户、项目、日期、张数、选片说明）；图版页 3 列 × 4 行（12 张/页）、图片框 58×43.5mm（contain）、图下编号 `#001` 三位零填充跨页连续、图片上叠水印（居中、-30°、「拾帧 framepick」、16pt、opacity 0.20）、页眉（项目 · 客户 / 选片册 · 日期）、页脚（拾帧 · framepick / 第 X / Y 页）。总页数 = 1 + ⌈N/12⌉ → 4 / 18 / 4。

---

## 实测数据（T5；耗时口径：进程内冷启动「读 fixtures → PDF 写盘完成」；每份独立进程 2 次）

| 方案 | 样例 | 耗时1 (ms) | 耗时2 (ms) | 墙钟1/2 (ms) | 体积 | 页数 | 嵌入字体（子集） | 假设目标 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- | --- |
| A | S1 · 30 张中文 | 303 | 292 | 868 / 855 | 1.40 MB | 4 | `AAAAAA+MicrosoftYaHei-Bold`（FontFile2 376 KB）+ `BAAAAA+MicrosoftYaHei`（FontFile2 793 KB） | 达标 |
| A | S2 · 200 张中文 | 2418 | 2439 | 3024 / 3032 | 8.95 MB | 18 | 同上（794 KB） | 达标 |
| A | S3 · 30 张中英 | 292 | 302 | 848 / 846 | 1.41 MB | 4 | 同上 | 达标 |
| B | S1 · 30 张中文 | 149 | 154 | 383 / 351 | 1.45 MB | 4 | `NotoSansSC-Regular-4402`（FontFile3 85 KB）+ `NotoSansSC-Bold-6660`（69 KB） | 达标 |
| B | S2 · 200 张中文 | 342 | 356 | 545 / 560 | 8.99 MB | 18 | 同上（86 KB / 69 KB） | 达标 |
| B | S3 · 30 张中英 | 154 | 152 | 351 / 347 | 1.45 MB | 4 | 同上（87 KB / 71 KB） | 达标 |

- 「假设，待验证」目标：30 张 ≤ 3 MB / ≤ 10 s；200 张 ≤ 15 MB / ≤ 60 s → **6/6 达标**。数字为实测，实测前不得对外表述为承诺（宪章 5.6）。
- 体积结构：图片主导（200 张 ≈ 8.8 MB）；字体子集 A ≈ 1.17 MB、B ≈ 0.155 MB（被图片淹没）。
- 页尺寸：A 594.96 × 841.92 pt（Chromium 取整）/ B 595.28 × 841.89 pt（精确 A4）；差 0.3 pt ≈ 0.1 mm，无感。
- 逐份校验：6/6 页数正确（4/18/4）、图片对象数 = 张数（30/200/30）、字体全部内嵌、编号 001–200 连续（图上烘入编号与图下编号逐张对应）。

### 999 张线性外推（**外推，未实测**；按 200 张 × 4.995）

| 方案 | 张数 | 体积 | 页数 | 耗时 |
| --- | ---: | ---: | ---: | ---: |
| A | 999 | 44.73 MB | 85 | 12,183 ms |
| B | 999 | 44.91 MB | 85 | 1,778 ms |

→ 正式实现复用现有导出图片口径（`maxEdge` 默认 1200、`JPEG_QUALITY = 72`）后，单张体积预计比 spike fixtures（1600×1200 q85，≈44.5 KB/张）更小；正式 change 需实测 999 张场景。

---

## 字体许可与嵌入证据（T5）

- **方案 A**：Chromium `printToPDF` 把所用字体**子集嵌入**（`FontFile2` = TrueType 子集）：`MicrosoftYaHei` 793 KB + `MicrosoftYaHei-Bold` 376 KB（合计 ≈ 1.17 MB，6 份一致）。PDF 自包含，客户设备无该字体也能正确显示。
  - 许可注意点：微软雅黑为 Windows 系统字体，PDF 内嵌子集属常见打印行为，但再分发/编辑层面的 EULA 边界不如 OFL 干净；macOS 上将嵌入苹方（同理）。**替代路径 A′**：模板用 `@font-face` 加载 `.cache` 里的 OFL 字体（换字体来源即可，不改路线），代价是随应用分发字体文件（Regular + Bold 16.8 MB，或 woff2/预子集）。默认按 A 实现，A′ 作为正式 change 内的可选验证。
- **方案 B**：字体来自 `.cache/spike-pdf/fonts/NotoSansSC-*.otf`（**SIL OFL 1.1**，`OFL.txt` 4,388 B 随存），`embedFont(..., { subset: true })` 子集嵌入（`FontFile3` = CFF 子集，85 KB / 69 KB）。
  - ⚠️ **关键坑**：官方 `@pdf-lib/fontkit@1.1.1` 对 Noto Sans SC OTF（CFF/CID-keyed）`subset:true` 后，Chromium/PDFium 里中文全部缺字（拉丁/数字正常）；不 subset 则单文件 +16.8 MB。Trae 改用同作者 `fontkit@3.1.1` 做子集引擎 + 15 行 `encodeStream()` 适配器（monkey-patch `font.createSubset`，仅实验用途）→ 渲染恢复正常、子集 ~155 KB。若未来选 B 需正式化并锁版本（或换 TrueType glyf 字体 / 固定预子集，均未测）。

---

## 微信真机预览（T6 · 人工 gate）

- 送测：4 份（`spike-{A,B}-{30-zh,200-zh}.pdf`），另附 zip 副本；建议顺序先 S1 后 S2、A/B 交替。
- 结果：**主人 2026-12-31 21:01 反馈「选片册暂时没问题」→ 判定通过**（硬门槛 ① 达成）。
- 未逐项留档：设备型号 / 系统与微信版本 / 每份的页数·中文·水印·编号·翻页逐项记录 / 截图（`.cache/spike-pdf/wechat/` 为空）。记入观察，非阻塞。

---

## 决策矩阵（T7 · WorkBuddy 定稿，每项 1–5 分）

硬门槛：① 微信两平台可预览且渲染正确 → A/B 均过（主人反馈通过）；② 字体许可可接受 → A 可接受（注意点有 OFL 替代路径）、B 干净。→ 进入加权。

| 维度（权重） | A | B | 依据 |
| --- | ---: | ---: | --- |
| 中英渲染与跨平台一致性（20%） | 4 | 4.5 | A：Chromium 排版质量好、PDF 自包含；但 Win 微软雅黑 / mac 苹方 → 两平台出的文件字形不同（各自自包含）。B：固定 Noto Sans SC 子集，Win/mac 逐像素一致。 |
| 体积（20%） | 4.5 | 4.5 | 200 张 8.95 vs 8.99 MB、30 张 1.40 vs 1.45 MB（差 <4%）；999 外推 44.7 vs 44.9 MB。基本持平。 |
| 生成耗时（15%） | 4.5 | 5 | 200 张 2.42 s vs 0.34 s（墙钟 3.0 vs 0.55 s）；均远低于 60 s 目标，B 的 7 倍优势不影响可行性。 |
| 分页 / 编号 / 水印可控性（15%） | 4 | 5 | 两者实测页数/编号/水印均正确；A 分页由 CSS 固定页容器 + `break-after` 决定（页尺寸取整 594.96×841.92），B 逐页坐标绘制精确 A4。 |
| 实现复杂度与维护成本（20%） | 4.5 | 3 | A：零依赖、HTML/CSS 迭代快、可同时出 HTML 兜底页；代价是隐藏窗口生命周期 + 打包后路径待验证。B：自建排版引擎（353 vs 240 行原型）、2 个新依赖、官方 fontkit 子集 bug 的适配器（实验性）。 |
| 依赖与许可影响（10%） | 4 | 3 | A：无新依赖；系统字体子集嵌入有许可注意点（可切 A′）。B：字体 OFL 干净，但需随应用分发 16.8 MB 字体（或预子集）+ 新增依赖。 |
| **加权合计** | **4.28** | **4.20** | A：0.80+0.90+0.675+0.60+0.90+0.40；B：0.90+0.90+0.75+0.75+0.60+0.30 |

**推荐：方案 A（`webContents.printToPDF`）**。理由：两者都过硬门槛且性能体积达标；A 的零依赖、HTML/CSS 迭代速度、与现有 HTML 选片页同栈在持续维护上占优，B 的耗时分领先不改变结论（2.4 s 已足够快）。Kill criteria 未触发（未否决 PDF 路线）。

---

## 正式 change 输入（T8 · 10 问答案，供「PDF 选片册」正式 change 直接采用）

1. **路线与依赖**：**A**（隐藏 `BrowserWindow` + 自包含 HTML + `printToPDF`）；**不新增依赖**（`package*.json` 无 diff）。B 留备选（若打包环境隐藏窗口受阻 → 回退 B：`pdf-lib` + `fontkit@3.1.1` 适配器 + OFL 字体，原型可复用）。
2. **字体**：A 系统字体回退链 `"Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif`；PDF 内嵌子集（实测 ≈1.17 MB，自包含）。正式 change 内做一次可选 **A′** 探针（`@font-face` OFL 字体）评估许可与安装体积；默认按系统字体实现。
3. **版式**：A4 竖版 210×297mm、边距 12mm、**3×4 = 12 张/页**（200 张 18 页，真机无异议）；封面 6 要素 + 选片说明；页眉/页脚按 spike 参数。999 张 ≈ 85 页偏长 → 导出对话框在 >300 张时提示「建议分册」（非硬限制）。
4. **压缩口径**：**复用现有 `renderForClient`**（`src/main/pick.ts`：`maxEdge ∈ {800,1200,1600}` 默认 1200、`JPEG_QUALITY = 72`、`MAX_PHOTOS = 999`）产出的已加水印 JPEG 作为 PDF 图片源；1200 长边在 58×43.5mm 图框下 ≈ 520 DPI，打印足够；实测数字由正式 change 回填。
5. **上限**：维持 `MAX_PHOTOS = 999`；999 张外推 44.7 MB / 85 页 / 12.2 s（外推未实测）→ 正式 change 实测 999 张，若 > 30 MB 以「建议分册」提示处理，不硬砍上限。
6. **水印**：**复用 `renderForClient` / `watermark.ts` 把水印烘进 JPEG 像素**（与 HTML 选片页同一样式：logo / 文字 / 样式预设），PDF 模板不再叠矢量水印（避免可选中复制）；spike 的矢量叠加（居中 -30°、16pt、opacity 0.20）仅用于验证渲染。
7. **编号与回传**：PDF 编号 = `pick_sessions` 序号（`seq`，1 起，显示 `#001` 三位零填充），与 `pickReply.ts` 同一序列，不新建编号体系；批次 4「编号回传解析」扩展直接沿用。
8. **与现有导出**：倾向 `pick:export` 增加 `format: 'html' | 'pdf'`（复用现有进度/取消/写盘模式）或新增 `pick:export-book` 通道（正式 change 二选一定）；**HTML 选片页保留为默认/兜底**；默认文件名 `选片册-<客户>-<token>.pdf`；默认保存目录沿用导出对话框现状。
9. **生成体验**：进度按阶段（`render` 逐张渲染水印图 → `compose` 写 HTML / `printToPDF` → `write`），复用 `pick:export-progress` 扩 phase；取消：渲染阶段中止循环、打印阶段销毁窗口或丢弃结果；写盘走临时文件 + rename（参考 `writePickHtml`，不留半截 PDF）；内存：**临时 HTML 文件**（放导出目录或 `os.tmpdir()`，不用 data URL；200 张 HTML ≈ 12 MB、999 张 ≈ 60 MB，完成后清理）。
10. **打包可行性**：正式 change 必须验证**打包后（asar、生产模式）**隐藏窗口 + `printToPDF` 可用（spike 仅 dev 验证）；`webPreferences` 最小权限（`nodeIntegration: false`、`contextIsolation: true`、`sandbox: true` 或等价最小集）、禁导航 / 新窗口、`show: false`、用完 `destroy()`。

---

## 验收证据（10 条）

| # | 条款 | 结果 |
| --- | --- | --- |
| 1 | 原型可复现 | ✅ `scripts/_spike-pdf/` 7 文件 + `README.md`（环境、命令、字体下载源、版式参数）；`fixtures.mjs` 固定种子 20261231；`git status` 干净、HEAD 仍 `2fe020b`、`src/**` / `package*.json` / `package-lock.json` 零 diff |
| 2 | 样例矩阵齐 | ✅ 6 份在 `.cache/spike-pdf/out/`；独立用 pdf-lib 复验页数 4/18/4、体积与 `measure.md` 一致；封面 6 要素、3×4 网格、编号 `#001`–`#200` 连续且与图上烘入 `PHOTO nnn` 对应、水印、页眉页脚齐全（抽看 A/B 图版页、A 封面、B 中英封面截图复核） |
| 3 | 渲染正确 | ✅ 抽看渲染：中文无乱码/缺字，S3 英文正常，两方案页数一致 |
| 4 | 字体证据 | ✅ `evidence/*.fonts.txt` × 6 + `fonts-summary.json`：A `MicrosoftYaHei(-Bold)` FontFile2 内嵌子集（376 KB + 793 KB）；B `NotoSansSC-Regular/Bold` FontFile3 内嵌子集（85 KB / 69 KB）；OFL.txt 在 `.cache/spike-pdf/fonts/`；仓库无字体文件 |
| 5 | 实测数据 | ✅ 6 行表（耗时 2 次 / 墙钟 / 体积 / 页数 / 字体 / 达标）+ 999 外推（标「外推，未实测」）；6/6 达标；目标标「假设，待验证」 |
| 6 | 微信真机 | ⚠️ **从简**：主人 21:01 反馈「选片册暂时没问题」→ 通过；未逐项记录设备/版本/截图（`.cache/spike-pdf/wechat/` 空）——记入观察，非阻塞 |
| 7 | 决策落档 | ✅ 硬门槛（均过）→ 6 维加权（A 4.28 / B 4.20）→ 推荐 **A**；Kill criteria 未触发 |
| 8 | 正式 change 输入 | ✅ 10 问逐条定稿（上节） |
| 9 | 边界 | ✅ 无新依赖进 `package*.json`；不改 `src/**` 与既有 specs；无 tag / 无 push；样例/字体/隔离 `node_modules`/截图全在被忽略目录 |
| 10 | 交付与归档 | ✅ 本文件 + `openspec/specs/pickbook/spec.md` 新建域 + `project.md`（能力域 12→13）；一个 commit（「批次 4 · PDF spike」），WorkBuddy push 两分支 |

---

## 观察与后续（非阻塞）

- **真机记录从简**：硬门槛判定仅凭主人一句「没问题」，无设备/版本/截图明细；如后续正式 change 发布前需更严的真机矩阵，可在正式 change 的走查里补一次。
- **方案 A 的字体许可注意点**：微软雅黑子集嵌入为 Chromium 打印默认行为；A′（`@font-face` OFL）未实测，正式 change 若采用需关注安装体积（Regular+Bold 16.8 MB）或 woff2/预子集方案。
- **方案 B 的 fontkit 子集 bug**：`@pdf-lib/fontkit@1.1.1` 对 CFF OTF 子集失效；`fontkit@3.1.1` + 适配器为实验性绕过（monkey-patch），若回退 B 需锁版本并把适配写进正式代码与测试。
- **999 张 44.7 MB / 85 页**为线性外推，正式实现换 `maxEdge=1200 / q72` 后预计更小；仍需实测。
- **A 的 printToPDF 耗时**（200 张 2.42 s）比 B 慢 7 倍，但均在目标内；内存峰值未测（999 张临时 HTML ≈ 60 MB 文本，正式 change 关注）。
- 页尺寸 A 594.96×841.92（Chromium 取整）vs 精确 A4 595.28×841.89：差 0.1 mm，无感。
- `.cache/spike-pdf/tmp/pdf-shots/` 里有 Trae 自检用的 9 张渲染截图（A/B 封面与图版），未纳入验收材料。
- 桌面 `拾帧_PDF选片册spike_4份.zip` 为本地送测副本；样例原文件在 `.cache/spike-pdf/out/`。

---

## 对后续批次的意义

- 正式「PDF 选片册」change 可直接按「正式 change 输入」10 条开工：路线 A、零新依赖、`renderForClient` 复用、`pick:export` 格式化、编号沿用 `seq`、临时文件 + rename。
- 批次 4 的其余项（项目 + 成片回填 / `pickReply` 编号回传 / 交付增强 / i18n 预留）与 PDF 选片册共享「项目与选片单」上下文，开工顺序建议：正式 PDF 选片册（依赖最少、可独立交付）→ 项目 + 成片回填（schema 11）→ `pickReply` 扩展 → 交付增强。
- 本域 `pickbook` 规格当前记录的是 spike 评估事实；正式 change 落地时以其产品规格替换/扩展。
