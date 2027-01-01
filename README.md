# Framepick — local-first photo library for photographers

**English | [中文](README.zh.md)**

> Formerly Cunzhao (存照). Renamed to Framepick (拾帧) in v0.10.0 — your photos, libraries and settings stay where they are.

<p align="center">
  <img src="build/icon.png" width="96" alt="Framepick app icon" />
</p>

<p align="center">
  <b>A local-first photo library for photographers</b><br />
  Shoot → cull → get client picks → deliver finals. Your originals never move, never upload.
</p>

<p align="center">
  <a href="https://github.com/kaobei-renzhe/framepick/releases"><b>⬇ Download latest release</b></a>
  &nbsp;·&nbsp;
  <a href="#first-run-about-3-minutes">Quick start</a>
  &nbsp;·&nbsp;
  <a href="#everyday-use">Features</a>
</p>

<p align="center">
  Windows 10 / 11 · macOS 12+ · Free &amp; open source (MIT) · Fully offline by default
</p>

<p align="center">
  <b>framepick</b> — offline photo culling, client proofing and a local photo library for photographers.<br />
  Semantic photo search (CLIP) · star-based culling with RAW + JPEG pairing · client proofing · Lightroom / Bridge sidecar workflow.<br />
  No cloud, no account, no uploads — your originals stay on your disk.
</p>

<p align="center">
  <sub>The app UI is currently Chinese-first; the English UI is on the roadmap. English semantic search works out of the box.</sub>
</p>

---

## Why Framepick

After a shoot, the built-in file manager is not enough and you do not want to upload RAW originals to a cloud drive. Framepick fills exactly that gap:

- **Your photos stay put**: Framepick only builds an index and thumbnails in the folder you choose. Originals are never moved, renamed or deleted.
- **From a folder of RAW files to delivered finals**: star-based culling → generate a client proofing page → import the client's reply → see only what they picked → export delivery-ready files.
- **Learn from other photographers' work**: tag portrait dimensions (shot size, lighting, mood…), draw a box on a photo in the lightbox, and let AI ask you two rounds of questions before giving its answer.
- **Find photos in natural language**: no need to remember filenames — search for "sunset at the beach" or "low-saturation cold-toned street photo".

## Install

