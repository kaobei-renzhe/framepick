# Change 提案 · rebrand-shizhen（品牌更名：存照 / photocoffer → 拾帧 / framepick）

> 状态：**草案**（2026-12-16）。规模：**大改动**（触及 `brand-identity` 的 Ask first 项：品牌标识）→ 走完整四件套；本稿先交 proposal，`tasks.md` 与 `specs/brand-identity` delta 在确认后补齐。

---

## ① Why（为什么改）

- **中文名「存照」**出自「立此存照」，一股公文/档案味，和“摄影师的工具”气质不搭；**英文名「Photocoffer」**里的 coffer 是生僻词、拼读不一致，且它同时是 npm 包名、仓库名和安装包文件名，用户第一眼看到 `photocoffer-0.9.0-win-x64.exe` 会困惑。主人明确表示两个都别扭。
- 取名过程的事实：摄影类 App 里“温暖 + 人文”的现成词几乎被占满（银盐、册页、留影、栖光、留光、显影、拾光……均已有同名产品或注册）；「影志」在**第 9 类已被他人注册**（编号 2628430，有效至 2029-09-06）。
- 最终选定自造词 **拾帧**（shí zhēn，2+1）：动宾结构＝拾起一帧帧画面；谐音「时针」（时间在走、画面留下）；9+9=18 画；不误导品类、无坏谐音。英文 **framepick**（npm 空闲）。
- **主人已在中国商标网核查：第 9、42 类无在先注册**（2026-12-16）。
- 时机：0.9.0 刚发、用户基数小，是改名成本最低的窗口。

**核心不变式**：改名只换名字——**不动数据、不动 schema、不动 appId、不动内部键**；老用户升级后设置、图库、密钥、模型原样可用。

---

## ② What Changes（影响范围）

| 层 | 文件 | 改动 |
| --- | --- | --- |
| 身份 | `package.json` | `name`: `photocoffer` → `framepick`；`build.productName`: `存照` → `拾帧`；`build.artifactName` → `framepick-${version}-${os}-${arch}.${ext}`；`build.publish[0].url` 占位 → `https://updates.invalid/framepick`；**`build.appId` 不变** |
| 主进程 | `src/main/index.ts` | 窗口 `title: '存照'` → `'拾帧'`；`--mcp` 提示文案；**`LEGACY_APP_DIRS` 追加 `'photocoffer'`**（迁移逻辑不动）；注释里的命名链补一笔 |
| 主进程 | `src/main/logger.ts` | 日志文件名 `photocoffer.log` → `framepick.log`；回退链 `framepick.log → photocoffer.log → lunaris.log` |
| 主进程 | `src/main/backup.ts` | 仅用户可见文案「存照」→「拾帧」；备份 `app: 'photocoffer'` 标记与兼容列表（photocoffer / lunaris / image-nest）**不变** |
| 主进程 | `src/main/xmp.ts` | 导出 `x:xmptk="存照 0.4"` → `"拾帧 0.4"`（只写不读，旧 sidecar 不受影响） |
| 主进程 | `src/main/ipc.ts` | 弹窗标题「选择存照备份文件」→「选择拾帧备份文件」；默认文件名 `photocoffer-diagnostic.zip` / `photocoffer-settings.json` → `framepick-*` |
| 主进程 | `src/main/configTransfer.ts`、`src/shared/settingsTransfer.ts`、`src/shared/menu.ts` | 文案（「关于存照」等）；**`SETTINGS_APP_TAG = 'lunaris'` 不变** |
| 主进程 | `src/main/updater.ts` | 新增 `FRAMEPICK_UPDATE_URL`，保留 `PHOTOCOFFER_UPDATE_URL` / `LUNARIS_UPDATE_URL` 兼容（新 > 旧） |
| MCP | `src/main/mcp/stdio.ts`、`bridge.ts`、`agent/snippet.ts`、`agent/discovery.ts` | `serverInfo.name: 'cunzhao'` → `'framepick'`；配置片段键 `cunzhao` → `framepick`；提示文案；**`resolveUserDataDir()` 的目录名 `photocoffer` → `framepick`**（必须同步，否则桥找不到网关） |
| 渲染 | `TitleBar.tsx`、`Logo.tsx`（`aria-label`）、`index.html`（`<title>`）、`Welcome.tsx`、`FirstRunDialog.tsx`、`HelpDialog.tsx`（含 `DOC_URL`）、`ImportDialog.tsx`、`EquipmentDialog.tsx`、`SettingsDialog.tsx`、`App.tsx`、`inspector/PerfTab.tsx`、`public/theme-boot.js`（注释） | 「存照」→「拾帧」；帮助里的仓库链接 |
| 测试 | `mcp/stdio.test.ts`、`shared/settingsTransfer.test.ts`、`renderer/src/lib/copy.test.ts`、`backup.test.ts`、`diagnostic.test.ts`、`externalUrl.test.ts` | 断言随文案 / 日志名 / 仓库 URL 更新；**不删用例** |
| 构建 / CI | `electron.vite.config.ts`（CSP 插件名，可选）、`.github/workflows/build.yml`、`build-mac.yml`（artifact 名 → `framepick-windows` / `framepick-mac`）、`scripts/clean-release.mjs`（正则加 `framepick`，保留旧名） | — |
| 文档 | `README.md`（标题、徽标、下载链接、路径表、环境变量）、`openspec/specs/brand-identity/spec.md`（产品名 / 英文名 / 历史命名加 photocoffer / appId 说明）、`openspec/project.md`、`AGENTS.md`（Identity 段） | **`constitution.md` 不改** |
| 仓库 | GitHub 仓库 `photocoffer` → `framepick`（**主人操作**；GitHub 自动 301），本地 remote 更新 | — |

