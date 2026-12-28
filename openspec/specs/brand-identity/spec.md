# 规格 · brand-identity（品牌标识）

> 当前事实规格（初稿）。施工前必读；本域改动一律 Ask first。

---

## ① 当前事实

| 项 | 值 | 事实来源 |
| --- | --- | --- |
| 产品名 | 拾帧（productName: "拾帧"） | `package.json` |
| 英文名 | framepick（npm 包名、GitHub 仓库名、产物名、更新源路径） | `package.json` |
| appId | `com.silvermoon.cunzhao`（2026-12-16 更名时保留） | `package.json → build.appId` |
| 内部代号 | `lunaris` | localStorage 前缀 `lunaris:theme` / `lunaris:skin`、历史 userData 目录 |
| Logo | 三原色拍立得造型（更名未改动资产）；原三档降级 `≥64` 三张 / `32–48` 两张 / `≤24` 一张，全档保留匣壁与井（2026-12-28 小尺寸去框方案已回退）；由 `scripts/gen-final-icons.mjs` + `scripts/pack-icons.mjs` 生成多分辨率 `build/icon.ico` / `build/icon.icns` | `design/` 品牌资产、`build/icon.svg`、`openspec/changes/refine-app-icon-multires/archive/README.md` |
| 单色版 | `build/icon-mono.png/svg` 三阶灰 `#5F6878` / `#9AA0AA` / `#D6DCE4` + 白下巴，用于界面内灰阶场景 | `scripts/gen-final-icons.mjs` |
| 作者 | silvermoon | `package.json → author` |

**历史命名**：`砚白` / `片匣` / `月相` / `lunaris` / `月巢` / `moonnest` / `image-nest` / `存照` / `photocoffer`。这些是迁移链与兼容事实（见 `data-schema`、`LEGACY_APP_DIRS`、日志回退链），不作为可选品牌名；`存照` / `photocoffer` 只允许出现在更名说明与迁移链中，不得再出现在用户可见位置。README 首屏保留一行「存照更名为拾帧，数据与设置不变」。

---

## ② 硬约束

1. appId `com.silvermoon.cunzhao` 是正式标识；任何改动需 Ask first，且必须说明兼容性方案。
2. 内部代号 `lunaris` 只用于内部键名与历史目录兼容，**不得升级为用户可见品牌名**。
3. Logo 是三原色拍立得造型，三色 HEX（`#5B9FE8` / `#F5C344` / `#F2604A`）与 INK `#14161B`、PAPER、WELL `#2A2E36` 体系不动；界面配色（含纯灰阶化）不得改变 Logo 资产本身。全档必须保留「INK 外壳 + 冷白匣壁 + 深灰井」结构，禁止小档去框造成跨档割裂（2026-12-28 裁定，原三档降级 `≥64` 三张 / `32–48` 两张 / `≤24` 一张，macOS 外缩 `100/1024`）；WELL 提亮 `#5C6474` 仍是未批准的备选。
4. 用户可见文案统一用"拾帧"；不要出现"匣色/砚白/存照/photocoffer"等混用（技术标识、更名说明与迁移链除外）。
5. 品牌色归 `theme-token` 域管理；本域不定义 accent 色值。
6. 更名只换名字：`CURRENT_SCHEMA`、appId、备份 `app: 'photocoffer'` 标记与兼容列表、`SETTINGS_APP_TAG = 'lunaris'`、localStorage `lunaris:*` 内部键、Logo 资产均保持不变；旧设置 / 备份 / 日志 / XMP sidecar 仍可用。

---

## ③ 判定 / 验收

- [x] `package.json` 的 `build.appId` 仍为 `com.silvermoon.cunzhao`，`productName` 为"拾帧"，`name` 与 `artifactName` 前缀为 `framepick`。
- [x] 全量搜索用户可见文案，无历史品牌名残留（更名说明、迁移链与兼容标识除外）；技术标识（appId、localStorage 键、备份 `app` 标记、`SETTINGS_APP_TAG`、迁移目录）保持原样，`LEGACY_APP_DIRS` 追加 `'photocoffer'`。
- [x] Logo 文件与三原色拍立得造型未被 UI 配色改动波及。
- [x] 任何标识改动均有 WorkBuddy 的事先确认记录。
- [x] 全部可见彩色图标（含 16–1024 各档）与旧版逐像素一致；`check:icon` 判定全档保留匣壁冷白与深灰井像素，防小档去框回归。
- [x] `build/icon-mono.svg/png` 为三阶灰，无单一 `#9AA0AA` 替色残留；三原色不进入任何 `--accent*` token。
- [x] `src/renderer/src/components/Logo.tsx` 与 `build/icon.svg` 几何色值同源（卡纸 `#F7FAFC`）。

---

## ④ 界面术语表（2026-12-14）

| 概念 | 统一用词 | 禁止 / 替换 |
| --- | --- | --- |
| 本地零样本自动打分类目 | **自动归类** | 「自动分类」（指本地能力时） |
| 大模型自动打分类目 | **AI 分类** | 「AI 自动分类」 |
| CLIP 语义能力（功能名 / 标题 / 失败提示） | **语义搜图** | 「识图」「语义索引」作为功能名时 |
| 索引进度 / 动作描述 | 「索引」「已索引」「索引进度」可保留 | 「已识图」「识图模型」 |
| AI 处理范围 | **AI 作用的照片** | 「AI 处理范围」「AI 范围」等 UI 文案 |

只约束用户可见文案与注释，不改代码标识符、IPC 名与主进程类型名。
