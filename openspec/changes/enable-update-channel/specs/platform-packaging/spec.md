# Delta 规格 · platform-packaging（enable-update-channel）

> 变更类型：ADDED + MODIFIED。完整当前事实见 `openspec/specs/platform-packaging/spec.md`（现状：更新源只读环境变量、未配置时 disabled；发版用 `generate_release_notes`）。
> 状态：待施工（批次 5-A）。**spike 已定**：`https://github.com/kaobei-renzhe/framepick/releases/latest/download/latest.yml` 返回 302 → 最新已发布 release 的 `latest.yml`（200，内容有效），资产 `framepick-<version>-win-x64.exe` 可下载 → **generic provider + GitHub Releases `releases/latest/download` 作为默认更新源可行**。本 change：默认源落地 + `FRAMEPICK_UPDATE_URL=off` 关闭 + 状态日志；双语 release notes 接入草稿发布；README 与未签名风险说明更新。**不做签名实施（决策另函）、不做 macOS 自动更新。**

---

## ADDED Requirements

### Requirement: 默认更新源与关闭方式（`src/main/updater.ts`）

- `DEFAULT_FEED_URL = 'https://github.com/kaobei-renzhe/framepick/releases/latest/download'`（导出的常量；generic provider 读取已发布 release 上的 `latest.yml`）；
- `feedUrl()` 解析顺序：
  1. 环境变量 `FRAMEPICK_UPDATE_URL` → `PHOTOCOFFER_UPDATE_URL` → `LUNARIS_UPDATE_URL`（空白值跳过）；
  2. 第一个非空白值 `trim().toLowerCase()` ∈ `off` / `none` / `0` → 视为**显式关闭**（返回空串，不再看旧变量）；
  3. 其它非空白值 → 作为 feed 地址（覆盖默认源）；
  4. 全部未设 → `DEFAULT_FEED_URL`；
- `updatesEnabled()` = `app.isPackaged && isAllowedFeed(feedUrl())`（`isAllowedFeed` 不变：https，或 http 仅限 `localhost` / `127.0.0.1` / `[::1]`）；
- `checkForUpdates()`：`!app.isPackaged` → `disabled`「开发模式下不检查更新」；`url === ''` → `disabled`「更新检查已关闭（FRAMEPICK_UPDATE_URL=off）」；`!isAllowedFeed(url)` → `disabled`「更新地址必须是 https」；其余：`installUpdater()` → `autoUpdater.setFeedURL({ provider: 'generic', url })` → `checking` → `autoUpdater.checkForUpdates()`；
- 行为不变：启动后 10 秒静默检查（`scheduleUpdateCheck`），失败只 `log.warn` 不弹窗、不阻塞离线使用；`autoDownload=false`（发现新版本后自动 `downloadUpdate()`）、`autoInstallOnAppQuit=false`、`allowDowngrade=true`、`quitAndInstall`；
- `setStatus(next)`：仅当 `next.state !== status.state` 时 `log.info('update', '更新状态', { state, version })`（不逐 percent 记录；不写 URL / token）；
- `package.json → build.publish.url` 保持占位（仅供 electron-builder 生成 `latest.yml`）；**运行时不得读取或请求该占位地址**（始终 `setFeedURL` 覆盖）；`package*.json` 无 diff；
- 不新增设置项、不新增 IPC 通道（渲染层复用既有 `updateStatus` / `updateEnabled` / `updateCheck` / `updateInstall` / `onUpdateStatus`）。

#### Scenario: 默认启用 / 环境变量覆盖 / 显式关闭

- **WHEN** 打包版未设置任何更新环境变量
- **THEN** `updatesEnabled() === true`；`checkForUpdates()` 以 `{ provider: 'generic', url: DEFAULT_FEED_URL }` 调 `setFeedURL` 并进入 `checking`
- **WHEN** 设置 `FRAMEPICK_UPDATE_URL=https://mirror.example.com/framepick`
- **THEN** `setFeedURL` 收到该地址（覆盖默认源）；旧变量 `PHOTOCOFFER_UPDATE_URL` / `LUNARIS_UPDATE_URL` 仍兼容（新 > 旧；新变量空白退回旧变量）
- **WHEN** 设置 `FRAMEPICK_UPDATE_URL=off`（或 `none` / `0` / `OFF`）
- **THEN** `updatesEnabled() === false`；`checkForUpdates()` 返回 `{ state: 'disabled', message: '更新检查已关闭（FRAMEPICK_UPDATE_URL=off）' }`，不调 `setFeedURL` 与 `checkForUpdates`
- **WHEN** `FRAMEPICK_UPDATE_URL=http://evil.example.com`（非本机 http）
- **THEN** `updatesEnabled() === false`；`checkForUpdates()` 返回 `disabled` 且 `message` 含 `https`
- **WHEN** 未打包（开发模式）
- **THEN** `updatesEnabled() === false`；`checkForUpdates()` 返回 `disabled`「开发模式下不检查更新」
- **WHEN** 状态从 `available` → `downloading`（percent 多次变化）→ `downloaded`
- **THEN** 日志 `update 更新状态` 只写 `available` / `downloading` / `downloaded` 三条（percent 变化不刷日志），内容含 `state` 与 `version`、不含 URL

