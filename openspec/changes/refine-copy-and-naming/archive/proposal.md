# Change 提案 · refine-copy-and-naming（批次 1：低风险口径修整）

> 状态：**待施工**。建立日期：2026-12-31。
> 来源：《拾帧_综合开工任务单_v2.0_改造版》批次 1（2026-12-30 已确认按序开工）。
> 基线：`feat/pc-local` @ `1ffdeb9`（v0.10.1 + 批次 0 守卫）；设计依据：《拾帧_设置页整体改造说明》（`E:\doubao_store\`，仅参考其文案口径，不照搬整篇）。
> 定位：**纯用户可见文案 / 展示名 / 入口命名的低风险修整**——不改布局、间距、结构、交互流程、功能逻辑、schema、依赖与主题 token。

---

## ① Why（为什么改）

界面里还残留三类「说人话」欠账，影响理解与品牌一致性：

1. **旧品牌名散落**：皮肤提示语「跟随系统深浅 · 匣色」「常驻深色 · 底板与匣壁」、自动备份默认目录提示 `image-nest-backups`、备份/素材清单保存对话框默认文件名 `image-nest-backup-*.zip` / `image-nest-list-*.csv`、过时注释等。
2. **技术术语挡在用户面前**：设置页「外部 Agent」标签与整页多处「外部 Agent 接入」——对摄影师是术语；「温度」「单次回复长度」不懂大模型的用户读不明白；「装备与搭配 / 我的装备」与侧栏已改好的「设备与搭配」不一致（半成品改名）。
3. **批次 2/3 需要干净口径**：设置页下一步要拆 6 个 panel 并做信息分层；先把标签名/副题、展示名、边界文案与 README 统一，批次 2 就只做结构与层级，不重复改文案。

本 change 不新增功能、不改行为，所有改动可通过文案断言、截图基线与旧名扫描验证。

---

## ② What Changes（影响范围）

| 文件 | 改动 |
| --- | --- |
| `src/shared/skins.ts` | 皮肤提示语去旧品牌用字：`classic`「跟随系统深浅 · 匣色」→「跟随系统深浅」；`night`「常驻深色 · 底板与匣壁」→「常驻深色」；`paper`/`contrast` 不动；皮肤 id / 名称 / 色板 / 模式不动 |
| `src/renderer/src/components/AutoBackupDialog.tsx` | 默认目录提示 `默认：图库旁边的 image-nest-backups 文件夹` → 中性表述（如「默认：图库旁边的备份文件夹（由应用自动管理）」）；**底层默认目录与备份文件名前缀不改**（见非目标） |
| `src/main/ipc.ts` | 保存对话框默认文件名前缀：`image-nest-backup-${stamp}.zip` → `framepick-backup-${stamp}.zip`；`image-nest-list-${stamp}.csv` → `framepick-list-${stamp}.csv`（仅默认建议名，用户已保存文件不受影响） |
| `src/renderer/src/components/HelpDialog.tsx` | 过时注释「待 GitHub 仓库改名…完成后更新」更新为现状（链接本身已正确，不改） |
| `src/renderer/src/components/SettingsDialog.tsx` | ① 六个 tab 的 `label` / `hint` 按 §③ 表更新（id / 顺序 / 图标 / 数量不变）；② 大模型参数展示名 `温度（留空用推荐值）` → `回答灵活度（留空用推荐值）`、`单次回复长度（留空用推荐值）` → `单次回答长度上限（留空用推荐值）`（字段名 / 范围 / 步进 / 留空默认 / 旧值 0.3·1200 按留空 / 保存逻辑全部不变；相关提示文案同步为「越低越稳定，越高越有变化」「限制模型一次最多生成多少内容」类人话）；③ `agent` 页与相关 toast / tooltip / 空态：`外部 Agent` → `AI 助手` / `AI 助手接入`，开关与边界说明按 §③ 改文案（**不重排结构、不加连接状态行、不改控件**） |
| `src/main/mcp/stdio.ts` | `GATEWAY_HINT`：`请先打开拾帧，并在 设置 → 外部 Agent 接入 中开启总开关并打开图库` → `…设置 → AI 助手接入…` |
| `src/main/mcp/stdio.test.ts` | 同步断言文案（测试数不增不减） |
| `src/renderer/src/components/EquipmentDialog.tsx` | 弹窗标题 `装备与搭配` → `设备与搭配`；分区标签 `我的装备` → `我的设备`；`场景搭配` 不变；不改任何数据/逻辑/布局 |
| `src/renderer/src/components/Sidebar.tsx` | 工具区折叠按钮 `title`「展开工具：装备、备份、语义搜图等」→「展开工具：设备与搭配、备份、语义搜图等」（入口文字已是「设备与搭配」，不动） |
| `README.md` / `README.zh.md` | 同步命名：MCP 小节标题/步骤改为「AI 助手接入」「AI 助手接入（MCP，默认关闭）」「设置 → AI 助手接入」「允许整理照片信息」；「装备」小节表述改为「设备与搭配」（我的设备 / 场景搭配）；保持 Framepick/拾帧 用词；**保留**更名说明、旧 MCP 键 `cunzhao` 兼容提示、旧版本迁移段落（例外项） |
| `tests/visual/baseline/05-settings.png` | **预期变化**：设置弹层截图可见 6 个 tab 的标签/副题与外观页皮肤提示语 → 仅该场景需在人工复核后 `npm run update:screenshots` 更新；其余 5 张基线必须 0 变化 |
| 非可见注释（可选） | `Logo.tsx` 的「匣壁」、`Sidebar.tsx`/`EquipmentDialog.tsx` 注释中的「装备」等可顺手改为中性词，不改行为 |

**硬边界（本 change 绝对不做）**：

- 不改任何布局 / 间距 / 字号 / 颜色 / 组件结构 / 控件顺序；不做批次 2 的内容（设置信息分层与折叠、配置导出/导入从关于迁到存储位置、自绘中性灰下拉、焦点环弱化、`agent` 连接状态行、设置 6 panel 物理拆分、卡片交互、侧栏行样式、数据自愈）。
- 不新增设置项、不改设置键 / 默认值 / 持久化、不改权限闸、不改功能逻辑、不改 IPC 契约、不改 schema / 迁移链、不改 `theme-token`（不做冷白画布）、不加依赖。
- **不得改动的兼容标识 / 例外**：`appId com.silvermoon.cunzhao`、`lunaris:*` / `moonnest:*` 存储键、`LEGACY_APP_DIRS`、备份包 `app: 'photocoffer'` 标记与旧恢复兼容、XMP 命名空间 `lunaris.app`、`SETTINGS_APP_TAG='lunaris'`、`scheduler.ts` 的默认目录 `image-nest-backups` 与文件前缀 `image-nest-auto-`、`clip/download.ts` 的 UA、`cunzhao` 旧 MCP 配置键提示、README 首屏更名说明与旧配置迁移段落、测试夹具、归档 openspec。
- 不做通用物体检测相关能力（人像检测只取 `person` 类；文案只核对不承诺车辆/动物/家具，不改代码）。
- 不建 `v*` tag、不 push、不归档（留给 WorkBuddy）；`scripts/perf-check.mjs` 的 `ELECTRON_RUN_AS_NODE` 小修不在本批（记录在批次 2 待办）。

---

## ③ 目标文案口径（施工核对表）

**设置页 6 个 tab（id / 顺序 / 图标不变）**

| id | 新 label | 新 hint |
| --- | --- | --- |
| `appearance` | 外观 | 主题与界面风格 |
| `llm` | 大模型 | 给拾帧内部 AI 接模型服务 |
| `agent` | **AI 助手接入** | 外部助手连接拾帧图库 |
| `semantic` | 语义搜图 | 本地模型与自动归类 |
| `storage` | 存储位置 | 索引、缓存与备份 |
| `about` | 关于 | 版本、目录与诊断 |

**大模型参数（仅展示名与说明；字段不变）**

- `温度` → **回答灵活度**；说明口径：越低越稳定，越高越有变化；评分 / 建议类保持较低灵活度。
- `单次回复长度` → **单次回答长度上限**；说明口径：限制模型一次最多生成多少内容，不是照片数量，也不是固定字数。
- 主标签不出现「token / 采样 / 随机性」；技术解释留在提示或高级区（高级区结构重构归批次 2）。

**AI 助手接入（只看文案，不改结构）**

- 入口 / 标题：`AI 助手接入`（按设置页专篇 §5.3.2：主区可写「让 AI 助手管理图库」）；
- 总开关：`启用 AI 助手接入`（专篇建议口径：`允许外部助手连接拾帧`）；写入开关：`允许写入` → `允许整理照片信息`；
- 边界句：13 工具 = 7 读 + 6 写；写工具只改图库索引（星级 / 旗标 / 标签 / 文件夹 / 备注 / 智能文件夹），**不动磁盘原图、不写 XMP、不进撤销栈、每次调用记审计**；不提供导入 / 同步 / 删除 / 导出 / 文件读写 / 大模型调用；
- 两条链路独立：本页不读取大模型页的 API Key / 模型配置 / 配额；
- MCP 片段是 **stdio 启动配置，不含 `127.0.0.1` / 端口 / token**；不改片段生成格式；token 不在界面显示；
- 空态：`还没有 AI 助手调用记录。开启接入并用 MCP 客户端连接后，这里会显示最近 20 条（时间、工具、成功或失败、耗时）。`

**设备命名**

- 弹窗标题：`设备与搭配`；分区：`我的设备`（原「我的装备」）、`场景搭配`（不变）；侧栏入口文字已是「设备与搭配」不动。

**旧名清理目标（用户可见）**

- 皮肤提示语、自动备份默认目录提示、备份 / 素材清单默认保存文件名、Help 注释、README 中非例外段落。
- 例外（保留）：见 §② 硬边界；`SettingsDialog.tsx` 中旧配置键 `cunzhao` 提示保留（英文技术键，非旧中文品牌名）。

---

## ④ Acceptance Criteria（验收标准 · 12 条）

1. **仅文案 / 命名变化**：`git diff` 不含布局类（className 结构 / 间距 / 颜色 / 顺序）改动、不含 `schema` / 依赖 / 设置键 / 逻辑分支变化；修改文件限定在 §② 表内。
2. **旧名清零（用户可见范围）**：除例外清单外，`src/renderer/src`（非注释字符串）、`src/shared/skins.ts`、`src/main/ipc.ts` 默认文件名、`README.md` / `README.zh.md` 中不再出现 `存照 / photocoffer / 月巢 / lunaris / 砚白 / 片匣 / 月相 / image-nest / cunzhao` 等旧名；`AutoBackupDialog` 提示不再出现 `image-nest-backups`；`skins.ts` 无「匣色 / 匣壁」。
3. **兼容标识未动**：`appId`、`lunaris:*` / `moonnest:*` 键、`LEGACY_APP_DIRS`、备份包 `photocoffer` 标记、XMP 命名空间、`SETTINGS_APP_TAG`、`scheduler.ts` 默认目录/前缀、`cunzhao` 旧配置键提示均保持不变（可用 `git diff` 核对）。
4. **设置 6 tab 口径**：`SettingsTab` id / 顺序 / 图标数量不变（仍 6 个）；label/hint 与 §③ 表逐项一致；不新增 tab 或设置项。
5. **LLM 展示名**：界面文案为「回答灵活度」「单次回答长度上限」；字段仍 `temperature`（0–2，步进 0.05，留空默认）/ `maxOutputTokens`（16–32000，步进 64，留空默认）；旧值 0.3 / 1200 仍按留空处理；保存/配额/缓存逻辑无变化（`config.test.ts` 等现有测试全过）。
6. **AI 助手接入文案**：界面 + `stdio.ts` 提示消息 + README 不再出现「外部 Agent」旧称呼；开关与说明与 `src/main/agent/catalog.ts`（7 读 6 写）一致，无越界承诺；未改动 MCP 配置片段结构；`stdio.test.ts` 断言同步且全过。
7. **设备命名**：弹窗标题「设备与搭配」、分区「我的设备」「场景搭配」；无「装备与搭配 / 我的装备」残留；侧栏入口与 tooltip 一致；设备数据 / 方案 / 导出 / 逻辑未变、未新增场景搭配功能。
8. **人像范围**：界面与中英文 README 无车辆 / 动物 / 家具等通用物体检测承诺；未新增相关能力。
9. **README 同步**：中英文 README 的 MCP 小节、设备小节、Framepick/拾帧用词与界面一致；保留更名说明与旧配置迁移段落。
10. **视觉回归**：`npm run check:screenshots` 结果应为「仅 `05-settings` 变化、其余 5 场景 0 差异」；确认差异来自 tab 文案与皮肤提示语后执行 `npm run update:screenshots`（仅 `tests/visual/baseline/05-settings.png` 应变化，`manifest.json` 其余不变），复跑 `check:screenshots` 6 场景 0 差异。若出现其它场景变化，必须查明是否误改布局并还原，不得直接更新基线。
11. **全套校验**：`npm run typecheck`、`npm test`（至少 55 文件 / 325 用例，不删不跳过）、`npm run check:contrast`、`npm run check:ui-guards`、`npm run check:icon`、`npm run check:architecture`、`npm run check:screenshots`、`npm run build` 全通过。
12. **交付记录**：一个 change 一个 commit（消息注明「批次 1」）；交付说明列出：改动文件、旧名扫描结果（例外清单）、`05-settings` 基线更新前后说明、真机走查记录（设置 6 tab、AI 助手接入开关、设备弹窗、中英文 README）；不建 `v*` tag、不归档、不 push。

---

## ⑤ 与宪章的对应

- I 边界透明：纯文案调整，不新增能力或联网路径。
- II 用户数据：不触碰数据、设置键与默认值；兼容标识与迁移链不动。
- III 迁移：无 schema / appId / userData 变更；旧备份、旧设置、旧 XMP 完全兼容。
- IV 验证：现有 325 测试、架构 / 对比度 / UI 守卫与视觉回归必须全绿；`05-settings` 基线更新有据可查。
- V 本地优先：零新增依赖、零联网。
