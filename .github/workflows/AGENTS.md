# .github/workflows/
> L2 | 父级: [AGENTS.md](../AGENTS.md)

成员清单
ci.yml: 当前主线 CI 工作流，覆盖 main push、main PR opened/edited/synchronize/reopened、Conventional Commits 标题检查、lint、SPA/Node/Cloudflare/Supabase type-check、隔离 PostgreSQL 事务/RLS/配额并发验收、完整测试（PR 不收集覆盖率，main/manual 收集）、build:edgeone 与 Wrangler Pages Functions 本地编译；不重复分支 push CI，不负责部署
cd.yml: 当前主线 CD 工作流，仅在 `v*` tag 或手动触发时构建并发布到腾讯云 Makers（当前项目海外区域），校验待部署 commit 来自 main 且同 SHA 最新完整 main CI 与 validate job 成功；发布串行且不取消进行中的任务

当前已移除旧 Supabase Cloud 发布工作流。上海自托管按运维手册部署；CD 依赖 EDGEONE_PAGES_API_TOKEN，缺失时明确失败。

法则: 工作流名和步骤名直白可查，失败点必须能一眼定位。

[PROTOCOL]: 结构或契约事实变化时更新本文；仅在父级描述受影响时检查父级 AGENTS.md，已加载且未变化的内容不重读。
