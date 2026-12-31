# 归档说明 · refine-copy-and-naming（批次 1：低风险口径修整）

**归档日期**：2026-12-31
**施工方**：Trae（commit `c52fb89 feat(copy): 批次 1 低风险口径修整…`）
**提案方 / 验收方**：WorkBuddy（change 四件套 `3e9e60f`；验收含逐行 diff 审阅 + 旧名/旧称全量扫描 + 全套命令复跑；验收热修 `591a1d6`）
**结果**：**12/12 条验收全部通过** → 本 change 归档；五份 specs delta 已合入 `brand-identity` / `external-agent-access` / `llm-capability` / `portrait-detection` / `workspace-ux`。
**性质**：纯用户可见文案 / 展示名 / 入口命名修整——零布局、零样式结构、零交互逻辑、零 schema、零依赖改动。

---

## 交付物（commit `c52fb89`，15 文件 +50/−50）

| 文件 | 改动 |
| --- | --- |
| `src/shared/skins.ts` | `classic.hint`「跟随系统深浅 · 匣色」→「跟随系统深浅」；`night.hint`「常驻深色 · 底板与匣壁」→「常驻深色」；`paper`/`contrast` 与皮肤结构不动 |
| `src/renderer/src/components/AutoBackupDialog.tsx` | 默认目录提示改中性表述「默认：图库旁边的备份文件夹（由应用自动管理）」；底层目录 `image-nest-backups` 不动 |
| `src/main/ipc.ts` | 保存对话框默认建议名：`image-nest-backup-*` → `framepick-backup-*`、`image-nest-list-*` → `framepick-list-*`（仅 `defaultPath`） |
| `src/renderer/src/components/HelpDialog.tsx` · `Logo.tsx` | 纯注释：过时仓库改名注释按现状更新；「匣壁」→「外框」 |
| `src/renderer/src/components/SettingsDialog.tsx` | 42 行：6 tab 的 label/hint 按口径更新（id/顺序/图标/数量不变）；「温度」→「回答灵活度」、「单次回复长度」→「单次回答长度上限」（各加 title 说明，字段/范围/步进/留空默认/保存逻辑不变）；agent 页标题/开关/说明/空态/toast/tooltip 统一「AI 助手 / AI 助手接入」，写入开关改「允许整理照片信息」，边界句补齐「不写 XMP、不提供导入、同步、删除、导出、文件读写与大模型调用」与 13=7+6；非空行保持 2768，未破 ratchet |
| `src/main/mcp/stdio.ts` · `stdio.test.ts` | `GATEWAY_HINT` →「请先打开拾帧，并在 设置 → AI 助手接入 中开启总开关并打开图库」；断言同步，测试数不变 |
| `src/renderer/src/components/EquipmentDialog.tsx` · `Sidebar.tsx` | 弹窗标题「设备与搭配」、分区「我的设备」（场景搭配不变）；侧栏折叠 `title` 同步 |
| `src/main/gear.ts` · `src/main/index.ts` | 搭配提示与 `--mcp` 提示中的「我的装备」「外部 Agent 接入」改新称呼（2 处纯字符串/注释） |
| `README.md` · `README.zh.md` | MCP 小节改「AI 助手接入 / AI assistant access」，步骤「设置 → AI 助手接入」「允许整理照片信息」；设备小节改「设备与搭配 / Devices & pairings」「我的设备 / My devices」「场景搭配 / Outfit pairings」；保留更名说明、旧键 `cunzhao` 提示与迁移段落 |
| `tests/visual/baseline/05-settings.png` | 预期更新（3,523 px / 0.2587%，全部来自 tab 副题与皮肤提示语）；其余 5 张基线未动 |

（+ 验收热修 `591a1d6`：`GearSearch.tsx` 已添加项 `title`「已经在装备里了」→「已经在我的设备里了」，1 行）

---

## 验收证据（12 条）

