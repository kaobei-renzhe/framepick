# 施工单 · refine-app-icon-multires

> ⚠️ **待施工（Trae）**。开工前先读 `AGENTS.md`、`openspec/project.md`、`openspec/constitution.md`、`openspec/specs/brand-identity/spec.md`、`openspec/specs/theme-token/spec.md`、`openspec/specs/platform-packaging/spec.md`、`openspec/specs/workspace-ux/spec.md` 与本 change 的 `proposal.md`、三份 specs delta。
> 视觉基准（主人 2026-12-28 已认可）：`E:/workbuddy_store/工作/拾帧icon精修预览/index.html` 与 `E:/workbuddy_store/工作/拾帧icon精修预览/out/*.png`。
> 施工顺序按 ①→⑥ 推进，**T13 切 `package.json` 必须放在最后**，避免中途构建产物不一致。

---

## ① 分档视觉重构

- [ ] **T1 · 断点收敛**：`scripts/gen-final-icons.mjs` 将 `detailFor(size)` 从 3 档改为 2 断点：`size >= 64 ? 'full' : size >= 48 ? 'mid' : 'compact'`。完成条件：16/24/32 走 compact，48 走 mid，≥64 走 full。
- [ ] **T2 · `full` 档零改动**：`full` 直接复用现行 `content(size, ox, oy, 2)`（含匣壁渐变投影、内高光、井、三张带白边与山形的拍立得、井内顶条），逻辑不得微调。完成条件：生成的 `build/icon.png`(512) 与 `build/icon-win.png`(512) 相对 `HEAD` 像素完全一致（可先用 `sharp(...).raw()` 逐字节比对）。
- [ ] **T3 · `mid` 档（48px）**：保留匣壁渐变 + 深灰井 `WELL #2A2E36`，按现行坐标画三张完整拍立得（蓝 `-17°`、黄 `14°`、红 `-1°`），但**去掉**山形剪影、匣内高光描边与井内顶条、匣壁外投影。完成条件：48px 蓝/黄/红最长连续 run 分别 ≥3px（方案实测 4/16/16）。
- [ ] **T4 · `compact` 档（≤32px）**：只画 INK `#14161B` 外壳 + 三色扇面，删除冷白匣、深灰井、翼卡整圈白边、半透明投影；归一化坐标（乘 `size` 后加 `ox/oy`）：
  - 蓝 `#5B9FE8`：`x=0.07, y=0.15, w=0.45, h=0.45, rot=-17°`（中心旋转）
  - 黄 `#F5C344`：`x=0.48, y=0.13, w=0.45, h=0.45, rot=14°`
  - 红 `#F2604A`：`x=0.26, y=0.24, w=0.44, h=0.48, rot=-1°`
  - 拍立得白下巴：`x=0.26, y=0.72, w=0.44, h=0.10, fill=#F7FAFC, rx=0.006*size`（16px 时 1.6px ≥1px）
  完成条件：像素实测 16px `7/7/7`、24px `10/11/11`、32px `14/15/15`（蓝/黄/红最长连续 run，允许 ±1px 抗锯齿浮动，三色均须 ≥2px）。
- [ ] **T5 · macOS 留白收敛**：`macIcon()` 的超椭圆外缩 `inset = P * (100 / 1024)` 改为 `P * (70 / 1024)`（内容区自身 10% 匣壁内缩保留，不再叠加额外一层自绘留白）；Windows 仍为满铺 `rx = P*0.17`，所有 PNG 保持 RGBA 且四角 `alpha = 0`。完成条件：`build/icon-mac.png`(1024) 比现状图形占比增大，无嵌套双层留白。

## ② 单色版

- [ ] **T6 · 三阶灰 SVG**：`winIcon(512)` 生成 `icon-mono.svg` 时不再用单一 `#9AA0AA` 替换三色，改为蓝 `#5B9FE8 → #5F6878`、黄 `#F5C344 → #9AA0AA`、红 `#F2604A → #D6DCE4`，下巴仍 `#F7FAFC`。完成条件：`icon-mono.svg` 中无 `#9AA0AA` 统一替色，三阶灰对 INK 对比度 ≥3.22:1。
- [ ] **T7 · 三阶灰 PNG**：`icon-mono.png` 改由该三阶灰 SVG 光栅化，不再用 `sharp(...).greyscale()`。完成条件：32px 单色版靠位置 + 遮挡 + 白下巴可辨「叠片」，不是一团灰。

## ③ 多分辨率容器封装

- [ ] **T8 · 新增 `scripts/pack-icons.mjs`**：零新增依赖，仅用已装的 `sharp` + Node `Buffer` 手写 ICO / ICNS 头；`readPng(dir,size)` 统一 `.ensureAlpha().png({compressionLevel:9})` 并断言 `width === size && height === size && channels === 4`。完成条件：纯 Node 在 win32 与 macOS 均可确定性运行，不调用 `iconutil` / `actool`。
- [ ] **T9 · `buildIco()`**：从 `build/icons/{16,24,32,48,64,128,256}.png` 原样封装 7 帧 32bit RGBA PNG；ICONDIR 6B + 每帧 16B，256 的宽/高字节写 `0`；512 不进 ICO。输出 `build/icon.ico`。完成条件：`getIcoMaxSize === 256`，7 帧尺寸齐全。
- [ ] **T10 · `buildIcns()`**：从 `build/icons-mac/*.png` 原样封装 11 chunk，Apple 标准 OSType：`icp4=16, icp5=32, icp6=64, ic07=128, ic08=256, ic09=512, ic10=1024, ic11=32, ic12=64, ic13=256, ic14=512`；每 chunk 8B 头（`ostype` ASCII + BE32 `8 + png.length`），文件头 `icns` + BE32 总长。输出 `build/icon.icns`。完成条件：容器可由 `iconutil --convert iconset` 在 macOS 反解（真机验真）。
- [ ] **T11 · 生成器接线**：`gen-final-icons.mjs` 末尾调用 `buildIco()` 与 `buildIcns()`，继续同步重生成 `build/icon.png`、`icon-win.png`、`icon-mac.png`、`icon-mono.png/svg` 与两套分档目录；`package.json` scripts 增加 `"gen:icons": "node scripts/gen-final-icons.mjs"`、`"check:icon": "node scripts/check-icon.mjs"`。完成条件：`npm run gen:icons` 一键产出全部资产，提交生成的二进制文件（含新增 `.ico` / `.icns`）。

