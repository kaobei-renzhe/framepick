# Delta 规格 · brand-identity（refine-copy-and-naming）

> 变更类型：MODIFIED / ADDED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/brand-identity/spec.md`。
> 状态：待施工。批次 1 只改用户可见文案 / 展示名，不动兼容标识。

---

## MODIFIED Requirements

### Requirement: 用户可见旧名清零（兼容例外保留）

界面用户可见字符串、中英文 README 的非例外段落中，SHALL NOT 出现历史旧名：`存照`、`photocoffer` / `Photocoffer`、`moonnest` / `Moonnest`、`月巢`、`lunaris` / `Lunaris`、`砚白`、`片匣`、`月相`、`image-nest` / `ImageNest`、`cunzhao` / `Cunzhao`（`cunzhao` 仅作为旧 MCP 配置键说明保留）。具体清理项：

- `src/shared/skins.ts` 提示语：`classic` →「跟随系统深浅」、`night` →「常驻深色」；`paper` / `contrast` 不动；皮肤 id / 名称 / 色板 / 模式不变。
- `AutoBackupDialog` 默认目录提示不再展示 `image-nest-backups`，改为中性表述；底层默认目录与自动备份文件名前缀 `image-nest-auto-` 保持不变（兼容例外）。
- `src/main/ipc.ts` 保存对话框默认文件名前缀：`image-nest-backup-` → `framepick-backup-`、`image-nest-list-` → `framepick-list-`（仅默认建议名，不影响用户已保存文件）。
- `HelpDialog` 过时仓库改名注释更新（链接不变）。

**兼容例外（保留不动）**：appId `com.silvermoon.cunzhao`、`lunaris:*` / `moonnest:*` 存储键、`LEGACY_APP_DIRS`、备份包 `app: 'photocoffer'` 标记与恢复兼容、XMP 命名空间 `lunaris.app`、`SETTINGS_APP_TAG='lunaris'`、`scheduler.ts` 默认目录 `image-nest-backups` 与 `image-nest-auto-` 前缀、README 首屏更名说明与旧配置迁移段落、测试夹具、归档 openspec。

#### Scenario: 旧名扫描只命中例外

- **WHEN** 对 `src/renderer/src`（非注释字符串）、`src/shared/skins.ts`、`src/main/ipc.ts` 默认文件名与 `README.md` / `README.zh.md` 执行旧名扫描
- **THEN** 除上述兼容例外外 0 命中；`skins.ts` 无「匣色 / 匣壁」；`AutoBackupDialog` 提示无 `image-nest-backups`

### Requirement: 设备与搭配命名

用户可见的入口与弹窗标题 SHALL 统一为「设备与搭配」；弹窗内分区 SHALL 为「我的设备」（原「我的装备」）与「场景搭配」（不变）；侧栏工具折叠按钮提示 SHALL 使用「设备与搭配」。设备数据、搭配方案保存与配置导出 SHALL 保留，不做破坏性迁移；场景搭配不新增功能。

#### Scenario: 弹窗标题与分区一致

- **WHEN** 从侧栏「工具 → 设备与搭配」打开弹窗
- **THEN** 标题为「设备与搭配」、分区为「我的设备」「场景搭配」，无「装备与搭配 / 我的装备」残留；已有设备清单、方案与导出仍可正常使用
