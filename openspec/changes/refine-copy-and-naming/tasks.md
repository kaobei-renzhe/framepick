# 施工单 · refine-copy-and-naming（批次 1 · 低风险口径修整）

> ⚠️ **待施工（Trae）**。开工前读 `AGENTS.md`、`openspec/project.md`、本 change `proposal.md` 与五份 specs delta。
> 基线：HEAD = `1ffdeb9`（工作区应干净）。
> 原则：**只改用户可见文案 / 展示名 / 入口命名**；不改布局 / 样式结构 / 交互逻辑 / 设置键 / schema / 依赖。拿不准就先停下来回报。
> 例外清单与目标文案口径以 `proposal.md` §②③ 为准；所有「旧名扫描结果」需在交付说明里列明（命中文件 + 是否例外 + 处理）。

---

## ① 核查与冻结范围

- [ ] **T1 · 文案清单核对**：跑一遍只读扫描并记录到交付说明：`grep -rnE "存照|photocoffer|Photocoffer|moonnest|Moonnest|月巢|lunaris|Lunaris|砚白|片匣|月相|image-nest|ImageNest|cunzhao|Cunzhao|匣色|匣壁" src README.md README.zh.md`（排除 `.test.` 与注释前先看全量，逐条判定「用户可见要改 / 兼容例外保留 / 仅内部注释可选改」）；确认 `SettingsDialog.tsx` 的 `TABS`（6 个）与目标表。完成条件：清单写入交付说明；不产生代码修改（或只产生本批范围内修改）。

## ② 旧名清理（用户可见）

- [ ] **T2 · 皮肤提示语**：`src/shared/skins.ts`：`classic.hint`「跟随系统深浅 · 匣色」→「跟随系统深浅」；`night.hint`「常驻深色 · 底板与匣壁」→「常驻深色」；其余皮肤（`paper` / `contrast`）hint、所有 `id` / `name` / `swatches` / `base` / `mode` 不动。完成条件：文件内无「匣色 / 匣壁」；皮肤数量与结构不变。
- [ ] **T3 · 自动备份提示与默认保存文件名**：
  - `src/renderer/src/components/AutoBackupDialog.tsx` 默认目录提示：不再展示 `image-nest-backups`，改为中性表述（建议：`默认：图库旁边的备份文件夹（由应用自动管理）`，不得声称与实际目录名不符的文件夹名）。**不改** `settings.directory` 逻辑与底层默认目录。
  - `src/main/ipc.ts`：`image-nest-backup-${stamp}.zip` → `framepick-backup-${stamp}.zip`；`image-nest-list-${stamp}.csv` → `framepick-list-${stamp}.csv`（仅 `defaultPath` 默认名；不改保存逻辑、过滤器和已有文件）。
  - 完成条件：界面无 `image-nest` 字样；`scheduler.ts` 的 `image-nest-backups` / `image-nest-auto-` 保持不变（兼容例外）。
- [ ] **T4 · 过时注释**：`src/renderer/src/components/HelpDialog.tsx` 的「待 GitHub 仓库改名…」注释按现状更新（链接不改）；可选同步 `Logo.tsx`「匣壁」等内部注释为中性词（纯注释，不改渲染）。完成条件：diff 仅注释，无行为变化。

## ③ 设置页文案与展示名（不动布局与结构）

- [ ] **T5 · 六个 tab 的 label / hint**：`src/renderer/src/components/SettingsDialog.tsx` `TABS` 数组按 proposal §③ 表更新：`llm.hint`「给拾帧内部 AI 接模型服务」；`agent.label`「AI 助手接入」、`agent.hint`「外部助手连接拾帧图库」；`semantic.hint`「本地模型与自动归类」；`storage.hint`「索引、缓存与备份」；`about.hint`「版本、目录与诊断」；`appearance` 不变。完成条件：`SettingsTab` id / 顺序 / 图标 / 数量（6 个）不变；无新增 tab 或设置项。
- [ ] **T6 · 大模型参数展示名**：`SettingsDialog.tsx` 中 `温度（留空用推荐值）` → `回答灵活度（留空用推荐值）`、`单次回复长度（留空用推荐值）` → `单次回答长度上限（留空用推荐值）`；同步相邻的说明 / 占位 / 提示里对旧称的引用（如「越低越稳定…」「限制一次生成多少内容…」）；确保所在区域不出现「token / 采样 / 随机性」主标签。**不改** `temperature` / `maxOutputTokens` 字段名、范围、步进、留空默认、旧值 0.3/1200 按留空、保存/重试/超时/配额/缓存逻辑。完成条件：界面文案已更名；`src/main/llm/config.test.ts` 等现有测试全过。
- [ ] **T7 · AI 助手接入页文案（仅文案，不重排）**：`SettingsDialog.tsx` 的 `agent` 页及该页相关 toast / tooltip / 空态，统一把「外部 Agent」改「AI 助手 / AI 助手接入」；按 proposal §③ 更新标题（`AI 助手接入` / 专篇口径「让 AI 助手管理图库」）、总开关（`启用 AI 助手接入` 或专篇口径「允许外部助手连接拾帧」）、写入开关（`允许写入` → `允许整理照片信息`）、边界说明与空态文案；说明必须与 `src/main/agent/catalog.ts` 一致（13 工具 = 7 读 + 6 写；只改图库索引：星级 / 旗标 / 标签 / 文件夹 / 备注 / 智能文件夹；不动原图 / 不写 XMP / 不进撤销栈 / 有审计；不提供导入 / 同步 / 删除 / 导出 / LLM），且不得透露/显示 token；**只替换文本节点与 title/aria-label 字符串**，不改 JSX 结构、控件顺序、新增连接状态行。完成条件：agent 相关可见字符串无「外部 Agent」；无越界承诺；布局未变。
- [ ] **T8 · MCP 网关提示与测试**：`src/main/mcp/stdio.ts` 的 `GATEWAY_HINT` 改为 `请先打开拾帧，并在 设置 → AI 助手接入 中开启总开关并打开图库`；同步 `src/main/mcp/stdio.test.ts` 的断言（测试数量不变）；不改 `snippet.ts` 的 stdio 片段生成格式与字段；不新增「127.0.0.1 / 端口 / token 在片段中」的暗示（片段不含它们，属于网关说明）。完成条件：`npm test` 通过，stdio 相关测试数不减少。

