# Change 提案 · refine-app-icon-multires（拾帧图标小尺寸精修与多分辨率容器接入）

> 状态：**待施工**。建立日期：2026-12-28。
> 主人已审阅视觉方案预览并明确「认可当前方案」（2026-12-28 20:24），`brand-identity` 的 Ask first 已完成，确认记录即本提案与预览产物。
> 视觉预览（实际渲染 PNG 与像素实测）：`E:/workbuddy_store/工作/拾帧icon精修预览/index.html`、`E:/workbuddy_store/工作/拾帧icon精修预览/out/report.json`。

---

## ① Why（为什么改）

拾帧当前图标（`scripts/gen-final-icons.mjs`，代号「片匣」，三原色拍立得造型）在 ≥64px 是成熟资产，但存在两个真实缺陷：

1. **小尺寸语义归零**：`detailFor` 的 32–48px 档只画蓝+红两卡、≤24px 只画单张红卡，加上冷白匣与深灰井共 5 层嵌套，实测 16/24px 蓝黄可见像素为 **0**，32/48px 黄色仅 **2px 孤立碎点**——品牌身份「三原色拍立得」在任务栏 / Dock 里消失。
2. **分档精修从未进入安装包**：`gen-final-icons.mjs` 生成了 `build/icons/*`（8 档）与 `build/icons-mac/*`（7 档），但 `package.json` 只把单张 `icon-win.png`(512) / `icon-mac.png`(1024) 交给 electron-builder；`app-builder-lib/out/util/iconConverter.js:208-225` 对目录输入在 ico/icns 模式下也只取最大单张重新缩放（仅 Linux `set` 格式逐张使用）。因此真实 OS 小图标连仓库里已有的分档 PNG 都不如，任何只改 `detailFor` 的精修对最终用户**完全无效**。

附带修复已定案的同源漂移：`src/renderer/src/components/Logo.tsx` 卡纸 `#F6EEDB` 与生成器 `#F7FAFC` 不一致；`build/icon-mono.svg` 单一 `#9AA0AA` 对红仅 1.22:1；`Welcome.tsx` 两处 Logo 与相邻同名标题重复播报；macOS 双层留白使 Dock 图标偏小。

**核心不变式**：三原色拍立得造型与三色 HEX 不变，≥64px 主视觉逐像素不变，纯灰阶 UI token 不变，appId / userData 迁移链 / 自动更新不变。本 change 是「同一造型的像素预算光学适配 + 构建链路修复」，不是换标。

---

## ② What Changes（影响范围）

| 层 | 文件 | 改动 |
| --- | --- | --- |
| 图标生成 | `scripts/gen-final-icons.mjs` | `detailFor` 收敛为 2 断点：≥64 `full`（与原 detail=2 逐像素一致）、≥48 `mid`（三卡齐全、去山形/内高光/井顶条）、≤32 `compact`（去匣壁/井/翼卡白边/投影，三色扇面直落 INK，红卡底沿 ≥1px 白下巴）；macOS 超椭圆外缩 `100/1024` → `70/1024`；mono 输出改三阶灰 |
| 图标封装 | `scripts/pack-icons.mjs`（新增，由生成器末尾调用） | `sharp` + 纯 Node 头封装 `build/icon.ico`（16/24/32/48/64/128/256，32bit RGBA PNG 帧）与 `build/icon.icns`（Apple 标准 OSType 表） |
| 图标资产 | `build/icon.ico` / `build/icon.icns`（新增）、`build/icon.png` / `icon-win.png` / `icon-mac.png` / `icon-mono.png` / `icon-mono.svg` / `build/icons/*` / `build/icons-mac/*` | 由 `npm run gen:icons` 统一重生成并提交；`build/icon.png` **路径必须保留** |
| 打包配置 | `package.json` | `build.win.icon` → `build/icon.ico`、`build.mac.icon` → `build/icon.icns`；scripts 增加 `gen:icons` 与 `check:icon` |
| 渲染层 | `src/renderer/src/components/Logo.tsx` | 几何与色值收敛到 `build/icon.svg`（卡纸 `#F6EEDB` → `#F7FAFC`）；新增 `decorative?: boolean`，为 true 时不输出 `role` / `aria-label` |
| 渲染层 | `src/renderer/src/components/Welcome.tsx`（238、287 行附近两处 `<Logo>`） | 传 `decorative`；禁止使用 `aria-hidden` / `inert` |
| 验收脚本 | `scripts/check-icon.mjs`（新增） | 六组判定（容器与配置、三色像素面积/连续 run、红卡与白下巴、跨档几何稳定、单色与灰度、可视化对比板 `--board`） |
| CI | `.github/workflows/build.yml`、`.github/workflows/build-mac.yml` | `Build installer` / `Build dmg` 前各插入 `npm run check:icon` |
| OpenSpec | 本 change 四件套 + 验收后合入 `brand-identity` / `platform-packaging` / `workspace-ux` | 不改 `openspec/constitution.md` |

**非目标（不改）**：三原色 HEX（`#5B9FE8` / `#F5C344` / `#F2604A`）、INK `#14161B`、PAPER 体系、WELL `#2A2E36`（提亮 `#5C6474` 属未批准的备选，不纳入本 change）、≥64px 构图、纯灰阶 `theme-token`、皮肤结构、appId `com.silvermoon.cunzhao`、`CURRENT_SCHEMA = 9`、`LEGACY_APP_DIRS`、更新源、版本号 bump（发版时单独执行）。

