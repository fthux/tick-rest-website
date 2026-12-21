# Tick Rest website

Tick Rest 官方产品网站。采用 Vite + 原生 JavaScript / CSS，部署方式与 `who-arrives-website` 一致：使用 Wrangler CLI 直接上传构建结果到 Cloudflare Pages。

- 英文网站：<https://tick-rest.fthux.com/>
- 中文网站：<https://tick-rest.fthux.com/zh-CN/>
- Pages 项目：`pages-tick-rest-website`
- Pages 默认域名：<https://pages-tick-rest-website.pages.dev>
- 生产分支：`master`
- macOS 源码：<https://github.com/fthux/tick-rest-macos>
- Windows 版：开发中，网站不展示 Windows 仓库链接。

## 本地开发

需要 Node.js 20.19+ 或 22.12+（推荐当前 LTS）。

```sh
npm ci
npm run dev
```

构建及预览：

```sh
npm run build
npm run preview
```

## Cloudflare Pages 部署

```sh
npm run cf:login
npx wrangler whoami
npx wrangler pages project list
```

仅在项目尚不存在时创建：

```sh
npx wrangler pages project create pages-tick-rest-website --production-branch master
```

发布到生产环境：

```sh
npm run deploy
```

`npm run build` 会生成响应式截图、构建 JS/CSS，再输出两种语言的完整静态 HTML。`npm test` 校验静态页面、SEO、资源完整性、图片尺寸、体验路由和计时规则。

`npm run deploy` 会先构建，再执行 `wrangler pages deploy dist --project-name pages-tick-rest-website --branch master`。后续更新使用同一命令。

### 首次配置自定义域名

在 Cloudflare Pages 的 `pages-tick-rest-website` 项目中添加 Custom domains：`tick-rest.fthux.com`。如果 `fthux.com` 位于同一 Cloudflare 账号，可以按提示自动创建指向 `pages-tick-rest-website.pages.dev` 的 CNAME。必须先把域名关联到 Pages 项目，不能只添加 DNS 记录。

如果已有同名 DNS 记录，先核实它的用途，避免覆盖其他服务。等待域名状态为 Active 且 HTTPS 证书可用后，访问正式域名验证。

Wrangler CLI 负责构建产物部署。当前 CLI 没有 Pages 自定义域名子命令；域名关联和 DNS 配置使用 Cloudflare 控制台或 Cloudflare API 完成。

## 页面与素材

- `src/copy.js`：英文与简体中文文案。
- `src/page.js`：浏览器与构建共用的页面模板。
- 原生开发章节的下载体积来自 `src/page.js` 中的 `macRelease`。更新样本时，同步填写同一版 macOS Release 的版本号和三种 ZIP 的字节数，并更新静态页面测试。页面按十进制 MB 展示压缩包大小，下载链接仍指向最新发布页。
- `src/main.js`：交互绑定、语言切换、浏览位置和状态保留。首屏共用一块截图区域，点击任一背景或尺寸即可切换，两组选择分别保留。
- `src/pause.js`：方案介绍区的 20 秒休息体验、倒计时和关闭处理。
- `src/seo.js`：双语标题、描述、canonical、hreflang、Open Graph 和 Twitter 分享信息。
- `src/document.js`、`scripts/build-pages.mjs`：生成 `/index.html` 和 `/zh-CN/index.html`，关闭 JavaScript 仍可阅读主要内容。
- `src/images.js`、`scripts/build-images.mjs`：图片尺寸清单、srcset 与按需加载。
- `src/language-picker.js`：支持鼠标、触屏和键盘的自定义语言菜单。
- `src/gallery.js`：四组真实应用截图、浅色／深色切换与放大查看，切换功能和网页语言时保留当前主题。
- `src/style.css`：颜色、字体、间距和通用组件。导航、首屏、功能、图库、安装区和休息体验的响应式样式分布在 `src/styles/` 中。
- `public/images`：来自 `Downloads/hello-test` 的真实截图（压缩为 WebP）及应用图标。
- `public/og-image.png`、`public/og-image-zh-CN.png`：英文和中文社交分享图。
- `public/_headers`：静态响应安全策略和缓存配置。
- `wrangler.jsonc`：Cloudflare Pages 名称和构建目录。

功能包括提醒方式与背景切换、计划预设展示、真实界面图库（休息方案、工作时段、提醒设置、休息统计）、20 秒休息体验、Homebrew 命令复制、常见问题。图库仅使用独立浅色与深色截图，不重复展示 Mix 合成图；保留原始高清 WebP，并生成较小的响应式版本；页面根据屏幕加载适合的图片，放大查看时读取原始图。首页的互动演示和在线版均不会更改桌面应用的设置。

