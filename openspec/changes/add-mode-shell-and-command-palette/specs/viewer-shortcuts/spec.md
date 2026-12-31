# Delta 规格 · viewer-shortcuts（add-mode-shell-and-command-palette）

> 变更类型：MODIFIED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/viewer-shortcuts/spec.md`。
> 状态：待施工。主窗口全局键位改绑三模式并新增命令面板键；人像工作台不再占全局键。

---

## MODIFIED Requirements

### Requirement: 快捷键分层与键位

快捷键仍分两层（查看器 16 条 / 主窗口全局键，`useGlobalKeys.ts`）。本 change 后主窗口层 SHALL 为：

| 键 | 行为 |
| --- | --- |
| `Ctrl/Cmd+1` | 切到**图库**模式（原「图库」不变） |
| `Ctrl/Cmd+2` | 切到**挑片台**模式（原「人像工作台」解绑——人像工作台走侧栏入口，无全局键） |
| `Ctrl/Cmd+3` | 切到**交付**模式（原「交付」不变） |
| `Ctrl/Cmd+K` | 打开**命令面板**（新增；输入框 / 文本域内也响应；modal 打开时不响应） |
| `Ctrl/Cmd+F` | 搜索（不变） |
| `Ctrl/Cmd+,` | 打开设置（不变） |
| `F11` / `F5` | 全屏 / 重载（不变） |

- 冲突自检：`mod+K` 不得与既有监听冲突（`useShortcuts` 对自定义键在 `ctrl/meta/alt` 时提前 return，无 `mod+K` 绑定）；`mod+1/2/3` 仅 `useGlobalKeys` 使用并已改绑；
- 查看器 16 条键位在本 change SHALL NOT 改变（挑片台键位在 3-C 定义）；
- `HelpDialog` 快捷键说明 SHALL 同步为三模式 + 命令面板；`npm run check:ui-guards` 的「帮助快捷键文案与实现一致」必须通过；如果实现里计数（如「主窗口 14 条」）变化，要同步更新 `viewer-shortcuts` 的当前事实记录；
- `mod+K` 在输入框内也响应的实现：在 `useGlobalKeys` 中先判断 `mod+K` 再走 INPUT/TEXTAREA 排除；`enabled=false`（modal 打开）时一律不响应。

#### Scenario: 三模式键与命令面板键可用且无冲突

- **WHEN** 在主窗口按 `mod+1` / `mod+2` / `mod+3` / `mod+K`（含在搜索输入框聚焦时按 `mod+K`）；打开设置后按 `mod+K`
- **THEN** 前四个分别切到图库 / 挑片台 / 交付、打开命令面板；设置打开时 `mod+K` 不响应；`mod+F`、`mod+,`、F11、F5 行为不变；帮助里的快捷键文案与实际一致（守卫通过）
