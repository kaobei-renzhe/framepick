# Delta 规格 · workspace-ux（refine-app-icon-multires）

> 变更类型：ADDED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/workspace-ux/spec.md`。
> 状态：待施工。

---

## ADDED Requirements

### Requirement: 装饰性品牌 Logo 不重复播报

`src/renderer/src/components/Logo.tsx` SHALL 支持 `decorative?: boolean`（默认 `false`）：独立使用时保留 `role="img"` 与 `aria-label="拾帧"`；当 `decorative` 为 true 时 SHALL NOT 输出 `role` 与 `aria-label`，使无语义 `<svg>` 不进入无障碍树。相邻存在同名可见文字的场景（`Welcome.tsx` 238、287 行附近两处 `<Logo>`）SHALL 传 `decorative`。

SHALL NOT 通过 `aria-hidden` 或 `inert` 实现（`AGENTS.md` Never #9 与 `scripts/check-ui-guards.mjs` 静态守卫禁止）。

#### Scenario: 欢迎页只播报一次品牌名

- **WHEN** 屏幕阅读器读取欢迎页含 Logo 与可见「拾帧」标题的区域
- **THEN** 只读到一次「拾帧」；渲染层源码中无新增 `aria-hidden` / `inert`；`npm run check:ui-guards` 全绿
