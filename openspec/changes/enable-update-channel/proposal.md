# Change 提案 · enable-update-channel（批次 5-A：更新通道——默认 GitHub Releases 更新源 + 应用内「发现新版本」胶囊 + 双语 release notes）

> 状态：**待施工**。建立日期：2027-01-01。
> 来源：《拾帧_综合开工任务单_v2.0_改造版》批次 5 第 1 条（更新通道：先 spike `FRAMEPICK_UPDATE_URL=https://github.com/kaobei-renzhe/framepick/releases/latest/download` 是否可取到 `latest.yml`；应用内「发现新版本」提示；双语 release notes）与第 2 条的「不签名风险与提示文案」；《拾帧_产品路线图_v0.1.md》Phase 3「默认更新源 / 签名决策」。
> 批次 5 拆分：**5-A 本篇（更新通道）** → 5-B `add-local-metrics`（本地漏斗度量）→ 5-C `harden-agent-access`（写工具二次确认 / 审计导出 / token 0o600）→ 5-D `harden-reliability`（磁盘满 · 拔出 · 权限拒绝 / 崩溃诊断引导）。签名采购决策另出备忘（`E:/workbuddy_store/工作/拾帧_签名决策备忘_2027-01-01.md`），本 change 不含签名实施。
> 基线：`feat/pc-local` @ 4-E 归档后 HEAD（`a2c8bac`）；测试 84 文件 / 575 用例；截图 17 场景；`CURRENT_SCHEMA = 12`；版本 0.10.1。

---

## ① Spike 结论（WorkBuddy 2027-01-01 实测）

目标：验证「GitHub Releases 作为 generic feed 可被 electron-updater 读取」。

| 探测 | 结果 |
| --- | --- |
| `GET https://github.com/kaobei-renzhe/framepick/releases/latest/download/latest.yml` | **302** → `https://github.com/kaobei-renzhe/framepick/releases/download/v0.10.1/latest.yml` |
| 跟随 302 后的 `latest.yml` | **200**，内容有效：`version: 0.10.1`；`files[0].url: framepick-0.10.1-win-x64.exe`（相对路径）；`sha512`；`size: 137287583`；`path`；`releaseDate` |
| `GET .../releases/latest/download/framepick-0.10.1-win-x64.exe` | **200**（下载开始；资产重定向可达） |
| 现有发布流水线 | `build.yml` 在 `v*` tag 时把 `release/*.exe`、`release/latest.yml`、`release/*.exe.blockmap` 挂到 **draft release**；主人在 GitHub 点 **Publish** 后才对外可见（`releases/latest` 指向最新已发布 release） |

**结论：方案 A（generic provider + `releases/latest/download` 作为 feed）可行**，无需改 GitHub provider、无需自托管。依据与前提：
- `latest.yml` 由 electron-builder 在 `publish.provider = generic` 下生成，其中 `files[].url` 是相对文件名 → electron-updater generic provider 以 feed URL 为基准拼出 `…/releases/latest/download/<file>` → GitHub 302 到资产地址（`electron.net` 跟随重定向）；
- **draft release 未 Publish 前不可见**（符合既有发版流程：CI 起草 → 主人 Publish → 客户端可见）；
- **仅 Windows**：macOS 在 ad-hoc 签名下 Squirrel.Mac 无法校验更新包（无 Team ID），且 `build-mac.yml` 只上传 `.dmg`（无 `latest-mac.yml` / zip 资产）→ mac 继续手动下载 dmg，不在本 change 范围；
- 仍须由 Trae 用**打包 exe + 本地 mock feed** 复验完整「检测 → 下载 → 校验 → downloaded」链路（见 §④.6，不依赖真实新版本发布）。

## ② Why（为什么改）

- 现在 `updater.ts` 的更新地址**只从环境变量读**（`FRAMEPICK_UPDATE_URL` / 旧名 `PHOTOCOFFER_UPDATE_URL` / `LUNARIS_UPDATE_URL`），没配就是 `disabled`——**真实用户永远收不到更新**；`package.json → build.publish` 的 `https://updates.invalid/framepick` 只是让 electron-builder 生成 `latest.yml` 的占位。
- 只有「关于页 → 检查更新」里有状态文字；用户不打开关于页就不知道有新版本，也没有全局的「发现新版本 / 已就绪 → 重启安装」入口。
- 发版用 `generate_release_notes: true` 只能生成 GitHub 自动摘要（英文、按 PR/commit 罗列），没有中文、没有未签名/升级注意事项；仓库里 `docs/release/release-notes-0.5.0…0.7.0.md` 的中文发版说明没有接入流水线。

