# scripts/
> L2 | 父级: [AGENTS.md](../AGENTS.md)

成员清单
dependency-policy.mjs: 依赖登记解析与宿主/层级检查；不依赖固定库名。
dependency-policy.node.mjs: node:test 验证 provider 替换和宿主隔离。
check-design-system.mjs: AST 检查正式源码、Pearl公共入口与反向依赖，npm run check:design。
check-clinical-workflows.sh: npm run test:database 的唯一入口；在无网络临时 PostgreSQL 容器中执行全部迁移、七份 SQL 行为检查及独立连接并发检查，只使用合成数据。
check-auth-email.mjs: 新建本机 Supabase/PostgreSQL 验证注册、确认重发、登录、改密和匿名禁用；默认 Mailpit 不外发，--smtp-env 仅读仓库外私有配置，向指定自有邮箱发信并验证确认、自选改密和新增密码登录会话；真实模式及 --serve 保留预览至多 30 分钟，真实失败现场保留供排查，只清理本次项目，不连接生产。

[PROTOCOL]: 结构或契约事实变化时更新本文；仅在父级描述受影响时检查父级 AGENTS.md，已加载且未变化的内容不重读。
