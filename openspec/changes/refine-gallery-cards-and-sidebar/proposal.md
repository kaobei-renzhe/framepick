# Change 提案 · refine-gallery-cards-and-sidebar（批次 2-B：卡片交互 + 侧栏行样式 + 视觉 CI 与 perf 小修）

> 状态：**待施工**。建立日期：2026-12-31。
> 来源：《拾帧_综合开工任务单_v2.0_改造版》批次 2（本批 3 个 change 的第 2 个：2-A `add-ui-kit-and-settings-panels` → **2-B 本篇** → 2-C `add-data-self-heal`）。
> 设计依据：《拾帧_设置页整体改造说明.md》§6（瀑布流照片卡片交互规则）、§9.7；任务单批次 2 第 4/7 条；《拾帧左侧栏_效果示意.html》（取深色示意与结构，不取 `#F6F7F8` 冷白）；《拾帧_设置页选中态与焦点态修改说明.md》§4。
> 基线：`feat/pc-local` @ 2-A 归档后的 HEAD（**开工前确认 2-A 已归档**；本 change 不含设置页改动）。
> 定位：主图库卡片（`Gallery.tsx` 的 `.card-thumb`）与左侧栏行样式的视觉重构；截图基线更新；截图 diff 接入 CI 的稳定性验证；`perf-check.mjs` 的环境变量小修。不改任何交互逻辑、选择逻辑、数据源、缩略图、侧栏信息架构。

---

## ① Why（为什么改）

1. **卡片视觉与方向脱节**：`.card-thumb` 默认带 `--shadow-1` 黑色投影、悬停 `translateY(-1px)` + 加深 `--shadow-2`、选中是 3.5px 暖黄内环外套 1px 黑边 + 投影；悬停的「浮起 + 重投影」与纯灰阶、低饱和、克制的方向相反；悬停（1px 级）与选中（3.5px + 黑边）层次靠投影而非描边区分。
2. **文件名压在整图渐变遮罩上**：底部 42% 黑色渐变 + 文件名只在 hover 出现；触屏/无 hover 设备看不到文件名与操作层；专篇要求「文件名优先图下、叠图只用局部信息条、不做整图渐变遮罩」。
3. **侧栏行样式仍是「整块底块高亮」**：`.side-item` 行高 38、选中 `accent-soft` 填充 + 粗体；示意方向是「透明选中底 + 文字提亮 + 2px 细竖条；行 34 / 分组 30 / 折叠箭头 8×8（热区 24×24）」。改动只做行 / 选中 / 折叠箭头 / 字号，不做顶层三区 IA（留批次 3）。
4. **视觉回归 CI 与 perf 小修**：批次 0 留下两项后续——截图 diff 未接 CI（待本批在真实 CI 稳定 2 次再评估）；`perf-check.mjs` 未剥离 `ELECTRON_RUN_AS_NODE`（自动化 shell 下会启动失败）。

---

## ② What Changes（影响范围）