## ③ What Changes（影响范围）

| 模块 / 文件 | 改动 |
| --- | --- |
| `src/main/updater.ts`（134 → ≤170 非空，非快照） | 新增常量 `DEFAULT_FEED_URL = 'https://github.com/kaobei-renzhe/framepick/releases/latest/download'`（导出，供测试断言）；`feedUrl()`：env 链（新 > 旧，空白跳过）命中时取该值，值为 `off` / `none` / `0`（不区分大小写）→ 视为显式关闭返回 `''`；都没设 → 返回 `DEFAULT_FEED_URL`；`updatesEnabled()` 保持 `app.isPackaged && isAllowedFeed(feedUrl())`；`checkForUpdates()` 的 `disabled` 文案区分「已关闭更新检查（FRAMEPICK_UPDATE_URL=off）」与「更新地址必须是 https」；`setStatus` 在 **state 变化**时 `log.info('update', '更新状态', { state, version })`（不逐 percent 刷日志、不记 URL）；其余（自动下载、`allowDowngrade`、10s 延迟检查、静默失败、`quitAndInstall`）不变 |
| `src/main/updater.test.ts`（非快照） | 改造 + 新增 ≥8 用例（§④.1）：默认源启用 / env 覆盖默认（新 > 旧、空白退回）/ `off` `none` `0` 关闭 / 非 https 拒绝 / 开发模式 disabled / 状态日志只在 state 变化时写 / 状态机（available → downloading → downloaded）。**既有覆盖不丢失**：旧变量兼容用例保留 |
| **新增** `src/renderer/src/features/update/UpdatePill.tsx`（≤350）+ `copy.ts`（≤350） | 标题栏「发现新版本」胶囊（§④.2）：挂载读 `updateEnabled` + `updateStatus` + 订阅 `onUpdateStatus`；`enabled === false` 渲染 `null`；`available` → `发现新版本 v{version}，正在下载…`；`downloading` → `正在下载新版本 {percent}%`；`downloaded` → **按钮** `新版本 v{version} 已就绪 · 重启安装`（点击 `window.api.updateInstall()`）；其余状态（`idle / disabled / checking / latest / error`）→ `null`；`data-update-pill="available\|downloading\|downloaded"`；非交互态 `role="status"` + `aria-live="polite"`；文案全部 `UPDATE_COPY`（新 tsx 无裸中文字面量）；纯灰阶、无新动效 |
| `src/renderer/src/features/shell/TitleBarWithModes.tsx`（49 → ~55 非空） | 右侧集群改 `flex items-center gap-2`：`<UpdatePill />` + `<CommandPaletteButton />`（同处 `no-drag` + `pointer-events-auto`；mac / win 偏移不变）；**`App.tsx`（2431）0 diff** |
| **新增** `scripts/release-body.mjs`（≤350 行） | 发版说明合成与校验（§④.3）：`node scripts/release-body.mjs`（`--version <v>` 缺省读 `package.json` 的 version；`--check <file>` 只校验不写）；读 `docs/release/release-notes-<version>.md` → 校验 `## 中文` 与 `## English` 两个二级标题都存在且各自正文非空 → 失败打印中文原因并非零退出 → 成功写 `release/release-notes.md`（UTF-8，结尾单个 `\n`）并打印字节数；不引依赖 |
| **新增** `docs/release/release-notes-template.md` + `docs/release/README.md` | 双语模板（`## 中文` / `## English` 两段：下载表 + 这次改了什么 + 升级说明 + 已知限制；**未签名提示**：Windows SmartScreen「更多信息 → 仍要运行」，更新包同样未签名、由 latest.yml 的 sha512 校验完整性；macOS 为 ad-hoc 签名需手动放行）；约定文档（文件名 `release-notes-<version>.md`、双语两段必填、发版前提交、0.5–0.7 旧文件不补、模板可 `--check`）；`docs/README.md` 发布段补模板与约定链接 |
| `.github/workflows/build.yml`、`build-mac.yml` | 新增步骤 `Compose release notes`（`node scripts/release-body.mjs`，在 Publish draft release 之前；Windows 在 Upload artifact 之前）；`Publish draft release` 的 `generate_release_notes: true` → **`body_path: release/release-notes.md`**；其余上传（exe / latest.yml / blockmap / dmg）不变 |
| `README.md` + `README.zh.md` | Auto-update / 自动更新段重写（§④.5）：默认更新源 = GitHub Releases `releases/latest/download`；env 仍可覆盖；`FRAMEPICK_UPDATE_URL=off` 显式关闭；开发模式 disabled；draft 未 Publish 不可见；发版流程（tag → CI 起草 → 主人 Publish → 客户端 10s 后静默检查）；回滚改为「发一个热修 release，把 latest.yml 写回上一版（`allowDowngrade=true`）」；发布检查清单更新（去掉手动上传三项，加「双语 release notes 通过校验」「`FRAMEPICK_UPDATE_URL=off` 启动无更新请求」）；Known limitations 的 mac 自动更新措辞更新（仅 Windows 自动更新） |
| `tests/visual/baseline/` | **17 场景 0 差异**（开发态 `updateEnabled=false` → 胶囊不渲染）；不更新基线 |