## ④ 应用内 Logo 同源与无障碍

- [ ] **T12 · `Logo.tsx` 收敛**：`src/renderer/src/components/Logo.tsx` 的几何坐标与色值对齐 `build/icon.svg`（卡纸 `#F6EEDB` → `#F7FAFC`，保留 `detailed = size >= 44` 阈值与 INK/PAPER/WELL/三原色 HEX）；`LogoProps` 增加 `decorative?: boolean = false`，为 true 时**不输出** `role="img"` 与 `aria-label="拾帧"`；**禁止**添加 `aria-hidden` 或 `inert`（AGENTS.md Never #9、`check-ui-guards.mjs` 静态守卫）。`Welcome.tsx` 238/287 行附近两处紧邻同名可见文字的 `<Logo>` 传 `decorative`。完成条件：`check:ui-guards` 全绿，读屏只播报一次「拾帧」。

## ⑤ 验收守卫与 CI

- [ ] **T13 · 新增 `scripts/check-icon.mjs`**（仅依赖 `sharp`，六组判定）：
  1. 解析 `icon.ico` / `icon.icns` 帧清单，逐帧与 `build/icons/*`、`build/icons-mac/*` 比较 RGBA 像素哈希；断言 `package.json` 两个 `icon` 字段指向容器且 `build/icon.png` 存在。
  2. RGBA 归类三原色（alpha≥128，RGB 距离 ≤90），求面积、最大 4-连通分量、最长 row run；断言 ≤32 档三色 `ccMax >= 4 && maxRun >= 2`，≥48 档 `maxRun >= 3`。
  3. 红卡最大连通区 bbox 满足 16≥5×5、24≥7×7、32≥9×9，其下方 1–3px 内有 ≥1px 连续近白下巴。
  4. 各档三色归一化重心与 512 基准 `|Δx|,|Δy| <= 0.05`，检查蓝最左 / 黄最右 / 红居中的遮挡顺序。
  5. `icon-mono.svg` / `.png` 无 `#9AA0AA` 统一替色残留；`--board` 模式输出 16/24/32/48/64/512 横排、纯黑剪影、灰度、红绿色盲模拟到 `.cache/icon-check/`（色盲模拟仅人工检视，不设硬失败）。
  6. 输出可读 PASS/FAIL 报告，任一硬判定失败则以非零码退出。
- [ ] **T14 · CI 接线**：`.github/workflows/build.yml` 在 `UI guards` 后、`Build installer` 前插入 `npm run check:icon`；`.github/workflows/build-mac.yml` 在 `Verify native modules (darwin-arm64)` 后、`Build dmg` 前插入同样一步。完成条件：两条 workflow YAML 语法正确，步骤顺序无误。

## ⑥ 配置切换与全量验证（最后执行）

- [ ] **T15 · 切打包配置**：`package.json` 的 `build.win.icon` 改为 `"build/icon.ico"`、`build.mac.icon` 改为 `"build/icon.icns"`；其余字段（含 `appId`、`productName`、`nsis`、`dmg`）不动。完成条件：此时 `check:icon` 已全绿，才允许改此两行。
- [ ] **T16 · 全套校验**：`npm run typecheck`、`npm test`（基线 55 文件 / 325 测试只增不减）、`npm run check:contrast`、`npm run check:ui-guards`、`npm run check:icon`、`npm run dist`、`npm run verify:dist` 全通过；检查安装包内 EXE / NSIS 安装器 / 卸载器 / 快捷方式图标一致。
- [ ] **T17 · macOS 真机**：`npm run dist:mac` 后按 `platform-packaging` 要求在真机检查 Dock、访达、关于本机图标与 `Contents/Resources/icon.icns`（`identity: null` 的 Gatekeeper 提示如实记录）。
- [ ] **T18 · 提交与交接**：一个 change 一个 commit；不 bump 版本号（发版由主人另行决定，需 bump 才能让已安装老用户通过 `latest.yml` 拿到新图标）；回报 commit hash、校验结果与视觉对比板路径，由 WorkBuddy 验收并归档。

---

## 施工边界（本 change 内绝对不做）

- 不改 `openspec/constitution.md`；不改 `appId com.silvermoon.cunzhao`、`productName`、`CURRENT_SCHEMA = 9`、`LEGACY_APP_DIRS`、`FRAMEPICK_UPDATE_URL`、更新源与版本号。
- 不改三原色 HEX / INK / PAPER / WELL；不把 WELL 提亮到 `#5C6474`（未批准的备选）；不改 ≥64px 构图、不改 `theme-token` 纯灰阶与皮肤结构。
- 不用 `inert` / `aria-hidden` 隐藏任何控件或装饰元素；不删除或跳过 failing test；不引入新 npm 依赖或联网生成路径；不把 `build/icon.png` 从 `build.files` / `win.files` / `mac.files` / `src/main/index.ts` 中删掉。
- 若需回退：单 commit `git revert`；紧急仅回滚安装包图标时把 `package.json` 两行 `icon` 改回 `build/icon-win.png` / `build/icon-mac.png` 即可，数据与迁移链零风险。