| 文件 / 模块 | 改动 |
| --- | --- |
| `src/renderer/src/styles.css` | `.card-thumb`：去 `--shadow-1/--shadow-2`、去 `translateY(-1px)`；默认 1px `var(--border)` 描边；`:hover` 1px `var(--accent-border)` 中性描边 + 图片 `scale(1.02)`（`overflow: hidden` 裁切，`transition: transform var(--motion)`）；`.selected` 2px `var(--accent)` 内描边（`box-shadow: inset 0 0 0 2px var(--accent)`，无黑边无投影）；`.selected:hover` 维持 2px 选中描边（不叠加悬停 1px 描边）；`.card-thumb img` 增加 `transform` 过渡与 `will-change` 可选；`.side-item` 行高 38 → **34**；`.side-item.active`：底改透明（`background: transparent`）+ 文字提亮（`color: var(--text)`，粗体保留）+ `::before` **2px 细竖条**（高约 16–20px、圆角 1px、色 `var(--accent-emphasis)`）；`.side-item.active .count` 改 `var(--muted)`（可读，不用 faint）；`.section-title` 高度 28 → **30**；新增触屏规则（`@media (hover: none)`，操作层/选择标记常驻可见）；不改任何 token 值 |
| `src/renderer/src/components/Gallery.tsx` | 卡片 `Card`（`role="option"`）结构微调：**移除 42% 渐变遮罩 div** 与「hover 才出现的叠图文件名」；改为**图下文件名信息条**（常驻、截断省略、不依赖 hover）；瀑布流布局高度计算把信息条高度计入卡片盒高（`box.h` 与卡片内图片区分离）；hover 仍可淡入操作层（如已有快速操作/徽章）；徽章保留局部半透明 chip；触屏（`hover: none`）下操作层/选择标记不得不可见。**不改**选中逻辑、双击打开、右键、拖拽、键盘 Enter/Space、`aria-selected`/`aria-label`、`data-gallery-id` |
| `src/renderer/src/components/Sidebar.tsx` | 折叠箭头：lucide `ChevronDown/Right` 的视觉尺寸 14 → **8×8**，外包/外接 **24×24 点击热区**（可抽一个小组件或统一 className；涉及侧栏各折叠触发：分组标题、工具组、目录/标签折叠等）；图标保留、标签/分类行不加图标；不改条目、排序、拖放、折叠状态语义与 `aria`；顶层结构不动 |
| `tests/visual/baseline/*.png` + `manifest.json` | 预期更新：凡截图内含卡片或侧栏的场景（`03-gallery` 必有；`02-empty-library` / `04-lightbox` / `05-settings` / `06-pick-delivery` 是否变化以运行结果为准）；`01-welcome` 必须 0 差异；每张变化须人工复核归因为卡片/侧栏改动后 `update:screenshots`；复跑 0 差异 |
| **新增** `.github/workflows/visual.yml` | 独立视觉回归 workflow（`workflow_dispatch` 手动触发、`runs-on: windows-latest`）：checkout → setup-node 22 → `npm ci` → 补 Electron 二进制（若缺）→ `npm run build` → `npm run check:screenshots`。**不改 `build.yml`**（不阻塞发版；如稳定，后续再议并入） |
| `scripts/perf-check.mjs` | spawn 前按大小写不敏感删除 `ELECTRON_RUN_AS_NODE`（与 `check-screenshots.mjs` 相同处理），其余不变 |
| `scripts/architecture-baseline.json` | 如 `Gallery.tsx` / `Sidebar.tsx` 非空行下降，可 `--snapshot` 下调；**绝不允许上调** |

**明确不做（硬边界）**：

- **不改交互逻辑**：选择/多选/反选/范围选中、持久化、拖拽、右键菜单、双击打开、键盘导航（方向键/Enter/Space）、滚动虚拟化、缩略图生成与加载（`item.error` / `missing` 展示保留）、组/配对/RAW 徽章数据逻辑。
- 不改 `PortraitWorkspace.tsx` 的人像卡片（其「无环、仅 26px 勾徽标」例外不动）；不改灯箱、工具栏、详情面板、inspector。
- 不改侧栏信息架构（顶层三区 / 三模式 / 排序 / 分组 / 文字内容）——那属批次 3。
- 不改任何 `theme-token` 已定值（`--shadow-1/2` 变量保留给其它组件；本批只让 `.card-thumb` 不再使用它们）；不改 `--bg` / `--panel` / accent / `--star` / `--warn`。
- 不改快照内文件非空行向上（`Gallery.tsx` 524 / `Sidebar.tsx` 1449 均属快照：TSX 改动必须做到非空行不增，必要时合并行或删冗余注释）。
- 不改设置页（2-A 已定；`05-settings` 如因背景侧栏变化需按 ② 说明逐张复核归因）。
- 不做数据自愈（2-C）；不引入动画库 / 新依赖；不建 `v*` tag、不 push、不归档。

---

## ③ 目标口径（施工核对表）

### 3.1 主图库卡片（`Gallery.tsx` Card / `.card-thumb`）

