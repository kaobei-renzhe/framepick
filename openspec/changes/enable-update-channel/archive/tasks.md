# 施工单 · enable-update-channel（批次 5-A：更新通道——默认 GitHub Releases 更新源 + 应用内「发现新版本」胶囊 + 双语 release notes）

> ⚠️ **待施工（Trae）**。开工前读 `AGENTS.md`、`openspec/project.md`、`openspec/specs/platform-packaging/spec.md`（更新源 / 视觉回归 / 守卫口径）、本 change `proposal.md`（§① spike 结论、§② 硬边界、§③–④ 口径）与 2 份 delta（`platform-packaging` / `workspace-ux`）。
> 基线：HEAD = **`a2c8bac`**（4-E 归档后）；工作区干净。实际：`updater.ts` 134 非空 / `updater.test.ts` 非快照 / `TitleBarWithModes.tsx` 49 非空 / `App.tsx` 2431 / `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307；测试 **84 文件 / 575 用例**；截图 **17 场景**；版本 **0.10.1**；`CURRENT_SCHEMA = 12`。
> 原则：默认源为 GitHub Releases `releases/latest/download`（spike 已验证 302 → latest.yml 200）；`FRAMEPICK_UPDATE_URL=off`（或 none / 0）彻底关闭；不加设置项、不加 IPC、不改 `package.json`；新 tsx 无裸中文字面量；17 场景 0 差异。
> 不做：macOS 自动更新、GitHub provider / API、代码签名实施、新依赖、新设置项、新 IPC 通道、改 `App.tsx` / `ipc.ts` / `preload` / `types.ts` / `package*.json`。

---

## ⓪ 开工确认

- [ ] **T1 · 基线登记 + 现状核对**：确认 HEAD=`a2c8bac`、工作区干净；记录行数（见上）；通读 `src/main/updater.ts`、`src/main/updater.test.ts`、`src/main/index.ts`（`scheduleUpdateCheck()` 调用与 `IMAGENEST_USER_DATA` 覆盖）、`src/renderer/src/features/shell/TitleBarWithModes.tsx`、`src/renderer/src/features/shell/ModeTabs.tsx`、`src/renderer/src/App.tsx` 的 `titleBar`（1800–1812 行附近）、`src/renderer/src/components/settings/{AboutPanel.tsx,useAboutSettings.ts}`、`src/main/logger.ts`、`scripts/verify-dist.mjs`、`scripts/clean-release.mjs`、`.github/workflows/{build.yml,build-mac.yml}`、`README.md` / `README.zh.md` 的 Auto-update / 自动更新、Release checklist / 发布检查清单、Known limitations / 已知限制段、`docs/release/` 与 `docs/README.md`。不改代码；记录写入交付说明。

## ① 主进程：默认更新源与关闭开关

- [ ] **T2 · 改 `src/main/updater.ts`（134 → ≤170 非空）**：按 proposal §4.1：
  - `export const DEFAULT_FEED_URL = 'https://github.com/kaobei-renzhe/framepick/releases/latest/download'`；
  - `feedUrl()`：env 链（`FRAMEPICK_UPDATE_URL` > `PHOTOCOFFER_UPDATE_URL` > `LUNARIS_UPDATE_URL`，空白跳过）→ 值 trim 小写 ∈ `off` / `none` / `0` → 返回 `''`（显式关闭）；其它非空值 → 返回该值；全未设 → `DEFAULT_FEED_URL`；
  - `updatesEnabled()` 不变（`app.isPackaged && isAllowedFeed(feedUrl())`）；
  - `checkForUpdates()`：`url === ''` → `disabled` + `'更新检查已关闭（FRAMEPICK_UPDATE_URL=off）'`；其余分支不变；
  - `setStatus(next)`：仅当 `next.state !== status.state` 时 `void log.info('update', '更新状态', { state: next.state, version: next.version ?? '' })`（不逐 percent 记录、不写 URL）；其余（autoDownload / autoInstallOnAppQuit / allowDowngrade / 10s 延迟 / 静默失败）不动；注释更新（说明默认源与 `off` 关闭，不再写「留空就完全不联网」）。
- [ ] **T3 · 改 `src/main/updater.test.ts`（非快照）**：按 proposal §⑤.2 改造 + 新增 ≥8 用例：
  - 旧用例「没配地址时完全静默」改为「没配地址时走默认源」（`updatesEnabled() === true`、`checkForUpdates()` 调 `setFeedURL({ provider: 'generic', url: DEFAULT_FEED_URL })`、状态 `checking`）；
  - 新增：env 覆盖默认（`setFeedURL` 收到 env 值）；`off` / `none` / `0`（含大小写 `OFF`）→ `updatesEnabled() === false`、`checkForUpdates()` → `disabled` 且不调 `setFeedURL` / `checkForUpdates`；`setStatus` 状态日志只在 state 变化时调用（mock `./logger` 的 `log.info`：同 state 连续 percent 变化不新增调用；`available` → `downloading` → `downloaded` 各 1 次，参数含 state 与 version）；
  - 既有旧变量兼容 / 空白退回 / 非 https / 开发模式 / 状态机用例保留并通过。

## ② 渲染层：发现新版本胶囊

- [ ] **T4 · 新建 `src/renderer/src/features/update/copy.ts` + `UpdatePill.tsx`（各 ≤350）**：按 proposal §4.2：
  - `copy.ts`：`UPDATE_COPY = { available: (version?: string) => …, downloading: (percent: number) => …, downloaded: (version?: string) => …, restartHint: '重启并安装新版本' }`（文案见 §4.2 表；缺 version 时「发现新版本，正在下载…」/「新版本已就绪 · 重启安装」）；
  - `UpdatePill.tsx`：`updateEnabled()` + `updateStatus()` + 订阅 `onUpdateStatus`；`enabled !== true` → `return null`；`available` / `downloading` → 胶囊（`data-update-pill` 对应值、`role="status"`、`aria-live="polite"`）；`downloaded` → `<button type="button" data-update-pill="downloaded" title={…} onClick={() => void window.api.updateInstall()}>`；其它 → `null`；纯灰阶、高度约 24–26px、`fs-1`、圆角胶囊；
  - 新 tsx 无裸中文字面量（全走 `UPDATE_COPY`）。
- [ ] **T5 · 改 `features/shell/TitleBarWithModes.tsx`（49 → ≤70）**：右侧集群改 `<div className={…flex items-center gap-2} style={noDrag}>`，内 `<UpdatePill />` + `<CommandPaletteButton onOpen={onOpenPalette} />`；偏移值不变；`App.tsx` **0 diff**。

## ③ 双语 release notes 与工作流

- [ ] **T6 · 新建 `scripts/release-body.mjs`（≤350 行）**：按 proposal §4.3（`--version <v>` 缺省 `package.json` version；`--check <file>` 只校验；校验 `## 中文` 与 `## English` 存在、正文非空、中文在前；失败中文原因 + 非零退出；成功 `mkdirSync('release', { recursive: true })` 后写 `release/release-notes.md` 并打印 `[release] release notes → release/release-notes.md（N 字节）`）；无依赖。自测四种路径（见 §④.4）。
- [ ] **T7 · 新建 `docs/release/release-notes-template.md` + `docs/release/README.md` + 改 `docs/README.md`**：
  - 模板：`## 中文`（下载表：Windows 未签名「更多信息 → 仍要运行」+ 更新包同样未签名、sha512 只保证与 feed 一致；macOS ad-hoc 手动放行；这次改了什么 / 升级说明 / 已知限制）与 `## English`（对应英译）；必须通过 `node scripts/release-body.mjs --check docs/release/release-notes-template.md`；
  - `docs/release/README.md`：命名 `release-notes-<version>.md`、双语两段必填、发版前提交、未签名提示必写、`0.5.0–0.7.0` 不补、`--check` 用法、`node scripts/release-body.mjs` 由 CI 调用；
  - `docs/README.md`：发布段加模板与约定两条链接。