---

## ③ Acceptance Criteria（验收标准 · 14 条）

1. `npm run gen:icons` 一键生成全套资产；`build/icon.ico` 含且仅含 `[16,24,32,48,64,128,256]` 七帧 32bit RGBA PNG，`build/icon.icns` 含 Apple 标准 OSType 表 11 项（icp4=16、icp5=32、icp6=64、ic07=128、ic08=256、ic09=512、ic10=1024、ic11=32、ic12=64、ic13=256、ic14=512）；逐帧 RGBA 像素哈希与 `build/icons/{s}.png` / `build/icons-mac/{s}.png` 一致。
2. `package.json` 的 `build.win.icon = "build/icon.ico"`、`build.mac.icon = "build/icon.icns"`；`build/icon.png` 仍存在且由生成器同步重生成（被 `src/main/index.ts:135`、`build.files`、`win.files`、`mac.files`、`README.md:6` 引用）。
3. electron-builder 命中 `iconConverter.js:190-203` 的「已是目标扩展名原样返回」分支，不再对图标重缩放；NSIS 安装器、卸载器、快捷方式、EXE 版本图标与 `icon.icns` 包内资源全部来自新容器。
4. ≥64px 的 Windows 与 macOS 主图与当前版本**逐像素一致**（`build/icon.png` 512、`build/icon-win.png` 512、`build/icon-mac.png` 1024 与 `git show HEAD:...` 对比像素完全相同）；macOS 仅超椭圆外缩由 `100/1024` 收敛到 `70/1024`。
5. `detailFor` 为 2 断点：≥64 `full`、≥48 `mid`、≤32 `compact`；`compact` 中三色扇面直落 INK，无冷白匣、无深灰井、无翼卡整圈白边、无半透明投影，仅正面红卡底沿保留 ≥1px 白下巴（`#F7FAFC`）。
6. 16/24/32px 蓝、黄、红三色各最大 4-连通分量 ≥4px 且最长连续 run ≥2px；48px 三色最长连续 run ≥3px。对齐本方案实测基线：16px `7/7/7`、24px `10/11/11`、32px `14/15/15`、48px `4/16/16`（顺序为蓝/黄/红，单位 px）。
7. 正面红卡最大连通区 bbox 满足 16px ≥5×5、24px ≥7×7、32px ≥9×9；其下方 1–3px 行内存在 ≥1px 连续近白像素作拍立得锚点。
8. 16→1024 全程三色归一化重心与 512 基准偏差 `|Δx|,|Δy| ≤ 0.05`，蓝最左、黄最右、红居中偏前的遮挡顺序不翻转；相邻档位 1:1 横排与纯黑剪影、灰度、红绿色盲模拟下可判同源。
9. `build/icon-mono.svg` / `icon-mono.png` 用三阶灰 `#5F6878`（蓝）/ `#9AA0AA`（黄）/ `#D6DCE4`（红）+ 白下巴替代现状 `greyscale()` / 单一 `#9AA0AA`；不得残留 `#9AA0AA` 统一替色；界面内灰阶场景使用 mono，三原色不进入任何 `--accent*` token。
10. `Logo.tsx` 与 `build/icon.svg` 的几何与色值同源（卡纸 `#F7FAFC`，不再有 `#F6EEDB`），保留 `detailed = size >= 44`；新增 `decorative?: boolean`，为 true 时不输出 `role="img"` 与 `aria-label="拾帧"`，**禁止**使用 `aria-hidden` / `inert`（AGENTS.md Never #9 与 `check-ui-guards.mjs`）。
11. `Welcome.tsx` 两处紧邻同名可见文字的 `<Logo>` 均传 `decorative`；读屏只播报一次「拾帧」。
12. `scripts/check-icon.mjs` 实现六组判定并接入两条 CI；`npm run check:icon` 全绿，`node scripts/check-icon.mjs --board` 产出 16/24/32/48/64/512 横排、黑剪影、灰度、色盲模拟到 `.cache/icon-check/`。
13. 兼容性：`build.appId` 仍为 `com.silvermoon.cunzhao`、`productName` 仍为「拾帧」、`CURRENT_SCHEMA` 仍为 9、`LEGACY_APP_DIRS` 与 `FRAMEPICK_UPDATE_URL` 未动；断网安装与启动不受影响。
14. 全套校验通过：`npm run typecheck`、`npm test`（基线 55 文件 / 325 测试只增不减）、`npm run check:contrast`、`npm run check:ui-guards`、`npm run check:icon`、`npm run dist` + `npm run verify:dist`；`npm run dist:mac` 后 macOS 真机复核 Dock / 访达图标（`platform-packaging` 要求真机验证，CI 绿灯不可替代）。

---

## ④ 与宪章的对应

- I 边界透明：图标生成为纯本地构建期任务，不引入联网能力或新运行时依赖。
- II 用户数据：不触碰 DB、配置、备份、照片与 `override` 三列。
- III 迁移：无 schema / appId / userData 迁移，旧设置、备份、日志、XMP 完全兼容。
- IV 验证：新增确定性图标守卫并接入 CI，mac 结果另做真机复核。
- V 本地优先：零联网路径，`sharp` 已在依赖中，渲染包体积增量 0 B（容器不进 app.asar）。