| 状态 | 规则 |
| --- | --- |
| 默认 | 无黑色投影（不使用 `--shadow-1/2`）；1px `var(--border)` 细描边；保留 `--card` 底与 `--r-3` 圆角、`overflow: hidden`；布局/间距不变 |
| 悬停（鼠标） | 1px `var(--accent-border)` 中性描边；图片 `scale(1.02)`（`object-fit: contain` 不变，靠卡片裁切）；操作层按 `--motion` 淡入；**不上浮整卡、不加深投影** |
| 选中 | **2px `var(--accent)` 内描边**（`inset` 方式），无黑边、无投影；与悬停的 1px 描边不叠加（选中 + 悬停时仍只有 2px 选中描边；图片 scale 可保留） |
| 键盘焦点 | 沿用全局 `:focus-visible` 的 2px `var(--focus-ring)` 外环 + `outline-offset: 2px`（`--focus-ring` 已是 `#8A8E96`，2-A 定）；焦点环与选中/悬停描边分层表达，互不替代；鼠标点击不出现焦点环 |
| 文件名 | **移除整图 42% 渐变遮罩**；文件名移到图片下方信息条（常驻显示、不依赖 hover、单行截断 `ellipsis`、`fs-1`（11px）或 `fs-2`（12px）、颜色 `var(--muted)`）；瀑布流布局把信息条高度计入卡片盒高（`box.h`），图片区相应缩小；**若布局/高度算法确难承载**（需在交付说明说明原因），可退回 fallback：卡片底部**局部半透明 chip**（小圆角底，不覆盖整图、不做整图渐变）常驻显示文件名——二选一，不得保留 42% 整图渐变遮罩与 hover-only 文件名 |
| 徽章 | 评分、旗标、星级、组 / 配对 / RAW 徽章保持局部半透明底 chip（不扩为整图遮罩） |
| 触屏（`hover: none`） | 选择/选中标记与操作层**常驻可见**，不依赖 `:hover`；选中反馈用 `.selected` 类（不依赖 hover）；`aria-selected` 与读屏 `aria-label` 不变 |
| 例外 | 人像工作台卡片（`PortraitWorkspace`）不动：不加环、不加描边、不加位移、无 transition，唯一信号 26px 勾徽标 |

### 3.2 侧栏行样式（`Sidebar.tsx` / `styles.css`）

| 项 | 现状 | 目标 |
| --- | --- | --- |
| 行高 `.side-item` | 38px | **34px**（padding / gap / 圆角保持既有） |
| 分组标题 `.section-title` | 28px | **30px**（字号保持 11px 级别） |
| 选中 `.side-item.active` | `accent-soft` 填充底 + `accent-text` + 粗体 | **底色透明** + 文字提亮（`var(--text)`，粗体保留）+ 左侧 **2px 细竖条**（`::before`：宽 2px、高 16–20px、居中、圆角 1px、色 `var(--accent-emphasis)`）；`.count` 用 `var(--muted)`（可读） |
| 未选中 hover | `panel-2` 底 + `text` | 保留（不新增边框） |
| 折叠箭头 | lucide `ChevronDown/Right` 视觉 14px | 视觉 **8×8**，**点击热区 24×24**（按钮/可点区至少 24×24；覆盖侧栏分组标题、工具组、目录/标签等折叠触发点；非折叠用途的 chevron 如「展开全部」可保留原尺寸） |
| 图标 / 标签行 | 图标保留；标签、分类行不加图标 | 不变 |
| IA | — | **不动**（顶层三区/三模式留批次 3） |

### 3.3 截图基线更新流程

1. `npm run build` → `npm run check:screenshots`，记录每场景差异（像素/占比）。
2. 逐张查看 `.cache/screenshot-diff/*.diff.png`：变化必须可归因为「卡片样式」或「侧栏样式」；`01-welcome` 必须 0 差异；若出现无关场景变化，先查明并还原，**不得直接更新基线**。
3. `npm run update:screenshots` → `git status` 仅应有的基线 PNG（+ 必要时 `manifest.json`）；复跑 `npm run check:screenshots` 6 场景 0 差异。
4. 过程与每张图的差异归因写入交付说明。

### 3.4 视觉回归 CI 评估（`visual.yml`）

- 新 workflow 独立于发布流水线（不改 `build.yml`，不随 `v*` tag 运行）：`workflow_dispatch` 手动触发，`runs-on: windows-latest`；步骤：checkout / setup-node 22 (cache npm) / `npm ci` / 补 Electron 二进制（若 `node_modules/electron/dist` 缺失则 `node node_modules/electron/install.js`，`shell: bash`）/ `npm run build` / `npm run check:screenshots`。
- 验收方式：由主人或 WorkBuddy 通过 GitHub API 手动触发 **2 次**：
  - **2 次都成功** → 结论：CI 稳定通过，保留 workflow 为手动触发的独立检查（不并入 `build.yml` 阻断发版）；
  - **任一次失败** → 记录失败报告（哪张场景差异/原因），**不得**改本地基线或阈值来迁就；把 workflow 改为非阻断或撤回，结论「仅本地必跑」写入归档 README（cut line 允许）。
- 只有 `visual.yml` 可不经 `v*` tag 被触发（workflow_dispatch 是 `build.yml` 已有能力，同理可用）。

### 3.5 `perf-check.mjs` 小修

