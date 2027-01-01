# 拾帧 · framepick

**[English](README.md) | 中文**

> 存照更名为拾帧，数据与设置不变。English README: [README.md](README.md)

<p align="center">
  <img src="build/icon.png" width="96" alt="framepick logo" />
</p>

<p align="center">
  <b>给摄影师的本地图片库</b><br />
  照片留在你的硬盘上，找图、挑片、交付都在一个窗口里完成。
</p>

<p align="center">
  <a href="https://github.com/kaobei-renzhe/framepick/releases"><b>⬇ 下载最新版</b></a>
  &nbsp;·&nbsp;
  <a href="#第一次打开约-3-分钟">快速上手</a>
  &nbsp;·&nbsp;
  <a href="#日常怎么用">功能一览</a>
</p>

<p align="center">
  Windows 10 / 11 · macOS 12+ · 免费开源（MIT）· 默认完全离线
</p>

<p align="center">
  <b>framepick</b> — a local-first photo library for photographers.<br />
  Chinese-first semantic search (CLIP) · star-based culling · client proofing — all offline.<br />
  Your originals never move, never upload.
</p>

<p align="center">
  <sub>The UI is Chinese-first; English semantic search works out of the box.</sub>
</p>

---

## 为什么用它

拍完一场照片，系统自带的文件管理器不够用，网盘又不想把原图传上去——拾帧补的就是这一段：

- **照片不搬家**：只在你指定的文件夹里建一份索引和缩略图，原图原地不动、不改名、不删除。
- **从一堆照片到客户拿到的成品**：打星挑片 → 生成客户选片页 → 客户回传 → 只看客户要的 → 导出成品。
- **学别人的片子**：人像维度（景别、光线、氛围…）标好，灯箱里圈出一块画面提问，AI 先反问你两轮再给答案。
- **用中文找图**：不用记文件名，「海边的日落」「低饱和冷色调的街拍」都能搜。

## 安装

