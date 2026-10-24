## Purpose

定义知见 / MyOncode 的邮箱确认、登录与密码恢复、Google OAuth、纯 Demo 访客入口、旧匿名会话兼容、隐私门控和账户隔离行为。

2026-10-25：本基线同步当前本地实现，不代表已部署。隔离环境八项真实 Auth/SMTP 检查通过，上海 SMTP 尚未配置；外部邮箱、手机号与微信的实际接入边界见[认证手册](../../../docs/operations/authentication.md)。

## Requirements

### Requirement: 邮箱登录
系统 SHALL 支持用户通过邮箱和密码注册、登录，使用 Supabase Auth 邮箱认证流程，并在公开 `/login` 页面直接展示与当前认证模式一致的表单。

#### Scenario: 登录模式显示一致
- **WHEN** 未登录用户访问 `/login` 并处于登录模式
- **THEN** 页面 SHALL 直接显示邮箱和密码表单，无需先打开认证弹层
- **AND** 表单标题、主按钮、辅助文案 SHALL 表达登录语义
- **AND** 系统 SHALL NOT 在登录模式中显示注册主动作标题

#### Scenario: 注册模式显示一致
- **WHEN** 用户在登录页切换到注册模式
- **THEN** 表单标题、主按钮、辅助文案 SHALL 全部表达注册语义
- **AND** 系统 SHALL NOT 同时显示注册动作和登录标题的混合状态

#### Scenario: 注册等待邮箱确认
- **WHEN** 用户提交注册表单且 Supabase 成功返回用户但未返回有效 session
- **THEN** 系统 SHALL 显示查收确认邮件的成功等待状态，并清除密码字段
- **AND** 系统 SHALL 返回登录模式并提供确认邮件重发入口，不进入真实工作区
- **AND** 系统 SHALL 显式使用公共 `/auth/callback` 作为确认落点
- **AND** 邮箱确认 SHALL 保持开启，系统 SHALL NOT 把未返回 session 当作注册失败或要求关闭确认

#### Scenario: 兼容注册返回有效会话
- **WHEN** Supabase 注册响应确实包含有效 session
- **THEN** 系统 SHALL 按本次认证成功处理，清除密码并替换当前历史记录进入 `/home`
- **AND** 此兼容分支 SHALL NOT 成为关闭邮箱确认或要求注册立即返回 session 的部署前提

#### Scenario: 重发确认邮件
- **WHEN** 注册等待确认或登录返回 `email_not_confirmed`，且表单邮箱仍是该待确认邮箱
- **THEN** 系统 SHALL 提供重发动作，调用 Supabase `resend({ type: 'signup' })` 并指定 `/auth/callback`
- **AND** 系统 SHALL 展示发送结果，发送中防止重复提交，限流或服务失败时允许稍后重试

#### Scenario: 邮箱登录成功
- **WHEN** 用户输入已确认邮箱和正确密码，Supabase 认证成功
- **THEN** 系统 SHALL 使用真实 Supabase session，并替换当前历史记录进入 `/home`
- **AND** 系统 SHALL NOT 因旧会话存在而把本次待确认注册或失败请求当作成功

#### Scenario: 邮箱登录失败
- **WHEN** 用户输入错误的邮箱或密码
- **THEN** 系统 SHALL 展示可读错误信息
- **AND** 系统 SHALL NOT 暴露账户存在性、密码校验细节或后端原始错误

#### Scenario: 邮箱未确认
- **WHEN** Supabase 登录返回 `email_not_confirmed`
- **THEN** 系统 SHALL 提示先确认邮箱并允许重发，不将其显示成密码错误

#### Scenario: 邮箱认证限流与服务故障
- **WHEN** 注册、登录、重发或请求找回密码返回 429、邮件/请求限流代码、5xx 或 `unexpected_failure`
- **THEN** 系统 SHALL 区分限流与服务故障，提示稍后重试或服务暂不可用
- **AND** 系统 SHALL NOT 把这些失败显示成邮箱或密码错误

### Requirement: 邮件回调与 PKCE 兼容
系统 SHALL 支持邮箱确认与密码恢复的 `token_hash` 链接，并保留既有 PKCE `code` 回调兼容；回调失败不得被浏览器已有 session 掩盖。