| # | 条款 | 结果 |
| --- | --- | --- |
| 1 | 仅文案 / 命名变化 | ✅ 逐文件审阅 `git show c52fb89`：15 文件 +50/−50 全为字符串、title 属性、注释与 README；无 className/间距/颜色/顺序改动，无 schema / 依赖 / 设置键 / 逻辑分支变化 |
| 2 | 旧名清零（用户可见） | ✅ 扫描 `src` + 两版 README：命中全部为兼容例外（见下表）；`skins.ts` 无「匣色/匣壁」；`AutoBackupDialog` 无 `image-nest-backups`；`ipc.ts` 默认名已是 `framepick-*` |
| 3 | 兼容标识未动 | ✅ `backup.ts`(`app:'photocoffer'`)、`legacyUserData.ts` 迁移链、`scheduler.ts`(`image-nest-backups` / `image-nest-auto-`)、`xmp.ts`(xmlns `lunaris.app`)、`lunaris:*` 键、`SETTINGS_APP_TAG='lunaris'`、`download.ts` UA、`cunzhao` 旧键提示、README 更名/迁移段均原样 |
| 4 | 设置 6 tab 口径 | ✅ `TABS` 6 项 id/顺序/图标不变；label/hint 与 proposal §③ 表逐项一致（diff 逐行核对） |
| 5 | LLM 展示名 | ✅ 界面为「回答灵活度」「单次回答长度上限」（带 title 说明）；`temperature` / `maxOutputTokens` 字段、范围、步进、留空默认全部未动；`npm test` 全过 |
| 6 | AI 助手接入文案 | ✅ 界面 / `stdio.ts` / README 无「外部 Agent」旧称呼（仅剩内部日志与注释）；13=7读+6写、只改索引、不动原图、不写 XMP、不进撤销栈、有审计；不提供导入/同步/删除/导出/文件读写/LLM；片段格式未动，`stdio.test.ts` 同步通过 |
| 7 | 设备命名 | ✅ 弹窗标题「设备与搭配」、分区「我的设备」「场景搭配」；无「装备与搭配 / 我的装备」残留；另发现并热修 `GearSearch.tsx` 已添加项 title 的孤例「已经在装备里了」→「已经在我的设备里了」（`591a1d6`） |
| 8 | 人像范围 | ✅ 设置页、帮助、两版 README 扫描 `车辆/动物/家具/通用物体/COCO` 及英文对应词 **0 命中**；未改检测代码与模型 |
| 9 | README 同步 | ✅ 中英文 MCP 小节、设备小节、Framepick/拾帧用词与界面一致；首屏更名说明、旧 `cunzhao` 提示、迁移段落均保留 |
| 10 | 视觉回归 | ✅ `build` 后 `check:screenshots` 6 场景 **0 差异**（Trae 更新基线后复跑 + WorkBuddy 独立复跑一致）；基线变更仅 `05-settings.png`（282,688 → 282,496 B），`manifest.json` 与其余 5 张未变 |
| 11 | 全套校验 | ✅ WorkBuddy 复跑：`typecheck` ✓、`test` **55 文件 / 325 用例** ✓、`check:contrast` ✓、`check:ui-guards` ✓、`check:icon` ✓（五判定全过）、`check:architecture` ✓（162 文件 · SCC 0 · 快照 31 个 · 禁用词 0）、`check:screenshots` ✓（6 场景 0 差异）、`build` ✓ |
| 12 | 交付记录 | ✅ 一个 change 一个施工 commit（`c52fb89`，注明「批次 1」）+ 验收热修（`591a1d6`）；未建 `v*` tag、未 push、未归档（归档由 WorkBuddy 执行，本文件）；施工交付说明含旧名扫描结果与 05-settings 基线说明 |

---

## 旧名扫描结果（验收复跑）

`grep -rnE "存照|photocoffer|moonnest|月巢|lunaris|砚白|片匣|月相|image-nest|cunzhao|匣色|匣壁" src README.md README.zh.md`（排除 `.test.`）——**全部命中均为兼容例外**：

