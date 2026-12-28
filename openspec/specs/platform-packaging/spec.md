# 规格 · platform-packaging（平台与打包）

> 当前事实规格（初稿）。mac 结果必须在真机验证，不能用 CI 绿灯代替。

---

## ① 当前事实

| 项 | 事实 |
| --- | --- |
| 窗口 | `titleBarStyle: 'hidden'` + overlay（`src/main/index.ts`）；改动需 Ask first |
| Windows | `npm run dist`（NSIS，oneClick: false，可改安装目录，快捷方式名"拾帧"，卸载不删数据） |
| macOS | `npm run dist:mac`（dmg，arm64 + x64，category `public.app-category.photography`，identity: null）；**需真机验证** |
| 更新源 | 构建配置占位 `https://updates.invalid/framepick`；运行时由 `FRAMEPICK_UPDATE_URL` 覆盖（旧名 `PHOTOCOFFER_UPDATE_URL` / `LUNARIS_UPDATE_URL` 兼容） |
| 未配置时 | 自动更新 **disabled**（不弹更新、不报错阻塞） |
| 菜单 | Windows 5 个菜单（文件/编辑/视图/帮助等既有结构） |
| 原生模块 | `onnxruntime-node` / `@img/sharp*` 需按平台裁剪并 `asarUnpack`；`npmRebuild: false` |
| 图标容器 | `win.icon = build/icon.ico`（7 帧 32bit RGBA PNG：16/24/32/48/64/128/256）、`mac.icon = build/icon.icns`（11 chunk Apple 标准 OSType）；由 `npm run gen:icons`（含 `scripts/pack-icons.mjs`）生成并提交，`npm run check:icon` 守卫；`build/icon.png` 路径保留 |

---

## ② 硬约束

1. 不擅自改 `titleBarStyle`（当前 hidden + overlay）；任何调整先 Ask first 并给三平台影响说明。
2. Windows 菜单保持 5 个；新增/删减菜单项需给截图与快捷键冲突检查。
3. mac 打包产物必须在真机（arm64 与 x64 各至少一台）验证启动、签名提示与 dmg 安装；`identity: null` 下的 Gatekeeper 提示属已知行为，需如实记录。
4. 更新源只读 `FRAMEPICK_UPDATE_URL`（兼容旧名 `PHOTOCOFFER_UPDATE_URL` / `LUNARIS_UPDATE_URL`）；不写死任何真实更新域名，不用占位域名触发更新。
5. 未配置更新源时保持 disabled；不得让自动更新阻塞离线使用（宪章 V）。
6. 平台裁剪规则不得删掉当前构建目标的原生二进制；打包后用 `npm run verify:dist` 校验产物。
7. 图标必须经多分辨率 `.ico` / `.icns` 直接提供，不得退化为单张 PNG 交给 electron-builder 缩放（会丢掉 `build/icons*` 中按档手工降级的 PNG，改用 512 等比缩放）；`build/icon.png` 路径不可删（窗口图标、files、README 引用）；CI 在打包前执行 `npm run check:icon`（守卫全档匣壁 + 井结构一致性与容器像素哈希）。

---

## ③ 判定 / 验收

- [ ] `titleBarStyle` 仍为 `hidden` + overlay；窗口无系统标题栏且自绘控件可点击。
- [ ] Windows 5 菜单逐项可用；`npm run dist` 产出 NSIS 安装包，`npm run verify:dist` 通过。
- [ ] `npm run dist:mac` 产出 dmg；arm64 / x64 真机启动与安装记录齐备。
- [ ] 设置 `FRAMEPICK_UPDATE_URL`（或兼容旧名）时更新检查指向该地址；不设置时自动更新 disabled 且无报错。
- [ ] 断网状态下安装与启动不受更新检查阻塞。
- [ ] `npm run check:icon` 全绿；EXE / NSIS 安装器 / 卸载器 / 快捷方式内嵌 7 帧 PNG（16–256），macOS 真机 Dock / 访达 / 关于本机图标与 `Contents/Resources/icon.icns` 复核通过。