**明确不做（硬边界）**：

- **不新增设置项**（设置项纪律：批次 0–4 不新增；唯一例外是批次 6「语言」）；关闭更新用环境变量 `FRAMEPICK_UPDATE_URL=off`；不加界面开关。
- **不改 `package.json`**（`build.publish.url` 仍是占位 `https://updates.invalid/framepick`，只用于让 electron-builder 生成 `latest.yml`；运行时一律由 `setFeedURL({ provider: 'generic', url })` 覆盖，不得去读/请求占位域名）；`package*.json` 无 diff。
- **不做 macOS 自动更新**（ad-hoc 签名 + 无 `latest-mac.yml` / zip 资产）；不做 GitHub provider 切换 / GitHub API 查询；不做增量下载之外的下载器改造。
- **不做代码签名 / 公证**（采购决策另函；本 change 只把不签名的风险与提示文案写清）。
- 不改 `src/main/ipc.ts`（1599）/ `src/preload/index.ts`（366）/ `src/shared/types.ts`（1307）——复用既有 `updateStatus` / `updateEnabled` / `updateCheck` / `updateInstall` / `onUpdateStatus`；不改 `App.tsx`（2431）/ `db.ts` / `pick*` / `pickbook` / `projects` / `delivery` / `cull` / `Sidebar` / `Toolbar` / `Gallery` / `paletteItems`；不改 schema；不引新依赖。
- 不改 `docs/release/release-notes-0.5.0…0.7.0.md` 历史文件（旧名「存照」留档）；不改 `scripts/verify-dist.mjs` / `clean-release.mjs`。
- 不建 `v*` tag、不 push、不归档；不发新版本。

---

## ④ 目标口径（施工核对表）

### 4.1 `updater.ts` 默认源、关闭开关与状态日志

1. `export const DEFAULT_FEED_URL = 'https://github.com/kaobei-renzhe/framepick/releases/latest/download'`
2. `feedUrl()`：
   - 按 `FRAMEPICK_UPDATE_URL` → `PHOTOCOFFER_UPDATE_URL` → `LUNARIS_UPDATE_URL` 顺序找第一个**非空白**值；
   - 值 `trim().toLowerCase()` ∈ `['off', 'none', '0']` → 返回 `''`（显式关闭，不看后面旧变量）；
   - 找到其它非空值 → 返回该值；
   - 全部未设 / 全空白 → 返回 `DEFAULT_FEED_URL`。
3. `updatesEnabled()`：`app.isPackaged && isAllowedFeed(feedUrl())`（`isAllowedFeed` 不变：https，或 http 仅限 `localhost` / `127.0.0.1` / `[::1]`）。
4. `checkForUpdates()`：
   - `!app.isPackaged` → `disabled` + `'开发模式下不检查更新'`（不变）；
   - `url === ''` → `disabled` + `'更新检查已关闭（FRAMEPICK_UPDATE_URL=off）'`；
   - `!isAllowedFeed(url)` → `disabled` + `'更新地址必须是 https'`（不变）；
   - 其余同现状：`installUpdater()` → `autoUpdater.setFeedURL({ provider: 'generic', url })` → `checking` → `autoUpdater.checkForUpdates()`。
