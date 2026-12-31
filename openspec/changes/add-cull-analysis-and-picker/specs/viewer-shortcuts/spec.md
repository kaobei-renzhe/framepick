# Delta 规格 · viewer-shortcuts（add-cull-analysis-and-picker）

> 变更类型：ADDED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/viewer-shortcuts/spec.md`。
> 状态：待施工。挑片台专注模式的键位层；主窗口全局键不变（3-A 已定 `mod+1/2/3` 三模式、`mod+K` 面板）。

---

## ADDED Requirements

### Requirement: 挑片台键位层（专注模式）

挑片台激活（`mode === 'cull'`）时 SHALL 由挑片台自己的键盘处理器接管以下键位，**图库的 `useShortcuts` 必须让位**（`modalOpen || mode === 'cull'` 禁用，防止二次触发）；离开挑片台后恢复主窗口 / 图库键位：

| 键 | 行为 |
| --- | --- |
| `0`–`5` | 当前照片星级（0 清除） |
| `P` | 保留（`flag = 1`） |
| `X` | 淘汰（`flag = -1`） |
| `U` | 清除旗标（`flag = 0`） |
| `J` / `K` | 下一张 / 上一张（与图库方向一致：J 下一张） |
| `Space` | 单张 ⇄ 对比视图（当前照片属于 ≥2 成员的分组时；否则提示且无副作用） |
| `Esc` | 对比视图内：退出对比；否则退出挑片台回到图库模式 |

- 键位在输入框/可编辑元素聚焦时不响应（或挑片台内无输入控件）；`prefers-reduced-motion` 不影响键位。
- 帮助文档（`HelpDialog`）SHALL 增补挑片台键位说明；`check:ui-guards` 的快捷键文案一致性检查通过。
- 主窗口全局键（`mod+1/2/3`、`mod+K`、`mod+F`、`mod+,`、`F11`/`F5`）在挑片台模式下行为不变（`mod+1` 可退出到图库；`mod+K` 可召唤面板），但**无修饰的 `0–5 / P / X / U / J / K / Space`** 不得同时触发图库行为。

#### Scenario: 挑片台按键不泄漏

- **WHEN** 在挑片台按 `P`、`J`、`Space`、`4`、`Esc`
- **THEN** 只执行挑片台动作（保留 / 下一张 / 进对比 / 4 星 / 退出或退对比），图库的选择/打开灯箱等无反应；帮助中的键位说明与实际一致