#### Scenario: 跨浏览器邮箱确认
- **WHEN** 用户在没有原 PKCE verifier 的浏览器打开有效 `/auth/callback?token_hash=…&type=email` 链接
- **THEN** 系统 SHALL 调用 Supabase `verifyOtp` 验证 `token_hash` 和 `type=email`
- **AND** 取得有效 session 后 SHALL 替换当前历史记录进入 `/home`

#### Scenario: 跨浏览器密码恢复
- **WHEN** 用户在没有原 PKCE verifier 的浏览器打开有效 `/auth/reset-password?token_hash=…&type=recovery` 链接
- **THEN** 系统 SHALL 调用 Supabase `verifyOtp` 验证 `token_hash` 和 `type=recovery`
- **AND** 改密表单 SHALL 只使用本次恢复链接取得的账号与凭据

#### Scenario: 既有 PKCE 回调
- **WHEN** 合法回调携带 `code` 且浏览器具有相应 PKCE verifier
- **THEN** 系统 SHALL 使用 `exchangeCodeForSession()` 完成兑换
- **AND** 同一客户端同一回调的重复渲染 SHALL 复用兑换结果，不重复消费凭据

#### Scenario: 拒绝错误或混合邮件参数
- **WHEN** 回调包含 query/fragment 错误、邮件参数缺少 `token_hash` 或类型不匹配、混合 `code` 与邮件参数，或凭据验证失败
- **THEN** 系统 SHALL 显示可读失败反馈而不是进入工作区或改密表单
- **AND** 系统 SHALL NOT 使用保留的其他 session 代替本次失败的兑换
- **AND** 系统 SHALL NOT 暴露链接 token 或后端原始敏感错误

### Requirement: 密码重置入口
系统 SHALL 为邮箱密码用户提供真实密码重置入口，并使用 Supabase Auth 的 password reset 能力。

#### Scenario: 密码重置模式显示一致
- **WHEN** 用户从登录模式进入密码重置模式
- **THEN** 表单标题、主按钮、辅助文案 SHALL 表达密码重置语义
- **AND** 系统 SHALL 只要求用户输入邮箱

#### Scenario: 请求密码重置
- **WHEN** 用户提交密码重置请求
- **THEN** 系统 SHALL 调用 Supabase `resetPasswordForEmail()`
- **AND** 系统 SHALL 提供中性反馈，说明如果该邮箱已注册则会发送重置邮件
- **AND** 系统 SHALL NOT 暴露该邮箱是否存在

#### Scenario: 密码重置配置错误
- **WHEN** Supabase 拒绝密码重置请求或 redirect URL 配置无效
- **THEN** 系统 SHALL 显示可读失败反馈
- **AND** 系统 SHALL NOT 显示后端原始错误或敏感配置值

#### Scenario: 从邮件设置新密码
- **WHEN** 用户打开有效重置邮件链接
- **THEN** 系统 SHALL 在独立 `/auth/reset-password` 路由等待回调和会话初始化完成，再显示当前邮箱、新密码与确认字段
- **AND** 提交 SHALL 调用 Supabase `updateUser({ password })`，成功后清除密码并提供明确反馈
- **AND** 改密请求 SHALL 绑定该恢复回调取得的凭据，其他标签或窗口切换登录账号不得改变目标身份或被此次恢复流程覆盖

#### Scenario: 新密码校验与重试
- **WHEN** 用户在有效恢复表单提交新密码
- **THEN** 系统 SHALL 校验至少六位且两次输入一致，提交期间防止重复请求
- **AND** 写入失败 SHALL 保留可重试表单；成功后清除两次密码并提供进入 `/home` 的路径
- **AND** 链接或账号发生变化后，旧表单的迟到提交结果 SHALL NOT 更新当前界面

#### Scenario: 重置链接错误优先于旧会话
- **WHEN** 重置链接无效或初始化失败，但浏览器仍保留其他账户的 session
- **THEN** 系统 SHALL 显示链接错误而不是提供旧账户的改密表单
- **AND** 回调的 query 和 fragment 错误、返回的业务错误均 SHALL 可见，不无限等待

### Requirement: Google OAuth 登录
系统 SHALL 在 Google provider 配置完成后提供真实 Google OAuth 登录入口。

#### Scenario: Google provider 可见
- **WHEN** Google OAuth 在本环境中被配置为可用
- **THEN** 登录页 MAY 展示 Google 登录入口
- **AND** 该入口 SHALL 表达真实可用的 OAuth 登录，而不是禁用占位

