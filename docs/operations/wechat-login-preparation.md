# 微信登录接入准备

核验日期：2026-10-25。当前主产品为 Web/PWA，后端为上海自托管 Supabase；微信与手机号未接入，登录页隐藏入口。当前优先完成邮箱认证，微信后续优先评估网站扫码；公众号、原生 App 与小程序的主体、费用和区别见[认证手册](authentication.md)。本文件保留服务适配与申请准备，不代表已部署，也不要求本轮启动小程序。

## 小程序登录合同（后续独立实现）

`wx.login` 获取一次性 code，由上海登录函数使用固定服务端 AppID 调用微信 code2Session。openid 仅作微信外部标识；用非 Data API 暴露的私有表保存 `(appid, openid) → auth.users.id`，业务表仍使用 UUID 和现有 RLS/RPC。

拟由服务端通过 Supabase Admin `generateLink` 和 `verifyOtp` 签发正式、可刷新会话，小程序用 SDK `auth.setSession` 恢复；该方案仍需目标版本与真实微信验收。登录函数不自行签 JWT，不信任客户端提交的 openid/UUID，不根据 user_metadata、昵称或相似邮箱绑定账号。session_key、AppSecret、service-role key 不下发客户端；返回会话的响应不缓存。首次登录并发必须保持唯一映射，清理仅限本次创建但未绑定的候选用户；账号删除同时清理私有映射。不能借新接入清理旧匿名或邮箱账户及病历。

不同 AppID 的 openid 不能直接比较；保存 `(appid, openid)`，仅在实际返回 unionid 时按同一开放平台范围关联微信身份。绑定已有邮箱或旧匿名账户时须先证明原账号控制权，再完成微信授权并保留原 Supabase uid；不按昵称、头像或未经验证的联系方式合并。出现 unionid 后也不能直接更换已有身份标识而产生第二个账户。依据：[微信 OpenID/UnionID](https://pay.wechatpay.cn/doc/v3/partner/4012081935)。

可参考 MIT 的 [supabase-mp-js](https://github.com/vibeunion/supabase-mp-js) 的 wx.request/storage 与 setSession 适配；只参考其使用 generateLink/verifyOtp 的示例，不采用旧示例的手签 JWT 或可由用户修改的身份映射。

## 小程序配置和本人操作（未执行）

以下为后续申请/实现材料，变量与路径是准备约定，不表示当前服务器已经配置；2026-10-06 的未收到 AppID/AppSecret 记录不是后台现状核验，本轮未登录平台。

| 项目 | 填写/操作位置 | 当前状态 |
| --- | --- | --- |
| 小程序 AppID（公开编号） | 微信公众平台与开发者工具项目配置 | 待本人注册账号或提供已有 AppID |
| 小程序 AppSecret | 服务器 `/opt/firefly-supabase/functions.env` 的 `WECHAT_MINIPROGRAM_APP_SECRET` | 仅私有配置，不发聊天、不放 VITE_ 或 Git |
| 服务端固定 AppID | 同一私有配置的 `WECHAT_MINIPROGRAM_APP_ID` | 不由客户端选择 |
| 请求域名 | 微信公众平台开发设置的 request 合法域名 | 新 API 域名实名、ICP备案、HTTPS 完成后配置；当前预研 Tunnel 入口不能视为已具备微信上线条件 |
| 主体、管理员和体验成员 | 本人微信公众平台账号 | 实名、人脸/扫码及验证码由本人办理 |
| 小程序备案/类目/隐私指引 | 平台申请 | 以登录后病历/OCR真实范围填写；不得填成诊疗、公开 AI 解读或收费会员 |

域名购买后仍须完成适用的实名、备案、HTTPS 与合法域名配置；购买成功不等于可以发布小程序。个人小程序不能用 web-view 包装现有网站；小程序需独立实现与真机验收，不由 Web/PWA 构建自动获得。

## 网页扫码登录另行申请

网页微信扫码需要已审核的网站应用、独立 AppID/AppSecret 与 `snsapi_login` 权限，不能使用小程序凭据代替。当前网页入口隐藏，Cloudflare 协议适配只是预研，未随腾讯前端部署；腾讯运行环境需要单独接入、配置和验收。迁入腾讯云时，微信授权码应使用数据库事务原子消费，不能把 KV 的读后删除当成一次性凭据的并发保护。

腾讯客服官方[网站应用创建指引](https://kf.qq.com/faq/170824QzAb2m170824e6Bfm2.html)已明确：**2026-09-14 起不再支持个人主体创建应用**。旧文档允许个人申请的描述不再适用于新建网站应用；已有应用权限需后台单独核验。申请前需确定合资格主体、开发者认证、网站信息登记表、ICP备案和授权回调域；备案主体与开放平台主体不一致时准备备案授权材料。

大陆开放平台开发者认证的官方流程图标为 **300 元/次**，官方当前说明认证成功后无需年审；不是所有微信渠道通用的“每年 300 元”。公众号认证、小程序认证和行业资质分别核验，具体费用、材料及未决项集中见认证手册。官方来源：[认证流程与费用](https://kf.qq.com/faq/170824URbmau170824r2uY7j.html)、[认证后无需年审](https://kf.qq.com/faq/170824n2ueyu170824vemma2.html)（核验日期 2026-10-25）。

## 后续验收顺序

Web 优先：主体与应用审核 → 回调域/HTTPS → 腾讯环境服务端协议适配 → Supabase 正式 session → 同 uid、首次并发、取消/失败、code 重放、刷新/退出与跨账号隔离。服务端保留 Supabase OAuth state/PKCE，短期桥接凭据不进入前端配置；未完成真实验收前继续隐藏入口。既有 Google 与邮箱身份不因微信预研改变。

若后续另行开展小程序：

1. 实现私有映射、受限服务端 RPC、登录函数与小程序客户端，先用合成响应检查缺配置、微信失败、code 重放、并发首登、UID 不一致、刷新/注销与错误脱敏。
2. 使用本人小程序开发/体验环境验证真正的 wx.login、code2Session、Supabase Session 和跨账号隔离；不使用真实病历。
3. 实名/备案域名配置后，在真机验证 HTTPS、合法域名、隐私授权、登录与资料读取，保存平台审核和运行证据。

技术参考（保留 2026-10-06 查询记录，接入时按目标版本复核）：[微信登录流程](https://developers.weixin.qq.com/miniprogram/dev/framework/open-ability/login.html)、[网络配置](https://developers.weixin.qq.com/miniprogram/dev/framework/ability/network.html)、[个人 web-view 限制](https://developers.weixin.qq.com/miniprogram/dev/component/web-view.html)、[网页微信登录](https://developers.weixin.qq.com/doc/oplatform/Website_App/WeChat_Login/Wechat_Login.html)、[网站应用审核规范](https://developers.weixin.qq.com/doc/oplatform/Website_App/operation.html)、[Supabase generateLink](https://supabase.com/docs/reference/javascript/auth-admin-generatelink)、[verifyOtp](https://supabase.com/docs/reference/javascript/auth-verifyotp)。主体新规则以上述腾讯客服公告为准。
