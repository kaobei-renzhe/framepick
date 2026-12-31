# Delta 规格 · pickbook（spike-pdf-pickbook）

> 变更类型：**ADDED（新建能力域 pickbook · spike 期评估契约）**。完整当前事实见 `openspec/specs/pickbook/spec.md`（归档时建立）。
> 状态：待施工（spike）。本 delta 只约束**评估 spike**（选型实验、证据与落档）；正式「PDF 选片册」产品规格由 spike 结论驱动的后续 change 重写/替换本域规格。

---

## ADDED Requirements

### Requirement: PDF 选片册技术选型 spike（二选一对照实验）

系统评估 SHALL 以可运行原型对比两条路线，**同一版式规格、同一样例矩阵**：

- **方案 A**：Electron 主进程隐藏 `BrowserWindow` 加载自包含 HTML（内联 CSS + 内联图片），`webContents.printToPDF` 导出 PDF；
- **方案 B**：`pdf-lib` + `@pdf-lib/fontkit` + 内嵌 OFL 许可 CJK 字体（子集嵌入）直接绘制 PDF。

评估维度 SHALL 覆盖：字体许可与嵌入、中英文渲染、分页 / 编号 / 水印正确性、文件体积、生成耗时、微信真机预览、实现复杂度与依赖影响。
spike 施工 SHALL NOT 修改仓库受版本控制的文件（`src/**`、`package.json`、`package-lock.json`、既有 specs）；原型脚本 SHALL 放 `scripts/_spike-pdf/`、产物 SHALL 放 `.cache/spike-pdf/`（均被 `.gitignore` 忽略，不入库）；方案 B 的依赖 SHALL 安装在隔离目录 `.cache/spike-pdf/pkg/`。

#### Scenario: 两方案产出同矩阵样例

- **WHEN** 分别运行方案 A 与方案 B 原型（输入同一 fixtures 与同一版式参数）
- **THEN** 各产出 3 份 PDF（30 张中文 / 200 张中文 / 30 张中英封面）；`git status` 无受版本控制文件变化；`package.json` / `package-lock.json` 无 diff

### Requirement: 样例矩阵与版式规格

spike SHALL 产出以下样例（每方案各一份，共 6 份）：**S1** 30 张中文、**S2** 200 张中文、**S3** 30 张中英封面。
版式 SHALL 满足：A4 竖版（210×297mm），页边距 12mm；**封面 1 页**（品牌字标「拾帧 framepick」、标题「选片册」/ “Selection Book”、客户名、项目/批次名、日期、张数、选片说明）；**图版页 3 列 × 4 行**（每页最多 12 张）；每张图片按比例完整显示（contain，不裁切、不溢出），下方清晰编号（3 位零填充，`001` 起，跨页连续、无重复无跳号）；图片上叠加可见水印（半透明文字，两方案同一位置/角度）；图版页页眉（项目名 · 客户名）与页脚（品牌 + 「第 X / Y 页」）；图片不得跨页断裂，总页数 = 1 + ⌈N / 12⌉。
合成样例图 SHALL 自身带可辨识编号（如烘入 “PHOTO nnn”）与区分度高的画面，便于核对顺序、清晰度与水印；fixtures 生成 SHALL 确定性（固定种子）。

#### Scenario: 样例版式与编号核对

- **WHEN** 打开 200 张中文样例 PDF（S2）
- **THEN** 总页数 18（封面 1 + 图版 17）；编号 001–200 连续且与图片内烘入编号一致；水印无缺失；无图片跨页或溢出；中英封面样例（S3）中英文均正常显示无缺字

### Requirement: 字体许可与嵌入核查

每份样例 PDF SHALL 记录实际使用字体名、来源（系统字体 / 内嵌 OFL 字体文件）、许可判断与是否内嵌（子集）：

- 方案 A：记录 Chromium 打印时嵌入的字体（Windows 预期微软雅黑、macOS 预期苹方）与是否子集；注明系统字体嵌入的许可注意点与「改用 `@font-face` 加载 OFL 字体」的替代路径；
- 方案 B：SHALL 使用 SIL OFL 1.1 字体（Noto Sans SC 或思源黑体 Source Han Sans SC），记录字体文件名 / 大小 / 许可文件，并以子集方式嵌入。

