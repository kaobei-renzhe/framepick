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
