# 归档说明 · enable-update-channel（批次 5-A：更新通道——默认 GitHub Releases 更新源 + 应用内「发现新版本」胶囊 + 双语 release notes）

**归档日期**：2027-01-01
**施工方**：Trae（commit `5341983 feat(update): 批次 5-A 更新通道——默认 GitHub Releases 源 + 标题栏更新胶囊 + 双语发版说明`，13 文件 +445/−48）
**提案方 / 验收方**：WorkBuddy（四件套 `ec67c40`；验收含全套命令复跑、源码审阅、脚本五路径实跑、mock feed / 默认 feed 冒烟结果复核、边界与行数核对）
**结果**：**12/12 条验收通过** → 本 change 归档；2 份 delta 已合入 `platform-packaging` / `workspace-ux`；快照无变化（29 条，未动）；视觉基线无变化（17 场景）。
**性质**：打包版默认从 GitHub Releases（`releases/latest/download`，generic feed）检查更新（spike 已实测可行）；`FRAMEPICK_UPDATE_URL` 仍可覆盖、`off`/`none`/`0` 显式关闭；`setStatus` 状态切换写 `log.info`；标题栏右侧新增「发现新版本 → 正在下载 → 重启安装」胶囊；发版说明改中英双语（`scripts/release-body.mjs` 校验 + 草稿 release `body_path`）；README 两版写清默认源 / 关闭 / 回滚 / 未签名风险。**不改 `package.json`、`App.tsx`、`ipc.ts`、`preload`、`types.ts`；零新依赖；无新设置项；无新 IPC；不做 macOS 自动更新；不做签名实施。**

---

## 交付物（commit `5341983`）