## ④ 设备命名

- [ ] **T9 · 剩余改名**：`src/renderer/src/components/EquipmentDialog.tsx`：标题 `装备与搭配` → `设备与搭配`；分区标签 `我的装备` → `我的设备`；`场景搭配` 不变。`src/renderer/src/components/Sidebar.tsx`：工具折叠按钮 `title`「展开工具：装备、备份、语义搜图等」→「展开工具：设备与搭配、备份、语义搜图等」（入口文字已是「设备与搭配」不动）。不改数据结构、保存逻辑、导出、布局；不删除任何设备/方案；不做迁移；不新增场景搭配功能。完成条件：`grep` 界面无「装备与搭配 / 我的装备」残留；现有设备功能测试全过。

## ⑤ 人像范围与 README

- [ ] **T10 · 人像只做 person 文案核对**：核对设置页语义搜图页、帮助、`README.md`、`README.zh.md` 中关于人像检测的描述，确保无「车辆 / 动物 / 家具 / 通用物体检测」承诺或示例；有则改为只写人像；**不改检测代码与模型**。完成条件：核对结果写入交付说明（命中 0 处或已改）。
- [ ] **T11 · README 中英文同步**：`README.zh.md` 与 `README.md`：MCP 小节标题 / 说明改为「AI 助手接入（MCP，默认关闭）」口径、步骤改为「设置 → AI 助手接入」「允许整理照片信息」；「装备」表述改为「设备与搭配」（我的设备 / 场景搭配；英文可用 Devices & pairings / My devices / Outfit pairings）；统一中文「拾帧」、英文「Framepick」、配置键 `framepick` 小写；保留首屏更名说明、旧 `cunzhao` 配置键提示、旧版本迁移段落（例外项）。完成条件：两版内容与界面口径一致、无新增旧名残留（例外除外）。

## ⑥ 视觉基线、回归与交付

- [ ] **T12 · 截图基线预期更新**：先 `npm run build`，再 `npm run check:screenshots`：预期**只有 `05-settings` 变化**（tab 标签/副题与皮肤提示语），其余 5 场景 0 差异；人工复核 `05-settings.diff` 确认差异仅来自上述文案，执行 `npm run update:screenshots`，确认 `git status` 仅 `tests/visual/baseline/05-settings.png` 变化（`manifest.json` 与其他 5 张不动）；复跑 `npm run check:screenshots` 6 场景 0 差异。若出现其它场景变化：**不得更新基线**，先查明并还原误改布局。完成条件：以上过程与前后差异写入交付说明。
- [ ] **T13 · 全套回归与提交**：`npm run typecheck`、`npm test`（≥55 文件 / ≥325 用例，不删不跳过）、`npm run check:contrast`、`npm run check:ui-guards`、`npm run check:icon`、`npm run check:architecture`、`npm run check:screenshots`、`npm run build` 全过。确认 diff 只含 proposal §② 所述文件；真机走查：设置 6 个 tab（新标签/副题显示正常、无截断/溢出）、大模型页参数名、AI 助手接入页开关与说明、设备弹窗标题与分区、中英文 README。一个 change 一个 commit（消息注明「批次 1」），不建 `v*` tag、不 push、不归档（留给 WorkBuddy）；回报 commit hash、改动文件、旧名扫描结果、截图基线说明、测试与守卫结果。

---

## 施工边界（本 change 内不允许）

- 不改布局 / 间距 / 字号 / 颜色 / 控件顺序 / 新增控件或区块（设置信息分层、折叠、把配置备份从关于迁到存储位置、自绘下拉、焦点环、连接状态行、拆 6 panel 均属批次 2）；不改卡片与侧栏样式。
- 不改 `theme-token`、不改浅色画布、不新增依赖、不改 `package-lock.json`、不改 schema / 迁移链 / appId / 设置键 / 默认值 / 权限 / LLM 保存与配额逻辑。
- 不改兼容例外（`lunaris:*`、`LEGACY_APP_DIRS`、备份 `photocoffer` 标记、XMP 命名空间、`image-nest-backups` / `image-nest-auto-`、`cunzhao` 旧键提示、UA 等）。
- 不删/改既有测试断言以「让测试变绿」（只允许同步本次文案改动导致失效的断言，且数量不变）；不建 `v*` tag；不 push；不归档。
