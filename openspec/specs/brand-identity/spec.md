# 规格 · brand-identity（品牌标识）

> 当前事实规格（初稿）。施工前必读；本域改动一律 Ask first。

---

## ① 当前事实

| 项 | 值 | 事实来源 |
| --- | --- | --- |
| 产品名 | 存照（productName: "存照"） | `package.json` |
| 英文名 | Photocoffer（npm 包名、更新源路径） | `package.json` |
| appId | `com.silvermoon.cunzhao` | `package.json → build.appId` |
| 内部代号 | `lunaris` | localStorage 前缀 `lunaris:theme` / `lunaris:skin`、历史 userData 目录 |
| Logo | 三原色拍立得造型 | `design/` 品牌资产 |
| 作者 | silvermoon | `package.json → author` |

**历史命名**：`砚白` / `片匣` / `月相` / `lunaris` / `月巢` / `moonnest` / `image-nest`。这些是迁移链事实，见 `data-schema` 与 `LEGACY_APP_DIRS`，不作为可选品牌名。

---

## ② 硬约束

1. appId `com.silvermoon.cunzhao` 是正式标识；任何改动需 Ask first，且必须说明兼容性方案。
2. 内部代号 `lunaris` 只用于内部键名与历史目录兼容，**不得升级为用户可见品牌名**。
3. Logo 是三原色拍立得造型；界面配色（含纯灰阶化）不得改变 Logo 资产本身。
4. 用户可见文案统一用"存照"；不要出现"匣色/砚白/photocoffer"等混用（技术标识除外）。
5. 品牌色归 `theme-token` 域管理；本域不定义 accent 色值。

---

## ③ 判定 / 验收

- [ ] `package.json` 的 `build.appId` 仍为 `com.silvermoon.cunzhao`，`productName` 仍为"存照"。
- [ ] 全量搜索用户可见文案，无历史品牌名残留；技术标识（appId、localStorage 键、迁移目录）保持原样。
- [ ] Logo 文件与三原色拍立得造型未被 UI 配色改动波及。
- [ ] 任何标识改动均有 WorkBuddy 的事先确认记录。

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