| 类型 | 文件 / 改动 |
| --- | --- |
| `src/main/updater.ts`（134 行 → **133** 非空，≤170） | `export const DEFAULT_FEED_URL = 'https://github.com/kaobei-renzhe/framepick/releases/latest/download'`；`OFF_VALUES = Set(['off','none','0'])`；`feedUrl()`：env 链（`FRAMEPICK_UPDATE_URL` > `PHOTOCOFFER_UPDATE_URL` > `LUNARIS_UPDATE_URL`，空白跳过）→ 值 trim 小写命中 `off` / `none` / `0` 返回 `''`（显式关闭，不再看旧变量）→ 其它非空值覆盖 → 全未设返回 `DEFAULT_FEED_URL`；`updatesEnabled()` = `app.isPackaged && isAllowedFeed(feedUrl())`；`checkForUpdates()` 的 `disabled` 文案：关闭 →「更新检查已关闭（FRAMEPICK_UPDATE_URL=off）」，非 https / 开发模式不变；`setStatus(next)` 仅 `next.state !== status.state` 时 `void log.info('update', '更新状态', { state, version })`（不逐 percent、不写 URL）；其余（autoDownload / autoInstallOnAppQuit / allowDowngrade / 10s 延迟 / 静默失败）不变 |
| `src/main/updater.test.ts`（非快照；+9 用例） | 旧用例「没配地址时完全静默」→「没配地址时走默认源（打包版启用）」；新增：env 覆盖默认源；`it.each(['off','none','0','OFF'])` 显式关闭（`updatesEnabled()===false`、`disabled` 文案、不调 `setFeedURL` / `checkForUpdates`）；新变量 off 时不再看旧变量；状态机 `available → downloading → downloaded` 并断言 `log.info` 只在 state 变化时调用（3 条，参数 `{ state, version }`，不含 `http`）；同状态重复检查只写 1 次日志；开发模式未设 env 也不检查。旧变量兼容 / 空白退回 / 非 https / 开发模式用例保留 → `npm test` **84 文件 / 584 用例**（+9） |
| **新增** `src/renderer/src/features/update/UpdatePill.tsx`（**60** 非空）+ `copy.ts`（**9** 非空） | 挂载读 `updateEnabled()` / `updateStatus()` + 订阅 `onUpdateStatus`（卸载退订）；`enabled !== true` → `return null`；`available` → `<span data-update-pill="available" role="status" aria-live="polite">发现新版本 vX，正在下载…</span>`；`downloading` → `data-update-pill="downloading"` 同语义 `正在下载新版本 N%`；`downloaded` → `<button type="button" data-update-pill="downloaded" title="重启并安装新版本" onClick={() => window.api.updateInstall()}>新版本 vX 已就绪 · 重启安装</button>`；其它状态 `null`；`UPDATE_COPY` 四 key（含缺 version 回退）；胶囊 `h-6 max-w-[240px] rounded-full border bg-[--panel-2] fs-1 text-[--muted]` 纯灰阶 |
| `src/renderer/src/features/shell/TitleBarWithModes.tsx`（**48** 非空，≤70） | 右侧集群 `flex items-center gap-2` 内 `<UpdatePill />` + `<CommandPaletteButton />`（同在 `no-drag` + `pointer-events-auto` 容器；mac / win 偏移不变）；**`App.tsx` 2431 0 diff** |
| **新增** `scripts/release-body.mjs`（**100** 非空） | `node scripts/release-body.mjs [--version <v>] [--check <file>]`：`validateNotes(text)` 校验 `## 中文` 与 `## English`（行首精确匹配）存在、中文在前、两段正文非空；失败中文原因 + `exit(1)`；成功写 `release/release-notes.md`（保证结尾 `\n`）并打印字节数；`--check` 只校验；无依赖 |
| **新增** `docs/release/release-notes-template.md` + `docs/release/README.md`；改 `docs/README.md` | 双语模板（下载表 / 这次改了什么 / 升级说明 / 已知限制；**未签名提示**：Windows SmartScreen「更多信息 → 仍要运行」、更新包同样未签名、`sha512` 只校验与 feed 一致不替代代码签名、macOS ad-hoc 放行且无自动更新）；约定（命名、双语两段、发版前提交、历史 0.5–0.7 不补、`--check` 用法、CI 调用、回滚）；`docs/README.md` 发布段 +2 链接 |
| `.github/workflows/build.yml`、`build-mac.yml` | 新增 `Compose release notes`（`run: node scripts/release-body.mjs`；win 在 `Upload artifact` 前、mac 在 `Verify code signature` 后）；`Publish draft release` 去掉 `generate_release_notes: true` → `body_path: release/release-notes.md`；其余上传清单不变 |
| `README.md` + `README.zh.md`（各 +34/−? 净改自动更新段 / 清单 / 已知限制） | 默认源（GitHub Releases `releases/latest/download`，无需 env）；env 覆盖（新 > 旧，https 或本机 http）；`off` / `none` / `0` 完全关闭；标题栏胶囊；draft 未 Publish 不可见；发版 3 步（提交双语说明 → 推 tag CI 起草 → Publish）；回滚（热修 release 把 `latest.yml` 写回上一版，`allowDowngrade`）；**未签名风险**（安装包与更新包均未签名；sha512 只保证与 feed 一致不替代代码签名；macOS ad-hoc 手动放行且无自动更新）；清单去掉「手动上传三文件 / 改 latest.yml」，加「双语说明提交且脚本通过」「tag → 复核 draft → Publish」「`FRAMEPICK_UPDATE_URL=off` 启动无请求」；已知限制 mac 条改「仅 Windows 自动更新」 |

