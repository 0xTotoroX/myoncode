# ops/self-hosted/
> L2 | 父级: [AGENTS.md](../AGENTS.md)

- Caddyfile.example: api.myoncode.com HTTPS 客户端 API 白名单与管理路径拒绝模板，不启动服务。
- Caddyfile.ip.example: 腾讯云公网 IP 的可信 HTTPS 技术验收模板，短期 ACME 证书自动续签；与正式域名入口共用同一数据库。
- docker-compose.proxy.yml: 独立 Caddy 代理、证书持久化与固定镜像，不变更 Supabase 数据卷/回环端口。
- docker-compose.yml: 固定上游容器、网络和挂载；内部auth-email-templates只读提供邮件HTML，Auth依赖健康状态，无新增宿主端口。
- .env.example: 容器环境变量占位模板；新部署默认关闭匿名/手机注册，邮箱确认开启；不修改已有服务器，实际 .env 不提交。
- email/confirmation.html · email/recovery.html: 中文确认/恢复模板，以 token hash 支持跨浏览器；Auth 通过受控模板 URL 获取，需与前端协调启用。
- functions.env.example: 当前 LLM/OCR 的环境模板，迁移密文时保留原加密密钥。
- frontend.env.example: 显式自建预览的公开 Vite 变量模板。
- egress.example.yml: 内部 HTTP 出口到既有 SOCKS5 上游的无凭据示例。
- backup.sh: 私有数据库、角色和 runtime 备份及完成集保留规则。
- check-restore.sh: 在新建的临时库恢复 auth/public/storage 及其 schema 授权，检查登录角色和七类计数，可传期望计数及受信的 SQL 读回断言；仅删除本次创建的库。
- firefly-backup.service: root 权限的备份单次任务。
- firefly-backup.timer: 每日备份与错过补跑。
- freeze-source.sql: 正式切换窗口内对旧库安装事务化阻写 trigger。

部署与恢复步骤统一见 ../../docs/operations/supabase-self-hosted.md。禁止提交实际配置、数据卷或备份。

[PROTOCOL]: 结构或契约事实变化时更新本文；仅在父级描述受影响时检查父级 AGENTS.md，已加载且未变化的内容不重读。
