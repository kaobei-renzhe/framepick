# 发版说明约定

发版说明同时作为 GitHub Release 正文与 `latest.yml` 所在 release 的说明，必须中英双语、未签名提示写清。

## 文件与命名

- 位置：`docs/release/release-notes-<version>.md`，`<version>` 与 `package.json` 的 `version` 一致（例如 `0.11.0`）。
- 模板：`docs/release/release-notes-template.md`（把占位符替换成实际内容后提交）。
- 历史 `release-notes-0.5.0.md` / `release-notes-0.6.0.md` / `release-notes-0.7.0.md` 为旧名时期留档，**不补写、不改格式**；新版本从下一个版本开始按本约定提交。
- 发版前必须把说明文件提交进仓库；当前 `0.10.1` 没有对应文件，直接运行 `node scripts/release-body.mjs` 会提示缺少发版说明，属预期，发版版本必须先提交说明。

## 格式要求

- 必须包含两个二级标题：`## 中文` 与 `## English`；**中文在前、English 在后**。
- 两段正文各自非空；可以各自使用 `###` 小节（下载表、这次改了什么、升级说明、已知限制）。
- 未签名提示必须写清：Windows 手动安装与自动更新下载的安装包均未签名（SmartScreen「更多信息 → 仍要运行」）；`latest.yml` 的 `sha512` 只校验收到的包与 feed 一致，**不能替代代码签名身份**；macOS ad-hoc 签名需手动放行，且不提供自动更新。

## 校验与流水线

本地校验（只校验、不写文件）：

```bash
node scripts/release-body.mjs --check docs/release/release-notes-template.md
node scripts/release-body.mjs --check docs/release/release-notes-<version>.md
```

- `node scripts/release-body.mjs [--version <v>]`：`--version` 缺省读 `package.json` 的 `version`；校验失败打印中文原因并非零退出；成功后写入 `release/release-notes.md`（生成物在 `.gitignore` 的 `release/` 内，不入库）。
- CI（`.github/workflows/build.yml` 与 `build-mac.yml`）在 `Publish draft release` 之前执行 `Compose release notes`（`node scripts/release-body.mjs`），草稿正文通过 `body_path: release/release-notes.md` 挂载；不再使用 `generate_release_notes`。
- 发版流程：提交说明 → 推 `v*` tag → CI 打包并起草 draft release → 人工复核产物与双语正文 → 在 GitHub 点 **Publish** 后客户端才可见。
- 回滚：发布一个热修 release，把 `latest.yml` 的 `version` / `files` 指回上一版本（`allowDowngrade=true`，客户端下一次检查会装回旧版）。