**行数核对**：`updater.ts` 133（≤170）；`TitleBarWithModes` 48（≤70）；新文件 60 / 9 / 100（均 ≤350）；快照 29 条无变化（`App.tsx` 2431 / `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `db.ts` 777 持平）；`package*.json` 无 diff；`CURRENT_SCHEMA = 12`。

---

## 验收证据（12 条）

| # | 条款 | 结果 |
| --- | --- | --- |
| 1 | 默认源与关闭 | ✅ `updater.ts` 源码审阅：`DEFAULT_FEED_URL` 导出；`feedUrl()` 空白跳过 / `off`·`none`·`0`（小写归一）关闭不再看旧变量 / 未设走默认；`updatesEnabled = packaged && isAllowedFeed`；`disabled` 文案三分（关闭 / 非 https / 开发模式）；`setStatus` 仅 `state` 变化 `log.info('update','更新状态',{state,version})`（不写 URL、不逐 percent） |
| 2 | updater 测试 | ✅ `updater.test.ts` 14 个 `it`（含 `it.each` 4 值）+ 保留旧 8 条兼容；覆盖默认源启用 / env 覆盖 / off·none·0·OFF / 新变量 off 不回落旧变量 / 非 https / 开发模式 ×2 / 状态机 + 状态日志（`log.info` 调用序列与参数断言，`not.toContain('http')`）/ 同状态重复检查只写 1 次；`npm test` **84 文件 / 584 用例**（+9）全过 |
| 3 | 应用内胶囊 | ✅ `UpdatePill.tsx` 审阅（三态 + `data-update-pill` + `role="status"` / `aria-live="polite"` 非交互态 + `downloaded` 按钮调 `updateInstall` + `enabled !== true` 返回 `null` + 其它状态 `null`）；文案全部 `UPDATE_COPY`（新 tsx 无裸中文字面量）；`TitleBarWithModes.tsx` 右侧收容；**`App.tsx` 2431 0 diff** |
| 4 | 双语脚本 | ✅ 实跑五种路径：`--check docs/release/release-notes-template.md` → 0（`发版说明校验通过…4471 字节`）；缺 `## 中文` → rc=1（明确原因）；缺 `## English` → rc=1；`--version 9.9.9`（无文件）→ rc=1（提示复制模板）；`--check` 不存在的文件 → rc=1；反序（English 在前）→ rc=1（「`## 中文` 必须在 `## English` 之前」） |
| 5 | 模板与文档 | ✅ 模板双语 + 未签名提示、`--check` 通过；`docs/release/README.md`（命名 / 双语 / 发版前提交 / 未签名提示必写 / 0.5–0.7 不补 / `--check` / CI 调用 / 回滚）；`docs/README.md` +2 链接；`docs/release/release-notes-0.*.md` 0 diff |
| 6 | 工作流 | ✅ `build.yml`：`Compose release notes` 在 `Upload artifact` 前、`Publish draft release` 用 `body_path: release/release-notes.md`（无 `generate_release_notes`），上传清单仍 `*.exe` / `latest.yml` / `*.exe.blockmap`；`build-mac.yml`：Compose 在 `Verify code signature` 后，Publish 改 `body_path`，上传仍 `release/*.dmg` |
| 7 | README 两版 | ✅ `git diff` 审阅：两版同步更新默认源 / env 覆盖 / `off` 关闭 / 流程 3 步 / 胶囊 / 回滚 / 未签名风险 / 清单 / 已知限制 mac 条；无新增旧名；`package*.json` 无 diff |
| 8 | 边界与守卫 | ✅ `typecheck` ✓；`npm test` 84/584 ✓；`check:contrast` ✓；`check:ui-guards` ✓；`check:icon` ✓；`check:architecture` ✓（284 非测试文件、快照 29 未超、0 环 / 0 越界 / 0 禁用词）；`build` ✓；`check:screenshots` **17 场景通过**（16 场景 0 差异；`13-pick-export-pdf` 392 px / 0.0288% 既有日期问题）；边界 0 diff（`ipc.ts` / `preload` / `types.ts` / `App.tsx` / `db.ts` / `pick*` / `pickbook` / `projects` / `delivery` / `cull` / `Sidebar` / `Toolbar` / `Gallery` / `paletteItems` / `verify-dist` / `clean-release` / `release-notes-0.*` / `AboutPanel` / `useAboutSettings`）；基线未改 |
| 9 | 行数 | ✅ 见「行数核对」 |
| 10 | 冒烟 | ✅ `.cache/update-smoke/result.json`：`ok: true`；mock feed（version 0.10.2 + `dummy-0.10.2.exe` 262,144 B + sha512）→ 日志 `checking → available(0.10.2) → downloading → downloaded(0.10.2)`；请求 `/latest.yml`、`/dummy-0.10.2.exe.blockmap`、`/dummy-0.10.2.exe`；`FRAMEPICK_UPDATE_URL=off` 启动 15s：`offClean: true`、`offRequests: []`、`offUpdateLines: []`；`default-feed-result.json`：不设 env 走默认 feed → 日志 `checking → latest`（0.10.1 与 latest 相同，证明默认源可连通）、`aliveAfter16s: true` |
| 11 | 走查 | ✅ 开发模式 `updatesEnabled()` false → 胶囊不渲染（截图 0 差异佐证）；`AboutPanel` / `useAboutSettings` 0 diff（关于页检查更新 / 状态文案沿用既有实现与测试）；`off` 时 `updateEnabled=false` 关于页隐藏更新入口（既有逻辑）；mock 冒烟已验证打包版真实状态流 |
| 12 | 交付 | ✅ commit `5341983`（含「批次 5-A」）；未建 tag / 未 push / 未归档（本文件由 WorkBuddy 归档）；冒烟脚本 `scripts/_update-smoke.mjs` 已 ignored 未入库 |