#### Scenario: Google provider 暂不可用
- **WHEN** 部署环境明确关闭尚未验收通过的 Google provider
- **THEN** 登录页 SHALL 禁用该入口并显示暂不可用
- **AND** 系统 SHALL NOT 调用 OAuth；邮箱登录、访客 Demo 和旧匿名会话按各自状态继续工作

#### Scenario: Google 登录启动
- **WHEN** 用户触发 Google 登录入口
- **THEN** 系统 SHALL 调用 Supabase `signInWithOAuth()` 并使用 `google` provider
- **AND** 系统 SHALL 使用公共 `/auth/callback` 作为 OAuth 回调落点，避免受保护路由在 session 恢复前丢弃回调参数
- **AND** 系统 SHALL 请求 Google 显示账号选择器，避免浏览器复用上一次 Google 会话而跳过家庭成员身份选择
- **AND** OAuth 回调成功后 SHALL 进入统一 session 恢复路径并跳转 `/home`

#### Scenario: Google 首次登录即注册
- **WHEN** 用户从登录模式或注册模式触发 Google OAuth
- **THEN** 系统 SHALL 将 Google OAuth 作为统一登录/注册入口处理
- **AND** 已存在的 Supabase Google 身份 SHALL 恢复同一个用户 uid 并读取该 uid 绑定的数据
- **AND** 尚不存在的 Google 身份 SHALL 在第一次成功 OAuth 回调后创建新的 Supabase 用户

#### Scenario: Google provider 未配置
- **WHEN** Google OAuth 在本环境中尚未配置
- **THEN** 系统 SHALL NOT 将 Google 展示为可用主认证动作

### Requirement: 未启用社交登录不得伪装成入口
系统 SHALL 只展示真实可用的认证入口，并只通过 Supabase Auth provider 建立 OAuth session；不得把未接通 provider 放在主路径里制造可用错觉，也不得伪造登录成功或自建微信 session。

#### Scenario: 微信 provider 未接通
- **WHEN** 微信登录未完成微信平台配置、Supabase provider 配置、回调域名或 session 恢复验证
- **THEN** 系统 SHALL 隐藏微信登录入口
- **AND** 系统 SHALL NOT 创建本地用户、伪造 session、保存微信 token 或把用户手动送入真实工作区

#### Scenario: 第三方入口禁用态
- **WHEN** 任意第三方 provider 只作为未来计划存在
- **THEN** 系统 SHALL 隐藏该入口或明确标记为不可用
- **AND** 系统 SHALL NOT 让它看起来像当前可点击的主登录方式

### Requirement: 访客体验与旧匿名会话兼容
系统 SHALL 将新访客入口导向独立 Demo，不创建 Supabase 用户；已有匿名用户的 uid、session 和病历归属 SHALL 保留。

#### Scenario: 新访客进入 Demo
- **WHEN** 用户在登录、注册或密码重置模式触发访客体验
- **THEN** 系统 SHALL 通过原生链接整页导航到 `/demo/home`
- **AND** 系统 SHALL NOT 调用 `signInAnonymously()`、创建 uid 或建立 Supabase session

#### Scenario: 既有匿名会话继续使用
- **WHEN** 浏览器保留有效的历史 Supabase 匿名会话
- **THEN** 系统 SHALL 按原会话恢复和认证守卫读取同一 uid 下的数据
- **AND** 新访客入口的改变 SHALL NOT 删除、迁移旧匿名 uid/病历或强制用户退出

#### Scenario: 旧匿名用户数据隔离
- **WHEN** 既有匿名用户读取或创建患者记录
- **THEN** 记录的 user_id SHALL 为该匿名用户的 uid，RLS 策略同等生效，其他用户不可访问

#### Scenario: Demo 不清除真实凭据
- **WHEN** 用户进入或退出 Demo
- **THEN** 系统 SHALL NOT 清除浏览器保留的真实账户凭据
- **AND** Demo SHALL 只使用虚构资料与跨页内存状态，不挂载 AuthProvider、不初始化 Supabase、不读写真实账户或病历
- **AND** 刷新、重置或退出 Demo SHALL 丢弃演示修改，不修改原账户数据

### Requirement: 首次使用显示隐私条款
系统 SHALL 在用户首次进入正式功能时展示隐私条款门控，用户确认后方可继续使用，并与独立隐私页共享同一份文案真相源；公开认证页面和独立 Demo 按各自边界放行。

#### Scenario: 首次使用隐私条款展示
- **WHEN** 用户首次访问正式功能（本地无已确认记录）
- **THEN** 系统 SHALL 在进入主功能前展示隐私条款门控，包含数据使用说明，并阻塞主功能导航

