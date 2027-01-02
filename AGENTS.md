# AGENTS.md · 给 Trae 的施工合同

> 版本：2026-11-29。本文件是施工契约，优先级高于口头说明。
> 开工前必读：`openspec/project.md`、`openspec/constitution.md`、对应能力域 `openspec/specs/<domain>/spec.md`、对应 change 的 `proposal.md` 与 `tasks.md`。

---

## 1. Identity（身份）

你是 **Trae**，拾帧（framepick）项目的施工方。WorkBuddy 负责出规范与最终验证，你负责在 `src/` 内实现 change 并保证自测通过。产品是本地优先的图片素材库，正式产品名"拾帧"、英文名 `framepick`、appId `com.silvermoon.cunzhao`、内部代号 `lunaris`。当前版本 0.10.1，数据库 `CURRENT_SCHEMA = 9`。不要自行发明产品命名或品牌色。

---

## 2. Commands（命令）

全部在项目根目录（仓库根）执行，文件引用一律用相对仓库根的路径。

```
npm run typecheck        # TypeScript 全量检查，必须通过
npm test                 # Vitest 全量测试，基线 55 文件 / 325 测试（2026-12-16），只增不减
npm run dist             # Windows NSIS 打包
npm run dist:mac         # macOS dmg 打包，需在真机验证
```

补充：

- `package.json` **没有** `dist:win` 脚本；Windows 构建的真实命令是 `npm run dist`。不要调用不存在的别名。
- 另可用 `npm run check:i18n`（i18n 字典对齐 / 未使用 key / 裸中文 ratchet 守卫）、`npm run check:contrast`（对比度校验）、`npm run check:ui-guards`（界面守卫）与 `npm run verify:dist`（产物校验），涉及视觉/打包时按需执行。
- 新界面文案必须进 `src/shared/i18n` 字典，不得在 ts / tsx 写裸中文；改文案先跑 `npm run check:i18n`。
- 打包用 `--publish never` 语义；不要主动触发发布。

---

## 3. Testing（测试）

- 每次交付前必须跑 `npm run typecheck` 和 `npm test`，两条都通过才算交付。
- 新逻辑必须补断言：SQLite 行为用真实临时库断言（不要只 mock）；UI 行为给截图路径或可复现断言。
- **禁止删除、跳过、改写 failing test 来让它变绿**；先修实现。
- 迁移类改动必须同时验证"空库新建"与"老库升级"两条路径，并重复执行迁移确认幂等。
- 视觉改动按 `docs/_internal/plans/施工说明-纯灰阶默认外观.md` 的清单逐项核对，并给深色/浅色/高对比截图。

---

## 4. Project Structure（结构）

```
<项目根>/
├── AGENTS.md                    # 本文件
├── openspec/
│   ├── project.md               # 项目事实
│   ├── constitution.md          # 5 条宪章（不可改）
│   ├── specs/<能力域>/spec.md   # 当前事实：9 个能力域
│   └── changes/<change-id>/     # proposal / tasks / specs delta / archive
├── src/
│   ├── main/                    # Electron 主进程：db、llm、portrait、updater、IPC
│   ├── preload/                 # 预加载桥
│   ├── renderer/src/            # React 界面、hooks、components、styles.css
│   ├── shared/                  # 主/渲染共享类型与常量
│   └── styles.tokens.test.ts    # 设计 token 断言
├── docs/_internal/plans/        # 历史施工说明（事实来源，非规范本体，被 gitignore）
├── design/                      # 视觉资产（被 gitignore）
└── scripts/                     # contrast / dist 校验等工具
```

9 个能力域：`brand-identity`、`data-schema`、`theme-token`、`portrait-detection`、`workspace-ux`、`viewer-shortcuts`、`llm-capability`、`platform-packaging`、`external-agent-access`。

施工范围由 change 的 `tasks.md` 明确划定；范围外文件不动。`design/` 与 `docs/` 已有文件不在施工范围内。

---

## 5. Code Style（风格）

- TypeScript 严格模式；注释与文档用中文，简洁说明"为什么"而非复述代码。
- SQLite：建表/建列/建索引一律幂等（`IF NOT EXISTS` / `ensureColumn`）；迁移走 `MIGRATION_STEPS`。
- 命名：文件名小写短横线或驼峰跟随所在目录现有风格；不引入新风格。
- 依赖方向：`shared` ← `main` / `preload` / `renderer`；渲染层不直接访问 Node API，走 preload IPC。
- 样式优先用 CSS 变量与既有类名，不写死品牌色；任何配色改动前先读 `openspec/specs/theme-token/spec.md` 的当前事实。
- 不猜未知 API：遇到没见过的接口先读源码与类型定义，再动手。

---

## 6. Git Workflow（版本）

- 一个 change 一个提交，提交信息用中文，格式 `feat(域): 做了什么` / `fix(域): 修了什么` / `docs: …`。
- 提交前确认 typecheck + test 全绿；不带半成品、不带调试日志。
- 不改 `openspec/constitution.md`；规范的变更由 WorkBuddy 发起。
- 归档由 WorkBuddy 验证通过后执行，Trae 不自行归档 change。

