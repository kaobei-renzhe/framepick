# Delta 规格 · ui-kit（add-ui-kit-and-settings-panels）

> 变更类型：**ADDED（新建能力域 ui-kit）**。完整当前事实见 `openspec/specs/ui-kit/spec.md`（归档时建立）。
> 状态：待施工。批次 2-A 建立 UI kit 1.0 原语、自绘下拉、组件图鉴页与相关行为口径；不改设置项 / 逻辑 / IPC。

---

## ADDED Requirements

### Requirement: UI kit 1.0 原语集与目录

`src/renderer/src/components/ui/` SHALL 提供可复用原语并以 `index.ts` 统一导出：`Button`、`IconButton`、`Field`（含 `FieldRow` / `SwitchRow`）、`Select`、`Menu`、`Modal`、`Toast`。既有 `components/SearchInput.tsx` SHALL 登记为 UI kit 原语（可在 `index.ts` 兼容再导出，不强制搬文件）。原语 SHALL NOT 依赖业务状态 / IPC / `main` 进程代码；每个非测试文件 ≤350 非空行（architecture 守卫 R3）。

#### Requirement: 按钮三档高度

`Button` 与 `IconButton` SHALL 只使用三档高度：`sm` 28px、`md` 32px、`lg` 38px（与既有 `.btn-sm / .btn / .btn-lg` 一致）；SHALL NOT 新增第 4 档高度；`Button` 变体沿用既有 `primary / ghost / danger / danger-solid` 视觉语义；`IconButton` SHALL 要求 `aria-label`。

#### Scenario: 原语被设置页与图鉴页使用

- **WHEN** 查看设置页 6 个 panel 与组件图鉴页
- **THEN** 表单行、按钮、下拉均由 `components/ui/` 原语渲染；`grep` 设置页无原生 `<select>`；原语文件均在 350 非空行以内

### Requirement: 自绘下拉（Select）

设置页的原生 `<select>` SHALL 全部替换为 `Select` 自绘下拉：

- 面板：`--panel-2` / `--panel-3` 底 + `--border` 细边框 + 既有圆角/阴影 token；
- 选中项 / 悬停项颜色只用中性灰 token（`--select-selected` / `--select-selected-text` / `--select-hover`，见 theme-token delta）；SHALL NOT 使用系统原生蓝色选中底或强调色底；
- 键盘：↑↓ 移动、Enter/Space 确认、Esc 关闭并把焦点还给触发按钮、Home/End 跳首尾；打开时焦点落在当前项；点击外部关闭；
- 语义：触发按钮 `aria-haspopup="listbox"` + `aria-expanded`，选项 `role="option"` + `aria-selected`；
- 选项、默认值、`onChange` 行为与原 `<select>` 一一对应，不改保存逻辑。

#### Scenario: 键盘完成一次选择

- **WHEN** 键盘聚焦到设置页的下拉并用 ↑↓ / Enter / Esc 操作
- **THEN** 选项高亮按方向移动、Enter 确认并写回原 `onChange`、Esc 关闭且焦点回到触发按钮；`aria-selected` 指向当前选中项；界面不出现系统蓝

### Requirement: 开发者组件图鉴页

SHALL 提供组件图鉴页：`src/renderer/kit.html` → `src/renderer/src/dev/kit.tsx` → `KitGallery.tsx`，作为 renderer 的独立多页入口（`electron.vite.config.ts` 的 renderer `input` 增加 `kit`）。图鉴页 SHALL 展示全部原语的变体 / 三档高度 / 禁用 / 焦点 / 下拉开合与选中悬停态；SHALL NOT 依赖 IPC 或图库数据；SHALL NOT 改动 `App.tsx` 或增加应用内导航入口。构建后 `out/renderer/kit.html` 存在且打开无控制台错误。

#### Scenario: 构建后打开图鉴页

- **WHEN** 执行 `npm run build` 并打开 `out/renderer/kit.html`
- **THEN** 页面展示全部原语状态，无控制台错误；主应用入口与导航不受影响

### Requirement: 弹层焦点与可访问性继承

`Modal` 原语 SHALL 使用 `role="dialog"` + `aria-modal="true"` + `useModalFocus`（焦点循环与归还）+ Esc / 遮罩关闭回调；折叠 / 展开区 SHALL 使用键盘可达的实现（原生 `<details>/<summary>` 或 `button[aria-expanded]` 控制区块）；SHALL NOT 使用 `aria-hidden` / `inert` 隐藏可交互控件。

#### Scenario: 守卫通过

- **WHEN** 运行 `npm run check:ui-guards`
- **THEN** 模态 `role="dialog"`、无 `inert` / `aria-hidden` 隐藏控件等守卫全部通过
