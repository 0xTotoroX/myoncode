<!--
[INPUT]: 当前认证/自托管手册、Pearl 接入证据、依赖与隔离主流程验证。
[OUTPUT]: 正式接入准备、可重复的虚构病例验收、依赖收尾及独立上线门槛。
[POS]: docs/operations 的当前发布前清单；历史 MVP 证据保留在后半部分。
[PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
-->

# MyOncode 发布前检查清单

## 免费 Web 候选的发布顺序（2026-12-03）

1. 在获准的发布窗口核对线上前端 `172f5c6`、当日数据库备份、模型代理与回退产物。上海已提供 11 月的 `import_follow_up_visits`，12 月 3 日只读检查确认尚无日期预筛、手工创建 RPC 与手工回执表。
2. 获准变更上海后，按时间顺序在事务中应用 `20261203025423_narrow_follow_up_duplicate_lookup.sql` 和 `20261203031749_idempotent_manual_follow_up.sql`，刷新 PostgREST schema cache。第一份优化现有事务，第二份增加手工随访回执与受限创建函数。本轮未变更线上 Edge Function。用获准的合成账号验证丢回包重试、改过的草稿再确认、刷新读回、两账号隔离及同一文件重复导入零新增。
3. 获准推送和发布后，核对目标提交 CI 与源码清单，再发布匹配前端。匿名访问首页核对备案链接，复验真实邮件、Safari 文件、PDF/PNG、分享过期/撤销和正式告警接收。让旧标签自然关闭，重新打开验证新版缓存。
4. 前端出现回归时回切到发布前保存的站点产物并核对实际源码清单。保留新增回执、来源列、医生或家属已保存的记录和接口。若日期预筛本身出错，以经确认的 11 月定义恢复同一导入函数及授权。涉及数据库回退的操作需另行批准，已经产生新记录时先核对差异，不能覆盖新写入。 回切旧客户端也会带回大病历的截断风险。已有超过 API 页限的化验时，应先停止旧版对该病历的编辑，核对可信备份，再决定修复或恢复；不要用旧版保存来验证数据是否齐全。

**已做升级与回退演练（隔离 PostgreSQL 17.6）。** 先应用 11 月的 20 份迁移，写入一份合成随访和导入回执。在同一事务中应用两份 12 月迁移并故意触发失败后，原导入函数、权限、记录和回执均保留，手工回执表也随事务回滚。随后正常升级，重试 11 月的请求返回原记录，12 月手工草稿连续提交两次只新增一条。回退时使用升级前保存的 `pg_get_functiondef` 恢复旧导入函数，核对 `proacl` 与原值一致；两个时期的请求仍可重试，三张表的内容摘要均未改变，另一账号读到零条。演练容器未接入网络且已移除。本机复跑入口为 `python3 output/rc-20261203/upgrade-existing.py`，结果为同目录的 `upgrade-existing.json`。

<details>
<summary>上海变更获准后如何确认备份、留存旧函数并回退</summary>

1. 在发布窗口执行 `systemctl start firefly-backup.service`，用 `journalctl -u firefly-backup.service` 找到这次完成日志中的备份目录。备份脚本遇到已有任务持锁时会跳过，服务退出码也会是 0。核对目录时间，在该目录运行 `sha256sum -c SHA256SUMS`，确认数据库归档、角色和运行配置三项均通过。若已有任务正在备份，等待其完成并核对实际产生的备份集。
2. **应用两份迁移前**在发布机的私有目录内运行下列命令。保留生成的目录路径，随同站点的旧部署版本记入发布记录。

```sh
umask 077
cutover_dir=$(mktemp -d ./myoncode-cutover.XXXXXXXX)
release_psql() {
  docker exec -i firefly-db psql -X -v ON_ERROR_STOP=1 -U supabase_admin -d postgres "$@"
}
import_fn="public.import_follow_up_visits(uuid,uuid,jsonb)"
import_acl="SELECT proacl::text FROM pg_proc WHERE oid = '$import_fn'::regprocedure"
release_psql -At -c "SELECT pg_get_functiondef('$import_fn'::regprocedure) || ';'" > "$cutover_dir/import-before.sql" &&
  release_psql -At -c "$import_acl" > "$cutover_dir/import-before.acl" &&
  test -s "$cutover_dir/import-before.sql" && test -s "$cutover_dir/import-before.acl"
```

3. 仅当导入函数需要回退且数据库回退另获批准时，在同一终端运行下列命令。它在一个事务中恢复现场留存的定义并刷新 PostgREST，保留手工创建接口、两个时期的回执以及发布后写入的随访。随后用上面的合成账号场景复验重试和读回。

```sh
release_psql --single-transaction -f - -c "NOTIFY pgrst, 'reload schema'" < "$cutover_dir/import-before.sql" &&
  release_psql -At -c "$import_acl" > "$cutover_dir/import-after.acl" &&
  cmp "$cutover_dir/import-before.acl" "$cutover_dir/import-after.acl"
```

留存及回退命令已在隔离的 PostgreSQL 17.6 中执行，使用测试容器和角色。旧导入函数及其权限恢复，升级前后的随访和回执内容一致，其他账号读到零条。上海备份服务和实际产物须在获准窗口核对。

</details>

2026-11-09增量：随访资料导入实施及目标数据库追加迁移见[临床工作流手册](clinical-workflow-release.md)。上海通知邮箱已接通，正式恢复邮件与用户改密进入本机总览已验，SPF/DKIM/DMARC均通过但邮件落入垃圾邮件，详见[认证手册](authentication.md)。新版前端未发布。以下2026-10-27段落保留历史范围，不覆盖本次明确授权的后端配套更新。

## 2026-12-03 免费 Web 候选的本机告警验收

告警使用本机 HTTPS 回环接收端、候选的 CSP 和 Chromium 实际请求。在同源接收路径及同源 Sentry envelope 两种配置下，各收到窗口异常、未处理的 Promise 拒绝、React 上报入口各一包。接收端检查请求路径、头和正文，未见植入的病历、凭据、查询参数、Cookie 或 Referer；Demo 路径零包。修复后总览和治疗页分别记录为 `/home` 和 `/record/:id/treatment`。正式接收服务及值班通知投递仍待验收。

## 当前入口（2026-10-27）

当前仓库是 `Documents/Projects/myoncode`。用户授权连续完成正式接入准备、虚构病例全流程及依赖/验收收尾；不修改线上配置、不推送、不发布。手机号与微信暂停。Pearl 配色、材质和 Dock 不变；设计阶段见 [INTEGRATION](../design/INTEGRATION.md)，认证协议和配置只维护在[认证手册](authentication.md)。

- Node.js 22 + 锁文件；按变更运行增量检查，跨模块/依赖/构建变更运行完整类型、lint、测试和 `npm run build:edgeone`。纯文档不重复产品全测。
- 发布形态的构建同时生成当前源快照、许可与静态壳；构建时不要并行改源码。构建通过不代表外部服务或发布已验收。
- 当前登录后进入 `/home`；添加/提取/核对在 `/add`，旧 `/app` 可达。用同一合成病例验证确认保存、返回/切患者、失败重试、三视图、分享撤销与过期。
- 导出前完成字段保存，检查白色预览与 PDF/PNG 同一患者/同一快照。文件前缀为 `myoncode`；长病历逐页检查断页、单位、阶段检测与备注。实际下载成功与服务端写入分别留证。
- Chrome 与 Safari、手机浏览器触控/键盘/安全区分别验证。窄屏模拟、PWA、Capacitor 真机是不同证据；本轮没有原生/小程序验收。
- PR 运行完整测试，main/manual 运行 coverage；隔离 PostgreSQL 行为检查保留。取消过时 CI，移除同一次 PR 的分支 push 重复触发。现有数据库合同不能因减少测试负担而跳过。
- CD 串行执行；部署 SHA 必须是 main 的祖先，并由 `config/verify-deploy-ci.ts` 证实同一 SHA 的可信 main CI 与 validate job 成功。缺失、失败、跳过、尚未完成或 API 查询失败均停止；不借用其他提交的 CI。
- tag、push、GitHub Release、生产部署和本机安装分别依授权执行；本轮均未执行。不因本地测试通过而修改外部 Secret 或自动发布。

## 本轮结果与证据

本轮三项本地工作已完成。证据集中在 Git 忽略的 `output/readiness-20261027/`；真实凭据留在仓库外，报告不保存密码、一次性链接或会话 token。公开源码清单和服务器只读核对不是部署操作。

| 范围 | 本轮结果 | 证据与边界 |
| --- | --- | --- |
| 正式接入准备 | 已补内部邮件模板服务、Auth 健康依赖、腾讯发信示例、精确回跳、链接期限和限流；准备协调发布/回滚步骤 | Compose 静态校验及 Auth 容器取回两个模板逐字一致；宿主未开放新端口。上海 `.env`、服务和数据均未修改 |
| 目标版本复验 | 独立预览按 Compose 固定 Auth2.196.0 / PostgREST14.17；密码登录、事务读写、重复保存不新增、跨账户读写阻断及匿名权限拒绝通过 | `target-runtime-smoke.json`；未再次调用真实模型，不冒充完整流程在目标全部镜像重跑 |
| 邮箱与旧匿名 | 目标 Auth 2.196.0 九项隔离检查通过；新增匿名被拒绝，旧匿名刷新后仍能读原虚构病历 | `output/auth-email/report.json`；10月26日真实 Gmail 的 `real-smtp-report.json` 单独保留，未重复发信 |
| 输入与核对 | 同一两页 PDF/图片经实际 DeepSeek OCR、文字提取；核对前零病历；姓名人工修改后保存 | `fictional-case-two-page.pdf`、`browser-network.json`；完全虚构，不上传真实患者资料 |
| 失败恢复与保存 | 模拟断网，草稿和人工修改保留；恢复后重试只生成一份病历，刷新可读 | `mobile-save-offline.jpg`、`mobile-record.jpg`、`workflow-api-report.json` |
| 病历与管理 | 三视图；WBC 3.8 与 CEA 6.8 的日期/单位/范围；两阶段治疗；乏力关联第二线；11月3日复查进入总览 | 最终1患者、2治疗线、2读数、2来源批次、1症状、1随访；原生日期分段键盘输入已实际验证 |
| 导出 | 320px 页面能打开预览；实际下载 PDF 与 PNG；PDF 两页逐页查看无截断，人工修改和两条指标一致 | `exported-fictional-record.pdf`、`.png`、`export-page-1.png`、`export-page-2.png`；截图不替代下载 |
| 权限与分享 | 六类表跨账户/未登录不能直接读取，跨账户写入拒绝；无登录分享可读，撤销后拒绝；过期 RPC 不返回病历 | `workflow-api-report.json`，真实浏览器显示撤销提示；能力码未作为公开交付物 |
| 手机与主题 | 390px 主流程、320px 病历/导出；1440px 双主题；总览无 AI 栏，Dock 保持 | `mobile-dashboard-light.jpg`、`desktop-dashboard-{light,dark}.jpg`；当前为浏览器视口模拟，不等同 iPhone/Safari/PWA 真机 |
| 数据库与恢复 | PostgreSQL 17.6 上19份迁移、七组 SQL 及并发检查通过；同一虚构库备份恢复后七类计数一致，临时恢复库清零 | `database.log`、`restore-report.json`；本机恢复不等于异机灾备 |
| 发布形态构建 | `npm run build:edgeone` 通过；514份项目源文件、4卷源码的摘要全部一致，两邮件模板已收录；许可、PWA、EdgeOne路由产物齐全，所有文件小于25 MiB | `build-final.log`、`build-artifacts-report.json`；当前是未提交时的本地快照，不是待发布的干净SHA产物。既有导出chunk超过500 kB提示保留，不等于构建失败或已测得运行缓慢 |
| 依赖与自动回归 | 全量/生产 audit 均零已知漏洞；113文件/802测试、应用/函数类型、lint、264文件 Pearl 边界、5项依赖规则通过；xcode/uuid CJS 和现有 PBX 解析通过 | `audit-*-final.json`、`tests-final.log`、`types.log`、`lint-final.log`。首次并行检查误扫临时副本及一项超时已排除/复验，不计作通过 |

依赖采用最小更新：fast-uri 3.1.9、happy-dom 21.0.4、serialize-javascript 7.1.4；仅 xcode 3.0.1 下的 uuid 定向覆盖为11.1.1。保留 React18、Router7、Vitest/coverage5、ESLint10、Capacitor8.5.2。选择理由与后续移除覆盖条件见[依赖规则](../design/DEPENDENCIES.md)。另外修复源码包遗漏确认/恢复邮件 HTML 的问题，两份模板归档字节及无 Git 再构建回归通过（`source-distribution-final.log`），公开白名单继续排除凭据和验收病历。

完整主流程首次运行版本为 Auth2.195.0、PostgREST16.1、PostgreSQL17.6.1.159、Edge Runtime1.74.3。目标 Auth2.196.0 邮箱/旧匿名另行通过；复验脚本现从 Compose 固定 Auth/PostgREST 版本，并记录实际镜像；已实际冷启动并完成上述 API 复验。目标 Edge1.76.2 和 PostgreSQL17.6.1.136 的完整在线运行仍留给获准发布窗口；不把组件相同、schema相同或新脚本存在写成整个线上链路已验。

## 重新跑同一主流程

```sh
# Node 22、Docker、Supabase CLI；端口5192、55530—55534保持空闲
node scripts/preview-clinical-workflow.mjs
# 需要真实模型时，显式读取仓库外0600配置；脚本仅接受 DeepSeek 所需字段
node scripts/preview-clinical-workflow.mjs --provider-env /absolute/private/provider.env
```

入口只连接本机隔离后端，生成两个虚构邮箱账户；主账户自动植入“佚名”乳腺癌病例，第二账户保持空白，数据唯一源为 `src/lib/demo-breast-cancer.json`。终端给出私有夹具路径，账号不写入文档。未配置 provider 时模型应明确失败，不能把它当成功演示。原两页肺癌报告保留为历史验收证据；当前使用乳腺癌参考病例 PDF。验证首次创建时在空的第二测试账户执行，验证补充资料时选中主账户已有的“佚名”：上传 → 查看每页及识别文字 → 提取 → 手工改姓名 → 确认前查无新增／修改 → 断网保存 → 恢复重试 → 刷新读回 → 分别审核血常规/标志物 → 病历三视图 → 随访/症状 → PDF/PNG → 无登录分享/撤销 → 第二账户隔离。日期使用浏览器日历或真实分段键盘事件，不能仅改 DOM 的 value 后声称已提交。

公开 `/demo/home` 使用同一病例的内存适配，不调用后端；刷新或“恢复初始资料”恢复为一位患者。固定提取补充同一患者；已有早期和初发晚期 Demo 链接跳到该病例。预览脚本只为新空账户植入数据；启动失败后重新启动独立环境，不对运行中账户重复种入。

关闭进程只清理本轮 `myoncode-workflow-*` 项目，不用 `stop --all`。临时工作目录和输出排除 lint/Vitest；预览忽略这两目录的 HMR，避免保存验收 HTML 时刷新正在核对的页面。外部 provider 配置由调用方保管；本轮从服务器读取的临时副本在收尾删除，原发信私有文件保留。

备份恢复默认目标仍为 `firefly-db`，**正式库执行必须另有授权**。本机可通过 `RESTORE_DB_CONTAINER` 和 `RESTORE_DB_USER=supabase_admin` 指向本轮隔离库，再运行 `ops/self-hosted/check-restore.sh <synthetic.dump>`；可传 `RESTORE_EXPECTED_COUNTS` 对比备份时七类计数。必须使用有权恢复角色默认权限的账号；普通 `postgres` 在 Supabase 镜像不一定是超级用户。脚本只删除本次成功创建的临时库，失败也清理，不覆盖原库。

## 2026-10-27 上海只读快照与当时的启用计划

- 公网对应源码修订仍为 `172f5c6`；当前本地改造尚未发布。上海 Auth2.196.0、PostgREST14.17、PostgreSQL17.6.1.136、Edge1.76.2 健康；SMTP 和自定义邮件模板未配置。匿名/手机 provider 原开关未动。
- 已核对9个关键 RPC 的定义摘要、13类表 RLS 及开关，与本机迁移结果一致；10个已部署函数源文件与仓库同名文件摘要一致。这不是完整权限/所有服务的上线验收。
- 服务器未维护 `supabase_migrations.schema_migrations` 账本，存在手工执行历史；不可用空账本推断19份迁移全部未执行，更不可直接全量 `db push`。后续按实际合同逐条核对差异再登记。
- 最新备份集 `20261026T201901Z` 的数据库、角色、runtime 校验全部通过，定时任务正常。当前没有新的异机恢复证据。
- `api.myoncode.com` 从上海向公共 DNS 查询返回 NXDOMAIN，仍使用已验的 HTTPS IP API；本机代理返回的198.18地址不是公网解析证据。正式 API 域名的 DNS/证书/回跳切换尚未执行。

将来获准上线时：冻结并记录准确SHA及备份 → 精确SHA的可信CI通过 → 核对后端合同和模板服务 → 先发布兼容两种邮件链接的前端 → 仅应用核对后的 SMTP/模板/回跳差异 → 真实收信与旧会话验收 → 观察后决定放量。后端配置、函数与前端CD分开记录；已发链接未到期时保持其回调兼容。当前批次不执行以上线上步骤。

现在没有必须中断本地收尾让用户选择的事项。后续集中确认：正式启用时间；是否同批切到 `api.myoncode.com`；异机备份落点/恢复验收安排。Google、支付、原生与小程序不以本次主流程验收冒充已接入；手机号/微信继续暂停。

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
