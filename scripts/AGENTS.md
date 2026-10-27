# scripts/
> L2 | 父级: [AGENTS.md](../AGENTS.md)

成员清单
dependency-policy.mjs: 依赖登记解析与宿主/层级检查；不依赖固定库名。
dependency-policy.node.mjs: node:test 验证 provider 替换和宿主隔离。
check-design-system.mjs: AST 检查正式源码、Pearl公共入口与反向依赖，npm run check:design。
check-clinical-workflows.sh: npm run test:database 的唯一入口；在对齐正式17.6主版本的无网络临时 PostgreSQL 容器执行全部迁移、七份SQL及独立连接并发检查，仅用合成数据。
check-auth-email.mjs: 新建本机Supabase/PostgreSQL，Auth版本读取Compose并核实；验证注册/重发/登录/改密及新匿名禁用、旧匿名刷新/病历读取。默认Mailpit不外发；--smtp-env显式读取仓库外私有配置，只向指定自有邮箱发信，真实模式不生成旧匿名夹具；真实模式及--serve保留至多30分钟，只清理本轮项目。
preview-clinical-workflow.mjs: 完整临床主流程隔离预览，生成两个合成账户，为主账户植入同源乳腺癌病例，启用当前迁移和Edge函数；Auth/REST固定目标版本并记录镜像，可选--provider-env仅读仓库外私有DeepSeek配置；不发送真实邮件、不导入线上数据，最多保留2小时，停止后只清理本项目。

seed-preview-patient.mjs: 从 src/lib/demo-breast-cancer.json 适配本机病历事务及化验/症状/随访；只允许固定回环地址和空合成账户，不清理现有记录。

[PROTOCOL]: 结构或契约事实变化时更新本文；仅在父级描述受影响时检查父级 AGENTS.md，已加载且未变化的内容不重读。
