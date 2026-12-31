# Delta 规格 · platform-packaging（add-pdf-pickbook）

> 变更类型：ADDED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/platform-packaging/spec.md`。
> 状态：待施工（批次 4-C）。为「打包后（asar / 生产模式）隐藏窗口 + `printToPDF` 可用」增加必须的冒烟验证（spike 只验证了 dev）。

---

## ADDED Requirements

### Requirement: PDF 选片册的打包后冒烟（asar 隐藏窗口 + printToPDF）

正式 PDF 选片册 SHALL 在打包产物上验证「隐藏 `BrowserWindow` + `webContents.printToPDF`」可用：

- **dev 真机冒烟**：以临时脚本（`scripts/_pickbook-smoke.mjs`，`scripts/_*` 忽略不入库）用 CDP 连 dev Electron（`electron.exe .` + `IMAGENEST_USER_DATA=<temp>` + `--remote-debugging-port`，启动前清除 `ELECTRON_RUN_AS_NODE`）→ `window.api.createLibrary` → `window.api.importPaths`（3 张合成 fixture）→ `window.api.pickExport({ …, format: 'pdf', lang: 'zh', savePath })` → 断言 `format === 'pdf'`、`pages === 2`、文件存在且 `%PDF-` 开头、新增 1 条 `pick_sessions`（`photoCount === 3`）且 `pick_items.seq = 1..3`；
- **打包后冒烟**：`npm run dist` 产出 `release/win-unpacked/拾帧.exe` 后，同一脚本以 `--exe` 指向打包版重跑 → 断言同上（证明 asar / 生产模式下隐藏窗口 + `printToPDF` 可用）；`npm run verify:dist` 通过；
- 若打包版 CDP 调试端口不可用，可用等效方式（例如默认关闭的临时环境变量自检入口）并在交付说明写明方式与证据；
- 冒烟样例 PDF 落 `.cache/pickbook-smoke/`（不入库）；**macOS 未实机验证**须在交付说明注明；结果（命令 + 输出摘要）写入交付说明。

#### Scenario: 打包版能生成 PDF

- **WHEN** 在 Windows 上执行 `npm run dist` 后，用冒烟脚本以 `--exe "release/win-unpacked/拾帧.exe"` 运行
- **THEN** 退出码 0；临时目录出现 3 张样例的选片册 PDF（2 页、`%PDF-` 开头）；`pick_sessions` / `pick_items` 断言通过；`npm run verify:dist` 通过