**非目标（不改）**：`CURRENT_SCHEMA`（仍 9）、`appId`、localStorage 内部键 `lunaris:*`、`SETTINGS_APP_TAG`、备份 `app` 标记与兼容列表、图库目录 / `library.db` / 索引映射 / 缩略图与预览（都在图库目录内）、Logo 资产（三原色拍立得造型）、XMP 读取逻辑、功能模块命名（「相纸」作为导出模块名、slogan 属后续小改动）、任何 LLM / 网关行为。

---

## ③ 关键决策

| # | 决策 | 否决的替代 | 理由 |
| --- | --- | --- | --- |
| D1 | 中文 **拾帧**、英文 **framepick**；包名 / 产物名 / 仓库名统一用 `framepick` | 再换一个词 | 现成好词已被占满或被注册；拾帧顺口、有动宾逻辑、谐音正面；framepick npm 空闲 |
| D2 | **appId 保留 `com.silvermoon.cunzhao`** | 换成 `com.silvermoon.shizhen` 之类 | appId 是安装 / 卸载 / 升级 / 任务栏的身份；换掉等于“新应用”，老用户要重装。标识与显示名不一致不影响用户 |
| D3 | **文件格式标识全部不动**：备份 `app: 'photocoffer'`、`SETTINGS_APP_TAG = 'lunaris'`、内部键 `lunaris:*` | 一并改成新名 | 这些是兼容标识、用户不可见；改了只会让历史备份 / 设置导出 / 本地状态失效 |
| D4 | userData 迁移走既有 `LEGACY_APP_DIRS` 链（追加 `photocoffer`）；模型目录继续靠 `migrateModelDir()` 回退搬迁 | 写一次性迁移脚本 | 复用已验证 7 次的迁移机制；只搬业务数据，缓存重建 |
| D5 | 更新源：新增 `FRAMEPICK_UPDATE_URL`，旧变量继续兼容 | 直接改名 | 自建更新源的用户不受影响 |
| D6 | MCP 命名（`serverInfo.name` / 配置键 / userData 解析）改新名 | 保持 `cunzhao` | 0.9.0 刚发、配置过 MCP 的用户极少；设置页可重新复制片段 |
| D7 | 日志文件改 `framepick.log` 并保留回退链 | 保持 `photocoffer.log` | 新名新文件，历史日志仍可导出 |

---

## ④ 迁移与兼容（老用户升级路径）

| 用户资产 | 改名后 | 机制 |
| --- | --- | --- |
| 设置 / 布局 / 自动备份 / 图库列表（`config.json`，含 `libraryIndex` 索引映射） | ✅ 保留 | `LEGACY_APP_DIRS` 追加 `photocoffer` → `migrateLegacyUserData()`（目标已有 `config.json` 时不覆盖） |
| 器材库 `gear.json`、日志 `logs`、LLM 密钥 `llm-keys` / `llm-key.bin` | ✅ 保留 | 同上 |
| CLIP 模型（`userData/models`） | ✅ 保留 | `migrateModelDir()` 从旧应用目录回退搬迁 |
| 图库目录、`library.db`、缩略图 / 预览（`<indexDir>/thumbnails`、`previews`） | ✅ 不受影响 | 本来就在图库目录里，与应用名无关 |
| 历史备份包 / 设置导出文件 | ✅ 仍可恢复 | `app` 标记与兼容列表不变；错误文案换新名 |
| XMP sidecar | ✅ 不受影响 | `xmptk` 只写不读 |
| MCP 客户端配置 | ⚠️ 需重新复制 | 键名 `cunzhao` → `framepick` |
| 安装位置 / 开始菜单 / 卸载项 | ⚠️ 待实测 | 见风险 R1 |

