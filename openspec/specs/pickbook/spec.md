# 规格 · pickbook（PDF 选片册 · 技术选型结论）

> 当前事实规格（2026-12-31 批次 4 · `spike-pdf-pickbook` 归档时建立）。
> 状态：**spike 已定选型（方案 A），产品代码尚未实现**——本域当前只记录评估事实与正式 change 的已定输入；正式「PDF 选片册」change 落地时在此基础上扩展 / 替换为产品规格。
> 核心不变式：**路线 = 隐藏 `BrowserWindow` + 自包含 HTML + `webContents.printToPDF`；零新依赖；单文件 PDF；HTML 选片页保留兜底。**

---

## ① 当前事实

### 选型结论（2026-12-31）

- **方案 A（`webContents.printToPDF`）**：**选定**——隐藏 `BrowserWindow` 加载自包含 HTML（临时文件，不用 data URL）→ `printToPDF`（`printBackground: true`、`preferCSSPageSize: true`）→ 写盘。
- **方案 B（`pdf-lib` + `@pdf-lib/fontkit` + OFL 字体）**：**备选**（仅当 A 在打包环境受阻时回退）。
- 决策矩阵（WorkBuddy 定稿，1–5 分加权）：**A 4.28 / B 4.20**——渲染一致性 20%：4 vs 4.5；体积 20%：4.5 vs 4.5；耗时 15%：4.5 vs 5；分页/编号/水印可控性 15%：4 vs 5；实现复杂度 20%：4.5 vs 3；依赖许可 10%：4 vs 3。硬门槛（微信两平台可预览 + 字体许可可接受）两方案均过；Kill criteria 未触发。
- 评估资产不入库：原型 `scripts/_spike-pdf/`（`scripts/_*` 忽略）、产物 `.cache/spike-pdf/`（`.cache/` 忽略：fixtures 200 / fonts OFL / pkg 隔离依赖 / out 6 份样例 / evidence）。

### 实测事实（spike · 2026-12-31 · Node 24.16.0 / Electron 45.0.0 / Win x64）

- 样例（每方案）：S1 30 张中文 4 页、S2 200 张中文 18 页、S3 30 张中英封面 4 页；A4 竖版 210×297mm、边距 12mm、3×4=12 张/页、图片框 58×43.5mm contain、编号 `#001` 三位零填充跨页连续、水印居中 -30° 16pt opacity 0.20「拾帧 framepick」、页眉（项目 · 客户 / 选片册 · 日期）、页脚（拾帧 · framepick / 第 X / Y 页）；总页数 = 1 + ⌈N/12⌉。
- 体积：A 1.40 / 8.95 / 1.41 MB；B 1.45 / 8.99 / 1.45 MB（图片主导，每张 ≈44.5 KB）。
- 耗时（进程内冷启动，读 fixtures → 写盘；2 次）：A S1 303/292 ms、S2 2418/2439 ms、S3 292/302 ms；B S1 149/154 ms、S2 342/356 ms、S3 154/152 ms（墙钟 A S2 ≈3.0 s / B S2 ≈0.55 s）。「假设目标」（30 张 ≤3 MB / ≤10 s；200 张 ≤15 MB / ≤60 s）6/6 达标。
- 999 张外推（**外推，未实测**）：A 44.73 MB / 85 页 / 12.2 s；B 44.91 MB / 85 页 / 1.8 s。
- 字体内嵌：A = `MicrosoftYaHei-Bold`（FontFile2 376 KB）+ `MicrosoftYaHei`（FontFile2 793 KB）子集；B = `NotoSansSC-Regular/Bold`（FontFile3 85 / 69 KB）子集；两方案 PDF 均自包含。
- 页尺寸：A 594.96×841.92 pt（Chromium 取整）；B 595.28×841.89 pt（精确 A4）。
- 微信真机（人工 gate）：主人 2026-12-31 21:01 反馈「选片册暂时没问题」→ 通过（未逐项记录设备 / 截图）。

### 正式 change 的已定输入（2026-12-31 定稿）