---

## 观察与后续（非阻塞）

- **默认 feed 的真实连通已验证**：`default-feed-result.json` 显示不设 env 的打包 exe 走 `DEFAULT_FEED_URL` 得到 `checking → latest`（0.10.1 对比最新已发布 0.10.1）；未来发布 0.11.x 并 Publish 后，旧版会从 `latest` 变 `available`。**发布前别忘了 `docs/release/release-notes-<version>.md`（中英双语）**，否则 `Compose release notes` 会失败（预期门禁）。
- **draft release 对客户端不可见**：`releases/latest/download/latest.yml` 只在 Publish 后更新（符合既有流程）；CI 起草后必须人工 Publish。
- **README（英文版）胶囊文案保留中文界面串**：应用界面当前只有中文（i18n 在批次 6），英文 README 用引号原样引用了中文胶囊文案，避免让用户对不上界面；批次 6 后再统一。
- **`updater.ts` 行数**：134 行 → 133 非空（比提案 ≤170 更小，新增的是常量与日志分支，注释压掉了部分行）。
- **mock 冒烟只验证「下载 + sha512 校验 + downloaded」**：dummy 文件不是安装器，未点「重启安装」；真实安装器替换版本仍按发版后真机验证（发布清单「覆盖安装一次」）。
- **`13-pick-export-pdf` 仍带 0.0288% 文本差异**（既有日期文案问题，低于阈值）；`check:screenshots` 清理阶段仍可能被本机沙箱批量删除保护拦截（环境问题，`.smoke/` 已 gitignore）。
- **未做（按计划）**：macOS 自动更新（ad-hoc 限制 + 无 `latest-mac.yml` / zip）；代码签名 / 公证（见《拾帧_签名决策备忘_2027-01-01.md》，待主人拍板）；GitHub provider / API；更新历史 / 跳过版本 / 提醒频率等更细的策略（无设置项）。

---

## 对后续批次的意义

- 批次 5：**5-A ✅** → 5-B `add-local-metrics`（本地漏斗度量）→ 5-C `harden-agent-access`（写工具二次确认 / 审计导出 / token 0o600）→ 5-D `harden-reliability`（磁盘满 · 拔出 · 权限拒绝 / 崩溃诊断引导）。
- 当前测试基线 **84 文件 / 584 用例**；截图 **17 场景**；`CURRENT_SCHEMA = 12`；快照 29 条无变化。
- 发版从此有「默认更新源 + 双语发版说明 + 草稿发布」闭环；下一步 5-B 可直接复用 `settings.ts` 的配置存储模式做本地计数器（JSON 文件，不改 schema）。
