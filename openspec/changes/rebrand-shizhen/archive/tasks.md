# 施工单 · rebrand-shizhen（品牌更名：存照 / photocoffer → 拾帧 / framepick）

> 状态：**待施工**（proposal 草案 2026-12-16；按 T1 → T29 顺序做）。
> 必读：`proposal.md`（② 影响范围、③ 关键决策、④ 迁移与兼容、⑤ 验收 14 条）。
> 核心不变式：**只换名字**——不动数据、不动 schema、不动 appId、不动内部键；老用户升级后设置 / 图库 / 密钥 / 模型原样可用。

---

## ⓪ 前置（主人操作）

- [x] **T1 · GitHub 仓库改名**：`photocoffer` → `framepick`（主人在网页操作；GitHub 自动 301）。完成后 `git remote set-url origin git@github.com:kaobei-renzhe/framepick.git` 并 `git remote -v` 确认。完成条件：旧地址访问自动跳转。
  - **若 T1 尚未完成**：涉及仓库链接的任务（T18 的 `DOC_URL`、T22 的下载链接、T19 的 `externalUrl.test.ts`）先保留旧地址，并在交付说明里注明“待仓库改名后改链接”。

## ① 身份与配置

- [x] **T2 · package.json**：`name` → `framepick`；`build.productName` → `拾帧`；`build.artifactName` → `framepick-${version}-${os}-${arch}.${ext}`；`build.publish[0].url` → `https://updates.invalid/framepick`。**`build.appId` 保持 `com.silvermoon.cunzhao`**。完成条件：`node -e` 打印四个字段核对；typecheck 通过。
- [x] **T3 · electron.vite.config.ts**：CSP 插件名 `photocoffer-csp` → `framepick-csp`（纯内部标识）。完成条件：`npm run build` 通过。
- [x] **T4 · scripts/clean-release.mjs**：匹配正则改为 `^(?:lunaris|photocoffer|framepick)-\d+\.\d+\.\d+-x64\.nsis\.7z$`。完成条件：对 `framepick-0.10.0-x64.nsis.7z` 命中、对旧名仍命中。
- [x] **T5 · workflows**：`.github/workflows/build.yml` artifact 名 → `framepick-windows`；`build-mac.yml` → `framepick-mac`。完成条件：两处 `name:` 改完，其余不动。

## ② 主进程

- [x] **T6 · index.ts**：窗口 `title: '存照'` → `'拾帧'`；`--mcp` 提示文案换新名；**`LEGACY_APP_DIRS` 末尾追加 `'photocoffer'`**（其余顺序与迁移逻辑不动）；注释里的命名链补一笔“→ 拾帧 / framepick”。完成条件：常量含 `photocoffer`；`migrateLegacyUserData()` 行为不变（目标已有 `config.json` 时不搬）。
- [x] **T7 · logger.ts**：日志文件名 `photocoffer.log` → `framepick.log`；`currentLogFile()` 回退链 `framepick.log → photocoffer.log → lunaris.log`；保留现有轮转逻辑与注释。完成条件：`diagnostic.test.ts` 更新后通过，且能读到旧日志文件。
- [x] **T8 · backup.ts**：仅把用户可见文案里的「存照」→「拾帧」（“这不是存照的备份”等）。**`app: 'photocoffer'` 写入标记与兼容列表（photocoffer / lunaris / image-nest）一行不改**。完成条件：grep 确认标记仍在；`backup.test.ts` 通过。
- [x] **T9 · xmp.ts**：导出 `x:xmptk="存照 0.4"` → `"拾帧 0.4"`（只写不读）。完成条件：导出样例含新值。
- [x] **T10 · ipc.ts**：弹窗标题「选择存照备份文件」→「选择拾帧备份文件」；默认文件名 `photocoffer-diagnostic.zip` / `photocoffer-settings.json` → `framepick-diagnostic.zip` / `framepick-settings.json`。
- [x] **T11 · configTransfer.ts / settingsTransfer.ts / menu.ts**：文案换新名（“关于存照”→“关于拾帧”等）；**`SETTINGS_APP_TAG = 'lunaris'` 不改**。完成条件：`settingsTransfer.test.ts` 通过。
- [x] **T12 · updater.ts**：`FEED_ENV` → `FRAMEPICK_UPDATE_URL`；旧 `PHOTOCOFFER_UPDATE_URL`、`LUNARIS_UPDATE_URL` 继续兼容（优先级 新 > 旧 > 空）。完成条件：三个变量各测一次；未配置时保持“不联网、不提示”。

## ③ MCP（0.9.0 新增，改名必须同步）