### Requirement: 双语发版说明与发版门（`scripts/release-body.mjs` + `docs/release/`）

- 发版说明文件：`docs/release/release-notes-<version>.md`（`<version>` = `package.json` 的 `version`，可 `--version` 覆盖），**必须**包含 `## 中文` 与 `## English` 两个二级标题（中文在前）且两段正文各自非空；
- `scripts/release-body.mjs`：
  - `node scripts/release-body.mjs [--version <v>] [--check <file>]`：`--check <file>` 只校验指定文件（不读 version、不写输出）；否则校验 `docs/release/release-notes-<version>.md`；
  - 校验失败（文件缺失 / 缺 `## 中文` / 缺 `## English` / 某段正文为空 / 顺序错）→ 打印明确中文原因并 `process.exit(1)`；
  - 成功 → 写 `release/release-notes.md`（`mkdirSync('release', { recursive: true })`；内容原样、结尾保证一个 `\n`）并打印 `[release] release notes → release/release-notes.md（N 字节）`；
  - 无第三方依赖；
- `docs/release/release-notes-template.md`：中英双语模板（下载表 + 这次改了什么 + 升级说明 + 已知限制；**未签名提示必写**：Windows SmartScreen「更多信息 → 仍要运行」、更新包同样未签名、`latest.yml` 的 sha512 只校验与 feed 一致不替代代码签名；macOS ad-hoc 需手动放行）；模板本身必须通过 `--check`；
- `docs/release/README.md`：约定（文件名、双语两段、发版前提交、未签名提示必写、`0.5.0–0.7.0` 历史文件不补、`--check` 用法）；`docs/README.md` 发布段补模板与约定链接；
- 工作流：`build.yml` 与 `build-mac.yml` 在 `Publish draft release` 之前执行 `node scripts/release-body.mjs`，`Publish draft release` 以 `body_path: release/release-notes.md` 设置草稿正文（**不再使用 `generate_release_notes: true`**）；Windows 上传 `release/*.exe`、`release/latest.yml`、`release/*.exe.blockmap` 不变；mac 仍只上传 `release/*.dmg`。

#### Scenario: 双语校验四路径与草稿发布

- **WHEN** `node scripts/release-body.mjs --check docs/release/release-notes-template.md`
- **THEN** 退出码 0（模板含 `## 中文` + `## English` 两段且正文非空）
- **WHEN** 样本缺 `## English`、缺 `## 中文`、或 `--version 9.9.9`（无对应文件）
- **THEN** 均以非零退出并打印缺哪一段 / 缺文件的中文原因
- **WHEN** 推 `v*` tag 触发 `build.yml`
- **THEN** `Compose release notes` 步骤在 `Upload artifact` 与 `Publish draft release` 之前运行；draft release 正文为 `release/release-notes.md`（中英双语），`files` 仍为 exe + latest.yml + blockmap；draft 未 Publish 前 `releases/latest/download/latest.yml` 不更新

### Requirement: 发布文档与未签名风险说明（README 两版）

`README.md`（英文）与 `README.zh.md`（中文）SHALL 同步更新（信息一致）：

