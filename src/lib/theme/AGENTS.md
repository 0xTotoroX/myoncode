# src/lib/theme/
> L2 | 父级: [AGENTS.md](../AGENTS.md)

成员清单
tokens.ts: OpenDesign 接入后的中性表面、全宽顶栏、内容宽度和导航留白；颜色从 accent.ts 统一派生，按钮/正文角色与临床状态色独立
tokens.test.ts: 内容宽度、双主题、字体和八强调色/临床状态合同；不再锁定已移除的侧栏拖拽几何。

法则: 颜色先命名再使用，页面不直接发明 hex，主题切换先改 token 再改组件。

[PROTOCOL]: 结构或契约事实变化时更新本文；仅在父级描述受影响时检查父级 AGENTS.md，已加载且未变化的内容不重读。
