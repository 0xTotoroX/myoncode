# src/

父级：[AGENTS.md](../AGENTS.md)。规则：[项目 DESIGN.md](../../myoncode/DESIGN.md)。

| 成员 | 职责 |
| --- | --- |
| design-system/ | 公共变量、控件、主题、三栏/总览/Dock；不反向依赖页面 |
| main.tsx | Query/中文 I18n/Theme 宿主与 Review 挂载 |
| reset.css | 既有 Tailwind preflight，非主题来源 |
| Review.tsx | 当前四页、组件、布局和冻结历史的路由；保持当前草稿 |
| review.css | 评审工具栏、历史截图与隔离 iframe 宿主 |
| App.tsx | 上传、人工核对、病历阅读、导出的虚构状态与失败演示 |
| workflow.css | 四页内容、原文和导出编排，仅四页加载；公共控件由 Pearl 提供 |
| ComponentPreview.tsx / component-preview.css | 真实控件样例、局部强调色、当前材质验证 |
| LayoutPreview.tsx / layout-preview.css | 直接使用公共 AppShell/DashboardLayout，桌面与手机同源 |
| CardPlayground.tsx | 色系和材质样例，不另画卡片 |
| model.ts | 虚构病例、reducer、内存仓库和校验 |
| ui.tsx | 品牌字标和控件兼容导出 |
| Source.tsx | 文字原文和 PDF.js 原件预览 |
| document.ts / DocumentPreview.tsx | 转义模板、同一数据快照、导出 iframe 自适应 |
| brand.ts / BrandMark.tsx | 既有候选路径/有限 ID 与渲染，暂停修改 |
| BrandReview.tsx / brand-review.css | 既有品牌历史对比，不构成当前设计决策 |
| BrandReference.tsx / BrandGlass.tsx | 第三方比较素材与既有按需材质，不进入自有导出 |
| vendor/cursor-material/ | 保留许可、来源和构建快照；不进入 Pearl 核心 |

旧 styles/materials/refinements/MascotReview 已从当前 src 移出，完整原文在 archive；当前 Review 仅通过 URL 加载历史构建，禁止反向 import。

[PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
