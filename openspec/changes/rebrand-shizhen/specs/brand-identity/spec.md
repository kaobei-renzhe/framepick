# Delta 规格 · brand-identity（rebrand-shizhen）

> 变更类型：MODIFIED / ADDED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/brand-identity/spec.md`。
> 状态：**待施工**（proposal 草案 2026-12-16）。

---

## MODIFIED Requirements

### Requirement: 产品名与英文名

系统 SHALL 以 **「拾帧」** 为产品名（`package.json → build.productName`、窗口标题、开始菜单 / 关于页等用户可见位置），以 **`framepick`** 为英文名（npm `name`、`build.artifactName` 前缀、GitHub 仓库名、诊断包 / 设置导出的默认文件名前缀）。历史命名 `存照` / `photocoffer` SHALL 作为迁移链与兼容事实保留在说明中，SHALL NOT 再出现在用户可见位置。

#### Scenario: 身份字段

- **WHEN** 读取 `package.json`
- **THEN** `name = "framepick"`、`build.productName = "拾帧"`、`build.artifactName` 以 `framepick-` 开头、`build.publish[0].url` 含 `framepick`

#### Scenario: 用户可见文案统一

- **WHEN** 全量搜索 `src/`、`README.md` 的用户可见文案
- **THEN** 不出现「存照」或 `photocoffer`（例外仅限：迁移链 / 历史命名说明、测试中的旧数据、注释里的历史记录）

#### Scenario: 导出标识

- **WHEN** 导出 XMP、生成诊断包、导出设置文件
- **THEN** XMP `x:xmptk` 为 `拾帧 0.4`，诊断包与设置文件默认名为 `framepick-diagnostic.zip` / `framepick-settings.json`

### Requirement: appId 保持不变

`package.json → build.appId` SHALL 保持 `com.silvermoon.cunzhao`（2026-12-16 决策：换 appId 等于新应用，老用户需重装）。改名 SHALL NOT 改变安装 / 卸载 / 任务栏的身份标识。

#### Scenario: appId 校验

- **WHEN** 读取 `package.json`
- **THEN** `build.appId` 仍为 `com.silvermoon.cunzhao`

### Requirement: 内部标识保持不变（兼容）

以下标识 SHALL NOT 因改名而改变：`SETTINGS_APP_TAG`（`lunaris`）、备份包 `app: 'photocoffer'` 标记及其兼容列表（`photocoffer` / `lunaris` / `image-nest`）、localStorage 内部键 `lunaris:*`、`LEGACY_APP_DIRS` 中的历史项。`LEGACY_APP_DIRS` SHALL **追加** `'photocoffer'`，迁移逻辑（目标已有 `config.json` 时不搬）SHALL 不变。

#### Scenario: 历史备份仍可恢复

- **WHEN** 用 `app: 'photocoffer'`（或 `lunaris` / `image-nest`）标记的旧备份包执行恢复
- **THEN** 恢复成功；失败时的文案使用新名「拾帧」

#### Scenario: 旧设置导出仍可导入

- **WHEN** 导入 `SETTINGS_APP_TAG = lunaris` 的旧设置文件
- **THEN** 导入成功，不因改名被拒

---

## ADDED Requirements

### Requirement: userData 迁移与路径解析

改名后 Electron 的 userData 目录 SHALL 为 `<appData>/framepick`。首次启动时 SHALL 通过既有 `migrateLegacyUserData()` 从 `<appData>/photocoffer` 搬 `config.json`、`gear.json`、`logs`、`llm-keys`、`llm-key.bin`（目标目录已有 `config.json` 时 SHALL NOT 搬）。MCP 桥的 `resolveUserDataDir()` SHALL 返回同一目录（环境变量覆盖优先级不变）。日志 SHALL 写入 `logs/framepick.log`，并按 `framepick.log → photocoffer.log → lunaris.log` 回退读取旧日志。

#### Scenario: 老用户首次启动

- **WHEN** 机器上存在 `%APPDATA%/photocoffer/config.json`，且 `%APPDATA%/framepick` 不存在
- **THEN** 首次启动后 `%APPDATA%/framepick` 出现 `config.json`（以及存在的 `gear.json` / `logs` / `llm-keys` / `llm-key.bin`），设置、图库列表、器材库与已保存的 LLM 密钥可用

#### Scenario: 已有配置不被覆盖

- **WHEN** `%APPDATA%/framepick/config.json` 已存在
- **THEN** 不从 `photocoffer` 搬运任何文件

#### Scenario: MCP 桥找到网关

- **WHEN** 存照已打开图库并开启外部 Agent 接入，MCP 客户端以 `ELECTRON_RUN_AS_NODE=1` 运行 `mcp-bridge.cjs`
- **THEN** 桥在 `<appData>/framepick/agent-gateway.json` 读到 port/token，`tools/list` 返回 13 个工具

#### Scenario: 旧日志仍可导出

- **WHEN** 新日志尚未写入、但存在旧的 `photocoffer.log` 或 `lunaris.log`
- **THEN** 诊断导出能读到旧日志文件

### Requirement: 更新源环境变量

系统 SHALL 支持 `FRAMEPICK_UPDATE_URL` 作为更新源环境变量，并 SHALL 继续兼容 `PHOTOCOFFER_UPDATE_URL` 与 `LUNARIS_UPDATE_URL`（优先级：新 > 旧 > 空）。未配置任何变量时 SHALL 保持“不联网、不提示”。

#### Scenario: 旧变量仍生效

- **WHEN** 只设置 `PHOTOCOFFER_UPDATE_URL`
- **THEN** 更新检查仍使用该地址

#### Scenario: 未配置不联网

- **WHEN** 三个变量都未设置
- **THEN** 不发起任何更新请求，行为与改名前一致

### Requirement: 外部 Agent 接入的对外命名

MCP `initialize` 返回的 `serverInfo.name` SHALL 为 `framepick`；设置页生成的客户端配置片段中 `mcpServers` 下的键 SHALL 为 `framepick`；设置页 SHALL 提示“旧版配置（键名 `cunzhao`）需重新复制本片段”。

#### Scenario: 握手与配置片段

- **WHEN** MCP 客户端握手，并从设置页复制配置片段
- **THEN** `serverInfo.name = "framepick"`；片段中键名为 `framepick`；设置页可见旧配置提示