- [ ] **T8 · 改 `.github/workflows/build.yml`、`build-mac.yml`**：按 proposal §4.4：`Compose release notes` 步骤（`run: node scripts/release-body.mjs`）插在 Publish 之前（Windows 在 `Upload artifact` 之前；mac 在 `Verify code signature` 之后）；`Publish draft release` 去掉 `generate_release_notes: true`，加 `body_path: release/release-notes.md`；其余不变。

## ④ README 与文档

- [ ] **T9 · 改 `README.md` 与 `README.zh.md`**：按 proposal §4.5 同步重写 Auto-update / 自动更新段、Release checklist / 发布检查清单、Known limitations / 已知限制的 mac 自动更新条与未签名风险说明（默认源 / env 覆盖 / `off` 关闭 / 发版流程 / 标题栏胶囊 / 回滚 / 未签名风险 / 清单 / mac 仅手动）；两版信息一致；不新增旧名「存照 / photocoffer」；`package*.json` 无 diff。

## ⑤ 测试、冒烟与回归

- [ ] **T10 · 脚本四路径验证**：`node scripts/release-body.mjs --check docs/release/release-notes-template.md` 通过；临时样本（放 `.cache/release-body-check/`，不入库）验证缺 `## English` 失败、缺 `## 中文` 失败、`--version 9.9.9`（无文件）失败；输出贴进交付说明。
- [ ] **T11 · 真实更新冒烟（mock feed）**：按 proposal §4.6：`npm run dist` → 写 `scripts/_update-smoke.mjs`（ignored，不入库）：本地 127.0.0.1 HTTP 服务（`/latest.yml` version 0.10.2 + dummy 文件 sha512/size，`/dummy-0.10.2.exe` 返回 dummy 字节）→ 启动 `release/win-unpacked/拾帧.exe`（`FRAMEPICK_UPDATE_URL=http://127.0.0.1:<port>`、`IMAGENEST_USER_DATA=<tmp>`）→ 等 ≥ 10s + 下载 → 读 `<tmp>/logs/framepick.log` 断言 `update 更新状态` 出现 `available` → `downloading` → `downloaded`（`version: 0.10.2`）→ 关闭；再以 `FRAMEPICK_UPDATE_URL=off` + 新 tmp userData 启动等 ≥ 15s，断言无 `update` 状态日志；结果写 `.cache/update-smoke/result.json`；**不点重启安装**。
- [ ] **T12 · 全套回归 + 守卫 + 交付**：`typecheck` / `test` / `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture` / `build` / `check:screenshots`（**17 场景 0 差异**）全过；核对行数与边界 0 diff（proposal §⑤.8–9）；核对 `package*.json` 无 diff、`CURRENT_SCHEMA = 12`；交付说明：commit hash、文件、行数前后、测试数、脚本四路径输出、冒烟结果（含日志片段）、README 改动点、边界核对；一个 commit（「批次 5-A」）；不建 `v*` tag、不 push、不归档。

