# Pearl 公共源码

父级：[src/AGENTS.md](../AGENTS.md)。唯一规则：[项目 DESIGN.md](../../../myoncode/DESIGN.md)。接口：[COMPONENTS.md](../../docs/COMPONENTS.md)。

当前直接依赖是 React、React Aria、Lucide；可按[统一依赖决定](../../../myoncode/docs/design/DEPENDENCIES.md)修订，并同步职责登记与受影响验证，不把库名写成永久限制。核心只使用登记到 design-system 层的能力；不导入 App、model、病例、服务、品牌候选或历史素材。视觉变更与工程整理分开；本轮只在 Demo 引入分工明确的柔白实底，规则见 [COMPONENTS.md 的底面与容器层级](../../docs/COMPONENTS.md#底面与容器层级)。色系算法、玻璃材质和正式项目保持原样；正式 DESIGN 的旧阅读色值待接入时同步。

| 文件 | 职责 |
| --- | --- |
| index.ts | 两个 Demo 的唯一公共导出 |
| tokens.css | 内容/阅读/输入底面、当前精确色值、材料与语义尺寸 |
| foundation.css | 全局基础与控件光学，已分离四页专用选择器 |
| components.css | 独立控件状态、卡片/按钮淡色与无障碍回退 |
| layouts.tsx | AppShell、DashboardLayout、MobileDock、WorkspaceHeading、Stack、useAssistantPanel |
| layouts.css | 公共壳、Dashboard 网格、断点、Dock 定位与 AI 弹层 |
| controls.tsx | Button、Field、TextareaField、Checkbox、Switch、SegmentedControl |
| surfaces.tsx | Card 内容/阅读/彩色材质接口、PageHeading、StatusPill、InlineNotice、Dialog |
| navigation.tsx | Navigation 接收意图，不管理路由/患者状态 |
| theme.tsx | 当前 CSS 唯一装配和内存主题；无账号存储 |
| liquid.ts | 公共局部高光，偏好/停用/卸载清理 |
| color.ts | HEX 校验 |
| accent.ts | 强调色、可读前景派生 |
| card-tint.ts | 任意色系的低饱和双主题卡片/按钮派生 |

总览模式在类型和运行时均排除 AI。任务页在 ≤1180px 将 AI 改为弹层，≤700px 使用同一玻璃 Dock。手机下一步排在近期变化前；页面不得复制壳的 CSS 或断点。

[PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