| 位置 | 内容 | 判定 |
| --- | --- | --- |
| `src/main/backup.ts` | `app: 'photocoffer'` 标记与旧恢复兼容 | 例外（备份格式） |
| `src/main/clip/download.ts` | `User-Agent: 'image-nest'` | 例外（UA） |
| `src/main/clip/models.ts` · `legacyUserData.ts` | `LEGACY_APP_DIRS` / 迁移链 | 例外（迁移链） |
| `src/main/logger.ts` | 旧日志文件名回退 `photocoffer.log` / `lunaris.log` | 例外（日志回退） |
| `src/main/scheduler.ts` | `image-nest-auto-` 前缀、`image-nest-backups` 默认目录 | 例外（底层目录，界面不再展示） |
| `src/main/xmp.ts` | `xmlns:moonphoto="https://lunaris.app/ns/1.0/"` | 例外（XMP 命名空间） |
| `PhotoInspector.tsx` · `useImport.ts` · `theme.ts` | `lunaris:*` localStorage 键 | 例外（存储键） |
| `src/shared/settingsTransfer.ts` | `SETTINGS_APP_TAG = 'lunaris'` | 例外（配置备份标记） |
| `SettingsDialog.tsx:2656` | 旧版配置键名 `cunzhao` 提示 | 例外（旧 MCP 键提示） |
| `README.md` / `README.zh.md` | 首屏更名说明、旧 `cunzhao` 键提示、旧版本迁移段落 | 例外（更名说明） |
| `src/main/index.ts:178` | 改名历史注释 | 注释 |

`外部 Agent` 扫描：`gateway.ts` 的 3 条 `log.*` 日志文案与 `index.ts`/`ipc.ts`/`settings.ts`/`App.tsx`/`types.ts` 注释仍用内部称呼——按口径（内部代码标识、日志与注释不限）保留，界面 0 命中。

---

## 验收热修记录（2026-12-31）

- 验收扫描「装备」残留时发现 `GearSearch.tsx:231` 已添加项 `title` 仍为「已经在装备里了」（T9 字面只约束「装备与搭配 / 我的装备」，但属同口径孤例）。按热修规则（1 文件 1 行、有测试兜底）由 WorkBuddy 直接改为「已经在我的设备里了」，提交 `591a1d6`；改后 `typecheck` ✓、`test` 55/325 ✓（该 `title` 不在 6 个截图场景内，视觉基线不受影响）。

## 观察与后续（非阻塞）

- **`05-settings` 基线已随本批文案更新**：批次 2 拆 6 panel / 信息分层时该场景会再次预期变化，按「先查差异来源再 `update:screenshots`」流程走。
- **`scripts/perf-check.mjs` 仍未剥离 `ELECTRON_RUN_AS_NODE`**（批次 0 遗留观察）：归批次 2 顺手补。
- **AI 助手接入页的「专篇建议口径」备选文案**（如主区「让 AI 助手管理图库」、总开关「允许外部助手连接拾帧」）本批未采用，保留「启用 AI 助手接入」；批次 2 做信息分层时可一并定稿。
- 设置页既有文案提及「网关端口与 token 每次启动都会重新生成」（不含实际值）与配额「k token」用量显示，属既有内容且不在参数主标签区域，本批未动。
- 施工方交付说明见本 change 的 commit `c52fb89` 消息与 tasks.md（未勾选，原文归档）。

## 对后续批次的意义

- 批次 2 只做结构与层级（设置 6 panel、信息分层折叠、配置备份迁移、自绘下拉等），口径已冻结：标签/副题、参数展示名、AI 助手接入文案、设备命名、README 均以本批为准，不重复改文案。
- 「AI 助手接入」「回答灵活度」「单次回答长度上限」「设备与搭配 / 我的设备」已入 `brand-identity` 术语表与对应域硬约束，后续新文案一律沿用。
