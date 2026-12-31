# 规格 · llm-capability（LLM 能力与结果缓存）

> 当前事实规格（初稿）。核心不变式：**缓存只省钱，不改写边界、不扣额度、不影响熔断**。

---

## ① 当前事实

### 边界透明（宪章 I）

- 本机模型与云端模型对用户可辨；结果可追溯到实际执行方（模型 id / `model` 字段）。
- **绝不**在本机失败后自动切换云端；失败原样暴露，或提示用户手动选择。

### 结果缓存（schema 9）

- 表 `llm_cache(cache_key, capability_id, model_id, item_ids, payload, created_at, last_hit_at, hits)`，含 `idx_llm_cache_capability` / `idx_llm_cache_last_hit`。
- 缓存 key = sha256（缓存版本号 + capabilityId + 模型 id/model/baseUrl + 规范化输入 + 照片 `file_mtime` 指纹）；`CACHE_SCHEMA_VERSION = 1`，改提示词或解析逻辑就 +1 让旧缓存整体失效。
- 输入规范化：对象键排序、数组保序；`itemIds` 允许嵌套数组，拍平去重；照片文件被覆盖后 `file_mtime` 变化使旧 key 自然失效。
- 上限 500 条，超限按 `last_hit_at` 淘汰最久未命中的；覆盖写会刷新 `last_hit_at`。
- 读/写失败只记 warn 并按未命中处理，不把成功结果变成异常。
- 提供缓存统计（`cacheStats`）与清理（`clearCache`，可按 capability_id 或全清）IPC。

### 不可缓存 / 强制刷新

- `photo.socratic` **不缓存**（对话式，question/history 每次不同）。其余可缓存能力：`photo.quality` / `photo.advice` / `photo.smartFilter` / `photo.autoTag`（成功结果均为对象，不会是 null）。
- `force` 参数绕过缓存，强制重新生成（`scorePhotos(itemIds, force)` → `runCapability(..., { force })`）。

### 额度与熔断

- **命中缓存不调用 `consumeQuota`，也不调用 `noteLlmSuccess` / `noteLlmFailure`** —— 不扣额度、不记调用、不影响熔断状态。
- 仅真正调用模型的成功/失败路径才走额度与熔断记账。

### 参数展示名（2026-12-31 批次 1）

设置页大模型配置中的参数展示名使用人话术语，内部字段与口径不变（`refine-copy-and-naming`）：

| 界面展示名 | 内部字段 | 口径（不变） |
| --- | --- | --- |
| 回答灵活度（留空用推荐值） | `temperature` | 0–2，步进 0.05，留空（null）用各能力推荐值；越低越稳定，越高越有变化，评分 / 建议类保持较低灵活度 |
| 单次回答长度上限（留空用推荐值） | `maxOutputTokens` | 16–32000，步进 64，留空用推荐值；限制模型一次最多生成多少内容，不是照片数量，也不是固定字数 |

主标签不出现「token / 采样 / 随机性」等技术词（技术解释留在 title 提示或高级区）；字段名、取值边界、步进、校验、留空默认、旧版本写入的 0.3 / 1200 按留空处理、保存 / 重试 / 超时 / 配额 / 缓存逻辑均未因更名改变。

### 设置页大模型页信息分层（2026-12-31 批次 2-A）