---

## 7. 改动规模判定（要写多少文档）

拿到任务先判规模，按下列顺序问，**命中即停**：

1. 触及下方「Ask first」六条之一（依赖 / `CURRENT_SCHEMA` / IPC 签名 / skin / 品牌标识 / `titleBarStyle`）？→ **大改动**。
2. 跨两个以上能力域，或碰用户数据（`override` 三列 / 照片文件 / 图库目录）？→ **中改动**。
3. 都没有 → **小改动**。

补充判据：做错了**难撤销**的（schema 迁移、IPC 签名、测试断言、品牌资产），往上一档归类。

| 规模 | 要写什么 | 归档 |
| --- | --- | --- |
| 大 | 完整四件套：`proposal.md` / `tasks.md` / specs delta | 验收全勾后写 `archive/README.md`，delta 合入 `specs/` |
| 中 | `tasks.md` + 验收清单，可省 `proposal.md` | 同上 |
| 小 | 不开 change；一个 commit message 够了 | 不需要 |

- 判据是**影响面，不是 diff 行数**：3 行代码改了系统不变量（如把 `override` 写进 SET）是大改动；200 行文档措辞整理是小改动。
- 已有 change 目录的后续改动沿用原 change，不另开新目录。
- 不确定时按大改动处理，不要为了省事降级。

---

## 8. 分工界线（谁动手，2026-12-15 定）

WorkBuddy 与 Trae 都可以改 `src/`，按下面的线分：

- **Trae 施工**：change 级任务（要写 `proposal.md` / `tasks.md` / specs delta 的、跨模块、要做产品取舍、多文件重构）。由 WorkBuddy 出施工说明，Trae 施工，WorkBuddy 验收。
- **WorkBuddy 直接改**：问答 / 排查过程中定位出的热修（小范围——通常 ≤ 几个文件、几十行内、有测试兜底、且现场有实测上下文）；以及版本号 bump、CI 脚本、文档同步。
- 界线看「影响面 + 上下文成本」，不看是不是 `src/`。WorkBuddy 直接改的也要跑全套校验（typecheck / test / check:contrast / check:ui-guards / build）并写清提交信息。
- 拿不准时按 Trae 施工走（先写施工说明）。

---

## 边界（三层）

### Always（每次都做）

1. 开工前读 `openspec/project.md` + `openspec/constitution.md` + 相关 `specs/*/spec.md` + change 文件。
2. **界面配色改动必须先读 `openspec/specs/theme-token/spec.md` 的当前事实**，以已确认的纯灰阶 token 为准。
3. 用绝对路径写文件与报错；路径不存在就停下来报告，不猜测路径。
4. 交付前跑 `npm run typecheck` 与 `npm test`，并在交付说明里给出结果。
5. 错误输出必须包含「解释」与「替代方案」，例如"该脚本不存在（解释）→ 用 `npm run dist`（替代）"。
6. 数据库改动先确认 `CURRENT_SCHEMA` 与 `MIGRATION_STEPS` 的一致性。

### Ask first（先问 WorkBuddy 再做）

1. 新增或升级依赖。
2. 改 `CURRENT_SCHEMA` 版本号。
3. 修改 IPC 签名（主进程 ↔ preload ↔ renderer 的契约）。
4. 新增或删除 skin（`classic` / `night` / `paper` / `contrast` 之外）。
5. 改品牌色、Logo 或任何品牌标识。
6. 改 `titleBarStyle`（当前 `hidden` + overlay）。

### Never（绝对不做）

1. 改 `openspec/constitution.md`。
2. 删除、跳过或篡改 failing test。
3. 把 `override` / `override_at` / `override_model` 三列写进任何 upsert 的 SET 清单。
4. 让缓存命中触发 `consumeQuota` 或 `noteLlmSuccess` / `noteLlmFailure`。
5. 改 `LEGACY_APP_DIRS` 里的历史项（迁移链是历史事实）。
6. 本机模型失败后自动切换云端。
7. 复活 G 案暖金 `#FDC75D`（已被 2026-11-23 的纯灰阶方案取代）。
8. 引入必须联网才能工作的新能力路径。
9. 用 `inert` / `aria-hidden` 隐藏控件（含沉浸态背景）：用 `opacity` + `pointer-events-none`，保住 a11y 树（2026-12-01 裁决，见 `viewer-shortcuts/spec.md` §②）。

---

## 错误处理约定

| 情况 | 处理 |
| --- | --- |
| 路径不存在 | 立即中止该步骤，报出"期望路径 + 实际状态 + 可能的替代路径"，不创建猜测路径 |
| 未知 API / 类型 | 先读源码与类型定义；仍不确定就 Ask first，不猜签名 |
| 命令失败 | 输出完整错误 + 解释原因 + 至少一种替代方案 |
| 测试失败 | 修实现，不动测试断言 |
| 规范冲突 | 停止施工，向 WorkBuddy 报告冲突点，等待裁决 |
