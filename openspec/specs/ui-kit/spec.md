# 规格 · ui-kit（界面组件库与组件图鉴）

> 当前事实规格（2026-12-31 批次 2-A · `add-ui-kit-and-settings-panels` 归档时建立）。
> 范围：通用界面原语、自绘下拉、折叠与焦点行为、开发者组件图鉴页。配色 token 归 `theme-token` 域；设置页信息结构归 `workspace-ux` 域。

---

## ① 当前事实

### 原语与目录（`src/renderer/src/components/ui/`）

| 原语 | 文件 | 契约要点 |
| --- | --- | --- |
| `Button` | `Button.tsx` | `variant: primary \| ghost \| danger \| danger-solid`；`size: sm \| md \| lg` → 走 `.btn-sm / .btn / .btn-lg`（28 / 32 / 38）；`icon?`；不传 `variant` 即基础次级按钮；`forwardRef` |
| `IconButton` | `IconButton.tsx` | 方形同三档 28 / 32 / 38；**必填 `aria-label`**（类型层面强制）；ghost 风格 |
| `Field` / `FieldRow` / `SwitchRow` | `Field.tsx` | 表单行：标题 + 说明（12px / 行高 1.55）+ 控件；`SwitchRow` 用 `button[aria-pressed]`（沿用既有开关写法，不换原生 checkbox） |
| `Select` | `Select.tsx` + `selectLogic.ts` | 自绘下拉（受控 `value / onChange / options({value,label,disabled?})`）；键盘逻辑抽在 `selectLogic.ts` 纯函数 |
| `Menu` | `Menu.tsx` | 弹出菜单原语（与 Select 共用定位与键盘逻辑）；设置页暂无落点，图鉴页展示、供后续批次使用 |
| `Modal` | `Modal.tsx` | 壳：`role="dialog"` + `aria-modal="true"` + `useModalFocus`（焦点循环与归还）+ Esc / 遮罩关闭回调；不强制迁移既有弹层 |
| `Toast` | `Toast.tsx` | 呈现原语 + `useToast`；**不接** `App.tsx` 既有 toast 调用路径 |
| `SearchInput` | `../SearchInput.tsx` | 既有搜索框组件，登记为 UI kit 原语（`ui/index.ts` 以 `default as SearchInput` 兼容再导出，不搬文件、不改调用点） |

统一从 `components/ui/index.ts` 导入；原语不依赖 IPC、业务状态与 `main` 进程。

### 按钮三档高度（固定）

`sm` 28px / `md` 32px / `lg` 38px（与既有 `.btn-sm / .btn / .btn-lg` 一致）；**不提供第 4 档**；新增按钮与图标按钮一律用原语。

### 自绘下拉（`Select`）

- 语义：触发按钮 `aria-haspopup="listbox"` + `aria-expanded`；列表 `role="option"` + `aria-selected`；
- 键盘：↑↓ 移动、Enter / Space 确认、Esc 关闭并把焦点还给触发按钮、Home / End 跳首尾；打开时焦点落当前项；点击外部关闭；
- 面板：`--panel-2` / `--panel-3` 底 + `--border` 细边框 + 既有圆角 / 阴影 token；
- 颜色：选中项底 `--select-selected` + 字 `--select-selected-text`、悬停 `--select-hover`（纯中性灰，**无系统蓝、无强调色底**，见 `theme-token`）；
- 设置页已用它替换全部 3 处原生 `<select>`（`LlmCapabilitiesSection.tsx` 路由、`LlmModelForm.tsx`、`StoragePanel.tsx` 高清上限）；生产代码中原生 `<select>` 为 0（`settingsCopy.test.ts` 断言把守）。

### 折叠与可访问性

- 高级设置折叠：`components/settings/shared.tsx` 的 `Collapsible`（`button[aria-expanded]` + `aria-controls` 控区块，默认收起，键盘可达）；
- 全局 `:where(button, input, select, textarea, [tabindex]):focus-visible { outline: 2px solid var(--focus-ring); outline-offset: 2px }` 保留；
- 不得用 `aria-hidden` / `inert` 隐藏交互控件（`check:ui-guards` 把守）；模态弹层必须 `role="dialog"`。

### 开发者组件图鉴页

- 入口：`src/renderer/kit.html` → `src/renderer/src/dev/kit.tsx` → `KitGallery.tsx`；`electron.vite.config.ts` renderer 多页 `build.rollupOptions.input = { index, kit }`；
- 构建产物：`out/renderer/kit.html` + `assets/kit-*.js`；开发期访问 `/kit.html`；
- 内容：Button（4 变体 × 3 档 × 禁用）、IconButton、Field / FieldRow / SwitchRow、Select（收起 / 展开 / 选中深灰 / 悬停）、Menu、Modal 触发、Toast（普通/成功/错误）、SearchInput、焦点环样例；可切换深/浅主题预览；
- **不改 `App.tsx`**、不加应用内导航入口、不接 IPC / 不依赖图库数据。

---

## ② 硬约束

1. 按钮 / 图标按钮高度只用三档 28 / 32 / 38；不得新增第 4 档。
2. 设置页与后续新页面不得再写原生 `<select>`；下拉 / 菜单一律用 `Select` / `Menu`（`settingsCopy.test.ts` 防回归）。
3. 原语不得依赖 IPC、业务状态或 `main` 进程代码；唯一导出入口为 `components/ui/index.ts`。
4. 每个非测试原语 / 设置文件 ≤350 非空行（architecture 守卫 R3 新文件上限；当前最大 273 行 KitGallery 非原语，原语最大 Select 165）。
5. `:focus-visible` 的 `outline` 与 `outline-offset` 不得删除；不得用 `aria-hidden` / `inert` 隐藏交互控件；Modal 必须 `role="dialog"`。
6. 图鉴页不得进入主界面、不得新增导航入口、不得改 `App.tsx`；其 CSP 与其他页面一致（生产构建注入）。
7. 下拉选中 / 悬停不得用蓝色或强调色底，只用 `--select-*` token。
8. 不新增 UI 组件库 / 动画库 / npm 依赖（图标沿用既有 `lucide-react`）。

---

## ③ 判定 / 验收

- [x] `components/ui/index.ts` 导出 Button / IconButton / Field(FieldRow, SwitchRow) / Select / Menu / Modal / Toast(useToast) / SearchInput；全部原语不含 IPC 依赖（2026-12-31 批次 2-A）。
- [x] `Button` / `IconButton` 三档走 `.btn-sm / .btn / .btn-lg`（28 / 32 / 38），无第四档。
- [x] 设置页生产代码原生 `<select>` 0 处；3 处 `<Select>` 取代原 3 处原生 select；`settingsCopy.test.ts` 防回归断言通过。
- [x] `selectLogic.ts` + `selectLogic.test.ts`（键盘 / 选中索引逻辑）通过；`Select` 带 `aria-haspopup / aria-expanded / aria-selected` 与 ↑↓ Enter Esc Home End。
- [x] `check:ui-guards` 5 项全绿；`check:architecture` 全绿（R1 0 环 / R2 无越界 / R3 快照 30 未超且新文件 ≤350 / R4 禁用词 0）。
- [x] `out/renderer/kit.html` 存在于 `npm run build` 产物并可打开；Playwright 实测渲染全部原语状态、无脚本错误（本地 http.server 的 favicon 404 除外）。
- [x] 未改 `App.tsx`；未新增应用内导航入口；无新依赖。
