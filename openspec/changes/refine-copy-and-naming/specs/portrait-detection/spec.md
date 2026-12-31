# Delta 规格 · portrait-detection（refine-copy-and-naming）

> 变更类型：ADDED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/portrait-detection/spec.md`。
> 状态：待施工。本 change 只核对文案，不改检测逻辑与模型。

---

## ADDED Requirements

### Requirement: 用户可见文案只承诺人像（不承诺通用物体检测）

设置页「语义搜图 → 人像检测模型」、帮助文档与中英文 README SHALL 只描述人像识别 / 按「人像」类目粗筛；SHALL NOT 出现车辆、动物、家具等通用物体检测的承诺、示例或能力暗示。保留用户自行上传 `.onnx` 模型的入口与兼容边界，但上传其它模型不新增物体类别或识别能力；本 change SHALL NOT 修改检测代码、模型筛选逻辑或测试夹具。

#### Scenario: 文案核对无通用物体检测承诺

- **WHEN** 检查设置页人像检测说明、帮助与 `README.md` / `README.zh.md`
- **THEN** 仅出现人像（`person`）相关表述，无车辆 / 动物 / 家具 / 通用物体检测承诺；代码与测试未因本项被改动
