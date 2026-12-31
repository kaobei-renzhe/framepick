# Delta 规格 · workspace-ux（add-cull-analysis-and-picker）

> 变更类型：ADDED / MODIFIED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/workspace-ux/spec.md`。
> 状态：待施工。挑片台接管挑片台模式、库模式报告卡、截图场景更新；详细算法与数据见 `cull` / `data-schema` 域。

---

## ADDED Requirements

### Requirement: 挑片台模式（替换 3-A 占位）

`mode === 'cull'` SHALL 由 `features/cull/CullWorkspace.tsx` 接管（3-A 的 `CullModePlaceholder` 下线/删除）：

- 全屏专注：无侧栏、无 inspector；中心大图 + 顶部精简动作条（保留 / 淘汰 / 清除标记 / 星级 0–5 / 对比 / 退出）+ 底部胶片条（缩略图、当前高亮、点击跳转）+ AI 建议角标；
- 工具条按需浮出（四边 68px 边缘带唤出、离开 3 秒退隐；键盘聚焦常显）；`prefers-reduced-motion` 下无过渡；纯灰阶（不引蓝色）；
- 进入状态：无 items → 空态 + 「开始分析」；分析中 → 进度；有结果 → 工作台（默认定位第一张有建议的照片，无则第一张）；
- 键位与对比视图规则见 `viewer-shortcuts` / `cull` 域；`Esc` 退出回图库模式；`useShortcuts` 在挑片台模式让位（App 传 `modalOpen || mode==='cull'`）；
- 用户动作走既有 `flag` / `rating` 路径（乐观更新；失败回滚 + 提示）。

#### Scenario: 进入与退出挑片台

- **WHEN** 顶栏切到挑片台（或报告卡 CTA）→ 按 `J` 翻页 / `P` 保留 / `Space` 对比 / `Esc`
- **THEN** 工作台无侧栏无 inspector；胶片条与角标正确；操作即时生效并落到图库；Esc 回图库模式；切回图库后 `useShortcuts` 恢复

### Requirement: 库模式挑片报告卡

导入完成（新增 >0）后 SHALL 自动触发 `cull:analyze`，并在**库模式**主区域顶部显示非模态汇总卡 `CullReportCard`：分析中「正在分析… done/total」+ 取消；完成后「这 N 张里：相似 A 组 / 建议保留 B 张 / 疑似模糊 C 张 / 连拍 D 组」（实验开关关闭时隐藏疑似模糊项）+「进入挑片台」+「重新分析」+ 关闭（×，本次会话不再自动弹出）。无 items 或分析失败不弹卡（失败给可读提示）。报告/挑片台/角标文案只用「建议保留」「疑似模糊」「相似组」「连拍组」，不得写「已删除」类结论。实验标记开关：`localStorage['lunaris:cull:experimental']`（默认开）；关闭后报告不显示疑似模糊、挑片台不显示该角标，核心（相似 / 连拍 / 建议保留）照常。

#### Scenario: 导入后的报告卡

- **WHEN** 导入一批照片（新增 >0）后等待分析完成
- **THEN** 报告卡出现，先显示分析进度，完成后显示四类计数且与 `cull:report` 一致；「进入挑片台」切到 `cull` 模式；关闭后本次会话不再自动弹；关闭实验开关后疑似模糊项消失

## MODIFIED Requirements

### Requirement: 视觉回归基线（3-C：挑片台场景与报告/对比场景）

3-A 的 `09-cull-placeholder` 场景 SHALL 更新为挑片台画面（空态或工作台）；SHALL 新增 `11-cull-report`（报告卡）与 `12-cull-compare`（对比视图）两个场景（脚本内以确定性方式准备 cull 数据）；其余 10 个场景预期 0 差异（若 App 有其他改动导致变化须逐张归因）。更新须 `update:screenshots` 并逐张复核；复跑 SHALL 全部 12 场景 0 差异。

#### Scenario: 12 场景通过

- **WHEN** 完成 3-C 后执行 `npm run build` 与 `npm run check:screenshots`
- **THEN** `09` 为挑片台画面、`11`/`12` 新基线生成、其余 10 张 0 差异；复跑 12 场景 0 差异；`manifest.json` 更新