5. `setStatus(next)`：状态流不变；**仅当 `next.state !== status.state`** 时 `void log.info('update', '更新状态', { state: next.state, version: next.version ?? '' })`（`downloading` 的 percent 变化不写日志；不写 URL / token）。
6. 其余行为不变：`autoDownload=false`（available 时手动调 `downloadUpdate()`）、`autoInstallOnAppQuit=false`、`allowDowngrade=true`、10 秒延迟、失败只 `log.warn` + `state:'error'`。

### 4.2 应用内「发现新版本」胶囊（`features/update/UpdatePill.tsx`）

- Props：无（自取数据）；挂载 effect：`window.api.updateEnabled()` → `enabled`；`window.api.updateStatus()` → 初始 `status`；`window.api.onUpdateStatus(setStatus)` 订阅（卸载退订）。`enabled !== true` 时直接 `return null`（不渲染任何 DOM，不订阅也可）。
- 渲染（`enabled === true`）：
  | `status.state` | 显示 | 说明 |
  | --- | --- | --- |
  | `available` | `发现新版本 v{version}，正在下载…`（`version` 缺省则 `发现新版本，正在下载…`） | `data-update-pill="available"`，`role="status"` `aria-live="polite"`，非交互 |
  | `downloading` | `正在下载新版本 {percent}%` | `data-update-pill="downloading"`，`role="status"` `aria-live="polite"`，非交互 |
  | `downloaded` | 按钮 `新版本 v{version} 已就绪 · 重启安装` | `data-update-pill="downloaded"`，`type="button"`，`onClick={() => void window.api.updateInstall()}`，`title="重启并安装新版本"` |
  | 其它（`idle` / `disabled` / `checking` / `latest` / `error`） | `null` | 不打扰 |
- 外观：纯灰阶 token（`border-[var(--border)]`、`bg-[var(--panel-2)]`、`text-[var(--muted)]` / `text-[var(--text)]`、`fs-1`、圆角胶囊）；高度与标题栏协调（约 24–26px）；不遮挡菜单、模式段、⌘K 按钮与窗口拖拽区（外层沿用 `noDrag` + `pointer-events-auto`）。
- 文案全部在 `features/update/copy.ts` 的 `UPDATE_COPY`（`available(version?)` / `downloading(percent)` / `downloaded(version?)` / `restartHint`）；新 tsx 无裸中文字面量。
- `TitleBarWithModes.tsx`：右侧集群 `<div className="flex items-center gap-2" style={noDrag}>` 内 `<UpdatePill />` 在 `<CommandPaletteButton />` 左侧；偏移值不变。

### 4.3 双语发版说明脚本（`scripts/release-body.mjs`）

- CLI：`node scripts/release-body.mjs [--version <v>] [--check <file>]`：
  - `--version` 缺省读根目录 `package.json` 的 `version`；
  - 目标文件 = `docs/release/release-notes-<version>.md`；`--check <file>` 时直接校验该文件（不读 version、不写输出）。
- 校验规则（`validateNotes(text)`）：
  - 必须有 `## 中文` 与 `## English` 两个二级标题（行首 `## 中文` / `## English`，允许行尾空白）；
  - 两段各自正文（到下一个 `## ` 或文件尾）去空白后**非空**；
  - 两个标题顺序为「中文在前、English 在后」；缺失 / 为空 / 顺序错 → 打印明确中文原因（指出缺哪一段）并 `process.exit(1)`。
- 输出：`release/release-notes.md` = 目标文件内容（原样，若结尾无换行补一个 `\n`；写前 `mkdirSync('release', { recursive: true })`）；成功打印 `[release] release notes → release/release-notes.md（N 字节）`。
- 无第三方依赖；被 `build.yml` / `build-mac.yml` 调用时工作目录为仓库根。
- 模板 `docs/release/release-notes-template.md`：`## 中文`（下载表含 Windows 未签名提示 + macOS ad-hoc 提示 → 这次改了什么 → 升级说明 → 已知限制）与 `## English`（对应英译）；占位符用 `<版本>` / `vX.Y.Z` 等；**必须能通过 `node scripts/release-body.mjs --check docs/release/release-notes-template.md`**（文件本身是双语两段，不参与发版前必须提交真实 notes 的校验）。
- 说明：当前 `package.json` 版本 0.10.1 没有 `docs/release/release-notes-0.10.1.md`（历史版本未补）→ **直接跑 `node scripts/release-body.mjs`（无 `--version`）会以「缺少发版说明」失败，属预期**；发版时（如 0.11.0）必须先提交 `release-notes-0.11.0.md`。验收用 `--check` + 临时样本验证成功 / 缺英文 / 缺中文 / 缺文件四种路径。

