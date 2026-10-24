## Purpose

定义知见 / MyOncode 的导航、任务上下文、认证入口与共享交互边界。2026-10-24 用户授权从原内容出发重规划设计；解除“三类页面”、复刻设计稿、可拖拽侧栏、固定顶部/底部导航、居中登录弹层和组件树等旧限制。页面形态由根 DESIGN.md 的当前决定管理。

## Requirements

### Requirement: 导航承接完整产品能力
系统 SHALL 让用户找到整理、病历、指标、症状、随访、总览、模型、设置及受控分享与导出等现有能力，不因重构删除功能或伪造可用能力。

#### Scenario: 重新组织页面与导航
- **WHEN** 新设计改变导航位置、页面分组或路由分工
- **THEN** 系统 MAY 重新组合页面与展示组件
- **AND** 已有外部深链接 SHALL 保持可达，或提供保留患者与任务上下文的兼容入口
- **AND** 相关页面 SHALL 使用一致导航、明确当前任务与可返回路径

### Requirement: 认证和会话行为不依赖登录外观
系统 SHALL 保留实际可用的邮箱登录、注册、密码恢复、Google 和匿名会话，以及隐私和错误处理。入口可采用页面、弹层或其他经确认的形式，不固定海岸背景、八章叙事、CTA 数量或表单顺序。

#### Scenario: 改变登录呈现
- **WHEN** 用户打开、关闭或切换认证界面
- **THEN** 仅呈现变化 SHALL NOT 意外提交认证请求或清除已输入字段
- **AND** 真实认证成功、待确认、失败和恢复状态 SHALL 保持可区分
- **AND** 尚未接通的登录渠道 SHALL 不伪装为可用

### Requirement: 输入与人工核对保持真实状态
系统 SHALL 区分输入、识别、待核对、保存中、已保存与失败；主要操作的含义与目标 SHALL 清楚，不能用多个不同名称触发同一不明确动作。

#### Scenario: 重新安排上传和核对
- **WHEN** 页面重新安排输入区、原文、核对字段和保存动作
- **THEN** 人工确认前的新提取结果 SHALL 保持草稿
- **AND** 文件、文本与字段更正 SHALL 绑定当前患者和当前任务
- **AND** 失败 SHALL 保留可恢复输入，不触发跨患者保存

### Requirement: 展示结构与领域行为分离
系统 SHALL 将认证、持久化、模型调用、错误恢复和身份隔离与视觉组件分离。共享基础组件按新设计维护，不强制继承旧 system/workspace/record 组件的形状或文件分工。

#### Scenario: 替换展示组件
- **WHEN** 旧组件不适合新结构
- **THEN** 系统 MAY 重写其展示与交互组织
- **AND** 字段映射、队列、事务、权限和错误行为 SHALL 由对应服务与行为测试继续覆盖

### Requirement: 真实数据与演示会话保持隔离
系统 SHALL 明确区分用户数据与虚构 Demo，不把空账户导航自动替换为演示病历。

#### Scenario: 没有自有病历
- **WHEN** 用户尚无自己的病历
- **THEN** 系统 SHALL 提供真实空态及开始整理或选择患者的适当操作
- **AND** 系统 SHALL NOT 把 Demo 记录显示为该用户的病历

#### Scenario: 模式内导航
- **WHEN** 用户在公开 Demo 内导航
- **THEN** 页面 SHALL 保持演示内存会话，不跳到受保护真实账户数据
- **AND** 退出 Demo SHALL 是明确操作

### Requirement: 共通工具保持可用与任务独立
系统 SHALL 保留主题、语言、音乐及公开说明等已存在的能力；其位置和显隐层级按新设计安排。

#### Scenario: 使用共通工具
- **WHEN** 用户切换主题、语言或音乐
- **THEN** 当前输入、患者上下文及音乐播放状态 SHALL 按各自合同保持，不触发认证或业务写入
- **AND** 控件 SHALL 有可理解的标签、键盘支持和必要状态反馈

### Requirement: 导出反映用户选择的完整记录
系统 SHALL 在可识别的患者与内容上下文提供导出。入口不限制在某个旧布局或视图内，但不能悄悄更改所导出的内容。

#### Scenario: 视图切换后导出
- **WHEN** 用户切换档案、表格或治疗图后打开导出
- **THEN** 系统 SHALL 明确导出对象并保留记录完整性，不把当前局部视图误作完整病历


### Requirement: Task-oriented patient navigation
The system SHALL organize the product around current-patient overview, medical record, treatment, lab metrics and follow-up, with a separate add-information action and access to all records and account settings.

#### Scenario: Canonical and compatible entries
- **WHEN** a user opens `/home`, `/patients`, `/add`, `/record/:id/treatment` or the existing `/app` and `/dashboard` deep links
- **THEN** the relevant product task SHALL be reachable without silently selecting a different write target
- **AND** record, lab and symptom links SHALL retain the explicit patient context
- **AND** completed authentication SHALL enter `/home`

### Requirement: Session drafts and safe task changes
The system SHALL preserve one in-memory intake task during navigation within the same account or Demo session, and warn before losing unsaved work.

#### Scenario: Return with no draft
- **WHEN** the user returns to add information for the same patient after another page changes that record
- **THEN** the latest saved record SHALL be loaded before further edits

#### Scenario: Return with an older draft
- **WHEN** a retained draft's saved source differs from the latest record
- **THEN** the draft SHALL remain available for reading
- **AND** saving SHALL be blocked until the user resolves or discards the old task; no silent overwrite is allowed

#### Scenario: Leave, sign out or change mode
- **WHEN** a user changes the patient of an unfinished task, crosses into Demo, signs out or reloads with unsaved information
- **THEN** an appropriate confirmation or browser leave warning SHALL protect the draft
- **AND** an in-flight write SHALL NOT offer a discard action while it can still complete
- **AND** these in-memory drafts SHALL NOT be presented as cross-refresh or cross-device persistence