**[⬇ 从 Releases 下载最新版](https://github.com/kaobei-renzhe/framepick/releases)**

**Windows**

1. 在 [Releases](https://github.com/kaobei-renzhe/framepick/releases) 页面下载最新的 `.exe`，双击运行。
2. 安装包没有买代码签名，Windows 会提示「已保护你的电脑」→ 点「更多信息」→「仍要运行」。
3. 装完从开始菜单打开「拾帧」。

**macOS**

- **Apple 芯片（arm64）**：在 [Releases](https://github.com/kaobei-renzhe/framepick/releases) 页面下载 `.dmg`。这是 CI 在 Apple 芯片 runner 上产出的预编译包。
- **Intel 芯片（x64）**：暂无预编译包 —— 原生模块没法交叉打包，需要在 Intel Mac 上自己构建：

```bash
npm ci
npm run dist:mac
```

产物在 `release/` 下。注意：在哪种架构的 Mac 上构建，就产出哪种架构的 dmg（不会一次产出两个）。自己构建出来的包不会被 macOS 拦，不用管下面这一节；只有从网上下载的包才需要。

**第一次打开被 macOS 拦住怎么办（约 1 分钟）**

从网上下载的包，第一次双击会被 macOS 拦一下，弹窗写「"拾帧"无法打开，因为 Apple 无法检查其是否包含恶意软件」。这不是病毒，也不是文件坏了 —— 是因为这个包没有买 Apple 的开发者证书（每年 99 美元）。放行一次就好，以后双击正常打开。

**macOS 15（Sequoia）及更新版本：**

1. 先双击一次「拾帧」，看到弹窗后点 **「完成」**。⚠️ 别点「移到废纸篓」，那是把 App 删了。
2. 打开 **「系统设置」**（屏幕左上角 菜单 →「系统设置…」）。
3. 点 **「隐私与安全性」**，把页面往下滚到 **「安全性」** 区域。
4. 看到一行「"拾帧"已被阻止，以保护你的 Mac」，点它右边的 **「仍要打开」**。
5. 系统要求验证身份：按 **触控 ID** 或输入**开机密码**。
6. 再弹一次确认框，点 **「打开」**。完成，以后不会再问。

> 第 4 步那个「仍要打开」按钮**只有在你第 1 步双击过之后才会出现**。没看到就回第 1 步。

**macOS 14（Sonoma）及更早版本：**

右键（或按住 Control 键）点「拾帧」→ 选 **「打开」** → 在弹窗里再点一次 **「打开」**。

**如果提示的是「"拾帧"已损坏，无法打开」而不是「无法验证开发者」**

那说明你下的是 0.8.1 或更早的版本，打包时漏了签名，是发布方的 bug，不是你的电脑问题。升级到 0.8.2 或更高版本即可。急用的话，打开「终端」（在「启动台」里搜 Terminal），粘贴这一行后回车：

```bash
xattr -cr /Applications/拾帧.app
```

然后再双击打开。这条命令只是把"从网上下载"这个标记去掉，不修改 App 本身。

**懒得自己动手？让 AI 代劳**

把下载好的安装包路径发给你常用的 AI 助手，附一句：

> 帮我装好拾帧：运行这个 exe，按默认设置装完，然后打开一次确认能启动。

卸载：Windows 在 设置 → 应用 里卸载；macOS 把「拾帧」拖进废纸篓。**卸载不会删你的照片和图库。**

## 第一次打开（约 3 分钟）

1. **新建图库**：选一个空文件夹，或选你已有的照片目录。
   - 图库就是一个普通文件夹，里面会多出 `library.db` 和 `thumbnails/` 等索引文件，原图不受影响。
   - 不想让索引文件待在照片目录，可以到「设置 → 存储位置」把它们整体搬到别的盘。
2. **导入照片**：把文件夹直接拖进窗口，或点工具栏「导入图片」。支持 JPEG / PNG / WebP / GIF / BMP / TIFF / AVIF / HEIC 等格式，以及 20 多种 RAW（读相机内嵌的预览图）。
   - 导入中途关掉应用也没关系，下次启动会问你要不要接着导，已入库的不会重复处理。
   - 图库目录里外部新增或删除的文件，会自动同步进来。
3. **开始看**：单击选中（右侧出现信息面板），双击或按空格打开大图。

## 日常怎么用

### 找图

- 顶部搜索框输入关键词，可以再叠加评分、旗标、颜色、横竖构图、文件夹、标签等条件。
- 左侧「智能文件夹」能把当前筛选条件存下来，下次一点就回到同样的结果。
- 语义索引建好后，直接用中文描述找图，或者在某张图上点「找相似」。

### 挑片

- 数字键 `0`–`5` 打星，`P` 留用 / `X` 淘汰 / `U` 清除旗标。
- 连拍自动堆叠，点角标展开；RAW + JPEG 自动配对，默认只显示一张。
- 「查找重复」用画面指纹找出同一张图的不同副本，一键清理。

### 给客户选片

1. 选中要发出去的照片（Ctrl 点选、Shift 连选、Ctrl+A 全选当前已加载的）。
2. 工具栏点「生成选片页」：填标题和客户名，选水印位置与透明度，再选保存位置。
   输出是一张**自包含的 HTML**，图片已经压好、水印烘进像素，断网也能打开。单次最多 999 张。
3. 把 HTML 发给客户。客户双击打开，点「要 / 要修 / 不要」，最后复制一段文字发回给你。
4. 回到应用点「导入选片结果」，把那段文字粘进去 → 预览 → 应用。
5. 左侧会出现「客户已选」，点一下就只看客户要的（含要修的），接着导出成品。

### 交付成品

选中照片 → 工具栏「导出成品」：

- **转成 JPEG**：可选长边（原尺寸 / 2560 / 2048 / 1600 / 1200）、画质，可加水印文字。
- **原件复制**：原样拷贝，RAW、EXIF、色彩配置全部保留。
- 命名可用原名，也可以「前缀-001」连续编号；同名文件不会覆盖，会自动加 `-2`、`-3`。
- 上次用的选项会记住，第二次导出不用重填。

### 学片与复盘（灯箱）

1. 大图里按 `N` 打开右侧档案，切到「研读」。
2. 按 `F`，在画面上拖出一个框，框住你想问的那一块。
3. 写下你的观察或问题，选「AI 反问」或「直接告诉我」。
   - AI 会先反问你，最多两轮，第三轮一定给解释。
   - 没配大模型也能用，纯当笔记本记。
4. 别人的好片子可以在「信息」里勾「这是参考片」，研读模式会自动切过去。
5. 点图上的框，会跳回对应的那条笔记。

### 设备、搭配与备份

- 左侧「设备与搭配」：在「我的设备」录入机身、镜头、配件，在「场景搭配」里按 13 种拍摄场景给出必带 / 可选清单，也能统计每件器材的实际出片量。
- 左侧「维护 → 备份图库」：导出一个 zip；换机器时「从备份恢复」解到新文件夹就能继续用。可以设置按天自动备份并保留最近几份。
- 同一处「导出素材清单」可以把当前筛选结果导成 CSV，交给别人对账或做表格。

### 界面与其它

- **多图库**：左侧栏顶部「拾帧」旁边的 ⇄ 按钮可以新建 / 切换图库，每个图库各自独立，互不干扰。
- **界面**：4 套外观（默认 / 深色 / 浅色 / 高对比），默认跟随系统深浅色；左右两栏宽度能拖，尺寸会记住。
- **缩略图**：工具栏右侧的「缩略图」滑杆可调大小；清晰度默认「自动」，按卡片尺寸和屏幕像素密度挑档，也能手动锁定低 / 中 / 高。
- **拖出去**：按住 Alt 把卡片拖到资源管理器或微信、邮件里，可以直接当文件用。
- **自动分类**：建好语义索引后，可以让它给照片打上「人像 / 风景 / 街拍」这类普通标签，阈值可调，也能一键清除。
- **和 Lightroom / Bridge 配合**：设置里可以打开「XMP 侧车」，把星级、旗标、标签和短备注写到原图旁边的 `.xmp` 里，别的软件能直接读到；只写你手动做过的判断，不写 AI 评分，默认关闭。

## 常用快捷键

macOS 上把 `Ctrl` 换成 `Cmd`；删除也可以直接按 `Backspace`。

| 按键 | 作用 |
| --- | --- |
| 方向键 | 按画面位置移动选择 |
| `J` / `K` | 上一张 / 下一张 |
| 空格 | 打开大图 |
| `0`–`5` | 打星 |
| `P` / `X` / `U` | 留用 / 淘汰 / 清除旗标 |
| `Ctrl + A` | 全选当前已加载的照片 |
| `Ctrl + C` | 复制图片到剪贴板 |
| `Ctrl + Z` | 撤销上一步（最多 20 步） |
| `Delete` | 从图库移出（原图不动） |
| `Esc` | 关闭大图 / 详情 / 取消选择 |

大图里：

| 按键 | 作用 |
| --- | --- |
| `←` `→` | 上一张 / 下一张 |
| 滚轮、`+` / `-` | 缩放 |
| 双击、`0` | 100% 查看 / 适应窗口 |
| `R`、`Shift + R` | 顺时针 / 逆时针旋转（只影响查看，不改文件） |
| `N` | 开关右侧档案 |
| `F` | 开关框选 |
| `Esc` | 先取消框选，再关档案，最后关大图 |

## 数据放在哪

| 内容 | 位置 |
| --- | --- |
| 原图 | 始终在你原来的位置，不改名、不移动、不删除 |
| 索引与缩略图 | 默认在图库目录（`library.db`、`thumbnails/`、`previews/`、`vectors/`），可整体搬到别的盘 |
| 配置与日志 | Windows 在 `%APPDATA%\framepick`，macOS 在 `~/Library/Application Support/framepick`，日志只在本地 |
| 备份 | 一个可以拷走的 zip |

删除照片只是把它从图库里移出（标记为已删除），**硬盘上的原图不会被删**；误删可以 `Ctrl / Cmd + Z` 撤销。

## 可选功能（默认关闭）

### 语义搜图（本地模型，只需下载一次）

第一次点左侧「语义索引」会下载模型：

- **Chinese-CLIP**（约 190 MB，中文效果更好，默认）
- **SigLIP 2**（约 393 MB，多语言，可作对比）

下载完就能完全离线用中文搜图与自动分类。几万张的图库建议在「设置 → 语义索引」里打开「闲时自动建立」，让它慢慢跑。

### AI 辅助（用你自己的大模型）

三件事：照片质量评分、单张后期建议、一句话智能筛选。

- 开启方式：设置 → 大模型 → 打开总开关 → 选服务商（OpenAI 兼容接口或 Anthropic）→ 填接口地址和模型名 → 粘 API Key → 点「测试连接」。
- Key 用系统加密保存，界面上只显示 `sk-…abcd` 这样的掩码。
- 总开关不开时，界面上**不会出现任何 AI 按钮**；三个能力还各有独立开关。
- **没有后台自动调用**：只有你点按钮时，才会把压缩后的图片发给你自己配置的服务商。一次评分最多 12 张、智能筛选最多 30 张。
- **量大先打招呼**：批量调用前会粗估这次要花多少 token，量级较大时先弹窗警示，确认后才发请求。
- 评分结果会存进图库，可以按 AI 评分排序、筛选。
- **默认只处理 ★★★ 及以上**：低于门槛、以及没标星的照片，AI 入口会直接藏起来，避免一次把整库都送给模型；想不限星级就选「全部照片」。
- **还能限定文件夹**：同一处可以勾选若干个文件夹，只有这些文件夹里的照片才能用到 AI；不选就是全库。
- **单张也一样**：不在范围内的照片，详情面板里不会出现 AI 评分、AI 后期建议和读片入口；把星级提上来，或去设置里放宽范围，按钮就会出现。已有的评分和笔记不受影响，随时能看。
- **本机模型不计额度**：Ollama / 本机 OpenAI 兼容端点不需要 API Key，照片不出本机；外部服务按张数提醒与暂停。详见 [模型能力边界与可替换关系](docs/architecture/模型能力边界与可替换关系.md)。

### AI 助手接入（MCP，默认关闭）

让**你自己的 AI 助手**（WorkBuddy / Claude Code / Cursor / Trae 等支持 MCP 的客户端）直接操作拾帧：搜图、看详情、打标签、设星级、改旗标、加文件夹、写备注、建智能文件夹。

- **开启**：设置 → AI 助手接入 → 启用 AI 助手接入（默认只读）；想让 AI 助手能整理照片信息，再打开「允许整理照片信息」。
- **写权限二次确认**：把「允许整理照片信息」从关打开时，会先弹应用内确认弹窗，列出 6 类写能力与边界；取消 / Esc / 遮罩不保存，关闭写权限或只开总开关不弹确认；不提供「不再提示 / 总是允许」。
- **接入**：复制设置页里的 MCP 配置片段，贴进客户端的 MCP 配置即可（客户端需支持以 `ELECTRON_RUN_AS_NODE=1` 运行 `mcp-bridge.cjs`，片段里已写好）。
- **安全边界**：网关只监听 `127.0.0.1` 的随机端口 + 每次启动的随机 token；写操作只改图库索引（标签 / 星级 / 旗标 / 文件夹 / 备注 / 智能文件夹），**永远不碰磁盘原图、不写 XMP**；导入、同步、删除、导出、文件读写、LLM 调用一律不开放。`agent-gateway.json` 在 POSIX 上以 `0600` 写入并 `chmod` 复核（覆盖旧文件也收紧），Windows 由用户目录 ACL 保护，网关停止 / 重启 / 退出时删除。
- **破坏性写操作逐次确认**：`set_note`（覆盖备注）、`tag_photos` 的 `action=remove`（移除标签）、`save_smart_folder`（保存或覆盖智能文件夹）每次调用都会在应用内弹「AI 助手请求确认」，点「允许这一次」才执行；拒绝或 20 秒未确认返回 `403 confirm_denied`，不落库、审计记失败。
- **可追溯**：每次工具调用都记审计日志（JSONL），设置页「最近调用」可看最近 20 条；「导出审计日志…」可把完整 `.jsonl` 原样导出（逐字节一致，不含 token）；诊断包不收审计。外部写入不进 Ctrl+Z 撤销栈。
- **13 个工具**：只读 7 个 —— `search_photos` / `get_photo` / `list_tags` / `list_folders` / `list_smart_folders` / `stats_overview` / `find_duplicates`；写 6 个 —— `tag_photos` / `set_rating` / `set_flag` / `add_to_folder` / `set_note` / `save_smart_folder`。
- 旧版 MCP 配置（键名 `cunzhao`）需重新复制一次片段（0.10.0 起键名为 `framepick`）。

## 常见问题

**装的时候被 SmartScreen 拦住了？**
正常，安装包没有代码签名。点「更多信息 → 仍要运行」即可。

**换电脑，或者把图库挪到移动硬盘？**
把整个图库目录拷过去，在新机器上点「打开已有图库」。如果照片路径变了，用「维护 → 重新定位」，会按目录、文件名、画面指纹逐层帮你找回来。

**RAW 能调色吗？**
不能。拾帧只读 RAW 内嵌的预览图，负责看和挑，不代替 Lightroom / Capture One。

**会偷偷上传照片吗？**
不会。除了你主动开启并手动点击的 AI 功能，所有处理都在本机完成。

**索引文件能删吗？**
能，删了下次重新导入或重建即可，原图不受影响。但标签、评分、笔记都存在索引里，删之前先备份。

**同一个图库能在两个窗口打开吗？**
不建议，两个进程会争 SQLite 的锁。想同时看两个图库，用「多图库」功能切换。

**重新打开时提示「上次运行异常退出」？**
说明上次没有正常退出（崩溃、被强制结束或断电）。图库和照片数据仍在磁盘上，照常继续使用即可。弹窗里的「导出诊断包…」会把脱敏的运行日志与运行环境信息打包给你发给开发者（不含照片、图库路径、API Key 与数据库文件，也不会自动上传）；点「知道了」关闭后，之后仍可在「设置 → 关于 → 诊断日志」再次导出诊断包或打开日志目录。

## 从旧版本升级

旧版「存照」或更早的「月巢」的配置、器材库、日志与密钥会在首次启动时自动迁移，图库路径和界面偏好不用重配，已下载的语义模型也会复用。确认新版正常后建议卸载旧版——两个版本同时开同一个图库会争锁。

## 给开发者

技术栈：Electron 45 + React 19 + TypeScript，数据用 better-sqlite3，图像处理用 sharp，语义检索用 onnxruntime-node（Chinese-CLIP / SigLIP 2 的 int8 ONNX 模型）。
Node 版本要求 ≥ 22（`.nvmrc` 固定 22，与 CI 一致）；原生模块必须在目标平台上 `npm install`，不要跨平台复用 `node_modules`。

```bash
npm install
npm run dev        # 开发模式
npm run typecheck  # 类型检查
npm test           # 单元测试
npm run build      # 构建到 out/
npm run dist       # 打包 Windows 安装包到 release/
npm run dist:mac   # 打包 macOS dmg（需在 macOS 上执行）
npm run verify:dist # 检查打包产物里没有混入其他平台的二进制
npm run bench:clip # 语义检索性能基准
```

目录结构：

```
src/main        主进程：数据库、导入、缩略图、备份、查重、语义索引、大模型接入
src/preload     contextBridge 暴露的 window.api
src/renderer    React 界面
src/shared      两端共用的类型与常量
build/          图标与打包资源
docs/           技术方案与实测文档
```

## 发布与更新

### 打包

```bash
npm run dist      # Windows：release/framepick-<版本>-win-x64.exe + latest.yml + .exe.blockmap
npm run dist:mac  # macOS：需要在 macOS 上执行
```

Windows 包已去掉 onnxruntime 的 DirectML 运行库（`DirectML.dll` / `dxil.dll` / `dxcompiler.dll`）。
应用只用 CPU 推理，裁剪后语义索引、文本语义搜索与识图自动分类都实测通过：

| | 裁剪前 | 裁剪后 |
| --- | --- | --- |
| 安装包 | 144.7 MB | 131.2 MB |
| 解包体积 | 505 MB | 468.8 MB |

对应 `package.json` 里 `files` 的三条排除；换 onnxruntime 版本后需要重新验证一次。

### 自动更新

Windows 打包版默认从 GitHub Releases 读取更新：generic feed 地址为 `https://github.com/kaobei-renzhe/framepick/releases/latest/download`（`latest.yml` 与安装包在同一条已发布 release 上），不需要配置环境变量：

- 启动 10 秒后静默检查；失败只写日志、不弹窗，也不阻塞离线使用。开发模式（未打包）永远不检查更新。
- `FRAMEPICK_UPDATE_URL` 可覆盖更新源（旧名 `PHOTOCOFFER_UPDATE_URL` / `LUNARIS_UPDATE_URL` 仍兼容，新变量优先）；地址必须是 https，只对本机（localhost / 127.0.0.1）放行 http，方便发布前自测。
- `FRAMEPICK_UPDATE_URL=off`（或 `none` / `0`）完全关闭更新检查：不会发出任何更新网络请求。
- 标题栏右侧会出现更新胶囊：「发现新版本 vX.Y.Z，正在下载…」→「正在下载新版本 N%」→「新版本 vX.Y.Z 已就绪 · 重启安装」按钮；关于页仍可手动「检查更新」并查看状态。
- draft release 对客户端不可见：维护者在 GitHub 点 **Publish** 后，`releases/latest/download/latest.yml` 才会指向新版本。

发版流程：

1. 升级版本号，并提交 `docs/release/release-notes-<version>.md` —— **必须中英双语**（`## 中文` 在前、`## English` 在后，两段正文都非空）；用 `node scripts/release-body.mjs --check docs/release/release-notes-<version>.md` 自检，模板与约定见 `docs/release/`。
2. 推 `v*` tag。CI 打包 Windows 安装包（`exe` + `latest.yml` + `.exe.blockmap`），执行 `node scripts/release-body.mjs` 合成 `release/release-notes.md`，并挂到 **draft** release。
3. 人工复核 draft 产物与双语正文，在 GitHub 点 **Publish**；客户端下一次检查即可看到新版本。

回滚：发布一个热修 release，把 `latest.yml` 的 `version` / `files` 指回上一版本（已开启 `allowDowngrade`，客户端下次检查会装回旧版）。`npm run dist` 会保留最近两个版本的安装包，上一版随时可以拿来回滚。

打包配置里的 `publish.url` 只是让 electron-builder 生成 `latest.yml` 的占位地址；运行时一律由 `setFeedURL` 覆盖，不会请求占位域名。

**未签名风险**：Windows 安装包与自动更新下载的安装包都没有做代码签名。手动安装时 SmartScreen 会提示「已保护你的电脑」→ 点「更多信息 → 仍要运行」。自动更新时 electron-updater 会按 `latest.yml` 的 `sha512` 校验下载完整性与 feed 一致性，但这只说明「与更新源一致」，**不能替代代码签名身份**；SmartScreen 仍可能拦截，新的发布者身份需要时间积累信誉。macOS 为 ad-hoc 签名、未公证，首次打开需在「系统设置 → 隐私与安全性 → 仍要打开」放行一次；**macOS 不提供自动更新**，请从 Releases 手动下载 dmg。

### 发布检查清单

- [ ] `npm run typecheck` / `npm test` / `npm run check:contrast` 全过
- [ ] `npm run dist` 成功，`release/` 下 exe、`latest.yml`、`.exe.blockmap` 齐全
- [ ] `npm run verify:dist` 通过，产物里没有其他平台的二进制
- [ ] 覆盖安装一次，确认「关于」页版本号正确
- [ ] 语义搜图、AI 配置、图库切换各点一次
- [ ] 已提交 `docs/release/release-notes-<version>.md`（中英双语）且 `node scripts/release-body.mjs` 校验通过
- [ ] 推 `v*` tag → 复核 draft 产物与双语正文 → 在 GitHub 点 **Publish**
- [ ] 以 `FRAMEPICK_UPDATE_URL=off` 启动一次，确认没有任何更新请求

## 已知限制

- 只提供 Windows 与 macOS 的打包配置，Linux 尚未配置。
- macOS 安装包使用 ad-hoc 临时签名（`build.mac.identity: "-"`），保证 Apple 芯片能正常加载，但没有 Apple 开发者证书、也未公证：首次打开需在「系统设置 → 隐私与安全性 → 仍要打开」手动放行一次（macOS 15 起右键「打开」的绕过方式已被 Apple 移除）。要做到下载即开、完全无提示，需要 Apple Developer 账号（99 美元/年）做 Developer ID 签名 + 公证 —— 非必需，不影响使用。
- 自动更新目前仅 Windows 可用：macOS 为 ad-hoc 签名（没有 Team ID），Squirrel.Mac 无法校验更新包，需从 Releases 手动下载 dmg。Windows 安装包与自动更新包均未签名，`latest.yml` 的 `sha512` 只保证与更新源一致，不能替代代码签名。
- macOS 原生模块（better-sqlite3 / sharp / onnxruntime）必须在 macOS 上安装与打包，Windows 上只能打 Windows 包。
- RAW 只读内嵌预览，不支持在应用内调整显影参数。
- HEIC / HEIF 依赖系统的 HEIF 解码器：macOS 自带，Windows 需要装「HEIF 图像扩展」，没装时可能读不出来。
- 语义搜索与自动分类需要先建向量索引，首次耗时与图库规模相关。
- AI 功能依赖服务商：模型必须支持看图；智能筛选只覆盖当前已加载的 30 张。
- AI 评分不会自动失效，原图被替换或换了模型后需要手动重新评分。

## 许可证

[MIT](LICENSE)

## 致谢

- [Chinese-CLIP](https://github.com/OFA-Sys/Chinese-CLIP) 提供中文图文模型
- [SigLIP 2](https://huggingface.co/google/siglip2-base-patch16-224) 提供多语言零样本图文模型
- [Xenova/chinese-clip-vit-base-patch16](https://huggingface.co/Xenova/chinese-clip-vit-base-patch16) 提供 ONNX 转换版本
- [onnx-community/siglip2-base-patch16-224-ONNX](https://huggingface.co/onnx-community/siglip2-base-patch16-224-ONNX) 提供 SigLIP 2 的 ONNX 转换版本
- [Electron](https://www.electronjs.org/)、[React](https://react.dev/)、[better-sqlite3](https://github.com/WiseLibs/better-sqlite3)、[sharp](https://sharp.pixelplumbing.com/)