### 4.4 工作流（`.github/workflows/build.yml` / `build-mac.yml`）

- `build.yml`（Windows）：在 `Verify packaged files` 之后、`Upload artifact` 之前插入
  ```yaml
  - name: Compose release notes
    run: node scripts/release-body.mjs
  ```
  `Publish draft release` 步骤：去掉 `generate_release_notes: true`，加 `body_path: release/release-notes.md`（`files` / `draft: true` 不变）。
- `build-mac.yml`：在 `Verify code signature` 之后、`Upload artifact` 之前插入同名步骤；`Publish draft release` 同样改 `body_path: release/release-notes.md`（去掉 `generate_release_notes: true`）。
- 说明：两个 job 写同一份 `release/release-notes.md`、挂到同一个 draft release；草稿正文以最后一次写入为准（内容相同）。
- `release/` 在 `.gitignore` 中（生成物不入库）。

### 4.5 README 两版更新（`README.md` 英文 + `README.zh.md` 中文）

两版同步改写 `Auto-update` / `自动更新` 段与 `Release checklist` / `发布检查清单`、`Known limitations` / `已知限制` 中的相关条目：

1. **默认更新源**：打包版默认从 GitHub Releases 读取更新（feed = `https://github.com/kaobei-renzhe/framepick/releases/latest/download`，generic provider；`latest.yml` 与安装包在同一条已发布 release 上）；未设环境变量也会检查（启动 10 秒后静默检查；失败只记日志）。
2. **覆盖与关闭**：`FRAMEPICK_UPDATE_URL`（旧名 `PHOTOCOFFER_UPDATE_URL` / `LUNARIS_UPDATE_URL` 仍兼容，新 > 旧）可指向自建静态源（https，或本机 http mock）；`FRAMEPICK_UPDATE_URL=off`（或 `none` / `0`）**完全关闭更新检查、不联网**；开发模式（未打包）永远不检查。
3. **发版流程**：推 `v*` tag → CI 打包并在 `release/` 生成 `exe` + `latest.yml` + `.exe.blockmap`，`node scripts/release-body.mjs` 读取 `docs/release/release-notes-<version>.md`（**必须中英双语**：`## 中文` + `## English`）→ 起草 draft release（正文为双语 notes）→ 主人在 GitHub **Publish** 后客户端才能看到新版本。draft 期间 `releases/latest/download/latest.yml` 不会更新。
4. **客户端提示**：标题栏右侧出现更新胶囊（发现新版本 → 正在下载 → 新版本已就绪 · 重启安装）；关于页仍可手动检查更新与查看状态。
5. **回滚**：在 GitHub 发布一个热修 release，把 `latest.yml` 的 `version` / `files` 指回上一版本（`allowDowngrade=true`，客户端会装回旧版）。
6. **未签名风险（写清）**：Windows 安装包未做代码签名 → 手动安装时 SmartScreen 会提示「已保护你的电脑」→「更多信息 → 仍要运行」；自动更新下载的安装包同样未签名；electron-updater 会按 `latest.yml` 的 `sha512` 校验下载完整性与来源一致性，但校验的是「与 feed 一致」，不能替代代码签名身份；新发布者身份需要时间积累 SmartScreen 信誉。macOS：ad-hoc 签名、未公证，首次需在「系统设置 → 隐私与安全性 → 仍要打开」放行一次；**macOS 不提供自动更新**（ad-hoc 无 Team ID，Squirrel.Mac 无法校验），继续从 Releases 手动下载 dmg。
7. **发布检查清单**：删除「把三个文件上传到更新源 / 手动改 latest.yml」；改为「提交 `docs/release/release-notes-<version>.md`（中英双语）并 `node scripts/release-body.mjs` 通过」「推 tag 等 CI 起草 draft → 复核产物与正文 → Publish」「`FRAMEPICK_UPDATE_URL=off` 启动一次确认没有任何更新请求」等。
8. 两版 README 不得出现「存照 / photocoffer」旧名（除既有更名说明与迁移链）；保持既有 SmartScreen FAQ 条目（可保留原意）。