---

## 施工边界（本 change 内不允许）

- 不改 `src/main/ipc.ts` / `src/preload/index.ts` / `src/shared/types.ts` / `src/renderer/src/App.tsx` / `src/main/db.ts` / `pick*.ts` / `pickbook/**` / `projects/**` / `delivery/**` / `cull/**` / `Sidebar.tsx` / `Toolbar.tsx` / `Gallery.tsx` / `paletteItems.ts` / `package*.json` / `scripts/verify-dist.mjs` / `scripts/clean-release.mjs` / `docs/release/release-notes-0.*.md`。
- 不新增设置项 / IPC 通道 / 依赖；不改 schema（`CURRENT_SCHEMA = 12`）；不做 macOS 自动更新；不改 `build.publish.url` 占位；运行时不请求 `updates.invalid`。
- 快照文件非空行不增；新文件（`UpdatePill.tsx` / `copy.ts` / `release-body.mjs`）≤350；`updater.ts` ≤170；`TitleBarWithModes.tsx` ≤70。
- 新 tsx 无裸中文字面量（`UPDATE_COPY`）；纯灰阶；L1 动效；`aria` 按 §4.2。
- 不建 `v*` tag、不 push、不归档；不在产品文案里承诺未验证能力；`docs/release` 模板与 README 写清未签名风险。
