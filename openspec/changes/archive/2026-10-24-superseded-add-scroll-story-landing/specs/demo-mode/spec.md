> 2026-10-24 适用范围更新：本文保留当时的方案与验收记录。旧配色、布局、导航位置、页面形态、组件树和动效数值不再是当前设计约束；新设计按根 DESIGN.md。内容、权限、保存、隐私、可访问性与资源生命周期要求仍按相应行为合同执行。本更新不宣称新设计已实施。

## MODIFIED Requirements

### Requirement: 公开 Demo 不需要认证
系统 SHALL 允许用户在未登录状态访问公开 Demo 路由，同时保持真实工作区、真实病历和真实统计路由的认证保护。

#### Scenario: 登录页不再提供 Demo 入口
- **WHEN** 未登录用户访问 `/login`
- **THEN** 页面 SHALL NOT 提供 Demo 入口 CTA
- **AND** 页面 SHALL 通过滚动叙事章节说明产品能力

#### Scenario: 公开 Demo 路由保持可直接访问
- **WHEN** 未登录用户直接访问 `/demo`、`/demo/record` 或 `/demo/analytics`
- **THEN** 系统 SHALL 正常进入公开 Demo 模式
- **AND** 系统 SHALL NOT 要求创建、恢复或伪造 Supabase session
- **AND** Demo 页面既有提醒、只读语义与数据边界 SHALL 保持不变
