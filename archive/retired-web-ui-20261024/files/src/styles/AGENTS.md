# src/styles/
> L2 | 父级: [AGENTS.md](../AGENTS.md)

成员清单
pearl-bridge.css: 有限期旧 ff token 到 Pearl 角色的映射；消费者迁移后删除，不添加第二套主题。
product.css: 顶部/手机底部导航、更多菜单、输入容器、焦点与手机化验逐字段布局；不改变导出布局。
motion.css: 正式产品现有 transform/opacity 进入、指针 hover、press/tab/icon 反馈及 reduced-motion；具体形式随设计演进，保留减少动态、资源清理与交互可用性。旧登录滚动叙事专用样式已归档
motion.test.ts: 共享产品动效合同回归测试，验证 reduced-motion、性能和组合边界；不冻结旧动效时长、幅度或选中态形状

法则: 正式产品动效集中命名，组件只挂语义类；设计评审板不进入产品样式依赖。

material.css: v0.6 薄玻璃按钮与低饱和卡片、单层边界、实色和 reduced-motion 回退。

[PROTOCOL]: 结构或契约事实变化时更新本文；仅在父级描述受影响时检查父级 AGENTS.md，已加载且未变化的内容不重读。
