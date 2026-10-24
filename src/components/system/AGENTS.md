# src/components/system/
> L2 | 父级: [AGENTS.md](../AGENTS.md)

成员清单
source-license-link.tsx: 登录、隐私门控和共享顶栏的同源“源码与许可”文本入口，不携带当前路由或分享码，不需要认证。
source-license-link.test.tsx: 许可入口的双语、公开链接和共享顶栏渲染回归。
brand-mark.tsx: 正式运行代码仍使用灯塔素材；用户已选定 unicorn-sign，来源和光效见根 DESIGN.md，正式资源迁移尚未实施。
brand-wordmark.tsx: 从 brand.ts 读取中英文名称，渲染登录和侧栏字标，共用可读 UI 字体。
demo-mode-banner.tsx: 所有演示页共用的虚构资料说明、会话重置和明确退出入口。
network-status-banner.tsx: PWA 网络状态提示条，消费全局在线状态与 locale，只在离线时固定于安全区内提示需要重新连接
surfaces.tsx: 当前壳层与表面基元、局部材质和 style passthrough；结构、圆角与视觉值由新设计决定
origin-story/: 顶栏生命故事图标触发的创作初衷阅读弹层子模块，收敛公开内容源、共享 token 的 DOM dialog、焦点与滚动交互及展示合同测试，不创建第二套材质或 WebGL 上下文
topbar.tsx: dark/light 共享顶部工具条，包含品牌首页入口、公开源码许可入口、主题切换、音乐开关、创作初衷、邮件联系与复制反馈；共享/账户页面复用，overlay保持互斥
sidebar-nav.tsx: 沿用导出名的顶部/底部主导航，当前包含近况、病历、随访、添加及账号菜单；保留患者链接、账号出口和手机源码入口，Demo 不读取真实偏好。
sidebar-nav.test.tsx: 当前页、账号菜单关闭、账号出口、患者链接和 Demo 偏好隔离回归。

法则: 共通结构和材质集中维护；系统组件可以随新设计重组，页面不各自制造重复且不一致的主题。

正式产品当前任务结构：近况/病历/随访＋添加；账号菜单承接全部病历、设置、模型、音乐、许可、反馈和退出。患者上下文与草稿由 lib 中的会话 Provider 管理。新 Pearl 公共布局在独立 Demo 验证，本目录现状不冻结其导航或页面划分。

[PROTOCOL]: 结构或契约事实变化时更新本文；仅在父级描述受影响时检查父级 AGENTS.md，已加载且未变化的内容不重读。
