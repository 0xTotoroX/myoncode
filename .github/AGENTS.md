# .github/
> L2 | 父级: [AGENTS.md](../AGENTS.md)

成员清单
PULL_REQUEST_TEMPLATE.md: 定义 PR 提交说明、按影响范围选择的增量验证与结果记录、文档同步清单及 Conventional Commits 标题约束
workflows/ci.yml: main push、main PR与手动检查；lint、完整类型、PostgreSQL17.6空库/RLS、完整测试（main/manual另收coverage）和发布形态构建；PR另查标题，不重复触发codex分支push
workflows/cd.yml: GitHub Actions CD 工作流，负责 tag/手动触发的腾讯云 Makers 预构建发布；使用 EDGEONE_PAGES_API_TOKEN，备案前保持海外区域

法则: workflow 先验证再发布，Secrets/Vars 只声明接口不写死敏感值。

[PROTOCOL]: 结构或契约事实变化时更新本文；仅在父级描述受影响时检查父级 AGENTS.md，已加载且未变化的内容不重读。

依赖升级：checkout/setup-node/upload-artifact沿用现有版本；CI用Docker进行数据库检查，并通过wrangler-action本地编译Pages Functions，不安装Supabase CLI、不部署。旧Supabase Cloud发布已移除；上海后端按自托管手册另行部署。CD要求同一SHA的可信main CI成功，本地通过不能替代。
