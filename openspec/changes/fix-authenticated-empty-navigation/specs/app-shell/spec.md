## MODIFIED Requirements

### Requirement: 指标入口保留真实患者上下文
系统 SHALL 将真实用户的指标入口连接到本人可访问记录；没有当前真实病历时，显示真实空态、选择或不可用状态，不得把用户带到示例数据。固定侧栏位置与禁用项样式属于旧设计。

#### Scenario: 用户点击存在真实病历的统计入口
- **WHEN** 用户在已登录壳层中已有当前真实病历并点击 `统计`
- **THEN** 系统 SHALL 导航到 `/analytics/:id`
- **AND** 系统 SHALL NOT 弹出 `敬请期待` 提示作为该入口的最终行为

#### Scenario: 无真实病历时保持真实空态
- **WHEN** 已认证或匿名用户在 `/app` 中尚无可访问的用户自有病历
- **THEN** 系统 SHALL 让用户理解当前尚无可用指标，可按新结构进入添加或选择病历
- **AND** 不可用的记录操作 SHALL NOT 伪装成成功或使用其他患者资料
- **AND** 系统 SHALL NOT 将该项链接到 `/demo/analytics`、`/analytics/demo` 或任何其他 Demo 路由

#### Scenario: 统计入口激活态
- **WHEN** 用户位于真实指标管理统计页面
- **THEN** 当前指标目的地 SHALL 呈现可识别的选中状态
- **AND** 当前页面 SHALL 有可访问的激活态；位置与形状由新设计决定

### Requirement: 壳层区分真实数据入口与 Demo 入口
系统 SHALL 在应用壳层中明确区分真实用户数据入口和 Demo 入口，避免无记录状态把演示数据伪装成用户自己的病历。

#### Scenario: 无真实病历时导航不进入 Demo
- **WHEN** 已认证或匿名用户在 `/app` 中尚无用户自有病历
- **THEN** 病历和指标入口 SHALL 保持真实用户上下文
- **AND** 页面 SHALL 清楚表达当前没有资料，并提供适合该状态的可达操作
- **AND** 空态布局、入口形式与文案 SHALL 依据新设计，不固定旧空白输入/预览面板
- **AND** 壳层 SHALL NOT 将这两个入口链接到公开 `/demo/*` 路由

#### Scenario: 有真实病历时导航进入真实记录
- **WHEN** 已认证或匿名用户在 `/app` 中已有用户自有病历
- **THEN** 病历导航入口 SHALL 指向 `/record/:id`
- **AND** 指标导航入口 SHALL 指向 `/analytics/:id`

#### Scenario: 公共 Demo 模式保持独立闭环
- **WHEN** 用户位于公开 Demo 模式
- **THEN** 壳层病历和统计入口 SHALL 保持在 `/demo/*` 路由内
- **AND** 只有这些显式 `/demo/*` 入口 SHALL 显示 Demo 标识
- **AND** 壳层 SHALL NOT 使用 `/record/demo` 或 `/analytics/demo` 作为公开 Demo 的模式内导航目标
