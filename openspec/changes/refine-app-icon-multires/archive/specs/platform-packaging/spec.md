# Delta 规格 · platform-packaging（refine-app-icon-multires）

> 变更类型：ADDED / MODIFIED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/platform-packaging/spec.md`。
> 状态：待施工。

---

## ADDED Requirements

### Requirement: 多分辨率图标容器作为打包输入

`scripts/gen-final-icons.mjs` SHALL 在生成分档 PNG 后，由纯 Node 脚本 `scripts/pack-icons.mjs`（仅用已装 `sharp` + `Buffer`，不依赖 `iconutil` / `actool`、不新增依赖）封装：

- `build/icon.ico`：逐帧原样嵌入 `build/icons/{16,24,32,48,64,128,256}.png`，全部 32bit RGBA PNG；ICONDIR 6B + 每帧 16B，256 帧宽高字节为 `0`，512 不进 ICO；
- `build/icon.icns`：逐帧原样嵌入 `build/icons-mac/*.png`，Apple 标准 OSType：`icp4=16, icp5=32, icp6=64, ic07=128, ic08=256, ic09=512, ic10=1024, ic11=32, ic12=64, ic13=256, ic14=512`。

`package.json` 的 `build.win.icon` SHALL 指向 `build/icon.ico`、`build.mac.icon` SHALL 指向 `build/icon.icns`，使 electron-builder 命中 `iconConverter.js` 的「已是目标扩展名原样返回」分支（ICO 最大尺寸 ≥256），不再对单张 PNG 重缩放。生成的 `.ico` / `.icns` SHALL 随仓库提交，CI 无需现场重生成。

#### Scenario: 小档精修真实进入安装包

- **WHEN** 运行 `npm run dist` 与 `npm run dist:mac`
- **THEN** EXE 版本图标、NSIS 安装器/卸载器/快捷方式与 `Contents/Resources/icon.icns` 全部来自新容器；逐帧 RGBA 像素哈希与 `build/icons*` 对应 PNG 一致，32px 下三色扇形可见

### Requirement: 图标回归守卫接入 CI

`scripts/check-icon.mjs`（`npm run check:icon`）SHALL 校验容器帧清单与像素哈希、`package.json` 两个 `icon` 字段、`build/icon.png` 存在、≤32px 三色各 ≥2px 连续、≥48px ≥3px、红卡 bbox 与白下巴、跨档归一化重心偏差 ≤0.05、单色版替色残留清零；`--board` 模式输出 16/24/32/48/64/512 横排 + 纯黑剪影 + 灰度 + 红绿色盲模拟到 `.cache/icon-check/`。`.github/workflows/build.yml` 与 `build-mac.yml` SHALL 在构建安装包/DMG 前各执行一步 `npm run check:icon`。

#### Scenario: 构建物与配置一致性被自动拦截

- **WHEN** 有人把 `win.icon` 改回单张 PNG 或删掉 16/24/32px 的三色扇面
- **THEN** `npm run check:icon` 非零退出，CI 在打包前失败

---

## MODIFIED Requirements

### Requirement: `build/icon.png` 与既有兼容性事实保持不变

`build/icon.png` SHALL 继续存在并由生成器同步重生成（被 `src/main/index.ts:135`、`package.json` 的 `build.files` / `win.files` / `mac.files`、`README.md:6` 引用）。`build.appId` 仍为 `com.silvermoon.cunzhao`、`productName` 仍为「拾帧」、`CURRENT_SCHEMA` 仍为 9、`LEGACY_APP_DIRS` 与 `FRAMEPICK_UPDATE_URL` 不变；mac 打包结果仍须真机复核（CI 绿灯不可替代）。

#### Scenario: 老用户与离线使用不受影响

- **WHEN** 已安装老版本在断网状态下启动或安装新版
- **THEN** 设置、备份、日志、XMP 与图库数据完整可用，图标更新不触发任何迁移或联网路径；已安装用户获得新图标需另行 bump 版本号发布（`latest.yml` 不含图标哈希）
