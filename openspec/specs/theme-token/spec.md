# 规格 · theme-token（主题与设计 token）

> ⚠️ **任何界面配色改动前必须先读本文件**。本文件记录 2026-11-23 已定案的事实，不读就改视为违反施工合同。

---

## ① 当前事实：默认外观 = 纯灰阶

**决策日期**：2026-11-23。默认深色 / 浅色适配都走**纯灰阶**；其他配色后续作为可选皮肤再加。
**施工说明**：`docs/_internal/plans/施工说明-纯灰阶默认外观.md`（事实来源，被 gitignore，非规范本体）。

> ⛔ **G 案暖金 `#FDC75D` 已被纯灰阶取代，禁止复活。** 深色、浅色、高对比三套均不得出现 `#FDC75D` / `#FFC44D` / `#7A5200` 等旧金色 accent。此条同时写入 `AGENTS.md` 的 Never 清单。

### accent 系列（唯一灰阶化的类别）

| 变量 | 深色 | 浅色 | 高对比 |
| --- | --- | --- | --- |
| `--accent` | `#FFFFFF` | `#1F1F1F` | `#FFFFFF` |
| `--accent-strong` | `#FFFFFF` | `#000000` | `#FFFFFF` |
| `--accent-soft` | `#333333` | `#EDEDEA` | `#2A2A2A` |
| `--accent-border` | `#4A4A4A` | `#B8B8B0` | `#555555` |
| `--accent-emphasis` | `#C9C9C9` | `#4A4A4A` | `#E0E0E0` |
| `--accent-text` | `#FFFFFF` | `#1F1F1F` | `#FFFFFF` |

2026-12-14：`--accent-2` 正名 `--accent-emphasis`（用于按钮 hover / 强调图标），旧名 `--accent-2` 作废。

### 必须从 accent 解绑的语义变量

| 变量 | 深色 | 浅色 | 高对比 |
| --- | --- | --- | --- |
| `--star` | `#D8D8D8` | `#2A2A2A` | `#FFFFFF` |
| `--success` | `#6FBF73` | `#2E7D32` | `#7ED688` |
| `--success-soft` | `#24322A` | `#E4F0E6` | `#1E2E20` |
| `--success-border` | `#3A5540` | `#9CC9A2` | `#3E6B45` |

**禁止**继续写 `--star: var(--accent)` / `--success: var(--accent)`：accent 变白后星级与白字、留用与选中都会失去区分。

2026-12-14 裁定：`--warn` 系列给出琥珀色相（与 `--success` 绿、`--danger` 红构成三色语义），不再别名 `var(--text)`。

| 皮肤 | `--warn` | `--warn-soft` | `--warn-border` |
| --- | --- | --- | --- |
| 深色（`:root`） | `#D8A73C` | `#2E2718` | `#57482A` |
| 浅色（`light`） | `#8A5A00` | `#F5EBD2` | `#D9BE7E` |
| `night` | `#D8A73C` | `#2E2718` | `#57482A` |
| `paper` | `#8A5A00` | `#F5EBD2` | `#D9BE7E` |
| 高对比（`contrast`） | `#FFC94A` | `#33290A` | `#8A6A1F` |

### 绝对不动的部分

- 底色：`--bg` 深 `#171818` / 浅 `#FAF6EE`（高对比 `#0A0A0A`）；`--panel` / `--border` / `--text` 与布局、字号、间距全部不动。
- 语义色 `--danger*`：**保留红色**（删除/错误必须一眼可辨）。
- 14 个分类色与照片主色标签：**完全不动**（那是数据，不是界面）。
- 4 套皮肤结构（`classic` / `night` / `paper` / `contrast`）保留；新增/删除 skin 需 Ask first。
- 不做"跟随照片取色"。

### 对比度基线（已算好，可直接对照）

| 组合 | 深色 | 浅色 |
| --- | --- | --- |
| accent / bg | 17.79:1 | 15.29:1 |
| accent / panel | 17.22:1 | 16.22:1 |
| accent-text / accent-soft | 13.58:1 | — |
| 按钮字 / accent | 17.79:1 | 16.48:1 |
| star / bg | 12.6:1 | 13.32:1 |
| success / bg | 7.94:1 | 4.76:1 |
| danger / bg | 5.69:1（不变） | 5.17:1（不变） |

`accent-soft` 与 `panel` 差值约 1.27:1 属纯灰阶必然结果：选中态靠文字变白（13.58:1）指示，不靠底色对比。

---

## ② 代码基线（2026-11-29 更新：已落地）

骨架建立时（当日 16:55）记录的“仍是旧金色”gap **已由 `apply-grayscale-theme` change 消除**：

- `src/renderer/src/styles.css` 中 `:root` / `[data-theme='light']` / `[data-skin='night']` / `[data-skin='paper']` / `[data-skin='contrast']` 五套块的 accent 五变量已按本文件表格逐值落地。
- `--star` / `--success` / `--success-soft` / `--success-border` 已从 `var(--accent*)` 解绑，三套主题各有独立值。
- `src/shared/skins.ts` 的 swatches 第三格已改为对应皮肤 accent，旧金清零。
- 下游 token `--accent-emphasis`（原 `--accent-2`）/ `--focus-ring` / `--btn-primary-active` 已按各主题灰阶取值为中性色。

施工证据与三个风险点处置见 `openspec/changes/apply-grayscale-theme/archive/README.md`。
本文件即**当前事实**，后续任何配色改动以本文件为准，禁止复活 G 案暖金。

---

## ③ 判定 / 验收（2026-11-29 全部通过）

- [x] 深色 / 浅色 / 高对比三套的 accent 五变量与本文件表格逐值一致；无 `#FDC75D` 等旧金残留（含 `skins.ts` swatches）。
- [x] `--star` 与 `--success` 已解绑，星级与正文可区分，"留用"绿与"选中"白可区分。
- [x] `--bg` / `--panel` / `--border` / `--text`、danger、14 分类色、照片主色标签 diff 为零。
- [x] accent 变白后按钮文字色同步调整（深色白底深字、浅色黑底白字），描边保持 1px。
- [x] `npm run typecheck` 通过、`npm test` 38 文件 / 240 测试全绿；深色/浅色/高对比截图见 `.cache/grayscale-{dark,light,contrast}.png`。