---

## ⑤ Acceptance Criteria（验收标准 · 14 条）

1. `package.json`：`name = framepick`、`productName = 拾帧`、`artifactName` 前缀 `framepick`、publish 占位 URL 更新、**`appId` 仍为 `com.silvermoon.cunzhao`**。
2. 用户可见位置不再出现「存照」与 `photocoffer`（允许例外：迁移链 / 历史命名说明、测试里的旧数据、注释中的历史记录）。
3. `LEGACY_APP_DIRS` 含 `'photocoffer'`；新目录首次启动能从 `photocoffer` 搬 `config.json` / `gear.json` / `logs` / `llm-keys` / `llm-key.bin`；目标已有 `config.json` 时不覆盖（单测覆盖）。
4. **真机升级（Windows）**：已装 0.9.x（存照）→ 安装新版本 → 设置、图库列表、器材库、LLM 密钥、模型均可用；交付说明附步骤或截图。
5. MCP：`resolveUserDataDir()` 指向 `framepick`；打包后桥能读到 `agent-gateway.json`；`serverInfo.name` 与配置片段键为 `framepick`；设置页提示“旧配置需重新复制”。
6. 备份 / 设置导入导出：旧文件（`app: photocoffer / lunaris / image-nest`、`SETTINGS_APP_TAG = lunaris`）仍可恢复；错误文案为「拾帧」。
7. XMP 导出 `xmptk="拾帧 0.4"`；已有 sidecar 读取不受影响。
8. 日志写入 `userData/logs/framepick.log`；旧 `photocoffer.log` / `lunaris.log` 仍能被诊断导出读到。
9. 更新源：`FRAMEPICK_UPDATE_URL` 生效；旧变量仍生效；未配置时保持“不联网”。
10. CI：artifact 名 `framepick-windows` / `framepick-mac`；`clean-release.mjs` 能清理 `framepick-*`（旧名仍支持）。
11. 文档同步：README、brand-identity spec、project.md、AGENTS.md；`constitution.md` 未改。
12. `npm run typecheck` 通过；`npm test` 全绿（**基线 53 文件 / 314 测试，只增不减**）；`check:contrast`、`check:ui-guards`、`build` 通过。
13. 产物：`framepick-<version>-win-x64.exe` / `framepick-<version>-mac-arm64.dmg`；`resources/mcp-bridge.cjs` 仍在包内。
14. 仓库改名后：本地 remote 指向新地址；README 与帮助里的链接可用。

---

## ⑥ 风险

| # | 风险 | 应对 |
| --- | --- | --- |
| R1 | **NSIS 升级路径不确定**：`productName` 变了，安装目录与快捷方式会变；electron-builder 是否按 appId 原地升级需实测 | 必须做 AC4 真机验证；不通过则发布说明写明“先卸载旧版再安装（配置与图库自动沿用）”，迁移链兜底 |
| R2 | 仓库改名后老版本自动更新 | GitHub 301 自动跳转；自建更新源靠 D5 的旧变量兼容 |
| R3 | 已配置过 MCP 的用户配置失效 | 设置页提示重新复制；0.9.0 用户基数极小 |
| R4 | 商标 | 主人已查第 9、42 类无在先；建议尽快提交注册（周期约 9 个月，期间可正常使用） |
| R5 | 老用户不认识新名 | 发布说明首行写明“存照更名为拾帧，数据与设置不变”；README 保留一行更名说明 |

---

## ⑦ 与宪章的对应

- **I 边界透明**：不涉及模型 / 云端路径。
- **II 用户数据不可被静默改写**：不触碰 `override` 三列；只改标识与文案，数据文件格式不变。
- **III 迁移**：`CURRENT_SCHEMA` 仍 9，无迁移。
- **IV 验证**：见 ⑤（含真机升级与测试基线）。
- **V 本地优先**：不引入联网路径；更新源默认仍不配置。

---

## ⑧ 配套

确认本提案后补齐 `tasks.md`（按 ⑤ 拆到文件级，含 AC4 真机升级步骤）与 `specs/brand-identity/spec.md` delta，再交 Trae 施工。
