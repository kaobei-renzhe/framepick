# 归档说明 · refine-app-icon-multires（拾帧图标小尺寸精修与多分辨率容器接入）

**归档日期**：2026-12-28
**施工方**：Trae（工作树改动 26 项，含新增 `build/icon.ico` / `build/icon.icns`、`scripts/pack-icons.mjs`、`scripts/check-icon.mjs`；交付时未自行 commit）
**验收方**：WorkBuddy（全套校验 + ≥64px 逐像素比对 + PE 资源逐帧核对 + 视觉对比板）
**归档决定**：验收 14 条中 13 条通过，第 14 条的 **macOS 真机复核待主人执行**（Windows 侧全部完成）；三份 delta 已合入 `openspec/specs/*`，**本 change 归档**。
**⚠️ 2026-12-28 20:48 最终回退**：主人反馈「小图标还是恢复吧，不然感觉体验有点割裂」。已撤回 `mid`/`compact` 小档去框方案与 macOS `70/1024` 外缩，**所有可见彩色图标逐像素恢复为旧版**；保留多分辨率 `.ico`/`.icns` 容器、CI 图标守卫（判定改为全档保留匣壁 + 井）、`Logo.tsx` 同源与 `decorative` 无障碍修复、单色版三阶灰。详见文末「最终回退」。
**规模**：大改动（§7 第 1 条：品牌标识 Ask first，主人 2026-12-28 20:24 审阅预览后明确认可）——四件套齐备。

---

## 关键结论

- **身份与大档零漂移**：三原色 HEX、`build/icon.png` / `icon-win.png` / 全部 Windows ≥64px 分档与 HEAD **逐像素一致**；macOS ≥64px 仅按批准收敛超椭圆外缩 `100/1024 → 70/1024`。
- **构建链路已打通**：`build/icon.ico`（7 帧 32bit RGBA PNG）、`build/icon.icns`（11 chunk Apple 标准 OSType）由 `scripts/pack-icons.mjs` 纯 Node 封装；electron-builder 命中「已是目标扩展名原样返回」分支。
- **实测产物证据**：解析 `release/win-unpacked/拾帧.exe` 与 `release/framepick-0.10.0-win-x64.exe` 的 `RT_ICON` 资源，均内嵌 7 帧 PNG（16/24/32/48/64/128/256），字节数与 `build/icons/*.png` 对应，证实未再被缩放。
- **小尺寸验收**：16px `7/7/7`、24px `10/11/11`、32px `14/15/15`、48px `4/16/16`（蓝/黄/红最长连续 run，单位 px），与已认可预览基线完全一致；现状 16/24 蓝黄为 0、32/48 黄仅 2px 碎点。

## 验收证据（proposal 14 条）

| # | 条款 | 结果 |
| --- | --- | --- |
| 1 | ICO 7 帧 / ICNS 11 chunk / 像素哈希 / 配置 | ✅ `npm run check:icon` 五项全绿 |
| 2 | `win.icon`/`mac.icon` 指向容器；`build/icon.png` 保留 | ✅ 四处引用未动 |
| 3 | electron-builder 不重缩放；安装器/卸载器/快捷方式一致 | ✅ PE `RT_ICON` 7 帧 PNG 实测 |
| 4 | ≥64px 逐像素不变；macOS 仅外缩收敛 | ✅ sharp raw 逐字节比对 |
| 5 | 2 断点 `full`/`mid`/`compact`，红卡白下巴 | ✅ 生成器 diff 与视觉对比板 |
| 6 | ≤32px 三色 ≥2px、≥48px ≥3px 连续 | ✅ 16/24/32 `7/7/7`·`10/11/11`·`14/15/15`；48 `4/16/16` |
| 7 | 红卡 bbox 与白下巴 | ✅ `check:icon` 判定 ③ |
| 8 | 跨档重心偏差 ≤0.05、遮挡顺序 | ✅ `check:icon` 判定 ④ |
| 9 | 单色版三阶灰，无统一替色 | ✅ `check:icon` 判定 ⑤ |
| 10 | `Logo.tsx` 同源与 `decorative`；无 `aria-hidden`/`inert` | ✅ `check:ui-guards` 全绿，diff 核查无禁用属性 |
| 11 | `Welcome.tsx` 两处 `decorative` | ✅ 238/287 行 |
| 12 | `check-icon.mjs` 六组判定 + 两条 CI | ✅ `build.yml` / `build-mac.yml` 已接 `Icon check` |
| 13 | 兼容性（appId / schema / 迁移链 / 更新源） | ✅ diff 核查无改动 |
| 14 | 全套校验 + `dist` + `verify:dist` + mac 真机 | ⚠️ Windows 侧全绿；**macOS 真机复核待执行** |