### 4.6 真实更新冒烟（mock feed，本地）

- 目的：验证打包版 exe 的完整「默认 source / 环境变量覆盖 → 检测新版本 → 下载 → sha512 校验 → `downloaded`」链路（不依赖真实新版本发布、不点「重启安装」）。
- 做法（脚本 `scripts/_update-smoke.mjs`，**ignored 不入库**，结果写 `.cache/update-smoke/result.json`）：
  1. `npm run dist` 产出 `release/win-unpacked/拾帧.exe`；
  2. 脚本起本地 HTTP 服务（127.0.0.1 随机端口）：`GET /latest.yml` 返回 `version: 0.10.2`（比 0.10.1 高）、`files: [{ url: 'dummy-0.10.2.exe', sha512: <dummy 文件 sha512 base64>, size: <len> }]`、`path`、`sha512`、`releaseDate`；`GET /dummy-0.10.2.exe` 返回一段确定的 dummy 字节（**不是可安装的安装器**）；
  3. 启动 `release/win-unpacked/拾帧.exe`：`FRAMEPICK_UPDATE_URL=http://127.0.0.1:<port>`、`IMAGENEST_USER_DATA=<临时目录>`（隔离用户数据与日志）；等待 ≥ 10s 启动延迟 + 下载完成；
  4. 读 `<临时 userData>/logs/framepick.log`：出现 `update` 的 `更新状态` 且 `state: downloaded`、`version: 0.10.2`（以及之前的 `available` → `downloading` 状态行）；
  5. 关闭应用；再以 `FRAMEPICK_UPDATE_URL=off`、另一临时 `IMAGENEST_USER_DATA` 启动一次，等待 ≥ 15s，确认日志**没有** `update` 状态行（无更新活动）；
  6. 不点「重启安装」（dummy 不是安装器）；结果 JSON 记录 `{ mockVersion, states, offClean }`。
- 可选附加：用真实默认 feed 启动（不设 `FRAMEPICK_UPDATE_URL`、`IMAGENEST_USER_DATA` 临时目录）→ 日志出现 `latest`（当前 0.10.1 与 latest 相同），证明默认源可连通（网络可达时）。

---

## ⑤ Acceptance Criteria（验收标准 · 12 条）