**[⬇ Download the latest release from GitHub Releases](https://github.com/kaobei-renzhe/framepick/releases)**

### Windows

1. Download the latest `.exe` from [Releases](https://github.com/kaobei-renzhe/framepick/releases) and double-click it.
2. The installer is not code-signed, so Windows SmartScreen will say "Windows protected your PC" → click **More info** → **Run anyway**.
3. After installation, open **Framepick (拾帧)** from the Start menu.

### macOS

- **Apple Silicon (arm64)**: download the `.dmg` from [Releases](https://github.com/kaobei-renzhe/framepick/releases). This is a prebuilt package produced by CI on an Apple Silicon runner.
- **Intel (x64)**: there is no prebuilt package yet — native modules cannot be cross-packaged, so build it on your Intel Mac:

```bash
npm ci
npm run dist:mac
```

The output lands in `release/`. The architecture of the Mac you build on determines the dmg architecture (one dmg per build). A locally built package is not blocked by macOS; only builds downloaded from the internet need the steps below.

### First launch blocked by macOS (about 1 minute)

A downloaded build is blocked on first launch because the app is not signed with an Apple Developer certificate (US$99/year) and is not notarized. It is not a virus and the download is not broken — you only need to allow it once.

**macOS 15 (Sequoia) and later:**

1. Double-click **Framepick (拾帧)** once, then click **Done** in the dialog. ⚠️ Do not click "Move to Trash" — that deletes the app.
2. Open **System Settings** (Apple menu → System Settings…).
3. Go to **Privacy & Security** and scroll down to the **Security** section.
4. Find the line `"拾帧" was blocked to protect your Mac`, then click **Open Anyway** next to it.
5. Authenticate with **Touch ID** or your login password.
6. Confirm once more with **Open**. Done — it will open normally from now on.

> The **Open Anyway** button only appears *after* you have double-clicked the app once in step 1. If you do not see it, go back to step 1.

**macOS 14 (Sonoma) and earlier:**

Right-click (or Control-click) **Framepick (拾帧)** → **Open** → click **Open** in the dialog.

**If macOS says the app "is damaged" instead of "cannot be verified"**

That means you downloaded v0.8.1 or earlier, which shipped without a signature — a packaging bug on our side, not a problem with your Mac. Upgrade to v0.8.2 or later. As an emergency workaround, open Terminal and run:

```bash
xattr -cr /Applications/拾帧.app
```

Then double-click the app again. This command only removes the "downloaded from the internet" quarantine flag; it does not modify the app.

**Prefer to let an AI assistant install it for you?**

Send the installer path to your AI assistant with this prompt:

> Install Framepick (拾帧) for me: run this exe, finish the installer with the default options, then launch it once to verify it starts.

Uninstall: on Windows, use Settings → Apps; on macOS, drag **拾帧** to the Trash. **Uninstalling never deletes your photos or libraries.**

## First run (about 3 minutes)

1. **Create a library**: pick an empty folder or an existing photo folder.
   - A library is just a normal folder with `library.db`, `thumbnails/` and other index files added. Your originals are untouched.
   - If you do not want index files in the photo folder, move them to another drive in **Settings → Storage location**.
2. **Import photos**: drag a folder into the window, or click **Import images** in the toolbar. Supports JPEG / PNG / WebP / GIF / BMP / TIFF / AVIF / HEIC and 20+ RAW formats (using the camera's embedded preview).
   - It is fine to close the app mid-import: the next launch asks whether to resume, and already-imported files are not processed twice.
   - Files added or removed outside the app inside the library folder are synced automatically.
3. **Start browsing**: click to select (the info panel appears on the right), double-click or press Space to open the large view.

## Everyday use

### Find photos

- Type keywords in the top search box and combine them with rating, flag, color, orientation, folder and tag filters.
- **Smart folders** in the left sidebar save the current filter as a one-click view.
- Once the semantic index is built, describe the photo in natural language, or click **Find similar** on any photo.

### Culling

- Press `0`–`5` to rate, `P` to pick, `X` to reject, `U` to clear flags.
- Burst shots are stacked automatically — click the badge to expand. RAW + JPEG pairs are grouped so only one image is shown by default.
- **Find duplicates** uses visual fingerprints to detect copies of the same image and clean them up in one click.

### Client proofing

1. Select the photos to send (Ctrl-click, Shift-click, Ctrl+A to select all currently loaded).
2. Click **Generate proofing page** in the toolbar: enter title and client name, choose watermark position and opacity, then pick a save location.
   The result is a **self-contained HTML** file with compressed images and baked-in watermarks that opens offline. Up to 999 photos per page.
3. Send the HTML file to your client. They open it, mark **Pick / Retouch / Reject**, then copy the generated summary and send it back.
4. In Framepick, click **Import client selection**, paste the reply → preview → apply.
5. A **Client picks** entry appears in the sidebar — click it to see only what the client wants (including retouch requests), then export the finals.

### Deliver finals

Select photos → **Export finals** in the toolbar:

- **Convert to JPEG**: choose long-edge size (original / 2560 / 2048 / 1600 / 1200), quality, and optional text watermark.
- **Copy originals**: copy files as-is, preserving RAW, EXIF and color profiles.
- Name files with the original name, or sequentially as `prefix-001`. Existing files are never overwritten — `-2`, `-3` suffixes are added automatically.
- The last used options are remembered, so the second export needs no re-entry.

### Study & review (lightbox)

1. Press `N` in the large view to open the right-hand panel, then switch to **Study**.
2. Press `F`, then drag a box over the part of the frame you want to ask about.
3. Write your observation or question and choose **AI asks back** or **Tell me directly**.
   - The AI asks you up to two rounds of questions, then always explains on the third round.
   - Works as a plain notebook even without an LLM configured.
4. For someone else's great shot, tick **Reference photo** in the Info panel and Study mode switches automatically.
5. Click a box on the image to jump back to its note.

### Devices, pairings & backup

- **Devices & pairings** in the left sidebar: add bodies, lenses and accessories under **My devices**, and get must-have / optional checklists for 13 shooting scenarios under **Outfit pairings**; it also shows how many keepers each piece of gear actually produced.
- **Maintenance → Back up library**: export a zip; on a new machine use **Restore from backup** into a folder and continue. You can also schedule daily auto-backups and keep the most recent copies.
- **Export asset list** in the same place exports the current filtered view as CSV for hand-off or spreadsheets.

### Interface & more

- **Multiple libraries**: the ⇄ button next to the library name at the top of the sidebar creates or switches libraries. Libraries are fully independent.
- **Appearance**: 4 themes (default / dark / light / high contrast), follows the system by default; left and right panel widths are draggable and remembered.
- **Thumbnails**: the slider on the right side of the toolbar adjusts thumbnail size; **Auto** picks a resolution tier from card size and display pixel density, and you can lock it to low / medium / high.
- **Drag out**: hold Alt and drag a card to Explorer, WeChat or an email draft to use it as a file directly.
- **Auto categorization**: after building the semantic index, Framepick can tag photos as ordinary labels such as "Portrait / Landscape / Street"; threshold adjustable, one-click clear.
- **Lightroom / Bridge workflow**: enable **XMP sidecars** in Settings to write ratings, flags, tags and short notes to `.xmp` files next to your originals, readable by other software. Only manual judgments are written — AI scores are never written. Off by default.

## Keyboard shortcuts

On macOS, use `Cmd` instead of `Ctrl`. You can also press `Backspace` to delete.

| Key | Action |
| --- | --- |
| Arrow keys | Move selection by on-screen position |
| `J` / `K` | Previous / next photo |
| `Space` | Open large view |
| `0`–`5` | Set star rating |
| `P` / `X` / `U` | Pick / reject / clear flag |
| `Ctrl + A` | Select all loaded photos |
| `Ctrl + C` | Copy image to clipboard |
| `Ctrl + Z` | Undo last action (up to 20 steps) |
| `Delete` | Remove from library (originals untouched) |
| `Esc` | Close large view / details / clear selection |

In the large view:

| Key | Action |
| --- | --- |
| `←` `→` | Previous / next photo |
| Scroll wheel, `+` / `-` | Zoom |
| Double-click, `0` | 100% view / fit to window |
| `R`, `Shift + R` | Rotate clockwise / counter-clockwise (view only, files untouched) |
| `N` | Toggle right-hand panel |
| `F` | Toggle draw-box mode |
| `Esc` | Clear box first, then close panel, then close large view |

## Where your data lives

| Content | Location |
| --- | --- |
| Originals | Always where you keep them — never renamed, moved or deleted |
| Index & thumbnails | In the library folder by default (`library.db`, `thumbnails/`, `previews/`, `vectors/`); can be moved to another drive |
| Config & logs | Windows: `%APPDATA%\framepick`; macOS: `~/Library/Application Support/framepick`. Logs stay local |
| Backups | A portable zip file |

Deleting a photo only removes it from the library (marked as deleted) — **the file on disk is never deleted**; accidental removals can be undone with `Ctrl / Cmd + Z`.

## Optional features (off by default)

### Semantic search (local model, one-time download)

The first time you click **Semantic index** in the sidebar, Framepick downloads a model:

- **Chinese-CLIP** (~190 MB, best for Chinese, default)
- **SigLIP 2** (~393 MB, multilingual, for comparison)

After download, search and auto-categorization run fully offline. For libraries with tens of thousands of photos, enable **Build index when idle** in Settings → Semantic index and let it run in the background.

### AI assist (bring your own LLM)

Three capabilities: photo quality scoring, per-photo editing advice, and one-sentence smart filtering.

- Enable via Settings → LLM → master switch → choose provider (OpenAI-compatible or Anthropic) → enter base URL and model name → paste API key → **Test connection**.
- API keys are stored with OS encryption and shown masked as `sk-…abcd`.
- When the master switch is off, **no AI buttons appear anywhere**. Each of the three capabilities also has its own switch.
- **No background calls**: images are sent to your configured provider only when you click a button. Up to 12 photos per scoring run and 30 photos for smart filtering.
- **Heads-up before big runs**: token usage is estimated before batch calls; large runs show a warning dialog and wait for confirmation.
- Scores are stored in the library and can be sorted and filtered.
- **Defaults to ★★★ and above**: photos below the threshold or unrated hide AI entry points, avoiding sending a whole library to a model at once; choose "All photos" to remove the limit.
- **Folder scoping**: in the same place you can limit AI to selected folders only.
- **Per-photo behavior**: photos outside the scope hide AI scoring, advice and study entry points in the info panel; raise the rating or relax the scope to bring them back. Existing scores and notes remain visible.
- **Local models do not count against quota**: Ollama / local OpenAI-compatible endpoints need no API key and photos stay on your machine; external services warn and pause based on usage. See [Model capability boundaries](docs/architecture/模型能力边界与可替换关系.md).

### AI assistant access (MCP, off by default)

Let **your own AI assistant** (WorkBuddy / Claude Code / Cursor / Trae and other MCP-capable clients) work directly with Framepick: search photos, read details, tag, set ratings, set flags, add to folders, write notes, create smart folders.

- **Enable**: Settings → AI assistant access → enable AI assistant access (read-only by default); turn on **Allow photo info edits** to let an AI assistant organize photo metadata (rating, flags, tags, folders, notes, smart folders).
- **Write confirmation**: turning **Allow photo info edits** on opens an in-app confirmation modal listing the six editable metadata types and the boundary; Cancel / Esc / backdrop does not save. Turning it off or enabling read-only access never prompts, and there is no "don't ask again" / "always allow" option.
- **Connect**: copy the MCP config snippet from Settings into your client's MCP configuration (the client must support running `mcp-bridge.cjs` with `ELECTRON_RUN_AS_NODE=1`; the snippet already sets it up).
- **Security boundary**: the gateway only listens on a random `127.0.0.1` port with a per-launch random token; write tools only touch the library index (tags / rating / flags / folders / notes / smart folders) and **never touch original files or write XMP**. Import, sync, delete, export, file I/O and LLM calls are never exposed. `agent-gateway.json` is written with mode `0600` and re-`chmod`-ed on POSIX (existing files are tightened on overwrite); Windows relies on the user-profile ACL; the file is removed when the gateway stops/restarts or the app exits.
- **Per-call confirmation for destructive writes**: `set_note` (overwrite note), `tag_photos` with `action=remove`, and `save_smart_folder` require an in-app confirmation each time; only **Allow this time** executes them. Denying or not confirming within 20 seconds returns `403 confirm_denied`, changes nothing, and records a failed audit entry.
- **Auditable**: every tool call is logged to a JSONL audit log; Settings shows the latest 20 calls, and **Export audit log…** exports the full `.jsonl` byte-for-byte (no token); diagnostics bundles do not include the audit log. External writes are not part of the Ctrl+Z undo stack.
- **13 tools**: 7 read-only — `search_photos` / `get_photo` / `list_tags` / `list_folders` / `list_smart_folders` / `stats_overview` / `find_duplicates`; 6 write — `tag_photos` / `set_rating` / `set_flag` / `add_to_folder` / `set_note` / `save_smart_folder`.
- Old MCP configs (key `cunzhao`, pre-0.10.0) must copy the snippet again (the key is `framepick` since 0.10.0).

## FAQ

**SmartScreen blocked the installer?**
Expected — the installer is not code-signed. Click "More info → Run anyway".

**New computer, or moving a library to an external drive?**
Copy the whole library folder to the new machine and click **Open existing library**. If photo paths changed, use Maintenance → Relocate, which finds photos by folder, filename, then visual fingerprint.

**Can I develop RAW files in Framepick?**
No. Framepick reads embedded RAW previews for viewing and culling — it does not replace Lightroom / Capture One.

**Does it upload my photos secretly?**
No. Every operation runs locally, except AI features that you explicitly enable and trigger manually.

**Can I delete the index files?**
Yes — re-import or rebuild next time; originals are unaffected. But ratings, tags and notes live in the index, so back up first.

**Can I open the same library in two windows?**
Not recommended — two processes will contend for SQLite locks. Use the multiple-libraries switcher to view another library.

**What does "上次运行异常退出" (last run exited unexpectedly) mean on reopen?**
It means the previous session did not shut down cleanly (a crash, a forced kill, or a power loss). Your library and photo data are still on disk — just keep using the app. **导出诊断包…** (Export diagnostic bundle) packages redacted runtime logs and environment info for the developer (no photos, library paths, API keys or database files, and nothing is uploaded automatically). After dismissing with **知道了**, you can still export a bundle or open the log folder later from Settings → About → Diagnostic logs.

## Upgrading from older versions

Settings, gear library, logs and keys from the old "Cunzhao" (存照) or earlier "Moonnest" (月巢) installs migrate automatically on first launch; library paths and UI preferences do not need to be reconfigured, and downloaded semantic models are reused. Uninstall the old version once the new one works — running both against the same library causes SQLite lock contention.

## For developers

Stack: Electron 45 + React 19 + TypeScript. Data in better-sqlite3, image processing with sharp, semantic retrieval with onnxruntime-node (int8 ONNX models of Chinese-CLIP / SigLIP 2).

Node ≥ 22 (`.nvmrc` pins 22, matching CI). Native modules must be installed on the target platform with `npm install` — do not reuse `node_modules` across platforms.

```bash
npm install
npm run dev        # development mode
npm run typecheck  # type check
npm test           # unit tests
npm run build      # build to out/
npm run dist       # build Windows installer into release/
npm run dist:mac   # build macOS dmg (must run on macOS)
npm run verify:dist # verify no other-platform binaries leaked into the package
npm run bench:clip # semantic search benchmark
```

Project layout:

```
src/main        Main process: database, import, thumbnails, backup, dedupe, semantic index, LLM integration
src/preload     window.api exposed via contextBridge
src/renderer    React UI
src/shared      Types and constants shared by both sides
build/          Icons and packaging resources
docs/           Technical notes and measurements
```

## Build & release

### Packaging

```bash
npm run dist      # Windows: release/framepick-<version>-win-x64.exe + latest.yml + .exe.blockmap
npm run dist:mac  # macOS: must run on macOS
```

The Windows package strips onnxruntime's DirectML runtime (`DirectML.dll` / `dxil.dll` / `dxcompiler.dll`). Inference runs on CPU only; semantic indexing, text semantic search and auto-categorization are verified after stripping:

| | Before | After |
| --- | --- | --- |
| Installer size | 144.7 MB | 131.2 MB |
| Unpacked size | 505 MB | 468.8 MB |

This corresponds to the three `files` exclusions in `package.json`; re-verify after upgrading onnxruntime.

### Auto-update

Packaged Windows builds check GitHub Releases by default using a generic feed at `https://github.com/kaobei-renzhe/framepick/releases/latest/download` (`latest.yml` and the installer live on the same published release). No environment variable is required:

- A silent check runs 10 seconds after launch; failures are only written to the log, never pop up a dialog, and never block offline use. Development builds (not packaged) never check for updates.
- `FRAMEPICK_UPDATE_URL` can override the feed (legacy names `PHOTOCOFFER_UPDATE_URL` / `LUNARIS_UPDATE_URL` still work; the new name wins). HTTPS is required; HTTP is allowed only for localhost / 127.0.0.1 for pre-release testing.
- `FRAMEPICK_UPDATE_URL=off` (or `none` / `0`) turns update checks off completely: no update network requests are made.
- The title bar shows a small pill on the right: "发现新版本 vX.Y.Z，正在下载…" → "正在下载新版本 N%" → a **新版本 vX.Y.Z 已就绪 · 重启安装** button; the About page still offers a manual **Check for updates** and status details.
- Draft releases are invisible to clients: `releases/latest/download/latest.yml` only points at a release after a maintainer clicks **Publish** on GitHub.

Release flow:

1. Bump the version and commit `docs/release/release-notes-<version>.md` — it **must** be bilingual (`## 中文` first, then `## English`, both sections non-empty). Check it with `node scripts/release-body.mjs --check docs/release/release-notes-<version>.md`; the template and rules live in `docs/release/`.
2. Push a `v*` tag. CI builds the Windows installer (`exe` + `latest.yml` + `.exe.blockmap`), runs `node scripts/release-body.mjs` to compose `release/release-notes.md`, and attaches them to a **draft** release.
3. Review the draft assets and bilingual body, then click **Publish** on GitHub. Clients see the new version on their next check.

Rollback: publish a hotfix release whose `latest.yml` points back to the previous version (version and files); `allowDowngrade` is enabled, so clients install the older build on the next check. `npm run dist` keeps the last two installers, so the previous one is always available.

The `publish.url` in `package.json` is only a placeholder for electron-builder to generate `latest.yml`; at runtime the app always overrides it via `setFeedURL` and never requests the placeholder domain.

**Unsigned build risk**: the Windows installer and the installer downloaded by auto-update are not code-signed. Manual installs hit Windows SmartScreen ("Windows protected your PC") → **More info** → **Run anyway**. electron-updater verifies the downloaded package against the `sha512` in `latest.yml`, which proves integrity and consistency with the feed, but it does **not** replace code-signing identity; SmartScreen may still warn, and a new publisher identity takes time to build reputation. macOS builds are ad-hoc signed and not notarized (allow once in System Settings → Privacy & Security → Open Anyway on first launch); **auto-update is not available on macOS** — download the dmg from Releases manually.

### Release checklist

- [ ] `npm run typecheck` / `npm test` / `npm run check:contrast` all pass
- [ ] `npm run dist` succeeds; exe, `latest.yml` and `.exe.blockmap` are in `release/`
- [ ] `npm run verify:dist` passes; no other-platform binaries in the package
- [ ] Overwrite-install once and confirm the version in About
- [ ] Click through semantic search, AI settings and library switching
- [ ] `docs/release/release-notes-<version>.md` is committed (Chinese + English) and `node scripts/release-body.mjs` passes
- [ ] Push the `v*` tag, review the draft release assets and bilingual body, then click **Publish**
- [ ] Launch once with `FRAMEPICK_UPDATE_URL=off` and confirm no update requests

## Known limitations

- Only Windows and macOS packaging are configured; Linux is not configured yet.
- macOS builds use an ad-hoc signature (`build.mac.identity: "-"`) so native modules load on Apple Silicon, but they are not signed with an Apple Developer certificate and not notarized: on first launch, allow the app once in System Settings → Privacy & Security → Open Anyway (macOS 15 removed the right-click → Open workaround). Fully prompt-free launching requires an Apple Developer account (US$99/year) with Developer ID signing + notarization — not required for normal use.
- Auto-update is currently available on Windows only: macOS builds are ad-hoc signed (no Team ID), so Squirrel.Mac cannot validate update packages; macOS users download the dmg from Releases manually. The Windows installer and auto-update packages are unsigned; the `sha512` in `latest.yml` verifies consistency with the feed but is not a substitute for code signing.
- macOS native modules (better-sqlite3 / sharp / onnxruntime) must be installed and packaged on macOS; Windows can only build Windows packages.
- RAW is preview-only; in-app develop adjustments are not supported.
- HEIC / HEIF relies on the system decoder: built into macOS; on Windows install the "HEIF Image Extensions" if images fail to load.
- Semantic search and auto-categorization require a vector index first; initial build time scales with library size.
- AI features depend on the provider: the model must accept images; smart filtering only covers the 30 currently loaded photos.
- AI scores do not invalidate automatically; re-score manually after replacing originals or changing models.

## License

[MIT](LICENSE)

## Credits

- [Chinese-CLIP](https://github.com/OFA-Sys/Chinese-CLIP) — Chinese image-text model
- [SigLIP 2](https://huggingface.co/google/siglip2-base-patch16-224) — multilingual zero-shot image-text model
- [Xenova/chinese-clip-vit-base-patch16](https://huggingface.co/Xenova/chinese-clip-vit-base-patch16) — ONNX conversion
- [onnx-community/siglip2-base-patch16-224-ONNX](https://huggingface.co/onnx-community/siglip2-base-patch16-224-ONNX) — ONNX conversion of SigLIP 2
- [Electron](https://www.electronjs.org/), [React](https://react.dev/), [better-sqlite3](https://github.com/WiseLibs/better-sqlite3), [sharp](https://sharp.pixelplumbing.com/)
