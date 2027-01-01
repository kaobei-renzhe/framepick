# 拾帧 vX.Y.Z 发版说明（模板）

> 复制为 `docs/release/release-notes-<version>.md` 后替换所有占位符；两段标题与正文都必须保留，中文在前、English 在后。本地自检：`node scripts/release-body.mjs --check docs/release/release-notes-<version>.md`。

## 中文

### 下载

| 平台 | 文件 | 说明 |
| --- | --- | --- |
| Windows 10 / 11 | `framepick-<版本>-win-x64.exe` | 未签名：SmartScreen 提示「已保护你的电脑」→ 点「更多信息 → 仍要运行」 |
| macOS（Apple 芯片） | `framepick-<版本>-arm64.dmg` | ad-hoc 签名、未公证：首次打开需在「系统设置 → 隐私与安全性 → 仍要打开」放行一次；macOS 不提供自动更新 |

**未签名提示**：Windows 安装包与自动更新下载的安装包都没有做代码签名，手动安装时 SmartScreen 会拦截一次（「更多信息 → 仍要运行」）。自动更新时 electron-updater 会按 `latest.yml` 里的 `sha512` 校验下载完整性与 feed 一致性，但这只说明「与更新源一致」，**不能替代代码签名身份**，SmartScreen 仍可能提示；新的发布者身份需要时间积累信誉。macOS 为 ad-hoc 签名、未公证，只能手动下载 dmg 并按上面的步骤放行一次。

### 这次改了什么

- 在这里写本版本的主要变化（中文，按模块分点）。

### 升级说明

- 从上一版本覆盖安装即可，图库、配置、器材库与已下载的模型都会保留；升级前建议先备份图库与索引。
- Windows 打包版启动 10 秒后会静默检查更新；标题栏右侧会依次出现「发现新版本 vX.Y.Z，正在下载…」→「正在下载新版本 N%」→「新版本 vX.Y.Z 已就绪 · 重启安装」，点它才会替换版本。
- 不想联网检查更新：以 `FRAMEPICK_UPDATE_URL=off` 启动即可（完全关闭、不发任何更新请求）。
- 发现新版本前请确认已发布说明里的注意事项；回滚由维护者发布热修 release 把 `latest.yml` 指回上一版。

### 已知限制

- macOS 不提供自动更新（ad-hoc 签名没有 Team ID，Squirrel.Mac 无法校验更新包），请从 Releases 手动下载 dmg。
- Windows 安装包与自动更新包均未签名，SmartScreen 需要手动放行一次。
- 在这里补充本版本特有的已知限制。

## English

### Downloads

| Platform | File | Note |
| --- | --- | --- |
| Windows 10 / 11 | `framepick-<version>-win-x64.exe` | Unsigned: SmartScreen shows "Windows protected your PC" → **More info** → **Run anyway** |
| macOS (Apple Silicon) | `framepick-<version>-arm64.dmg` | Ad-hoc signed, not notarized: allow once in System Settings → Privacy & Security → Open Anyway; auto-update is not available on macOS |

**Unsigned build notice**: neither the Windows installer nor the installer downloaded by auto-update is code-signed, so manual installs hit Windows SmartScreen once ("More info" → "Run anyway"). electron-updater verifies downloads against the `sha512` in `latest.yml` for integrity and feed consistency, but that only proves consistency with the feed — it is **not a substitute for code-signing identity**, and SmartScreen may still warn; a new publisher identity takes time to build reputation. macOS builds are ad-hoc signed and not notarized; download the dmg manually and allow it once as described above.

### What's changed

- Describe the main changes in this release (English, grouped by area).

### Upgrade notes

- Install over the previous version; libraries, settings, gear profiles and downloaded models are kept. Back up your library and index beforehand.
- Packaged Windows builds check for updates silently 10 seconds after launch; the title bar pill shows "发现新版本 vX.Y.Z，正在下载…" → "正在下载新版本 N%" → "新版本 vX.Y.Z 已就绪 · 重启安装". Only clicking it installs the new version.
- To turn update checks off completely (no update requests at all), launch with `FRAMEPICK_UPDATE_URL=off`.
- Rollback is handled by a maintainer hotfix release whose `latest.yml` points back to the previous version.

### Known limitations

- Auto-update is not available on macOS under ad-hoc signing (no Team ID for Squirrel.Mac); download the dmg from Releases manually.
- Both the Windows installer and the auto-update package are unsigned, so SmartScreen requires a manual confirmation once.
- Add release-specific known limitations here.