- `scripts/perf-check.mjs` 中 spawn Electron 子进程前，从传入 env 里**按大小写不敏感**删除 `ELECTRON_RUN_AS_NODE`（与 `scripts/check-screenshots.mjs` 相同做法）。
- 验收：在 `ELECTRON_RUN_AS_NODE=1` 环境下 `npm run perf:check` 可正常启动并跑完（耗时约 95s，结果仅记录非门槛）；不在自动化 shell 时行为不变。

---

## ④ Acceptance Criteria（验收标准 · 11 条）

1. **卡片规则落地**：`styles.css` 中 `.card-thumb` 不再引用 `--shadow-1/2`、无 `translateY`、无 `.selected` 的 3.5px 内环/黑边；默认 1px `--border`、hover 1px `--accent-border` + `img` `scale(1.02)`、selected 2px `--accent` inset 描边、selected:hover 不叠加；全局 `:focus-visible` 环不受影响（`outline: 2px` + `offset 2px` 仍可 grep）。
2. **文件名与遮罩**：`Gallery.tsx` 无 42% 渐变遮罩；文件名在图下常驻（或按 fallback 底部局部 chip 常驻，二选一且在交付说明写明）；触屏（`hover: none`）下文件名/操作层/选中标记可见（CSS 规则存在）。
3. **交互零变化**：选择/多选/拖拽/右键/双击/键盘 Enter·Space 打开/方向键导航/`aria-selected`/`aria-label`/`data-gallery-id` 全部保留；`PortraitWorkspace` 未改（`git diff` 不含该文件）。
4. **侧栏行样式**：`.side-item` 高 34、`.section-title` 30；`.side-item.active` 无填充底（transparent）+ 文字提亮 + `::before` 2px 竖条；`.active .count` 可读（muted/accent-text，不与背景同色）；折叠箭头视觉 8×8、热区 ≥24×24（grep/评审确认）；侧栏条目/排序/折叠语义与 aria 不变；IA 未动。
5. **行数守卫**：`Gallery.tsx` 与 `Sidebar.tsx` 非空行**不增**（如需下降可 `--snapshot` 下调且无上调）；新文件（若有）≤350 非空；`check:architecture` 全绿。
6. **视觉回归**：`build` + `check:screenshots` 逐场景差异可归因为卡片/侧栏；`01-welcome` 0 差异；更新后复跑 6 场景 0 差异；`update:screenshots` 后的基线变更文件清单与归因写入交付说明。
7. **CI 接入**：`.github/workflows/visual.yml` 存在且仅 `workflow_dispatch`；`build.yml` 未被修改；经 2 次手动触发验证，成功则记录 run 链接/结论，失败则按 3.4 降级并记录（不得改基线迁就）。
8. **perf-check 小修**：`scripts/perf-check.mjs` 删除 `ELECTRON_RUN_AS_NODE`（大小写不敏感）；在带该变量的环境下 `npm run perf:check` 正常完成（或至少不再因该变量启动失败，交付说明记录结果）。
9. **边界遵守**：`git diff` 不含 `src/main/**`、`src/preload/**`、`src/shared/**`、`src/renderer/src/components/SettingsDialog.tsx`、`components/settings/**`、`components/ui/**`、`PortraitWorkspace.tsx`、`Lightbox.tsx`；无新依赖、无 `package-lock.json` 改动；不改任何 token 值；不改 schema。
10. **全套回归**：`typecheck`、`test`（≥55 文件 / ≥325 用例）、`check:contrast`、`check:ui-guards`、`check:icon`、`check:architecture`、`check:screenshots`、`build` 全过；真机走查：深/浅两主题下卡片默认/悬停/选中/焦点四态，侧栏选中/悬停/折叠，触屏（DevTools 模拟 `hover: none`）常驻可见，键盘 Tab 焦点；交付说明含走查记录。
11. **交付记录**：一个 change 一个 commit（消息注明「批次 2-B」）；不建 `v*` tag、不 push、不归档；回报 commit hash、改动文件、基线归因、CI 结论、perf 结果。

---

## ⑤ 与宪章的对应

- I 边界透明：不改任何联网/模型/权限路径。
- II 用户数据：不触碰数据与设置；不改变选中持久化。
- III 迁移：无 schema / appId / 键变更。
- IV 验证：截图基线、守卫与测试全绿；CI 结论如实记录（不稳定不安为门槛）。
- V 本地优先：零新增依赖、零联网。