首屏主按钮跳转到 Homebrew 安装说明，次按钮打开在线体验版。安装区域提供步骤、命令复制和 Homebrew 官网链接。ZIP 下载作为次要入口，链接到 GitHub 最新发布页，不固定具体版本或架构。安装说明解释未加入 Apple 付费开发者计划的成本原因，以及未签名／未公证与首次打开的处理方式。Homebrew 安装也可能遇到 Gatekeeper 提示。更新应用功能描述时，应以 macOS 项目 README 和实现为准。静态截图使用原始界面语言，网页语言切换不改变截图内的文字。

## 在线体验

首页和导航的体验链接指向英文 `/demo/` 或中文 `/zh-CN/demo/`。两个入口使用独立的 Vite 构建产物，体验页的脚本、样式和壁纸不会在首页加载。模拟桌面和全屏提醒的「跟随当前桌面」共用 `public/demo/catalina-night.webp`，固定显示 Catalina 夜景，不读取访客的系统壁纸。首页主动选择的预设和提醒样式会带入体验页。例如：

- `/zh-CN/demo/?plan=pomodoro&style=gentle&size=mini`
- `/demo/?plan=eye202020&style=overlay&background=gradient`

支持的查询参数见 `src/demo/core/settings.js`。官网链接会预选相应的方案和提醒外观。Web 版以 macOS 1.0.3（`1fd3573`）的源码为功能参照，使用同一条网站构建命令发布。

进入体验页后，点击右上角叶子图标，选择「开始计时」即可按当前方案运行。「通用」底部的「网页计时控制」提供快速体验、正常计时、停止计时和设置向导。官网、安装和中英文网站切换入口在「关于」中。

顶部菜单栏和底部 Dock 均在网页内模拟。点击黄色按钮可将设置窗口收进 Dock，点击窗口缩略图或齿轮图标可还原。红色按钮关闭设置，绿色按钮切换窗口大小。最小化或关闭设置后计时继续。菜单中的「退出 Tick Rest」只会停止本页的计时并关闭模拟窗口，保留偏好和统计。Finder 图标可收起窗口，其余装饰图标和电池、网络等状态仅用于展示，不读取设备状态或启动本机应用。

| 功能 | Web 版行为 |
| --- | --- |
| 休息方案 | 内置 Tick Rest、20-20-20、50/10 和番茄工作法。方案可编辑为自定义草稿，应用时开始新周期；进行中的休息会保留原方案。 |
| 菜单栏 | 页面内显示倒计时、可定制的状态圆点和快捷操作。可暂停 15 分钟、1 小时、到次日或直到手动恢复，也可重启番茄轮次或整组。 |
| 工作时段 | 使用设备本地时间，支持跨夜。离席检测仅观察本页输入。 |
| 提醒 | 支持小窗尺寸、九宫格定位、移动与折叠。覆盖提醒支持纯色、线性与径向渐变、网页壁纸与导入图片。提醒可自动或手动开始，支持声音、预告和可选的浏览器通知。 |
| 统计 | 查看当天、昨天、最近 7 天、最近 30 天或自定义日期范围。按本地日历日统计活动时间、休息用时、自然休息、专注轮次和各类休息结果。 |
| 多显示器 | 支持 Window Management API 的浏览器可在授权后列出已连接的显示器。用户需在需要的屏幕上先打开提醒窗口，再选择当前窗口、指定显示器或所有已打开的提醒窗口。指定窗口关闭后会回到当前窗口。 |
| 应用语言 | 英语、简体中文、繁體中文、日本語、한국어。可跟随网站或浏览器，也可在通用设置内切换。切换保留当前计时和方案草稿。 |
| 浏览器限制 | 浏览器全屏需要用户操作。系统菜单栏、登录启动、读取系统壁纸、跨应用离席或全屏检测、自动覆盖多显示器和 Homebrew 更新由 macOS 版提供。后台标签页可能延迟，关闭页面后不再计时或提醒。 |

快速体验默认专注 5 秒、预告 3 秒、休息 20 秒，每次可延后 5 秒。快速体验会计入统计，提醒预览和示例统计不会写入记录。正常计时可在同一标签页刷新后恢复工作进度和暂停状态，刷新前正在进行的休息会记为中断。偏好和按日聚合的统计存在本地存储，导入壁纸存在 IndexedDB，计时快照使用会话存储。统计保留最近 90 天，可在「隐私」中清除。