1. **路线**：A、零新依赖；B 留备选。
2. **字体**：系统字体回退链（`Microsoft YaHei` / `PingFang SC` / 无衬线兜底），PDF 子集内嵌；正式 change 可做一次 **A′**（`@font-face` OFL 字体）探针评估许可与安装体积。
3. **版式**：A4 竖版、3×4=12 张/页、封面 6 要素 + 选片说明；>300 张提示「建议分册」（非硬限制）。
4. **图片口径**：复用 `renderForClient`（`maxEdge` ∈ {800,1200,1600} 默认 1200、`JPEG_QUALITY = 72`），水印烘进 JPEG 像素（复用 `watermark.ts`）；PDF 模板不再叠矢量水印。
5. **上限**：维持 `MAX_PHOTOS = 999`；999 张实测若 >30 MB 用「建议分册」提示，不硬砍。
6. **编号**：沿用 `pick_sessions.seq`（1 起，显示 `#001`），与 `pickReply.ts` 同一序列。
7. **导出入口**：`pick:export` 加 `format: 'html' | 'pdf'` 或新增 `pick:export-book`（正式 change 二选一）；HTML 选片页保留为默认 / 兜底；默认文件名 `选片册-<客户>-<token>.pdf`。
8. **生成体验**：进度分段（render → compose → write），取消可用；写盘走临时文件 + rename；HTML 用临时文件（不用 data URL），完成后清理。
9. **打包**：正式 change 必须验证打包后（asar / 生产）隐藏窗口 + `printToPDF`；`webPreferences` 最小权限、禁导航 / 新窗口、`show: false`、用完 `destroy()`。

### 已知风险 / 留白

- A 的系统字体子集嵌入（微软雅黑）有许可注意点；A′ 未实测。
- 方案 B 若回退：`@pdf-lib/fontkit@1.1.1` 对 Noto Sans SC OTF（CFF）`subset:true` 后 Chromium 中文全缺字；需 `fontkit@3.1.1` + 15 行 `encodeStream()` 适配器（实验性）或换 TrueType glyf 字体 / 预子集（均未测）；字体需随应用分发（Regular+Bold 16.8 MB）。
- 999 张未实测；A 的内存峰值未测。

---

## ② 硬约束

1. 路线 SHALL 为 A（`printToPDF`）；正式 change 不引入 `pdf-lib` 等新依赖（B 仅在 A 打包受阻时作为回退，需另行记录）。
2. 产品代码落地前，不得在文案 / README 承诺 PDF 选片册能力；spike 实测数字不得对外表述为承诺（宪章 5.6）。
3. 版式参数（A4 竖版、3×4、编号 3 位零填充连续、页脚「第 X / Y 页」、封面 6 要素）为 spike 实测基线；正式 change 如有偏离需说明。
4. 编号与 `pickReply` 同一序列（`seq`），不新建编号体系。
5. 水印沿现有 `renderForClient` / `watermark.ts` 管线；HTML 选片页保留兜底，不删。
6. 评估资产（原型脚本 / 样例 / 字体 / 隔离依赖）不入库（`scripts/_*`、`.cache/` 忽略）；仓库不新增字体文件。
7. 正式 change 的验证 SHALL 包含打包后（asar）隐藏窗口 + `printToPDF` 冒烟。

---

## ③ 判定 / 验收

- [x] spike 两方案原型可复现（`scripts/_spike-pdf/README.md` 命令 / 环境）；6 份样例 PDF 页数 4/18/4、体积与实测表一致（WorkBuddy 独立复验页数 / 体积）。
- [x] 字体嵌入证据落盘（`evidence/*.fonts.txt` × 6）：A FontFile2 子集、B FontFile3 子集；OFL 许可文件在 `.cache/spike-pdf/fonts/`；仓库无字体文件。
- [x] 微信真机（人工 gate）：主人反馈通过（逐项记录从简）。
- [x] 决策矩阵与结论落档（本文件 + `changes/spike-pdf-pickbook/archive/README.md`）；正式 change 的 10 个输入定稿。
- [x] 边界：`src/**`、`package*.json`、既有 specs 零 diff；`git status` 干净；spike 无 Trae commit。
- [ ] **产品实现（待办）**：正式「PDF 选片册」change 尚未开写（本域后续由该 change 扩展为产品规格）。