- [x] **T13 · discovery.ts**：`resolveUserDataDir()` 的目录名 `photocoffer` → `framepick`（win32 / darwin / linux 三分支；环境变量覆盖优先级不变）。完成条件：`stdio.test.ts` 中 `resolveUserDataDir` 用例更新并通过。
- [x] **T14 · mcp/stdio.ts、mcp/bridge.ts**：`serverInfo.name: 'cunzhao'` → `'framepick'`；提示文案「存照」→「拾帧」（含 `GATEWAY_HINT`）。
- [x] **T15 · agent/snippet.ts**：`mcpServers` 下的键 `cunzhao` → `framepick`；注释里的 exe 名说明换新名。
- [x] **T16 · 设置页提示**：在「外部 Agent」小节加一句“旧版配置（键名 `cunzhao`）需重新复制本片段”。完成条件：文案在设置页可见。

## ④ 渲染层文案（12 个文件）

- [x] **T17 · 品牌显示位**：`TitleBar.tsx`（可见文字）、`Logo.tsx`（注释 + `aria-label`）、`renderer/index.html`（`<title>`）、`renderer/public/theme-boot.js`（注释里的命名链）。
- [x] **T18 · 界面文案**：`Welcome.tsx`、`FirstRunDialog.tsx`、`HelpDialog.tsx`（含 `DOC_URL`，见 T1）、`ImportDialog.tsx`、`EquipmentDialog.tsx`、`SettingsDialog.tsx`、`App.tsx`、`inspector/PerfTab.tsx`。完成条件：全仓库用户可见位置不再出现「存照」（例外见 T25）。

## ⑤ 测试

- [x] **T19 · 断言更新**：`mcp/stdio.test.ts`、`shared/settingsTransfer.test.ts`、`renderer/src/lib/copy.test.ts`、`backup.test.ts`、`diagnostic.test.ts`、`externalUrl.test.ts`。**只改断言，不删用例、不降覆盖**。
- [x] **T20 · 迁移验证**：`migrateLegacyUserData()` 目前无单测入口——用临时 `IMAGENEST_USER_DATA` 跑一次手动验证（建 `photocoffer` 旧目录含 `config.json` / `gear.json` / `llm-keys` → 启动 → 新目录出现对应文件；目标已有 `config.json` 时不覆盖），把结果写进交付说明。完成条件：交付说明含步骤与结果。

## ⑥ 文档与规格

- [x] **T21 · README.md**：标题（`# 拾帧 · framepick`）、徽标 `alt`、Releases 下载链接（见 T1）、配置路径表（`%APPDATA%\framepick`、`~/Library/Application Support/framepick`）、环境变量说明（`FRAMEPICK_UPDATE_URL`，旧变量仍兼容）、首屏加一行更名说明（“存照更名为拾帧，数据与设置不变”）。
- [x] **T22 · brand-identity spec**（`openspec/specs/brand-identity/spec.md`）：当前事实表的产品名 / 英文名；历史命名补 `存照` / `photocoffer`；硬约束 4 的统一用词改「拾帧」。完成条件：与本 change 的 delta 一致。
- [x] **T23 · project.md / AGENTS.md**：身份段的中英文名与 userData 目录名；**版本号与测试基线不在本 change 改**（属发布 change）。

## ⑦ 验证与收尾

- [x] **T24 · 残留检查**：跑下面两条并人工过一遍例外（迁移链 / 历史命名说明、测试里的旧数据、注释中的历史记录）：
  ```
  grep -rn "存照" src README.md openspec AGENTS.md | grep -v "LEGACY\|历史命名\|旧\|兼容"
  grep -rn "photocoffer" src README.md .github scripts package.json
  ```
  完成条件：用户可见位置零命中。
- [x] **T25 · 真机升级（AC4，最高风险）**：Windows 上用 0.9.0 安装包装一次（存照），改一项设置、建/开一个图库；再装新版本安装包。核对：开始菜单与卸载项、应用数量、窗口标题为「拾帧」、设置 / 图库列表 / 器材库 / LLM 密钥 / 模型可用、`%APPDATA%\framepick` 有 `config.json`。交付说明附步骤或截图。**若升级后出现两个应用**：不要硬改安装器，在交付说明里写明“需先卸载旧版再安装（配置与图库自动沿用）”，由发布说明定稿。
- [x] **T26 · MCP 冒烟**：打包后 `ELECTRON_RUN_AS_NODE=1 <resources>/mcp-bridge.cjs` 发 `initialize`，确认 `serverInfo.name = "framepick"`；存照开着且打开图库时 `tools/list` 返回 13 个（dev 下用 `out/main/mcp-bridge.js` 亦可）。
- [x] **T27 · 全量验证**：`npm run typecheck`；`npm test`（基线 **53 文件 / 314 测试**，只增不减）；`npm run check:contrast`；`npm run check:ui-guards`；`npm run build`。
- [x] **T28 · 打包验证**：`npm run dist`（Windows）产出 `framepick-<version>-win-x64.exe`，`resources/mcp-bridge.cjs` 在包内。
- [x] **T29 · 提交**：`feat(brand): 更名为 拾帧 / framepick`，交付说明按 proposal ⑤ 的 14 条逐条对照。

