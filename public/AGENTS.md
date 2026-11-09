# public/
> L2 | 父级: [AGENTS.md](../AGENTS.md)

成员清单
favicon.svg: 当前独角兽单色矢量，随系统深浅主题变化。
brand/: 选定独角兽原始矢量与来源记录。
manifest.webmanifest: PWA 安装 manifest，定义知见 / MyOncode 展示名称（安装 identity 保留）、启动 URL、display、主题色与公开图标集合
sw.js: 隐私优先 service worker，仅缓存规范公共壳与构建资产；脚本/样式验证响应类型，SPA回退HTML不得污染旧构建资产；源码/许可文档直接获取，不替换成SPA缓存壳；授权码、认证参数及患者 ID 不写入缓存元信息。
icons/: PWA 安装图标目录，保存由当前品牌 mark 生成的普通、maskable 与 Apple touch icon 静态资产
audio/: 背景音乐公开静态资源目录，保存全局背景音控制器消费的本地授权音频资产、tracks 占位目录与授权边界说明
_headers: Cloudflare Pages 响应头配置，收敛静态缓存与基础安全头；AnyDoc 仅增加 wasm-unsafe-eval，保留脚本 hash 且不开放 JavaScript unsafe-eval，与根 edgeone.json 一致。
_redirects: Cloudflare Pages 精确 SPA 回退规则，确保 `/login`、`/auth/callback`、`/app` 与 `/record/*` 等前端路由刷新可落回首页资源

法则: public 只放可直接发布的静态产物与 Pages 平台配置，不混入源码逻辑。

[PROTOCOL]: 结构或契约事实变化时更新本文；仅在父级描述受影响时检查父级 AGENTS.md，已加载且未变化的内容不重读。

旧灯塔、脉冲图标与六张登录图归档至 ../archive/retired-web-ui-20261024，不随 Web 构建复制。Material Symbols 历史许可在 ../LICENSES/material-symbols-OFL.txt；音频边界不变。
