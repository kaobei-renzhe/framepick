# Delta 规格 · theme-token（add-ui-kit-and-settings-panels）

> 变更类型：MODIFIED / ADDED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/theme-token/spec.md`。
> 状态：待施工。仅调整焦点环与新增下拉选中态中性灰 token；不改已定案的 accent 五变量、底色、语义色。

---

## MODIFIED Requirements

### Requirement: 焦点环弱化为中性灰

五套主题（`:root`、`[data-theme='light']`、`[data-skin='night']`、`[data-skin='paper']`、`[data-skin='contrast']`）的 `--focus-ring` SHALL 统一为 `#8A8E96`（深/浅同一值；若某主题对 `--bg` 或 `--panel` 对比不足 3:1，可向可达方向按中性灰微调该主题值并在 change 交付说明记录）。

- 全局 `:where(button, input, select, textarea, [tabindex]):focus-visible { outline: 2px solid var(--focus-ring); outline-offset: 2px; }` SHALL 保留（2px 与 offset 为 a11y 硬约束，不得删除）；
- `.input:focus-visible` SHALL 保留 `outline: none`，改为 1px 中性灰描边（`var(--focus-ring)`）+ 外发光 `color-mix(in srgb, var(--focus-ring) 12%, transparent)`（10%–14% 区间内取统一值）；SHALL NOT 继续使用 `--accent-strong` 22% 的 3px 高对比光晕；
- 鼠标点击 SHALL NOT 出现焦点环（`:focus-visible` 语义不变）。

#### Scenario: 焦点态弱化且仍可辨

- **WHEN** 键盘 Tab 遍历设置页控件（深色 / 浅色主题各一次）
- **THEN** 每个可聚焦控件有 2px `#8A8E96` 外环（offset 2px）；输入框聚焦为 1px 中性描边 + 约 12% 外发光；鼠标点击不出现焦点环

## ADDED Requirements

### Requirement: 自绘下拉中性灰 token

`styles.css` SHALL 新增三枚下拉 token，并仅在自绘下拉（`Select`/`Menu`）中使用：

| token | 深色 / night / contrast | 浅色 / paper |
| --- | --- | --- |
| `--select-hover` | `#2E2E2E` | `#F1F2F4` |
| `--select-selected` | `#3A3A3A` | `#E7E9EC` |
| `--select-selected-text` | `#F0F0F0` | `#1C1C1E` |

SHALL NOT 使用蓝色或强调色作为下拉选中底；其余既有 token（accent 五变量、`--bg`、`--panel`、`--star`、`--success`、`--warn`、`--danger*`）保持原值。

### Requirement: 对比度断言扩展

`scripts/check-contrast.mjs` SHALL 追加断言：`focus-ring / bg ≥ 3.0`、`focus-ring / panel ≥ 3.0`、`select-selected-text / select-selected ≥ 4.5`（逐主题检查，缺值跳过与既有行为一致）。`npm run check:contrast` 必须全绿。

#### Scenario: 守卫全绿

- **WHEN** 运行 `npm run check:contrast`
- **THEN** 原有全部断言 + 新增三项断言全部达标；若 `#8A8E96` 在某主题不达 3:1 而微调了该主题 `--focus-ring`，断言同样全绿且在交付说明记录微调值
