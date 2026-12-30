# Delta 规格 · workspace-ux（add-baseline-guards）

> 变更类型：ADDED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/workspace-ux/spec.md`。
> 状态：待施工。

---

## ADDED Requirements

### Requirement: 视觉回归截图基线（6 场景）

系统 SHALL 提供 `scripts/check-screenshots.mjs`（`npm run check:screenshots` / `npm run update:screenshots`），通过 Electron + CDP 在**确定性环境**下捕获 6 个基准场景并做像素级 diff：

- 固定条件：视口 `1480×920`、DPR 1、经典皮肤 + 深色主题（不跟随系统）、`prefers-reduced-motion: reduce`；使用临时 userData 与临时图库；用 sharp 生成 24 张确定性 fixture JPEG（固定尺寸、文件名、顺序与渐变色块，不含时间戳/随机数）。
- 6 个场景：`01-welcome`（首启欢迎页）、`02-empty-library`（空图库空态）、`03-gallery`（24 张瀑布流默认视图）、`04-lightbox`（首张灯箱、按需浮出工具条退隐后）、`05-settings`（设置弹层默认外观 tab）、`06-pick-delivery`（选片交付视图，固定为一种数据状态）。
- 基线资产：`tests/visual/baseline/<scene>.png` + `manifest.json`（记录视口、DPR、主题、皮肤、场景说明与状态）；基线入库。
- `--check`：当前截图存 `.cache/screenshot-diff/current/`，用 sharp raw RGBA 逐像素比较（通道差 >16 记为差异像素）；任一场景差异像素占比 >0.05% 判失败，写 `.cache/screenshot-diff/<scene>.diff.png` 与 `report.json`，非零退出；连续运行稳定（两次 0 变化）；结束无残留 Electron 进程。

本 change 不修改任何产品代码 / 样式 / 文案来「让截图好看」；截图基线与现状一致。CI 接入 `Screenshot diff` 仅当在 `windows-latest` 连续稳定通过时才保留，否则记录原因并于批次 2 再评估。

#### Scenario: 视觉改动被基线拦截

- **WHEN** 有人修改了瀑布流卡片或设置弹层的一处可见样式 / 文案后执行 `npm run check:screenshots`
- **THEN** 命令非零退出，报告指出变化场景、差异像素数与占比，并产出对应 `*.diff.png` 供人工核对

#### Scenario: 基线可复现

- **WHEN** 在未改动的基线上连续两次执行 `npm run check:screenshots`
- **THEN** 两次均为 0 场景变化、退出码 0；`--update` 仅在显式调用时重写基线，且需人工复核
