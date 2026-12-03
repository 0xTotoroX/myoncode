<!--
[INPUT]: 依赖 OpenSpec change add-cross-platform-pwa-foundation、public/manifest.webmanifest、public/sw.js、public/_headers、public/_redirects 与当前 Cloudflare Pages 发布链路。
[OUTPUT]: 提供 PWA foundation 发布前手动验证矩阵、缓存隐私检查与回滚步骤。
[POS]: docs/operations 的 PWA 跨平台验证 runbook，服务 Web-first 安装体验与后续 Capacitor 壳层前置验收。
[PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
-->

# Firefly-Isle PWA 验证矩阵

这份清单只验证 PWA foundation。它不代表已完成 Capacitor、Electron、Tauri、React Native、Flutter、小程序或鸿蒙版本。

## 1. 平台矩阵

| 平台 | 安装入口 | 必验链路 | 结果 |
| --- | --- | --- | --- |
| 桌面 Chromium | 浏览器安装按钮 | manifest、冷启动、刷新 `/demo/record`、`/share/:code`、PDF/PNG 导出 | 待验 |
| 桌面 Safari | Dock/Add to Dock 能力按系统版本记录 | manifest、刷新深链路、导出、隐私门控 | 待验 |
| iOS Safari | 添加到主屏幕 | safe-area、登录页、Demo、分享只读、文件上传入口 | 待验 |
| iOS 主屏幕 PWA | 主屏幕图标启动 | 冷启动、`/auth/callback`、`/demo/analytics`、离线壳 | 待验 |
| Android Chrome | 安装应用 | manifest、Demo、上传、分享复制、弱网反馈 | 待验 |
| Android installed PWA | 已安装图标启动 | 深链路、统计页、记录页、离线壳 | 待验 |

## 2026-12-03 iPhone Safari 与 iOS 模拟器

| 环境 | 实测动作与结果 | 验收范围 |
| --- | --- | --- |
| 真机 iPhone 16 Pro，iOS / Safari 27.2，USB | 产品修订 `f252a03` 的隔离构建。Safari 文件输入收到 217 字节合成 TXT，查看原文后在审核页改姓名、确认修改并重新打开字段核对。由产品导出的四页 A4 PDF 和 1920 × 9526 PNG 均在手机 Safari 重新打开。PDF 共 1,836,062 字节，PNG 共 1,647,363 字节。与本轮较早版本相比，PNG 摘要一致，四页 PDF 的抽样渲染逐页一致。 | 该轮使用 WebDriver 将文件交给网页控件。系统手势与本地文件读回见下文后续真机验证。 |
| Mac 上的 iOS 27.0 模拟器，Mobile Safari | 通过系统文件选择器从“下载项”选入同名合成 TXT，核对原文，使用屏幕键盘改姓名。测试服务记录确认前 0 条、确认后 1 条。实际从模拟器“我的 iPhone / Downloads”取得 PDF、PNG，文件摘要与导出时相符。此处使用单条合成病历，生成一页 PDF。 | 此行为模拟器记录，实体设备结果见下文。 |

`0252f3f` 修复了从活动字段直接点“完成编辑”时，字段保存成功却仍留在编辑模式的问题。桌面 Chromium 的 1440px 鼠标、402px 鼠标及模拟触摸三种操作，在旧版均需再按一次，新版均一次完成。保存延迟时等待最后一次写入，保存失败或用户回到另一字段则保留编辑。路由测试覆盖了这三种结果。本机默认并发在模拟器启动期间有多项超时，已中止该轮。随后沿用两路并行设置，123 个文件共 912 项一次跑完并通过。

在 iOS 27.0 模拟器 Safari 的虚构病历中，用屏幕键盘把“佚名”改为 `Zyxa`。键盘打开时按钮在键盘上方，直接点一次就收起键盘、退出编辑并显示“已保存”，全程无需滚动，重新进入编辑后仍为 `Zyxa`。截图及操作记录保存在 `output/rc-20261203/mobile/simulator-finish/`。同一按钮在实体 iPhone 上第一次点按仍可能只收起键盘，详见下文。

### 系统“文件”、键盘与导出实测

使用 USB 操作 iPhone 16 Pro 的系统界面，Safari 通过局域网访问隔离构建，页面只使用合成资料。竖屏为 402 × 874 点。

- **选文件。** 在 `0252f3f` 的 Safari 下载 217 字节合成 TXT，点“上传病历 / 检验报告 → 选取文件”，从系统搜索结果选中同一份文件。在 `4e0ea96` 再次从“最近项目”点选，核对页显示文件名、完整原文及“确认并提取”。
- **键盘。** `0252f3f` 的“完成编辑”在屏幕上距顶约 377–422 点。键盘打开后直接点按只收起键盘，编辑仍在进行。手动向上滚动一次，把按钮移到距顶 252–298 点，再点才成功。`4e0ea96` 将编辑按钮和保存状态放到患者姓名旁。用同一台手机的屏幕键盘在姓名后输入数字，按钮在距顶 162–206 点。直接点一次，键盘收起，页面显示“已保存”并退出编辑。重开字段仍为“佚名 7”，全程零滚动、零次手动收键盘。此处验证 Demo 会话内读回。
- **导出。** 在 `0252f3f` 的产品预览生成 PDF、PNG，经系统“保存到文件”存入“我的 iPhone → 下载”。从独立“文件”App 点开两份文件，系统预览显示 PDF 为 4 页，PNG 简介显示 1920 × 9526，两份在“文件”列表中均显示约 1.8 MB。
- **复核。** `final-usb/system-ui-verified.json` 记录选件、按钮位置和修订前后点按结果。`final-usb/files-readback.json` 记录文件类型、页数和像素。对应截图与这些记录放在同一忽略目录。验完已关闭本次手机测试服务和仅用于真机验收的局域网入口。

本轮本机证据位于项目忽略目录 `output/rc-20261203/mobile/`，其中 `final-usb/` 是最终产品真机导出与审核结果，`simulator/` 保存了模拟器操作及本机下载副本。均使用合成资料。

## 2026-12-03 官网旧版到候选版

将官网 `172f5c6` 的公开静态壳、worker 及 68 个预缓存清单条目下载到本机，逐项校验资源摘要。用同一回环地址先提供旧版，再切至候选，使用全新桌面 Chrome 158 会话并关闭普通 HTTP 缓存。新版 worker 安装完毕且处于等待状态时，中断本机服务响应，原标签仍能首次打开 Demo 病历并使用旧入口脚本。关闭该站点的所有旧标签，再打开页面后运行新入口脚本，仅剩新版缓存；逐项检查缓存请求与响应的 URL，均为公开静态资源。此项验证浏览器更新机制，官网没有发生切换。

## 2. 2026-10-03 真实部署回归

Cloudflare 独立预览已实际发布，正式主站未切换。`212f9097` 预览在现有 Chrome 中关闭普通 HTTP 缓存后断网，首次未访问的 Demo 病历仍能从 Cache Storage 加载，且显示需要联网的提示。访问合成 `/auth/callback?code=...` 与 `/share/...` 后遍历全部缓存键和 `Response.url`，78 项中没有合成凭据。旧的仅检查 key/关键词的验收不足以证明响应元信息安全。

最终 `7c26b26f` 构建另经两版本验收：A 控制旧标签，带不同资源名和页面标题的 B 测试构建 `6ee41bb4` 安装等待；新标签继续使用 A，关闭 HTTP 缓存并断网后仍可打开此前未访问的病历，图标字体可用。关闭所有 A 标签后，新标签使用 B 脚本且只剩 B 缓存。B 仅为受控更新测试产物，交付预览恢复正式构建。

`config/vite.config.ts` 使用 [Workbox getManifest](https://developer.chrome.com/docs/workbox/modules/workbox-build) 从实际构建生成 HTML、JS/CSS/woff、manifest 与图标清单，内容及 worker 源码共同决定版本；固定 URL 的安装请求强制刷新 HTTP 缓存。初次安装完成后接管；更新不强制 `skipWaiting`，待旧版本标签关闭后激活、清理旧缓存。旧 worker 始终返回同版本的规范 HTML 壳，避免新版 HTML 与旧懒加载资源混用。后台业务数据、含查询参数的静态请求和路由导航元信息均不预缓存。图标沿用 Material Symbols，以 Fontsource 本地字体随构建发布，避免断网时显示图标英文名称。

固定导出布局规则已移至应用 CSS。在实际返回严格 CSP 的 `b09037f2` 预览中触发 PDF 导出，按钮完成且浏览器未记录 CSP 拒绝；Chrome 下载事件未返回文件路径，因此本轮远端 PDF 文件落盘/逐页检查仍未确认。此前本地 2 页与 3 页 PDF 的证据只代表对应本地构建。

2026-05-17 本地预检（历史记录）：

2026-05-17 使用 production build + Vite preview + Playwright Chromium 完成预检：

- `npm run build` 后确认 `dist/` 包含 `manifest.webmanifest`、`sw.js`、`_headers`、`_redirects` 与 PWA icons。
- `http://127.0.0.1:4173/manifest.webmanifest` 与 `/sw.js` 返回 200，manifest 声明 standalone、scope/start URL 与 normal/maskable icons。
- 390x844 视口打开 `/demo/record`，隐私门控、Demo banner、侧栏恢复入口和主要操作无文本互相遮挡；移动侧栏恢复按钮热区为 44px。
- 刷新 `/auth/callback`、`/demo/record`、`/demo/analytics`、`/share/invalid_code_123456` 均返回 200 并进入 SPA，不出现 404。
- Service worker 注册到 `/sw.js`，Cache Storage 只出现 `firefly-pwa-v1-static`；缓存条目未命中患者表、授权码、Supabase Auth、Cloudflare `/api`、LLM 或 OCR 关键词。
- 在线二次访问后断网刷新 `/demo/record`，页面显示网络不可用提示并复用缓存 shell，不伪造在线医疗动作成功。

真机 Safari、iOS 主屏幕 PWA、Android Chrome 与 Android installed PWA 仍需在发布前按平台矩阵手动验收。

## 3. 远端配置探测记录

2026-05-17 完成只读远端配置探测，未发布、不修改远端：

- `npx wrangler whoami`：当前 OAuth 账号为 `ghibli1024@gmail.com`，Cloudflare account 为 `Totoro`，具备 Pages write scope；Wrangler 提示缺少与本次 Pages 发布无关的新增 OAuth scopes。
- `npx wrangler pages project list`：存在 `firefly-isle` 项目，域名为 `firefly-isle.pages.dev` 与 `firefly.ghibli1024.com`。
- `npx wrangler pages deployment list --project-name firefly-isle`：最新 Production deployment 指向 `main` 的 `cbf2d14`。
- `supabase functions list --project-ref irkjblpzmclqekxbexll`：`llm-proxy` 与 `medical-document-ocr` 均为 ACTIVE。
- `supabase secrets list --project-ref irkjblpzmclqekxbexll`：必要 secrets 以 digest 形式存在，本文档不记录任何明文 secret。
- `curl -I https://firefly.ghibli1024.com/` 返回 200；但 `/manifest.webmanifest` 与 `/sw.js` 当前仍返回 `text/html`，说明本地 PWA 改动尚未发布到生产域名。

## 4. 主链路验收

- 安装发现：浏览器能识别 `manifest.webmanifest`、图标、standalone display。
- 冷启动：已安装 PWA 从图标启动后进入现有根路由，不出现平台专属业务路由。
- 深链路刷新：`/auth/callback`、`/demo/record`、`/demo/analytics`、`/record/:id`、`/analytics/:id`、`/share/:code` 刷新不 404。
- 隐私门控：首次启动仍展示隐私条款门控，确认前不进入主功能。
- Demo：公开 `/demo/*` 不要求 Supabase session。
- 分享：`/share/:code` 只读，不出现编辑、保存、删除或 AI 分析动作。
- 上传：`/app` 文件上传能打开浏览器文件选择并进入 OCR 文本确认链路。
- 导出：`/record/:id` PDF/PNG 在支持浏览器中完成；不支持时显示可读失败。
- 离线：断网后展示网络不可用提示；登录、匿名会话、OCR、AI、保存、分享读取和统计刷新不伪成功。

## 5. Cache Storage 隐私检查

在 DevTools Application 面板检查 Cache Storage：

- 允许出现：`/`、`/assets/*`、`/manifest.webmanifest`、`/icons/*`、`/login/*`、公开品牌图标。
- 不得出现：患者姓名、授权码、`patients`、`treatment_lines`、`lab_results`、`record_shares`、Supabase Auth 响应、`llm-proxy` 响应、`medical-document-ocr` 响应、`/api/auth/wechat/*` 响应。
- 同时检查缓存键、匹配响应的 `url` 与正文；改成 `/` 键不能抹掉 `Response.clone()` 的原始地址。
- 新版本应先完成资源安装；关闭旧版本的所有标签后重新进入，确认新版激活且旧 `firefly-pwa-*` cache 被清理。

## 6. 回滚

若 PWA 缓存造成线上异常：

1. 发布一个禁用 service worker 注册的版本。
2. 保持 `/sw.js` 可访问，并让它在 `activate` 中删除旧 `firefly-pwa-*` cache。
3. 确认 Cloudflare Pages `_headers` 仍对 `/sw.js` 使用 `max-age=0, must-revalidate`。
4. 让用户刷新或重新打开 PWA，使新 worker 接管并清理旧缓存。