- Auto-update / 自动更新：默认更新源 = GitHub Releases `releases/latest/download`（`latest.yml` 与安装包在同一条已发布 release）；未设环境变量也会在启动 10 秒后静默检查；`FRAMEPICK_UPDATE_URL`（旧名兼容）可覆盖；`FRAMEPICK_UPDATE_URL=off`（或 `none` / `0`）完全关闭更新检查、不联网；开发模式不检查；失败只记日志；
- 发版流程：推 `v*` tag → CI 打包生成 exe / `latest.yml` / blockmap + `release-body.mjs` 合成双语草稿正文 → 主人在 GitHub **Publish** 后客户端才可见；**发版前必须提交 `docs/release/release-notes-<version>.md`（中英双语）**；回滚 = 发布热修 release 把 `latest.yml` 写回上一版（`allowDowngrade=true`）；
- 客户端提示：标题栏右侧更新胶囊（发现新版本 → 正在下载 → 新版本已就绪 · 重启安装）；关于页仍可手动检查；
- 未签名风险（写清）：Windows 安装包与自动更新下载的安装包均未签名 → SmartScreen「已保护你的电脑」→「更多信息 → 仍要运行」；`latest.yml` 的 `sha512` 校验下载完整性与 feed 一致性，不替代代码签名身份；macOS 为 ad-hoc 签名未公证，首次需手动放行；**macOS 不提供自动更新**（Squirrel.Mac 需校验签名身份，ad-hoc 无 Team ID），继续手动下载 dmg；
- 发布检查清单 / Release checklist 更新：去掉「手动上传三个文件 / 手动改 latest.yml」；新增「双语发版说明文件存在且 `node scripts/release-body.mjs` 通过」「推 tag → 复核 draft 产物与正文 → Publish」「`FRAMEPICK_UPDATE_URL=off` 启动一次确认无更新请求」；
- 两版不得新增旧名「存照 / photocoffer」；既有 SmartScreen FAQ 保留。

#### Scenario: 文档与清单同步

- **WHEN** 对比 `README.md` 与 `README.zh.md` 的 Auto-update / 自动更新、Release checklist / 发布检查清单、Known limitations / 已知限制
- **THEN** 两版均含默认源、`off` 关闭、双语发版说明要求、标题栏胶囊、回滚方式、未签名风险、macOS 无自动更新；清单中不再有「手动上传三个文件」

---

## MODIFIED Requirements

### Requirement: 平台域硬约束 4 / 5 改写（默认更新源）

原硬约束 4「更新源只读 `FRAMEPICK_UPDATE_URL`（兼容旧名）；不写死任何真实更新域名，不用占位域名触发更新」与 5「未配置更新源时保持 disabled；不得让自动更新阻塞离线使用」SHALL 改为：

4. 更新源解析顺序：`FRAMEPICK_UPDATE_URL` > `PHOTOCOFFER_UPDATE_URL` > `LUNARIS_UPDATE_URL` > 默认 `DEFAULT_FEED_URL`（`https://github.com/kaobei-renzhe/framepick/releases/latest/download`）；`off` / `none` / `0` 为显式关闭；`package.json → build.publish.url` 仅作 `latest.yml` 生成占位，运行时一律 `setFeedURL({ provider: 'generic', url })` 覆盖，**不得请求占位域名**；
5. 开发模式或显式关闭（`FRAMEPICK_UPDATE_URL=off` 等）时保持 disabled 且无任何更新网络请求；更新检查不得阻塞离线使用（10 秒延迟、失败只记日志、不弹窗）；不新增设置项（关闭更新只用环境变量）。

其余硬约束保持：不擅自改 `titleBarStyle`；Windows 菜单 5 个；mac 产物真机验证；平台裁剪 / 图标 / 架构守卫 / 视觉回归基线受保护；`macOS 自动更新不可用（ad-hoc）` 仍成立（继续手动下载 dmg）。

---

## ③ 判定 / 验收（本 change 增量 · 待验收勾选）

- [ ] `updater.ts`：`DEFAULT_FEED_URL` 导出；env 链覆盖默认 / `off`·`none`·`0` 关闭 / 空白跳过；`disabled` 文案区分关闭与非法地址；状态日志仅 state 变化（不含 URL / 不逐 percent）；`updater.ts` ≤170 非空。
- [ ] `updater.test.ts` ≥8 场景（默认源启用 / env 覆盖 / off·none·0 / 非 https / 开发模式 / 旧变量兼容 / 状态机 / 状态日志）；`npm test` 全过、总数只增。
- [ ] `scripts/release-body.mjs` + 模板 + `docs/release/README.md` + `docs/README.md`；四路径实跑记录（模板通过 / 缺英文失败 / 缺中文失败 / 缺文件失败）。
- [ ] `build.yml` / `build-mac.yml` 均含 `Compose release notes` 且 `Publish draft release` 用 `body_path: release/release-notes.md`（无 `generate_release_notes`）。
- [ ] `README.md` / `README.zh.md` 同步更新默认源 / `off` / 发版流程 / 胶囊 / 回滚 / 未签名风险 / 清单 / mac 无自动更新；`package*.json` 无 diff。
- [ ] 打包 exe mock feed 冒烟：日志出现 `available` → `downloading` → `downloaded`（version 0.10.2）；`off` 启动无 `update` 日志；`.cache/update-smoke/result.json` 留档；未点重启安装。
- [ ] `typecheck` / `test` / `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture` / `build` / `check:screenshots`（17 场景 0 差异）全绿；边界 0 diff（`App.tsx` 2431 / `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 等）；`CURRENT_SCHEMA = 12`。
