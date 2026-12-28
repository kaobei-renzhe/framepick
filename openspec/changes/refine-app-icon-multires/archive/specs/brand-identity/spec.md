# Delta 规格 · brand-identity（refine-app-icon-multires）

> 变更类型：MODIFIED / ADDED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/brand-identity/spec.md`。
> 状态：待施工。主人已于 2026-12-28 20:24 审阅视觉预并认可方案（Ask first 已完成）。

---

## MODIFIED Requirements

### Requirement: Logo 是三原色拍立得造型（小尺寸光学适配）

三原色拍立得造型、三色 HEX（`#5B9FE8` / `#F5C344` / `#F2604A`）、INK `#14161B` 与 PAPER 体系 SHALL NOT 改变；≥64px 主构图 SHALL 与当前版本逐像素一致。≤48px 允许在不改变扇形中心位置、角度与遮挡顺序的前提下做像素预算光学适配（optical downscale），按 2 断点收敛：

| 档位 | 结构 |
| --- | --- |
| ≥64px `full` | 与现行 `detail = 2` 完全一致：匣壁渐变/投影、内高光、深灰井、三张带白边与山形的拍立得、井内顶条 |
| ≥48px `mid` | 保留匣壁渐变 + 深灰井 + 三张完整拍立得（蓝 `-17°` / 黄 `14°` / 红 `-1°`）；去掉山形、内高光、井内顶条与外投影 |
| ≤32px `compact` | 2 层：INK 底 + 三色扇面；删除冷白匣、深灰井、翼卡整圈白边与半透明投影；仅正面红卡底沿保留 ≥1px 白下巴（`#F7FAFC`）；16/24/32 同构图 |

macOS 超椭圆外缩 SHALL 从 `100/1024` 收敛到 `70/1024`（内容区自身 10% 匣壁内缩保留）；Windows 保持满铺 `rx = P*0.17` 与 RGBA 透明角。

#### Scenario: 16–32px 三色身份不丢失

- **WHEN** 以 16 / 24 / 32px 渲染 Windows 图标
- **THEN** 蓝、黄、红三色各自最大 4-连通分量 ≥4px 且最长连续 run ≥2px（基线 16px `7/7/7`、24px `10/11/11`、32px `14/15/15`），红卡底沿存在 ≥1px 连续近白下巴，且纯黑剪影与灰度下仍可辨「一叠照片」

#### Scenario: 大档身份零漂移

- **WHEN** 对比新旧 `build/icon.png`(512) 与 `build/icon-win.png`(512)
- **THEN** RGBA 像素逐字节相同；`build/icon-mac.png`(1024) 仅外缩由 `100/1024` 收敛到 `70/1024`，三色 HEX 与拍立得形态不变

### Requirement: 单色品牌版

`build/icon-mono.svg` / `icon-mono.png` SHALL 使用三阶灰 `#5F6878`（蓝）/ `#9AA0AA`（黄）/ `#D6DCE4`（红）+ 白下巴，SHALL NOT 使用 `sharp.greyscale()` 或单一 `#9AA0AA` 统一替色；界面内灰阶场景一律使用 mono 版，三原色仅驻留 OS 外壳层（任务栏 / Dock / 安装包 / README / Release 头图），不进入任何 `--accent*` token。

#### Scenario: 单色版保住扇形层次

- **WHEN** 查看 32px `icon-mono.png` 与 `icon-mono.svg`
- **THEN** 三色对应三阶灰对 INK 对比度均 ≥3.22:1，扇形靠位置 + 遮挡 + 白下巴可读，无 `#9AA0AA` 统一替色残留

---

## ADDED Requirements

### Requirement: 品牌资产单一事实源与事先确认

`src/renderer/src/components/Logo.tsx` SHALL 与 `build/icon.svg`（512）保持几何与色值同源，卡纸统一 `#F7FAFC`，保留 `detailed = size >= 44`。任何涉及 `brand-identity` 外观的改动 SHALL 先取得主人明确确认并记录在 change 提案中；WELL 提亮至 `#5C6474` 属未批准的独立备选，不在本 change 范围内。

#### Scenario: 同源比对

- **WHEN** 核对 `Logo.tsx` 与 `build/icon.svg` 的色值与几何
- **THEN** 无 `#F6EEDB` 暖米残留，卡纸、INK、WELL、三原色 HEX 与扇形坐标一致