## 校验输出摘要

```
npm run typecheck      ✓
npm test               55 files / 325 tests passed
npm run check:contrast ✓ 全部达标
npm run check:ui-guards ✓ 界面守卫全部通过
npm run check:icon     ✓ 五项全绿（含 --board 四张对比板）
npm run gen:icons      ✓ 幂等，重跑后 check:icon 仍全绿
npm run dist           ✓ release/framepick-0.10.0-win-x64.exe
npm run verify:dist    ✓ 产物干净（只有 win32）
```

## 后续

- **mac 真机**：`npm run dist:mac` 后在 macOS 复核 Dock / 访达 / 关于本机图标与 `Contents/Resources/icon.icns`（`platform-packaging` 要求真机验证，Windows CI 不能替代）。
- **提交**：Trae 尚未 commit 施工改动；确认后按「一个 change 一个提交」提交整棵工作树。
- **发版**：要让已安装老用户通过 `latest.yml` 拿到新图标，需另行 bump 版本号发布（本 change 不含 bump）。

---

## 最终回退（2026-12-28 20:48，WorkBuddy 执行）

**起因**：32px（无匣/无井）与 48px（有白匣 + 深井）并排时存在结构跳变，主人体验上觉得割裂，要求恢复小图标。

**撤销**：`scripts/gen-final-icons.mjs` 恢复原 `content()` 与 `detailFor`（`≥64` 三张 / `32–48` 两张 / `≤24` 一张，全档保留匣壁与井），macOS 超椭圆外缩恢复 `100/1024`。`build/icon.png` / `icon-win.png` / `icon-mac.png` / `build/icons/*` / `build/icons-mac/*` 全部彩色资产与 HEAD **逐像素一致**。

**保留**：`build/icon.ico`（7 帧）/ `build/icon.icns`（11 chunk）、`scripts/pack-icons.mjs`、`package.json` 两行 icon 与两个 scripts、两条 CI `Icon check`、`Logo.tsx` 与 `build/icon.svg` 同源及 `decorative`、`Welcome.tsx` 两处 `decorative`、`icon-mono` 三阶灰。

**守卫适配**：`scripts/check-icon.mjs` 判定 ② 由「≤32px 三色 ≥2px」改为「全档保留 INK 外壳 + PAPER 匣壁 + WELL 井」，判定 ④ 的跨档重心比较限定为同平台完整档（win ≥64 / mac ≥128）并增加小档红卡重心稳定性 ≤0.08；这样既守住「不再割裂」，也继续拦截「分档 PNG 未进安装包」的回归。

**回退后复验**：`check:icon` 五项全绿 · `typecheck` ✓ · 55 文件 / 325 测试 ✓ · `check:contrast` ✓ · `check:ui-guards` ✓ · `dist` + `verify:dist` ✓；EXE `RT_ICON` 7 帧 PNG 与 `build/icons/*.png` 逐像素一致。macOS 真机复核仍待执行。

> 注：本 `archive/` 内 `proposal.md` / `tasks.md` / `specs/*` 保留为当时获批方案的历史记录；最终生效事实以 `openspec/specs/*` 与本 README 为准。