八个设置页的布局和控件样式在 `src/demo/settings.css`。与 macOS 共用的五语文案保存在 `src/demo/native-strings.json`，常规构建无需原生仓库。更新时运行 `node scripts/sync-demo-strings.mjs ../tick-rest/tick-rest-macos`，将末尾路径替换为对应版本的 macOS 仓库根目录。网页专用文案单独维护。

`src/demo/core/` 包含计时规则、方案校验、统计、本地计时快照和提醒背景计算。`src/demo/main.js` 接入浏览器计时、权限与交互，`ui.js` 渲染设置页，`shell.js` 提供窗口、拖动和 Web Audio 提示音。`desktop.js` 和 `desktop.css` 实现菜单栏、窗口动画与 Dock，`status-menu.js` 负责 Tick Rest 菜单内容和键盘交互。修改后运行 `npm run build && npm test`。浏览器回归测试覆盖 Dock 收起与还原、键盘和触屏菜单、定时暂停、刷新恢复、壁纸导入与删除、五语切换、窄屏和 Chromium 虚拟双屏。

```sh
npx playwright install chromium
npm run test:browser
# 保存深浅色设置窗口与提醒卡片截图到 test-results/
TICK_REST_SCREENSHOTS=1 npm run test:browser -- native-settings.spec.js
```

浏览器测试需要先构建。也可设置 `PLAYWRIGHT_CHROMIUM_EXECUTABLE` 采用已安装的 Chrome。虚拟双屏用例需要 Chromium 提供对应的测试接口。浏览器通知由页面触发，部分浏览器使用 service worker 显示通知，该 worker 不负责计时。

## 多语言路由与构建

`/` 固定为英文，`/zh-CN/` 固定为简体中文；URL 是语言来源，不受浏览器语言或旧的本地偏好覆盖。首次访问根路径默认英文。切换语言更新 URL 和分享元信息，保留当前预设、FAQ、提醒样式、图库主题及阅读位置；支持前进、后退、刷新和直接分享中文地址。无 JavaScript 时提供普通语言链接，FAQ、安装命令和真实截图仍可用。

修改原始截图后执行 `npm run build` 即可重建 `*-480w.webp`、`*-960w.webp`、`*-1440w.webp` 和 `src/image-manifest.json`。不手动编辑生成的尺寸清单。添加新截图后，需要在页面或图库中引用它。两个分享 PNG 为独立美术素材，更新文案时按需同步。

`npm run dev` 也会通过同一静态模板提供两种语言，避免开发预览与生产构建不一致。Cloudflare Pages 直接提供四份 HTML，不需要 Worker 或服务器渲染。

## 发布前检查

`public/llms.txt` 是面向 AI 阅读工具的 Markdown 项目索引，包含 H1 和官方链接；它不定义抓取或训练授权。`public/404.html` 让 Cloudflare Pages 对缺失路径返回真正的 404，避免隐式 SPA 回退把首页作为不存在的 TXT/JSON 文件返回。英文和中文首页已有独立静态文件，不依赖该回退。

404 页面通过 Cloudflare Pages 的最近目录匹配自动选择语言：`/zh-CN/` 下不存在的路径使用 `public/zh-CN/404.html`（中文），其他路径使用 `public/404.html`（英文）。标题、说明、页面语言属性和首页入口均对应当前语言，不依赖 JavaScript。修改 404 样式时同步更新这两份静态文件。部署后验证 `/zh-CN/missing-page` 和 `/missing-page` 均返回 404，且分别显示中文和英文。

本站目前没有发布 MCP、AI 代理等可调用资源，因此不声明 ARD 清单，`/.well-known/ard.json` 应返回 404。以后提供相关资源时，再按 https://agenticresourcediscovery.org/spec/ 添加清单及发现链接。部署后检查 `/llms.txt` 返回 200 文本，ARD 和任意不存在的路径返回 404，两种语言首页仍返回 200。

- `npm run build` 与 `npm test` 成功。
- `/` 与 `/zh-CN/` 的静态内容、canonical、hreflang 和社交分享语言正确，关闭 JavaScript 可阅读。
- 桌面与手机无横向溢出，英文 / 简体中文切换正常。
- 提醒样式与背景、预设切换、命令复制、FAQ 和休息倒计时可用。
- 键盘可操作，Escape 可关闭休息体验，系统减少动态效果设置生效。
- 下载、源码和 Apple 帮助链接正确，Windows 卡片无仓库或下载链接。
- Pages 默认域名与自定义域名都能通过 HTTPS 加载，图片和脚本请求成功。