#### Scenario: 用户拒绝隐私条款
- **WHEN** 用户拒绝或关闭隐私条款而未确认
- **THEN** 系统 SHALL 不允许用户进入主功能，停留在隐私条款门控状态

#### Scenario: 已确认用户不重复展示
- **WHEN** 用户已确认过隐私条款（本地有确认记录）
- **THEN** 系统 SHALL 跳过隐私条款门控，直接进入主界面

#### Scenario: 门控与独立隐私页共用同一文案来源
- **WHEN** 用户在首次门控与独立隐私页之间切换查看说明
- **THEN** 两处内容 SHALL 受同一真相源约束，不得出现摘要与条款边界相互漂移

#### Scenario: 公开认证与隐私入口放行
- **WHEN** 用户访问 `/login`、`/auth/callback`、`/auth/reset-password` 或 `/privacy`
- **THEN** 系统 SHALL 允许直接完成认证或查看条款，不以尚未确认隐私门控阻断这些入口
- **AND** 此放行 SHALL NOT 解除正式功能的隐私门控

### Requirement: Session 持久化
系统 SHALL 在用户关闭并重新打开浏览器后保持登录状态，直到用户主动退出。

#### Scenario: Session 自动恢复
- **WHEN** 已登录用户关闭浏览器后重新打开应用
- **THEN** 系统 SHALL 自动恢复 Supabase session
- **AND** 已认证用户正常访问 `/login` SHALL 被导向 `/home`
- **AND** 带认证错误或显式找回密码模式的入口 SHALL 保留对应反馈与表单，不被旧会话掩盖

#### Scenario: 不展示未实现的记住我控制
- **WHEN** 系统没有实现可切换的 session 持久化策略
- **THEN** 登录表单 SHALL NOT 展示可交互的 `记住我` 控件

#### Scenario: 主动退出登录
- **WHEN** 用户点击退出登录
- **THEN** 系统 SHALL 调用 Supabase Auth signOut，清除本地 session，跳转到登录页

### Requirement: 手机登录启用边界
系统 SHALL 在短信服务、防刷策略和成本策略完成前隐藏手机登录入口，不得发起真实短信认证。

#### Scenario: 未接入手机模式不显示
- **WHEN** 用户访问当前登录页
- **THEN** 系统 SHALL NOT 显示手机模式切换、手机号输入、验证码输入或发送验证码动作
- **AND** 邮箱、Google 可用性与访客入口 SHALL 按各自合同呈现

#### Scenario: 手机短信不被调用
- **WHEN** 手机登录尚未接入
- **THEN** 系统 SHALL NOT 调用 Supabase Phone OTP 发送能力
- **AND** 系统 SHALL NOT 调用 Supabase Phone OTP 验证能力
- **AND** 系统 SHALL NOT 生成 phone identity

### Requirement: 微信登录启用与服务适配边界
系统 SHALL 在微信开放平台、Supabase provider、回调域名与 session 恢复完成 live verification 前隐藏微信登录入口，不得发起真实微信 OAuth。

#### Scenario: 未接入微信不显示
- **WHEN** 用户打开认证界面并查看社交入口
- **THEN** 系统 SHALL NOT 显示微信登录入口或 `敬请期待` 占位

#### Scenario: 微信 OAuth 不启动
- **WHEN** 微信登录尚未接入
- **THEN** 系统 SHALL NOT 调用 Supabase `signInWithOAuth()` 的微信 provider
- **AND** 系统 SHALL NOT 读取前端 provider id 来决定微信入口是否可点击
- **AND** 系统 SHALL NOT 为微信跳转公共 callback 或手动进入真实工作区

#### Scenario: 微信 provider 兼容性预研
- **WHEN** 微信原始 OAuth2 端点不能满足 Supabase custom provider 的标准 OAuth2/OIDC code exchange、userinfo 或 identity mapping 要求
- **THEN** 未来恢复微信登录前 SHALL route WeChat through a server-side standard OAuth2 adapter before enabling the provider
- **AND** 系统 SHALL NOT put WeChat AppSecret, adapter signing keys, or provider client secrets into frontend-exposed Vite variables