- **主区（默认可见）**：总开关（说明「默认关闭。关闭后相册里不出现 AI 按钮，也不会联网；开启后只有你点 AI 按钮才会调用。」；「本机模型不联网、外部模型才会发送图片」进 `title` 提示；系统加密不可用红提示保留原文案）；模型列表卡片（`LlmModelsSection`：显示名、默认 / 视觉 / 本机外部标记、Key 状态徽章，测试 / 设为默认 / 编辑 / 删除；外部 `http://` 地址警告保留）；功能分配五能力行（`LlmCapabilitiesSection`：`photo.quality` 照片质量评分 / `photo.advice` 后期优化建议 / `photo.smartFilter` 智能筛选 / `photo.socratic` 读片对话 / `photo.autoTag` AI 分类（自定义模型），每行 = 标题 + 短说明（`copy.ts` 的 `LLM_CAPABILITY_SHORT`）+ 路由下拉（自绘 `Select`）+ 能力开关；状态行「一次最多 N 张」「看不了图」保留）；用量概览（`LlmUsageSummary`：今日已用 / 进度条 / 熔断提示 / 重置今日用量）；缓存概览（`LlmCacheSummary`：条数 / 命中 / 清除缓存）。
- **高级设置（默认折叠，`LlmAdvancedSection`）**：用量三阈值（单次提醒 5–50 默认 10、今日提醒 20–200 默认 50、今日上限 50–500 默认 100）与各能力缓存明细。
- **模型编辑表单（`LlmModelForm`）**：厂商预设、显示名、模型名、接口地址（占位 `https://api.example.com/v1`）、超时（秒，5–300）、回答灵活度（说明 + 占位「评分 0.2 / 研读 0.65」）、单次回答长度上限（说明 + 占位「评分 400 / 建议 800」）、能看图、支持 JSON 模式、API Key 粘贴 / 保存 / 清除。
- **保留说明（`copy.ts`）**：能力与数据去向三条（`LLM_DATA_DESTINATIONS`）；额度说明（`LLM_QUOTA_NOTE`：只统计外部、本机不计、达上限等次日 0 点或重置）；缓存说明（`LLM_CACHE_NOTE`：复用不重复扣费、改照片/换模型失效、批量整批匹配）；底部链路说明（`LLM_CHAIN_NOTE` / `LLM_CHAIN_LOCAL_NOTE`）。
- 字段名（`temperature` / `maxOutputTokens`）、范围、步进、留空默认、旧值 0.3 / 1200 按留空、保存 / 重试 / 超时 / 配额 / 缓存逻辑一律未动（主进程零改动；`config.test.ts` 等全过）；本页与 AI 助手接入页仍是两条独立链路。

---

## ② 硬约束

1. 命中分支必须位于任何 `consumeQuota` / `noteLlm*` 之前；静态检查不得出现命中路径调用这些函数。
2. `photo.socratic` 永不写缓存；新增"对话式"能力默认不缓存，除非显式论证。
3. `force = true` 时不读缓存，但仍可写回最新结果。
4. 缓存 key 必须包含模型指纹与照片 `file_mtime`；换模型、改配置、覆盖图片不得串结果。
5. 缓存相关改动不得改变本机/云端边界（宪章 I），不得引入必须联网的路径（宪章 V）。
6. 任何 schema 改动按宪章 III：+1、`migrationVn`、`IF NOT EXISTS`。
7. 大模型参数展示名固定为「回答灵活度」「单次回答长度上限」，不得回退为「温度」「单次回复长度」或把「token / 采样 / 随机性」作为主标签；展示名调整不得改变字段（`temperature` / `maxOutputTokens`）、范围、步进与保存逻辑。

---

## ③ 判定 / 验收

- [ ] 同一张照片重复评分第二次命中缓存，无模型请求、无额度消耗、无 `noteLlm*` 调用。
- [ ] `force = true` 发起真实请求并刷新缓存；`photo.socratic` 每次都发起真实请求。
- [ ] 换模型 / 覆盖图片文件后 key 变化，不命中旧结果。
- [ ] 超过 500 条时淘汰的是最久未命中条目；统计与按能力清理结果正确。
- [ ] 读/写缓存报错时主流程仍成功（降级为 warn）。
- [ ] `CURRENT_SCHEMA = 9` 且迁移幂等；`npm run typecheck` 与 `npm test` 全绿（基线 38 / 240）。
- [x] 设置 → 大模型页展示「回答灵活度」「单次回答长度上限」（带 title 说明），保存仍写 `temperature` / `maxOutputTokens`；旧值 0.3 / 1200 仍按留空；`config.test.ts` 等现有测试全过（2026-12-31 批次 1）。
- [x] 批次 2-A 信息分层：主区 = 总开关 + 模型卡（`LlmModelsSection`）+ 五能力行（`LlmCapabilitiesSection`，短说明来自 `LLM_CAPABILITY_SHORT`、状态行保留）+ 用量概览 + 缓存概览；高级折叠（`LlmAdvancedSection`）含三阈值；技术字段与 API Key 在 `LlmModelForm`；`config.test.ts` 等全过、主进程零改动（2026-12-31）。
