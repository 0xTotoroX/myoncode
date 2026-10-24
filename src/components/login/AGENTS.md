# src/components/login/
> L2 | 父级: [AGENTS.md](../AGENTS.md)

成员清单
types.ts: 登录展示层类型边界，定义 AuthMode、AuthMethod、AuthFeedback、LoginPageViewProps 与内部 V3LoginProps
skins.ts: 认证卡样式，复用全局主题变量
auth-copy.ts: 认证模式文案选择器，从共享 copy 真相源派生登录、注册、重置密码标题与动作文案
auth-card.tsx: 认证卡展示邮箱、Google 可用性、匿名会话、隐私入口与反馈态；未接入的手机/微信控件不渲染，不触碰 Supabase
login-entry-view.tsx: 简短产品介绍、直接登录表单、主题/语言/音乐/公开说明与源码/隐私入口；不调用业务 API。

auth-card.dom.test.tsx: components/login 的认证卡 DOM 测试，验证受控输入回调、表单提交回调、提交禁用态、反馈块渲染与重置模式切换入口。


法则: facade 对外稳定；展示与认证状态分离，AuthCard 只接收 route 提供的状态和动作。

[PROTOCOL]: 结构或契约事实变化时更新本文；仅在父级描述受影响时检查父级 AGENTS.md，已加载且未变化的内容不重读。

当前登录展示为PearlLoginView，login.css负责单表单/介绍的响应式排列；skins.ts已无消费者，F阶段归档退出。公共页使用ProductPublicLayout，认证动作仍由route负责。