#### Scenario: 微信 adapter 短时桥接预研
- **WHEN** Supabase custom provider calls the WeChat adapter
- **THEN** adapter SHALL preserve Supabase OAuth `state` and PKCE parameters while sending the user to WeChat QR login
- **AND** adapter SHALL consume authorization codes once
- **AND** adapter SHALL store only short-lived state/code/access-token bridge records
- **AND** adapter SHALL return userinfo with a stable `sub` derived from WeChat `unionid` when available, otherwise from current application `openid`

#### Scenario: 微信首次登录即注册
- **WHEN** 未来用户首次通过微信 OAuth 完成授权
- **THEN** 系统 SHALL 由 Supabase Auth 创建新的用户 uid
- **AND** 新用户业务数据 SHALL 绑定该 Supabase uid

#### Scenario: 微信再次登录恢复同一用户
- **WHEN** 未来用户再次使用同一微信身份完成授权
- **THEN** 系统 SHALL 恢复同一个 Supabase 用户 uid
- **AND** 系统 SHALL 读取该 uid 绑定的原有业务数据

#### Scenario: 微信 OAuth 失败
- **WHEN** 未来微信授权取消、回调错误、provider 配置错误或 code exchange 失败
- **THEN** 系统 SHALL 显示可读失败反馈
- **AND** 系统 SHALL 提供回到登录入口的路径
- **AND** 系统 SHALL NOT 暴露 OAuth code、token、AppSecret 或后端原始敏感错误

### Requirement: 多身份数据隔离
系统 SHALL 将邮箱、Google、旧匿名会话和未来微信会话都收敛到 Supabase `user.id`，并以当前 session 的 `auth.uid()` 隔离业务数据；手机与微信身份在未接入阶段 SHALL NOT 创建，访客 Demo SHALL NOT 作为真实身份。

#### Scenario: 登录成功后使用当前 uid
- **WHEN** 任意认证方式成功得到 Supabase session
- **THEN** 系统 SHALL 使用当前 session 的 Supabase `user.id` 作为唯一用户标识
- **AND** 新建业务数据 SHALL 绑定当前 `auth.uid()`

#### Scenario: 不自动合并不同身份
- **WHEN** 同一自然人分别使用邮箱、Google 或未来微信登录但尚未完成显式账号绑定
- **THEN** 系统 SHALL NOT 自动合并这些 Supabase 用户
- **AND** 系统 SHALL NOT 把一个 uid 下的数据展示给另一个 uid
- **AND** 昵称、头像或未经验证的联系信息 SHALL NOT 作为账号合并依据

#### Scenario: 家庭成员身份不串号
- **WHEN** 同一设备上不同家庭成员使用不同认证身份进入系统
- **THEN** 系统 SHALL 只展示当前 Supabase uid 绑定的数据
- **AND** 系统 SHALL NOT 因浏览器历史 session 或前端缓存读取其他家庭成员的数据

### Requirement: 公开 Demo 不需要认证
系统 SHALL 允许用户在未登录状态访问公开 Demo 路由，同时保持真实工作区、真实病历和真实统计路由的认证保护。

#### Scenario: 登录页提供 Demo 入口
- **WHEN** 未登录用户访问 `/login`
- **THEN** 页面 SHALL 提供可见的 Demo 入口
- **AND** Demo 入口 SHALL 通过原生链接整页导航到 `/demo/home`
- **AND** Demo 入口 SHALL NOT 打开登录弹层或创建 Supabase session

#### Scenario: 未登录访问 Demo
- **WHEN** 未登录用户访问 `/demo/home` 或其他受支持 Demo 路由，包括 `/demo`、`/demo/record`、`/demo/analytics` 与旧深链接
- **THEN** 系统 SHALL 渲染 Demo 模式
- **AND** 系统 SHALL NOT 跳转到 `/login`

#### Scenario: 未登录访问真实工作区
- **WHEN** 未登录用户访问 `/home`、`/add` 或兼容入口 `/app`
- **THEN** 系统 SHALL 跳转到 `/login`

#### Scenario: 未登录访问真实病历
- **WHEN** 未登录用户访问非 Demo 的 `/record/:id`
- **THEN** 系统 SHALL 跳转到 `/login`

#### Scenario: 未登录访问真实统计
- **WHEN** 未登录用户访问非 Demo 的 `/analytics/:id`
- **THEN** 系统 SHALL 跳转到 `/login`

#### Scenario: 分享授权码路由保持公开
- **WHEN** 未登录用户访问 `/share/:code`
- **THEN** 系统 SHALL 继续通过授权码边界加载只读分享页
- **AND** 此行为 SHALL 独立于公开 Demo 路由
