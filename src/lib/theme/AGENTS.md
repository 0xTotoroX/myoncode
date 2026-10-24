# src/lib/theme/
> L2 | 父级: [AGENTS.md](../AGENTS.md)

成员清单
context.ts: 独立于热更新组件图的主题Context身份与类型；偏好状态仍由父级theme.tsx管理。
tokens.ts: 正式产品现有表面、内容宽度与导航留白变量；颜色从 accent.ts 统一派生，按钮/正文角色与临床状态色独立。新设计以根 DESIGN.md 为准，不保留旧参考来源的固定布局要求
tokens.test.ts: 当前变量、双主题、字体和八强调色/临床状态回归；行为与可读性继续保留，旧外观断言不冻结新的布局或几何。

法则: 颜色先命名再使用，页面不直接发明 hex，主题切换先改 token 再改组件。

[PROTOCOL]: 结构或契约事实变化时更新本文；仅在父级描述受影响时检查父级 AGENTS.md，已加载且未变化的内容不重读。
