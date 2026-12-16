# 归档说明 · rebrand-shizhen（品牌更名：存照 / photocoffer → 拾帧 / framepick）

**归档日期**：2026-12-16
**施工方**：Trae（commit `c6d7686` — `feat(brand): 更名为 拾帧 / framepick`，49 文件 +446/-157）
**验收方**：WorkBuddy（全套校验 + MCP 冒烟 + T25 真机升级实跑 + 链接收尾）
**归档决定**：验收 14 条全勾，基线守住（**55 文件 / 325 测试**，53/314 → +2 文件 +11 测试），**本 change 归档**；delta 已合入 `openspec/specs/brand-identity/spec.md`。

**规模**：大改动（§7 第 1 条：品牌标识 Ask first）——四件套齐备（proposal / tasks / specs delta / archive）。

---

## 定名过程（简述）

- 主人反馈「存照 / Photocoffer」都别扭 → 多轮筛选：银盐、册页、留影、栖光、光圈、留光、显影、拾光均已被占；「影志」第 9 类已被注册（2628430）；「帧册」谐音“侦测”淘汰；「守光人」像角色名；最终定 **拾帧**（shí zhēn，动宾＝拾起一帧帧画面，谐音“时针”，9+9=18 画）+ 英文 **framepick**（npm 空闲）。
- 主人已在中国商标网核查第 9、42 类无在先注册（2026-12-16）。
- 「相纸」留给成品导出模块；「守光人」可作品牌故事，均不在本 change 改动范围。

## 关键决策落地

| 决策 | 落地 |
| --- | --- |
| 中文 拾帧 / 英文 framepick | `package.json`：`name: "framepick"`、`productName: "拾帧"`、`artifactName: framepick-…`、publish 占位 `updates.invalid/framepick` |
| appId 保留 | `com.silvermoon.cunzhao` 不变 |
| 兼容标识不动 | 备份 `app: 'photocoffer'` 与兼容列表、`SETTINGS_APP_TAG = 'lunaris'`、`lunaris:*` 键、LEGACY 历史项均未改；`LEGACY_APP_DIRS` 追加 `'photocoffer'`（置顶） |
| userData 迁移 | 抽成纯函数 `src/main/legacyUserData.ts`（`migrateLegacyUserDataInto`）+ 7 条单测；`clip/models.ts` 旧名列表同步；`discovery.ts` 的 `resolveUserDataDir()` → `framepick` |
| MCP 命名 | `serverInfo.name` / snippet 键 → `framepick`；设置页提示旧 `cunzhao` 配置需重贴 |
| 更新源 | `FRAMEPICK_UPDATE_URL` 优先，兼容 `PHOTOCOFFER_UPDATE_URL` / `LUNARIS_UPDATE_URL` |
| 日志 | `framepick.log`，回退链 `framepick.log → photocoffer.log → lunaris.log` |

## 仓库与宪章

- GitHub 仓库已更名 `kaobei-renzhe/photocoffer` → `kaobei-renzhe/framepick`（旧地址 301）；README / `HelpDialog` DOC_URL / `externalUrl.test.ts` 改为新地址；本地 remote 已更新。
- 宪章由规范方（主人裁定）修订并记入文末「修订记录」：标题产品名 → 拾帧；IV 测试基线 38/240 → 55/325（五条条款内容未改）。

## 验收证据（proposal ⑤ 14 条）

| # | 条款 | 结果 |
| --- | --- | --- |
| 1 | 身份字段；appId 不变 | ✅ `framepick` / `拾帧` / `com.silvermoon.cunzhao` |
| 2 | 用户可见位置无「存照」/`photocoffer` | ✅ 仅剩注释、测试旧数据、历史命名说明、README 更名说明 |
| 3 | 迁移链含 `photocoffer`；已有配置不覆盖 | ✅ `legacyUserData.test.ts` 7 条 |
| 4 | 真机升级（Windows） | ✅ 见下「T25」 |
| 5 | MCP 路径解析 / `serverInfo` / 配置键 / 旧配置提示 | ✅ 桥冒烟 `serverInfo.name = "framepick"` + 13 工具 |
| 6 | 旧备份 / 旧设置导出仍可恢复，文案换新名 | ✅ `backup.test.ts` / `settingsTransfer.test.ts` |
| 7 | XMP `xmptk="拾帧 0.4"` | ✅ |
| 8 | 日志 `framepick.log`，旧日志可导出 | ✅（附观察：升级用户沿用旧 `lunaris.log`） |
| 9 | 更新源新变量生效、旧变量兼容、不配不联网 | ✅ `updater.test.ts` |
| 10 | CI artifact 名、`clean-release.mjs` | ✅ `framepick-windows` / `framepick-mac`；正则含 `framepick` |
| 11 | 文档同步，宪章未由 change 修改 | ✅ README / brand-identity spec / project / AGENTS；宪章由规范方另行修订 |
| 12 | 全量校验与基线 | ✅ typecheck ✓ · 55 文件 / 325 测试 ✓ · contrast ✓ · ui-guards ✓ · build ✓ |
| 13 | 产物名与 `mcp-bridge.cjs` | ✅ `release/framepick-0.9.0-win-x64.exe`、`latest.yml`、`app-update.yml`（`…/framepick`、`framepick-updater`）、`resources/mcp-bridge.cjs` + `chunks/` 均在；发布 CI 再验 |
| 14 | 仓库改名与链接 | ✅ 新仓库 200 / 旧仓库 301 |

## T25 真机升级结果（2026-12-16 19:26–19:40，WorkBuddy 实跑）

- 旧版 `photocoffer-0.8.4-win-x64.exe`（存照 0.8.4）静默装到 `E:\Apps\photocoffer`（卸载项「存照 0.8.4」、`存照.exe`、`存照.lnk`）
- 覆盖安装新版 `framepick-0.9.0-win-x64.exe`：**同一目录原地升级**——`存照.exe` → `拾帧.exe`、`Uninstall 存照.exe` → `Uninstall 拾帧.exe`、开始菜单只剩 `拾帧.lnk`、卸载注册表**只有 1 条**「拾帧 0.9.0」（key `ba63bb8f…` 不变），**没有出现两个应用**
- 数据迁移（先移走 `framepick/config.json` 模拟 0.9.x 用户）：首次启动后 `%APPDATA%\framepick\config.json` 生成（17 个 key；与 `photocoffer/config.json` 仅 `libraries` 的 lastUsed 时间戳因启动而不同），日志记 `已从旧版本迁移配置 {from: …photocoffer, to: …framepick}`；`lastLibrary: E:\照片` 保留
- 启动：4 个 `拾帧` 进程，主窗口标题 = `拾帧`
- 现场已恢复：拾帧 0.9.0 重装回原位置 `E:\Apps\photocoffer\framepick`

## 观察与后续

- **非阻塞**：升级用户的 `framepick/logs/` 已有旧 `lunaris.log`，logger 按回退链继续写旧文件、未新建 `framepick.log`（全新安装才会建）；属「沿用旧日志不丢历史」的既有设计，是否改为新名新文件待主人决定
- **0.9.0 release 仍是 draft**（已发布版本最高 v0.8.4）；v0.10.0 发布 CI 会再验一次打包产物
- **商标**：已查第 9、42 类无在先；建议尽快提交注册（周期约 9 个月，期间可正常使用）
- **功能命名**：「相纸」（导出模块）、「守光人」（品牌故事）未在本 change 改动
