<!--
[INPUT]: 依赖 README、docs/operations/supabase/README.md、当前 MVP 导出链路与 OpenSpec 11.4 / 11.5 要求。
[OUTPUT]: 提供 Firefly-Isle 上线前浏览器导出验收与 Supabase 安全/可用性复核清单。
[POS]: docs/operations 的发布检查 runbook，给 Commit 11 和正式发布前手动复核使用。
[PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
-->

# MyOncode 发布前检查清单

## 当前入口（2026-10-24）

当前仓库是 `Documents/Projects/myoncode`。本轮只完成本地 Web 迁移和 CI/CD 配置，不执行发布。设计与实际证据见 [INTEGRATION](../design/INTEGRATION.md)；腾讯云目标、后端版本、域名和回滚按 [当前上线操作单](tencent-cloud-cutover.md)与 [自托管手册](supabase-self-hosted.md)核对。

- Node.js 22 + 锁文件；按变更运行增量检查，跨模块/依赖/构建变更运行完整类型、lint、测试和 `npm run build:edgeone`。纯文档不重复产品全测。
- 发布形态的构建同时生成当前源快照、许可与静态壳；构建时不要并行改源码。构建通过不代表外部服务或发布已验收。
- 当前登录后进入 `/home`；添加/提取/核对在 `/add`，旧 `/app` 可达。用同一合成病例验证确认保存、返回/切患者、失败重试、三视图、分享撤销与过期。
- 导出前完成字段保存，检查白色预览与 PDF/PNG 同一患者/同一快照。文件前缀为 `myoncode`；长病历逐页检查断页、单位、阶段检测与备注。实际下载成功与服务端写入分别留证。
- Chrome 与 Safari、手机浏览器触控/键盘/安全区分别验证。窄屏模拟、PWA、Capacitor 真机是不同证据；本轮没有原生/小程序验收。
- PR 运行完整测试，main/manual 运行 coverage；隔离 PostgreSQL 行为检查保留。取消过时 CI，移除同一次 PR 的分支 push 重复触发。现有数据库合同不能因减少测试负担而跳过。
- CD 串行执行；部署 SHA 必须是 main 的祖先，并由 `config/verify-deploy-ci.ts` 证实同一 SHA 的可信 main CI 与 validate job 成功。缺失、失败、跳过、尚未完成或 API 查询失败均停止；不借用其他提交的 CI。
- tag、push、GitHub Release、生产部署和本机安装分别依授权执行；本轮均未执行。不因本地测试通过而修改外部 Secret 或自动发布。

## 历史 MVP 检查与当时证据

以下保留 2026-04-13 的旧 Cloudflare/Gemini 基线，旧域名、文件前缀、wrangler vars 与旧渲染限制不作为当前发布操作步骤。当前流程以上方入口和链接手册为准。

这份清单只服务于一件事：在真正发布 MVP 前，把 11.4 / 11.5 要求变成可重复执行的人工复核步骤。

## 1. 导出跨浏览器验收（11.4）

当前 MVP 的目标浏览器最低要求：

- Chrome（必验）
- Safari（必验）

如果后续发布范围扩大，再补：

- Firefox
- Edge

### 1.1 Chrome 验收项

- 登录 / 匿名进入后可进入 `/app`
- 输入病史后可完成提取、追问、渲染
- inline edit 保存后刷新仍能恢复
- PNG 导出成功，文件名符合 `firefly-{YYYY-MM-DD}.png`
- PDF 导出成功，文件名符合 `firefly-{YYYY-MM-DD}.pdf`
- 导出失败时能看到用户可读错误提示，而不是静默失败

**当前执行结果（2026-04-13, production）**

- `https://firefly.ghibli1024.com` 与 `https://firefly-isle.pages.dev` 均可访问
- 匿名进入成功，可进入 `/app`
- 生产环境提取 → 渲染 → 落库通过
- inline edit 保存后刷新恢复通过
- PNG 导出触发下载，文件名为 `firefly-2026-04-13.png`
- PDF 导出已生成 `application/pdf` blob，文件名为 `firefly-2026-04-13.pdf`

### 1.2 Safari 验收项

按 Chrome 同一套流程复验以下项目：

- `/app` 主链路可用
- PNG 导出成功
- PDF 导出成功
- 失败提示可见

**当前执行结果（2026-04-13, production）**

- 匿名进入成功，可进入 `/app`
- 提取与渲染成功
- PNG 导出成功
- PDF 导出成功

### 1.3 当前已知风险

- `html2canvas` 对复杂 CSS 兼容性有限，尤其要警惕颜色函数与阴影渲染差异
- 当前 dark 时间线已避免使用会落成 `oklab(...)` 的透明色写法，以减少导出失败概率

## 2. Supabase 发布环境复核（11.5）

### 2.1 Auth

- Email provider 已开启
- Anonymous Sign-In 已开启
- Site URL 已指向当前部署域名
- Additional Redirect URLs 已包含需要的预览 / 正式域名

### 2.2 Database / RLS

- `patients` 表存在，RLS 已开启
- `treatment_lines` 表存在，RLS 已开启
- owner-only policies 仍存在
- 用两个不同会话验证：用户 A 无法看到用户 B 的 `patients` / `treatment_lines`

### 2.3 Storage

- bucket `patient-assets` 存在
- bucket 非 public
- 以不同 uid 前缀做对象访问测试，确认不能跨 uid 读取

### 2.4 Edge Function / LLM

- `llm-proxy` 已部署且状态为 ACTIVE
- `GEMINI_API_KEY` 已配置
- `DEFAULT_GEMINI_MODEL` 已配置
- `DEEPSEEK_API_KEY` 已配置，或明确记录当前发布环境暂不启用 DeepSeek
- `DEFAULT_DEEPSEEK_MODEL=deepseek-v4-flash` 已配置
- `DEFAULT_LLM_PROVIDER=deepseek` 与当前系统内置发布策略一致；如临时回滚到 `gemini`，必须记录原因
- 当前部署方式若使用 `--no-verify-jwt`，必须确认函数内部 JWT 校验仍生效
- 匿名 token 与邮箱用户 token 都可通过函数内部校验
- 若 Cloudflare Pages Git 集成构建读取 `wrangler.jsonc`，需额外确认构建期依赖的 `VITE_SUPABASE_*` 值也存在于 `wrangler.jsonc > vars`，否则线上 bundle 可能在构建时拿不到 env，即使 Dashboard UI 已填写变量。

### 2.5 核心链路手动验收

至少复核一次：

- `/login` → `/app`
- 文字输入 → 提取 → 追问 → 渲染
- inline edit 持久化
- 刷新恢复最近患者记录
- PNG / PDF 导出
- `/privacy` 独立可访问

## 3. 发布阻塞条件

以下任一项未满足，视为不能发布：

- Chrome / Safari 任一目标浏览器导出失败
- RLS 双会话隔离未通过
- Storage 跨 uid 访问仍可读
- `llm-proxy` 未部署或无法处理当前 token
- `/privacy` 页面不可访问

## Dependency maintenance

Upgrade ESLint with compatible rules/plugins and upgrade Vitest together with its exact-match coverage provider. Use Node.js 22 (22.12+ for Vitest 5), install with the lockfile, and run lint, full type checks, coverage tests, build and the isolated database check. CI retains isolated database checks and a local Pages Functions build without production credentials; the unused Supabase CLI version-only installation has been removed. These smoke checks do not establish production deployment or native-device acceptance.

Consolidated maintenance may supersede bot PRs: merge the checked head first, then close the superseded PRs and delete their branches. Do not alter the active developer checkout or disable dependency monitoring as part of branch cleanup.
