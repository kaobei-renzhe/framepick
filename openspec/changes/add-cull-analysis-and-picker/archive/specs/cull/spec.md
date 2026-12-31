# Delta 规格 · cull（add-cull-analysis-and-picker）

> 变更类型：**ADDED（新建能力域 cull）**。完整当前事实见 `openspec/specs/cull/spec.md`（归档时建立）。
> 状态：待施工。批次 3-C 建立本地挑片分析、推翻、报告与挑片台规则；建议只作候选，不自动删、不改用户判断。

---

## ADDED Requirements

### Requirement: 导入后自动分析与手动重算

系统 SHALL 提供本地挑片分析（`src/main/cull/analyze.ts`）：导入完成（新增 >0）后由渲染层自动触发 `cull:analyze`，报告卡 / 挑片台可「重新分析」（`force`）。同一时刻只允许一个分析运行（重复调用返回 `{ started: false }`，不重入）。分析范围：当前图库 `items WHERE trashed = 0 AND error IS NULL`。进度 SHALL 通过 `cull:progress` 广播 `{ phase: 'quality' | 'similar' | 'burst' | 'done', done, total }`；`cull:cancel` 可取消（池任务 abort + 停止后续阶段）。新结果 SHALL 在**一个事务**内替换旧结果（清 `cull_groups` / `cull_group_items` / `cull_item_flags` 后写入并更新 `cull_meta.lastAnalyzedAt`）；取消 / 失败回滚，保留上一次完整结果；`cull_dismissals` 独立表、**重分析不清除**。分析 SHALL NOT 修改 `items.flag` / `items.rating`、SHALL NOT 删除照片、不写 XMP、不联网。

**阶段内容**：

- `quality`：对候选照片调 3-B 池的 `quality` 任务算清晰度分数（Laplacian 方差归一化 0–100）；
- `similar`：CLIP 向量（已索引、当前模型）→ 池 `similarity` 任务（余弦阈值常量默认 0.92）聚类；簇 ≥2 成组；指纹完全相同的可并入/成组；无 CLIP 向量时仅指纹兜底（可为 0 组）且**不阻塞**其它阶段；
- `burst`：`items.burst_key` 同 key 成员 ≥2 成组；
- 模糊：清晰度低于保守阈值（常量写文件头；**宁可漏报不误杀**）→ `cull_item_flags(kind='blur')`；**闭眼不产出**（`closed_eye` 仅预留字段，不写结果、不展示）。
- 每组 SHALL 有 `keep_item_id`（建议保留 1 张）：确定性规则「清晰度最高 → 有 `ai_score` 者高 → 较小 id」；对应成员 `suggested=1`。

#### Scenario: 分析产出与重算

- **WHEN** 导入新照片触发分析（或「重新分析」）；分析途中取消；分析完成后再次分析
- **THEN** 进度事件按阶段推进；完成后 `cull_groups` / `cull_group_items` / `cull_item_flags` 与新结果一致、旧结果被整体替换、dismissals 保留；取消后旧结果不变；`items.flag/rating` 前后一致；无照片被删除

### Requirement: 建议可推翻（dismiss）

`cull:dismiss`（`{ itemId, kind: 'blur' | 'similar' | 'burst' }`）SHALL 写入 `cull_dismissals(item_id, kind, created_at)`（幂等）；被 dismiss 的建议 SHALL 从 `cull:report` 的计数与 `cull:workspace` 的建议/角标中剔除；`cull:report` / `cull:workspace` 的输出 SHALL NOT 含被 dismiss 的项。

#### Scenario: 推翻后不再出现

- **WHEN** 对某张照片的 `blur` 建议调用 `cull:dismiss`（或对某组的 keep 建议）
- **THEN** 报告计数与工作台不再含该建议；重新分析后仍不出现

### Requirement: 报告与工作台数据（`cull:report` / `cull:workspace`）

- `cull:report` → `{ analyzedAt: number | null; total: number; similar: { groups: number; items: number }; burst: { groups: number }; blur: { count: number }; suggestedKeeps: number }`（剔除 dismissed；无结果显示 `analyzedAt: null` + 全 0）；
- `cull:workspace` → `{ items: Array<{ id, name, rating, flag, suggestions: Array<{ kind: 'similar' | 'burst' | 'blur'; groupId?: number; suggested?: boolean }> }>; groups: Array<{ id, kind: 'similar' | 'burst', keepItemId: number | null, memberIds: number[] }> }`；
- IPC 通道（新模块 `cull/ipc.ts` 注册）：`cull:analyze` / `cull:cancel` / `cull:report` / `cull:workspace` / `cull:dismiss` + 事件 `cull:progress`；类型（`CullReport` / `CullWorkspace` / `CullProgress` 等）在 `shared/types.ts` 声明、preload 暴露对应方法；不改既有 IPC 语义。

#### Scenario: 报告数字与工作台一致

- **WHEN** 分析完成后调用 `cull:report` 与 `cull:workspace`
- **THEN** 报告计数与工作台分组/建议一致（组数、建议保留数、疑似模糊数）；dismiss 后两者同步剔除

### Requirement: 挑片台与报告卡（渲染层 `features/cull/`）

- **报告卡** `CullReportCard`：导入完成后自动分析；库模式顶部非模态卡显示「这 N 张里：相似 A 组 / 建议保留 B 张 / 疑似模糊 C 张 / 连拍 D 组」+ CTA「进入挑片台」+「重新分析」+ 关闭；分析中显示进度 + 取消；关闭后本次会话不再自动弹；文案不越界（不写「已删除」）。
- **挑片台** `CullWorkspace`（接管 `mode==='cull'`，替换 3-A 占位）：全屏专注（无侧栏 / inspector）；大图 + 顶部精简动作条（保留 / 淘汰 / 清除标记 / 星级 0–5 / 对比 / 退出）+ 底部胶片条（当前高亮、点击跳转）+ AI 建议角标（`建议保留` / `相似组 · 共 N 张` / `连拍组 · 共 N 张` / `疑似模糊`）；工具条按需浮出（边缘 68px 唤出、离开 3s 退隐；键盘聚焦常显；`prefers-reduced-motion` 无过渡）。
- **键位**（仅挑片台；`useShortcuts` 在挑片台模式让位）：`0–5` 星级 / `P` 保留 / `X` 淘汰 / `U` 清除旗标 / `J` 下一张 / `K` 上一张 / `Space` 单张 ⇄ 对比（当前照片属组时）/ `Esc`（对比中退对比；否则退出挑片台回图库）。
- **对比**：同组 ≤4 张并排（2 → 2-up；3–4 → 4-up）；「采纳推荐」= `keepItemId` 保留 + 同组其余淘汰；点选「选这张」同逻辑；操作后回单张；`Space`/`Esc` 退出对比。
- 用户动作（P/X/U/0–5、采纳）走既有 `flag` / `rating` 写入路径（乐观更新；失败回滚 + 提示）；建议本身不改数据。
- **实验开关**：`localStorage['lunaris:cull:experimental']`（默认 `'1'`）——关闭后报告卡不显示疑似模糊、挑片台不显示疑似模糊角标；相似 / 连拍 / 建议保留照常。

#### Scenario: 挑片台键盘全流程

- **WHEN** 从报告卡进入挑片台，依次按 `J`/`K` 翻页、`4` 打星、`P` 保留、`X` 淘汰、`U` 清除、对一组按 `Space` 进对比并「采纳推荐」、`Esc` 退出
- **THEN** 星级 / 旗标写入与图库一致且不泄漏到图库快捷键；角标正确；采纳 = 组内 keep 保留、其余淘汰；退出回图库模式
