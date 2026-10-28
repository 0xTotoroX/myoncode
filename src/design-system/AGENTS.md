# Pearl 公共源码

父级：[src/AGENTS.md](../AGENTS.md)。唯一规则：[项目 DESIGN.md](../../DESIGN.md)。接口：[COMPONENTS.md](../../docs/design/COMPONENTS.md)。

当前直接依赖是 React、React Aria、Lucide；可按[统一依赖决定](../../docs/design/DEPENDENCIES.md)修订，并同步职责登记与受影响验证，不把库名写成永久限制。核心只使用登记到 design-system 层的能力；不导入 App、model、病例、服务、品牌候选或历史素材。柔白底面、层级和 RSI 以项目 DESIGN.md 为准，接口见 [COMPONENTS.md](../../docs/design/COMPONENTS.md#底面与容器层级)。当前色系算法与玻璃材质保持；正式与两个独立 Demo 消费同一入口；正式接入进度见 INTEGRATION。

| 文件 | 职责 |
| --- | --- |
| index.ts | 正式应用与两个 Demo 的唯一公共导出 |
| styles.css | 静态 CSS 装配入口；构建为资源，兼容正式 CSP |
| tokens.css | 内容/阅读/输入底面、当前精确色值、材料与语义尺寸 |
| foundation.css | 全局基础与控件光学，已分离四页专用选择器 |
| components.css | 独立控件状态、卡片/按钮淡色与无障碍回退 |
| layouts.tsx | AppShell、DashboardLayout、MobileDock、WorkspaceHeading、Stack、useAssistantPanel；brand/mobileBrand 接收宿主内容，不导入品牌 |
| layouts.css | 公共壳、Dashboard 网格、断点、Dock 定位与 AI 弹层 |
| controls.tsx | Button、Field、TextareaField、Checkbox、Switch、SegmentedControl |
| disclosure.tsx | Disclosure：原生 details/summary、44px展开入口、箭头与焦点；不卸载收起内容 |
| tabs.tsx | ContentTabs受控内容切换；React Aria维护tab/tabpanel对应、方向键与焦点，工具栏动作由宿主注入 |
| surfaces.tsx | Card 内容/阅读/彩色材质接口、PageHeading、StatusPill、InlineNotice、Dialog、ModalDialog、ConfirmationDialog |
| navigation.tsx | Navigation 接收意图，侧栏调整高度/切页后保持当前项可见，不管理路由/患者状态 |
| theme.tsx | ThemeScope接受宿主主题；预览ThemeProvider只维护内存，无账号存储 |
| liquid.ts | 公共局部高光，偏好/停用/卸载清理 |
| color.ts | HEX 校验 |
| accent.ts | 强调色、可读前景派生 |
| clinical-colors.ts | 与用户强调色独立的临床状态色，供导出与可读性检查使用 |
| card-tint.ts | 任意色系的低饱和双主题卡片/按钮派生 |

总览模式在类型和运行时均排除 AI。任务页在 ≤1180px 将 AI 改为弹层，≤700px 使用同一玻璃 Dock。手机下一步排在近期变化前；页面不得复制壳的 CSS 或断点。

controls.dom.test.tsx: React 18 原生 ref、RHF 校验后的焦点与草稿提交行为。


assistant.tsx · assistant.css · assistant.dom.test.tsx：AssistantConversation，Web 常驻输入区、独立结果滚动、发送/忙态及 IME 安全的回车；业务和存储由宿主传入。顶栏 sticky 与导航/浮层光学变量统一由 Pearl 维护，Dock/正文色值不变。

[PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md

NativeInput/NativeTextarea/NativeSelect：原生受控表单接入，保留事件、ref、日期和选择器语义，和组合Field共用Pearl底面/16px字号。ContentTabs按当前key关联实际面板，避免切换后残留旧aria-controls。

PublicLayout为登录/恢复/公开阅读提供无患者导航的公共壳；ModalDialog提供受控阅读弹层，React Aria管理焦点与滚动锁。公开底面、账户表单与任务使用同一套变量和控件。

ConfirmationDialog：受控危险操作确认，默认不点外部关闭；忙态锁定 Escape/关闭，调用方保留取消焦点、请求互斥与失败反馈。ModalDialog可传actions和isBusy，导出时冻结内容并保护关闭。