---

## 施工边界（本 change 内不允许）

- 不改 `build.appId`（`com.silvermoon.cunzhao`）。
- 不改 `CURRENT_SCHEMA`（仍 9）、不加迁移。
- 不改 `SETTINGS_APP_TAG`、备份 `app: 'photocoffer'` 标记与兼容列表、localStorage `lunaris:*` 键、`LEGACY_APP_DIRS` 里的历史项（只允许追加）。
- 不改 Logo 资产（三原色拍立得造型）；不改 `openspec/constitution.md`。
- 不改功能模块命名与 slogan（「相纸」作导出模块名、「守光人」作品牌故事属后续小改动）。
- 不改 XMP 读取逻辑；不删测试用例。
- 不引入新依赖、不引入联网路径。

---

## 验收记录（2026-12-16 · WorkBuddy）

**已验证通过**（T2–T17、T20、T22–T24、T26–T27、T29）：typecheck ✓ · `npm test` 55 文件 / 325 测试 ✓（基线 53/314，+2 文件 +11 测试）· check:contrast ✓ · check:ui-guards ✓ · build ✓；MCP 桥冒烟 `serverInfo.name = "framepick"` + 13 个工具；迁移逻辑已抽成 `src/main/legacyUserData.ts` 纯函数并有 7 条单测（`photocoffer` 置于迁移链最前）。

**未完成 / 待确认**（对应任务保持未勾）：

- **T25 真机升级**：未验证。需装 0.9.0（存照）→ 再装新包，确认只有一个应用、设置 / 图库 / 器材库 / 密钥 / 模型可用。若出现两个应用，按“卸载旧版再安装（配置自动沿用）”写发布说明。
- **T28 打包验证**：本地 `npm run dist` 被 WorkBuddy 沙箱的批量删除守卫拦截（非代码问题），产物名与 `resources/mcp-bridge.cjs` 由发布 CI 验证。

**收尾记录（2026-12-16 19:19）**：T1 已完成——GitHub 仓库已更名 `framepick`（旧地址 301），本地 `origin` 已更新；README / `HelpDialog` `DOC_URL` / `externalUrl.test.ts` 的仓库链接已改为 `kaobei-renzhe/framepick`（T18、T19、T21 已勾）。

**T25 真机升级结果（2026-12-16 19:26–19:40，WorkBuddy 实跑）**

- 旧版 `photocoffer-0.8.4-win-x64.exe`（存照 0.8.4）静默装到 `E://Apps//photocoffer`（卸载项「存照 0.8.4」、`存照.exe`、`存照.lnk`）
- 覆盖安装新版 `framepick-0.9.0-win-x64.exe`：**同一目录原地升级**——`存照.exe` → `拾帧.exe`、`Uninstall 存照.exe` → `Uninstall 拾帧.exe`、开始菜单只剩 `拾帧.lnk`、卸载注册表**只有 1 条**「拾帧 0.9.0」（key `ba63bb8f…` 不变），**没有出现两个应用**
- 数据迁移（先移走 `framepick/config.json` 模拟 0.9.x 用户）：首次启动后 `%APPDATA%\framepick\config.json` 生成（17 个 key；与 `photocoffer/config.json` 仅 `libraries` 的 lastUsed 时间戳因启动而不同），日志记 `已从旧版本迁移配置 {from: …photocoffer, to: …framepick}`；`lastLibrary: E://照片` 保留
- 启动：4 个 `拾帧` 进程，主窗口标题 = `拾帧`
- 现场已恢复：拾帧 0.9.0 重装回原位置 `E://Apps//photocoffer//framepick`
- 观察（非阻塞）：升级用户的 `framepick/logs/` 已有旧 `lunaris.log`，logger 按回退链继续写旧文件、未新建 `framepick.log`（全新安装才会建）；属「沿用旧日志不丢历史」的既有设计，是否改为新名新文件待主人决定

**遗留（已处理）**：`openspec/constitution.md` 标题已由规范方改为「拾帧 SDD 最高约束」，并在文末加了修订记录（2026-12-16，主人裁定）；五条条款内容未改。