spike SHALL NOT 使用许可不明的字体、SHALL NOT 把字体文件或字体子集产物提交进仓库；核查证据 SHALL 落盘 `.cache/spike-pdf/evidence/`。

#### Scenario: 字体证据

- **WHEN** 检查任一方案产出的 PDF
- **THEN** 交付说明给出字体名、是否内嵌（子集）、来源与许可判断；方案 B 的字体来自 `.cache/spike-pdf/fonts/` 且可指出许可文件；仓库无字体文件

### Requirement: 实测口径（体积 / 耗时；目标为假设，待验证）

spike SHALL 记录 6 份样例的体积（KB/MB）与生成耗时（ms）；耗时口径：同机、冷启动、从读入 fixtures 到 PDF 写盘完成，每份至少跑 2 次并记录两次数值（注明取哪次 / 中位数）；表格 SHALL 记录 Node / Electron 版本。
`假设，待验证` 的目标：体积 30 张 ≤ 3 MB、200 张 ≤ 15 MB；耗时 30 张 ≤ 10 s、200 张 ≤ 60 s。超目标 SHALL 如实记录并说明原因与优化方向。
999 张（现有 `MAX_PHOTOS`）的体积 / 页数 / 耗时 SHALL 由 200 张实测线性外推给出预测，并标注「外推，未实测」。
目标数字在实测前 SHALL NOT 进入产品文案或对外声明（宪章 5.6）。

#### Scenario: 数据表

- **WHEN** 汇总实测
- **THEN** 数据表每方案 × 每样例一行：方案 / 样例 / 耗时 ms（两次）/ 体积 MB / 页数 / 嵌入字体 / 达标与否；另附 999 张外推行（标「外推，未实测」）

### Requirement: 微信真机预览验证（人工 gate）

样例 SHALL 经微信在 **iPhone 微信** 与 **Android 微信** 上真机验证「直接打开预览」：发送到文件传输助手 → 点开 → 等待加载 → 上下滑翻页。必测 S1 与 S2（A/B 共 4 份；S3 可选）。
记录字段：设备 + 系统 + 微信版本 / 样例 / 能否直接打开预览 / 首屏加载（体感秒，估）/ 页数显示是否正确 / 中文渲染（正常 / 乱码 / 缺字方框）/ 水印是否可见 / 编号是否清晰 / 翻页是否顺畅 / 异常提示原文；截图存 `.cache/spike-pdf/wechat/<方案>-<样例>-<iphone|android>.png`。
「能直接打开预览、中文渲染正常、页数正确、水印无缺失/错位、编号清晰」为通过；否则该方案不通过。真机验证由主人人工执行（Trae 不代做），结果由 WorkBuddy 记入归档。

#### Scenario: 真机通过与否

- **WHEN** 主人在 iPhone 与 Android 微信中打开 S1 与 S2 样例（A/B）
- **THEN** 每份每设备记录通过与否与截图文件名；任一设备打开失败或渲染异常即该方案不通过

### Requirement: 决策矩阵、Kill criteria 与选型落档

决策 SHALL 分两级：**硬门槛**（① iPhone 与 Android 微信均可直接预览且渲染正确；② 字体许可可接受）不过即淘汰；两方案均过硬门槛时按权重打分（每项 1–5 分）：中英渲染与跨平台一致性 20%、体积 20%、生成耗时 15%、分页/编号/水印可控性 15%、实现复杂度与维护成本 20%、依赖与许可影响 10%。
**Kill criteria**：若两方案都过不了微信门槛 → 否决 PDF 路线，转「图片长图」备选（另行开 change 评估），归档 SHALL 记录否决证据。正式 change 只实现被选中的一条路线（不并存两套）。
选型结论、实测表、微信记录、决策矩阵与正式 change 输入 SHALL 写入 `openspec/changes/spike-pdf-pickbook/archive/README.md`（由 WorkBuddy 归档时写）；归档时 SHALL 建立 `openspec/specs/pickbook/spec.md`（spike 评估事实）。选型落档前 SHALL NOT 在产品文案 / README 对外承诺 PDF 选片册能力。

#### Scenario: 结论落地

- **WHEN** spike 完成并归档
- **THEN** `archive/README.md` 含：结论（推荐方案或触发 Kill criteria）/ 实测表 / 微信记录 / 矩阵得分 / 正式 change 已定输入与遗留问题；`openspec/specs/pickbook/spec.md` 建立；无产品代码 diff
