# src/components/
> L2 | 父级: [AGENTS.md](../AGENTS.md)

成员清单
product/: 正式与 /demo 共用的 Pearl 壳适配、独角兽与账号/添加入口；外观来自 src/design-system。
app-shell.tsx: 共享壳层入口，只导出 ClinicalTopBar 与 ArchiveSideNav；不再保留旧头部兼容组件和占位素材
analytics/: 实验室趋势统计展示组件目录，承载全产品 Demo 指标/AI 预览数据、分类指标索引、折线图、等价表格与监测面板；上传入口归 /add
background-music-toggle.tsx: 全局背景音乐共享控件，消费 BackgroundAudioProvider 状态并以可访问标签表达播放、暂停、拦截、不可用、当前曲目、上一首/下一首、control press、紧凑顶栏直接切换、hover 播放器弹层与按钮到弹层桥接层
background-music-toggle.test.tsx: 背景音乐控制入口回归测试，约束登录页工具区与 账户菜单共用同一音乐开关、曲目标题、切歌语义、暂停文案、紧凑顶栏直接切换、hover 弹层触发与桥接层合同
login/: 当前为简短产品介绍与直接认证表单，保留模式、受支持渠道、主题/语言/音乐和公开说明；旧八章叙事、弹层与 WebGL 已归档。Demo 入口位置由当前设计决定，不固化在此地图
login-page-view.tsx: 登录页稳定 facade，继续导出 LoginPageView 与 AuthMode/AuthMethod/AuthFeedback/LoginPageViewProps，内部转交 components/login 实现
login-page-view.test.tsx: 单一表单、认证模式、可用渠道和公共隐私/许可内容；具体认证由 DOM 与路由行为测试覆盖
privacy-gate.tsx: 首次使用隐私门控层，负责 localStorage 确认状态、独立隐私页放行与可滚动全屏阻塞弹层；确认之前也可获取源码许可
record/: 病例详情展示层内部模块，收敛 dossier 展示、文案、demo 数据、真实病历派生数据与展示类型
system/: 设计系统壳层、品牌 mark、Demo 模式提醒、PWA 网络状态提示与 surface 基元目录，统一 sidebar、top bar、panel、邮件 hover 联系弹窗与 section 结构语义
timeline/: 时间线表格与甘特图组件目录，收敛 TimelineTable、基本信息区块、初发区块、治疗线区块渲染与 treatmentLines 甘特投影
ui/: Nova 衍生基础控件、Radix 确认/内容弹层；统一消费 ff 主题变量，保留原生事件与 ref。
workspace/: 临床工作区 feature 组件目录，统一输入区、追问补充区与报告预览骨架

error-boundary.dom.test.tsx: components 的错误边界 DOM 测试，验证子树渲染崩溃时降级 UI 可见、重载按钮触发整页刷新、正常子树不受影响。
error-boundary.test.ts: components 的错误边界合同测试，约束边界不消费 Theme/Locale 上下文、始终提供整页重载恢复路径，并保持双语文案走 copy 字典。
error-boundary.tsx: components 的全局渲染崩溃护栏，捕获子树渲染错误并给出可恢复降级 UI；禁止消费 Theme/Locale 上下文，保证崩溃发生在 Provider 层时护栏自身仍可渲染。
privacy-gate.dom.test.tsx: components 的隐私门控 DOM 测试，验证未同意时渲染遮罩、同意动作持久化到 localStorage、隐私页路径绕过门控。

法则: 组件只表达结构与交互骨架，不承载数据持久化决策。

来源边界: 当前壳层与业务展示主要为本地组件，基础控件集中在 ui/；可按新设计重组或替换，保持统一来源和行为覆盖。Nova 衍生控件保留 MIT 来源，Radix 提供交互基元；功能图标统一 Lucide，品牌图形独立保留。Material Symbols 运行依赖已移除。

[PROTOCOL]: 结构或契约事实变化时更新本文；仅在父级描述受影响时检查父级 AGENTS.md，已加载且未变化的内容不重读。