1. **默认源与关闭**：`updater.ts` 按 §4.1 实现（`DEFAULT_FEED_URL` 导出；env 新 > 旧；`off` / `none` / `0` 关闭；空白跳过；未设走默认；`updatesEnabled = packaged && allowed`；`disabled` 文案区分关闭与非法地址）；`setStatus` 仅 state 变化时 `log.info('update', '更新状态', { state, version })`（不记 percent 刷屏、不记 URL）。
2. **updater 测试**：`updater.test.ts` 覆盖 ≥8 场景：默认源（env 未设 → `updatesEnabled()===true`、`setFeedURL` 收到 `DEFAULT_FEED_URL`、状态 `checking`）；env 覆盖默认；`off` / `none` / `0` → `updatesEnabled()===false`、`disabled`、不调 `setFeedURL` / `checkForUpdates`；非 https → disabled 含 `https`；开发模式 → disabled；旧变量兼容（既有 3 条保留）；状态机（available → downloadUpdate → downloading → downloaded）；状态日志只在 state 变化时调用（mock `./logger` 断言调用次数 / 参数）。`npm test` 全过、总数只增（基线 84 文件 / 575 用例，报实际）。
3. **应用内胶囊**：`features/update/UpdatePill.tsx` + `copy.ts`（新 tsx 无裸中文字面量；纯灰阶；`data-update-pill` 三态；`available` / `downloading` 为 `role="status"` + `aria-live="polite"`；`downloaded` 为按钮且点击调 `updateInstall`；`updateEnabled=false` 渲染 `null`）；`TitleBarWithModes.tsx` 右侧收容（不遮挡菜单 / 模式段 / ⌘K / 拖拽）；**`App.tsx` 2431 0 diff**。
4. **双语脚本**：`scripts/release-body.mjs`（`--version` / `--check <file>`；校验 `## 中文` + `## English` 且正文非空、中文在前；失败非零退出 + 明确提示；成功写 `release/release-notes.md` 并打印字节数）；实跑记录四种路径：模板 `--check` 通过；临时样本缺 `## English` 失败；缺 `## 中文` 失败；`--version 9.9.9` 文件不存在失败。
5. **模板与文档**：`docs/release/release-notes-template.md`（双语 + 未签名提示，`--check` 通过）；`docs/release/README.md`（文件名 / 双语要求 / 发版前提交 / 未签名提示必写 / 0.5–0.7 不补 / `--check` 用法）；`docs/README.md` 发布段加模板与约定链接；历史 `0.5.0–0.7.0` 文件 0 diff。
6. **工作流**：`build.yml` 与 `build-mac.yml` 均含 `Compose release notes`（在 `Publish draft release` 之前；Windows 在 `Upload artifact` 之前）且 `Publish draft release` 用 `body_path: release/release-notes.md`、不再有 `generate_release_notes: true`；Windows 上传清单仍含 `release/*.exe`、`release/latest.yml`、`release/*.exe.blockmap`；mac 上传仍为 `release/*.dmg`；YAML 缩进 / 结构人工复核 + 文本断言。
7. **README 两版**：`README.md` 与 `README.zh.md` 按 §4.5 同步更新（默认源 / 覆盖 / `off` 关闭 / 发版流程 / 胶囊 / 回滚 / 未签名风险 / 清单 / mac 无自动更新）；两版信息一致；无旧名「存照 / photocoffer」新增；`package*.json` 无 diff。
8. **边界与守卫**：`typecheck` / `test` / `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture`（快照无上升、新文件 ≤350、0 环 / 0 越界 / 0 禁用词）/ `build` 全绿；`check:screenshots` **17 场景 0 差异**；边界 0 diff：`src/main/ipc.ts` 1599 / `src/preload/index.ts` 366 / `src/shared/types.ts` 1307 / `src/renderer/src/App.tsx` 2431 / `src/main/db.ts` / `pick*.ts` / `pickbook/**` / `projects/**` / `delivery/**` / `cull/**` / `Sidebar` / `Toolbar` / `Gallery` / `paletteItems` / `scripts/verify-dist.mjs` / `scripts/clean-release.mjs` / `docs/release/release-notes-0.*.md`；不改 schema、不加依赖、不加设置项、不加 IPC。
9. **行数**：`updater.ts` ≤170 非空（134 →）；`TitleBarWithModes.tsx` ≤70；`UpdatePill.tsx` / `copy.ts` / `release-body.mjs` 各 ≤350；其余快照文件不变。
10. **真机 / 打包冒烟**：按 §4.6 完成 mock feed 冒烟（`release/win-unpacked/拾帧.exe` + `IMAGENEST_USER_DATA` 临时目录 + `FRAMEPICK_UPDATE_URL=http://127.0.0.1:<port>`）：日志出现 `available` → `downloading` → `downloaded`（`version: 0.10.2`）；`off` 启动无 `update` 日志；`.cache/update-smoke/result.json` 记录结果；未点重启安装。
11. **走查**：开发者模式（未打包）关于页「检查更新」仍显示「开发模式下不检查更新」；打包版默认源（网络可达时）在关于页点检查更新显示「已是最新版本」或错误提示但不崩、不弹窗；`FRAMEPICK_UPDATE_URL=off` 时关于页隐藏更新入口（`updateEnabled=false`）——写入交付说明。
12. **交付**：交付说明含 commit hash、文件、行数前后、测试数、脚本四路径验证输出、冒烟结果、README 改动点、边界核对；一个 commit（「批次 5-A」）；不建 `v*` tag、不 push、不归档。

---

## ⑥ 与宪章的对应

- I 边界透明：更新源与关闭方式公开（README + 默认常量）；默认检查仅在打包版、10 秒延迟、失败静默；`off` 可完全关闭联网检查。
- II 用户数据：更新检查只访问 feed 与安装包资产，不携带任何图库 / 用户数据；不加遥测。
- III 迁移：不触 schema（`CURRENT_SCHEMA` 保持 12）；不改任何存储键与 appId。
- IV 验证：`updater.test.ts`（mock electron / electron-updater）+ 脚本四路径实跑 + 打包 exe mock feed 冒烟 + 17 场景 0 差异 + 守卫全绿。
- V 本地优先：零新依赖；除更新检查（可 `off` 关闭）外无新增联网路径。
