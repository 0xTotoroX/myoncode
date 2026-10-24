# 独立产品布局预览

唯一设计入口：[项目 DESIGN.md](../myoncode/DESIGN.md)。正式运行代码不改、不发布；共享 Pearl 源码位于相邻 Demo，当前用户已授权共同整理。品牌暂停。

避免不必要的二级标签或说明。让布局来传达说明。保留画布、彩色卡片、正文排版和 Dock；本轮柔白内容/阅读/输入底面与去掉冗余外卡的规则见 [Pearl 接口](../myoncode-interactive-demo/docs/COMPONENTS.md#底面与容器层级)，只在 Demo 实施，正式 DESIGN 的旧摘录待接入同步。总览无 AI 栏/入口，任务页可三栏。

| 入口 | 职责 |
| --- | --- |
| src/main.tsx | Pearl CSS/主题装配与预览/对比入口 |
| src/App.tsx | 组合公共 AppShell，传入患者上下文、导航和 AI 演示状态 |
| src/Pages.tsx | DashboardLayout 与控件组成的任务内容 |
| src/record.ts | Zod 核对校验与实例内虚构仓库；不接存储或网络 |
| src/demo-session.tsx | Query 已保存快照/提交；表单草稿由 App 的 RHF 独立持有 |
| src/Charts.tsx | 进入指标页按需加载 Recharts 完整趋势；使用 Pearl 变量，不定义临床规则；总览微图保留原生 SVG |
| src/fixture.ts | 完全虚构内容 |
| src/pages.css | 页面内容编排；不能定义或覆盖公共壳、Dock 或主题 |
| src/Comparison.tsx / src/comparison.css | 与 5173 当前产品按相同视口并排 |
| vite.config.ts | @pearl 仅映射共享 index.ts；去重 React/DOM/Aria、隔离 .vite-cache；5190 本机入口 |
| package.json / node_modules | 使用相邻 Demo 的工具链和锁文件；node_modules 是共享链接 |
| README.md | 运行与验证 |
| DESIGN-AUDIT.md | 整理前核对的历史入口 |

无后端、认证、OCR、LLM 或患者持久化。新增入口或依赖变化更新地图；运行 `npm run check` 与构建，并验证实际桌面/手机交互。不得从历史快照导入组件、CSS 或运行代码。
