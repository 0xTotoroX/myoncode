# MyOncode 自建 Supabase

## 当前代码与部署边界

2026-11-09：为本轮资料导入追加 `20261109075003_reviewed_follow_up_import.sql`，事务应用成功并刷新 PostgREST，三项新增列、回执表RLS与零原件对象已核对；未重放历史迁移。部署前私有备份集 `20261109T085358Z-before-follow-up-import` 的数据库/角色/运行目录摘要均通过。上海 SMTP 同时接通既有通知邮箱，真实恢复邮件鉴权通过，用户改密后进入本机新版前端总览；邮件落入垃圾邮件，投递体验仍待改善。详见[临床工作流](clinical-workflow-release.md)和[认证手册](authentication.md)；公网前端未更新，下面带日期的段落保留历史状态。

2026-10-27只读复核：公网源码修订 `172f5c6`；上海Auth2.196.0、PostgREST14.17、PostgreSQL17.6.1.136、Edge1.76.2健康。9个关键RPC、13类表RLS/开关与本机迁移结果一致，10个已部署函数源文件摘要一致；迁移账本不存在，不能全量重放SQL。最新备份集校验通过。SMTP仍为空；本地新增模板服务与发信示例未启用。完整证据与剩余门槛见[发布前清单](release-checklist.md)。

2026-10-25 认证同步：当前本地 `/login` 直接显示邮箱表单，真实成功进入 `/home`；访客通过原生链接进入 `/demo/home`，不创建 Supabase 用户。邮箱注册等待确认并可重发，确认/恢复支持跨浏览器 `token_hash`（`type=email` / `type=recovery`）与既有 PKCE 回调；错误凭据、未确认邮箱、429 和 5xx 分别反馈。手机与微信未接入，入口隐藏。

邮箱确认保持开启，上海真实 SMTP 尚未配置。10月26日指定Gmail真实投递及本机确认/恢复通过；10月27日目标Auth2.196.0邮箱/旧匿名九项隔离回归通过。上海实际SMTP与上线链路仍待验，不能以本机结果替代。上述认证修改未部署；未改当前服务器匿名开关、旧匿名 uid/session 或病历，不迁移、不删除、不强制退出。操作、模板、验证结果和外部待办统一见[访客与账户认证](authentication.md)。

部署记录（2026-10-09）：测试前端为 `https://myoncode.com`，由腾讯云海外 Makers 承载；后端 API 暂用有公开可信证书的 `https://118.89.86.27`，直接访问同一上海自托管 Supabase。独立登录会话保留，用户确认不迁移旧测试数据。新主入口的实际切换与验收见[腾讯云操作单](tencent-cloud-cutover.md)最新记录；`api.myoncode.com`、备案与正式患者服务仍分开验收。以下带日期的历史段落保留当时状态；本轮只读复核见本节首段。

2026-10-02 历史准备：当时将浏览器会话续接、CSP/PWA 自建域名、运行配置示例、备份与恢复脚本整合到 SaaS。那时 `wrangler.jsonc` 仍指向 Supabase Cloud，合并代码不等于切换生产后端；云端手动部署工作流也不代表上海已部署。该配置描述已被后续切换记录取代。

2026-09-14 的历史记录表明：自建环境完成过数据恢复、迁移预览、匿名会话续接、密码登录、病历 CRUD/RLS、分享、DeepSeek 和恢复演练；当时正式主站尚未切换。该记录不是当前部署验收，也不证明当前 SaaS 版本已经部署。

2026-10-05 历史只读核验：预览实际运行在用户的上海四区 Lighthouse，4 核 4GB/40GB，机器还承载其他代理类服务。Firefly 的 PostgreSQL、Auth、PostgREST、Edge Runtime、Storage、Envoy 和 imgproxy 容器已存在；先核对这套环境并升级目标版本，不重复安装。单次资源读数和容器 healthy 均不证明生产容量、当前 schema/functions、邮件/OAuth 或恢复通过。当时生产配置仍指向官方新加坡项目，后续已切换上海。

同日只读 SQL 核验：目标 public 中未查到 `persist_patient_record`、`get_shared_patient_record`、`consume_usage`、`save_lab_report_batch`；关键 owner 表的 RLS 开关为真，这不代替权限行为测试。`firefly-backup.timer` 为 active/waiting，最近触发时间为当日，service 的 Result=success、ExecMainStatus=0，最近备份目录存在；本轮没有恢复备份或修改数据库。正式新域名的国内 HTTPS 入口也需另验，不能把机器位于上海当作请求没有经过 Cloudflare Tunnel 的证据。

- 当前测试站：`https://myoncode.com`；旧前端 `https://firefly.ghibli1024.com` 保留作回退。
- 当前 IP 测试后端：`https://118.89.86.27`；旧 API `https://supabase.ghibli1024.com` 保留作回退。
- 历史迁移预览：`https://firefly-migration.firefly-isle.pages.dev`。
- VPS 运行目录：`/opt/firefly-supabase`。SSH 目标、真实备份位置与凭据由部署人员私下保存。

后续正式服务验收仍需核对 SMTP 注册确认/找回密码、Google OAuth、当前模型与 OCR 配置、异机备份，以及当前数据库和函数版本。历史 Google secret 和 Gemini key 曾不可用，应重新核对，不以旧错误推断现在的状态。

## 2026-10-06 上海预览升级与验收

本轮按用户授权更新上海预览，不切换 Cloudflare 正式网站，也不搬迁新加坡的最新病历。先在一次性数据库恢复升级前备份，追加六份 `2026*.sql` 迁移；原病历相关表的数量与内容摘要一致。数据权限、幂等创建、账号隔离、临床事务、病历完整性、额度和支付权限共七组 SQL 合成测试通过，随后在上海预览单事务追加相同迁移。部署前后原目标病历表摘要一致。

目标已部署当前 `llm-proxy`、共享函数及 OCR 的默认模型修正。真实 HTTP 合成验收通过密码/匿名登录、刷新、病历事务保存与幂等重试、跨账号隔离、化验、分享撤销、BYOK 脱敏/隔离、真实 DeepSeek 文本提取及登出；第一轮 29 项中 27 项通过，两项 OCR 初测失败，已按下述新链路复验。三个 HTTP 临时账号及网页测试账号均已清理，连同各自合成病历。

升级前备份与部署前备份分别位于服务器 `/var/backups/firefly/20261005T155501Z-before-7417f10`、`/var/backups/firefly/20261005T160151Z-deploy-7417f10`，数据库、角色和运行文件的 SHA-256 校验通过。恢复与追加迁移已在一次性库验证；完成网页验收并清理合成账号后，升级后的完整备份保存在 `/var/backups/firefly/20261005T165216Z-current-deepseek`，校验通过并恢复到本轮新建的临时数据库。七张关键病历表的数量/内容摘要与当前目标一致，四个关键 RPC 存在；临时数据库已删除。该演练在同一服务器，不代表异机灾备已验收。备份含私有数据与凭据，仅留服务器，不进入 Git。

报告 OCR 代码改为只调用 DeepSeek `deepseek-flash`，移除这条链路的 Gemini 分支。图片支持 JPEG、PNG、GIF、WebP；PDF 使用 PDF.js 在浏览器逐页渲染，然后按页码提交一个多图请求，只消费一次 `ocr_document` 额度。文件原始大小限制 8 MiB，转换后累计图像的 base64 长度上限为 11,184,811 字符（约 8 MiB 原始图像），最多 600 页（对应上游图像数量限制）；加密、损坏或过大的 PDF 返回可恢复错误。Worker、CMap、字体和解码资源随构建同源分发，不加载 CDN。原始 PDF 不写入本地持久存储或静态站目录。

`GEMINI_API_KEY` 的旧配置不再被 OCR 读取；独立文字 BYOK provider 的兼容配置保留。模型/API 命名依据 [DeepSeek Vision](https://api-docs.deepseek.com/guides/vision/)，PDF 渲染依据 [Mozilla PDF.js](https://mozilla.github.io/pdf.js/examples/)。新前端必须与新的 PDF 页面协议函数一起验收；不要让旧前端直接向新函数上传 PDF 原文。

本地 lint、类型检查、105 个测试文件共 745 项测试及构建通过；后续增加上游截断拒绝用例，相关 24 项测试、函数类型和 lint 通过。浏览器已用合成账号登录上海后端；两页合成 PDF 按顺序渲染且无控制台错误。新的 DeepSeek-only OCR 已部署到上海预览，handler SHA-256 为 `02f0a75002688c38d12ce8683629055ca70ce370f72a8fe496637240d1c67938`，运行配置已删除 OCR_PROVIDER/GEMINI_OCR_MODEL 并设为 deepseek-flash。真实 PNG OCR 和公开 HTTPS Auth 均返回 200；网页上传两页合成 PDF，正确返回两页日期、WBC 5.0 和 CEA 6.0 并显示人工确认。网页合成中文病历提取已创建患者，进入详情并刷新后姓名、年龄与当前治疗方案仍可读取。此项证明保存链路；模型在该例仍生成多余初发段，提取准确性需人工复核，不把读写成功当成临床内容验收。

该次验收中 SMTP 按用户决定保留未配置、未验收；不能宣称邮箱注册确认或找回密码可用。Google OAuth、新域名/备案、正式 HTTPS 入口与生产切换当时仍需单独验收。该次 API 域名经 Cloudflare Tunnel；后续 IP HTTPS 入口见 10 月 9 日及腾讯云操作单记录。

## 部署结构

固定上游为 Supabase `self-hosted/v0.8.1`，commit `8c7a4d9dbbaf8b552893822e89d7bf06f33f9220`；PostgreSQL 为 `supabase/postgres:17.6.1.136`。更新前阅读对应 changelog。

`ops/self-hosted/docker-compose.yml` 使用上游该版本 `docker/` 内的挂载脚本和模板。初次重建先取得完整固定版本目录，再覆盖本项目 compose，填写私有 `.env`、`functions.env` 和 `egress.yml`。不能只复制一个 compose 文件到空目录运行。

默认运行 PostgreSQL、Auth、PostgREST、Envoy、Edge Runtime、Storage、imgproxy 和内部出口。Studio/Postgres Meta 属于 `admin` profile，Realtime/Supavisor 属于 `optional` profile。日志平台未启用。

Supabase 的唯一宿主端口为 `127.0.0.1:54321`。独立 `myoncode-proxy` Caddy 在 80/443 提供可信 IP HTTPS，仅转发业务 API；Auth admin 等管理路径返回 404。数据库、Studio 和内部出口不映射公网端口。原 Cloudflare Tunnel 保留用于回退及其他项目，不能停止共享进程。Google 请求需要可用的出口；账号仅放私有 `egress.yml`。先检查 VPS 既有服务、资源和端口，避免覆盖其他服务。

## 配置与会话

`ops/self-hosted/.env.example` 是容器配置示例。`API_EXTERNAL_URL` 包含 `/auth/v1`，当前 IP 测试值为 `https://118.89.86.27/auth/v1`，`SITE_URL=https://myoncode.com`。Google 不支持公网 IP 回调，当前前后端均保持暂不可用；正式 API 域名启用后另验有效 Secret 和授权回调。SMTP 与 OAuth 需要单独配置，数据库恢复不会自动恢复供应商配置。

本地示例启用邮箱确认（`ENABLE_EMAIL_AUTOCONFIRM=false`），并默认关闭新增匿名身份、手机号与短信自动确认。示例不修改已有服务器；访客 Demo 不需要开启匿名 provider，已有匿名身份与刷新会话在部署时必须单独复验并保留。

发信准备包括 SMTP 参数、Auth 可访问的确认/恢复模板 URL，以及精确的 `/auth/callback`、`/auth/reset-password` 回跳白名单。`MAILER_TEMPLATE_CONFIRMATION_URL` / `MAILER_TEMPLATE_RECOVERY_URL` 对应 `ops/self-hosted/email/` 模板；支持 `token_hash` 的前端与模板须配套发布。上海 SMTP 缺失时不能关闭确认绕过；具体步骤只维护在[认证手册](authentication.md)。

2026-11-09 的长报告复跑同时核对运行时时限：`volumes/functions/main/index.ts` 的 `workerTimeoutMs` 须为120000ms（本机目标为 `2 * 60 * 1000`），高于 `llm-proxy` 的90000ms截止；上游固定版本目录默认60000ms会先强制结束仍在进行的请求。重建/升级该目录时须保留这一已核对差异，先备份并核对原行，只修改该时限，重启 functions 后以真实长请求验证；容器 healthy 不能代替请求通过。本次前后两个文件备份及 SHA-256 在服务器 `releases/20261109-follow-up-import/`，不提交完整运行时或私密环境。

### AI SDK 函数依赖

`llm-proxy` 使用 Vercel AI SDK 直连 Gemini、Claude 及 OpenAI 兼容的 Chat Completions。OpenAI 兼容路径保留 `response_format: { type: 'json_object' }`，Gemini 和 Claude 沿用提示词约定。OCR 独立直连 DeepSeek，按页发送图像、关闭 thinking，截断时不返回部分文本。两条路径都关闭 SDK 重试，并限制每次额度消费最多发出一个上游 HTTP 请求。OCR 输出仍进入现有人工复核流程。

固定的 [Edge Runtime v1.76.2](https://github.com/supabase/edge-runtime/blob/v1.76.2/crates/base/src/runtime/permissions.rs) 默认向用户 Worker 开放环境变量与 `hostname`。这覆盖 provider 初始化和 AI SDK 的间接依赖 `@vercel/oidc` 加载所需权限。模型通过显式 provider 实例调用，相关请求不经过 Vercel Gateway。空 Deno 缓存首次解析 `npm:` 依赖时需能访问 npm registry，后续复用 `deno-cache`；本机离线用例不涉及部署容器的出口或真实商家。

在仓库根目录用 Deno 2.1.4（该 Edge Runtime 的 Deno 版本）运行以下命令。首次使用空缓存时，Deno 需从公开 npm registry 下载依赖。缓存就绪后可加 `--cached-only`；模拟调用阶段由 `--deny-net` 禁止联网。清空进程环境后只使用测试函数内的虚构配置。

```sh
env -i PATH="$PATH" DENO_NO_PACKAGE_JSON=1 deno test --no-config \
  --node-modules-dir=none --lock=supabase/functions/deno.lock --frozen \
  --allow-env --allow-sys=hostname --deny-net supabase/tests/ai-sdk-smoke.ts
```

`functions.env.example` 对应当前函数配置。恢复已有模型密钥密文时，必须保留原 `LLM_PROVIDER_SETTINGS_ENCRYPTION_KEY`。当前图片和 PDF 页面 OCR 统一走 DeepSeek；不再配置 OCR_PROVIDER 或 GEMINI_OCR_MODEL。支付功能仅在所需配置齐备时启用。

`frontend.env.example` 仅供显式预览。复制到仓库根部被忽略的 `.env.selfhost.local`，填写自建公开 anon key，再运行 `npm run build -- --mode selfhost`。不要把 service-role 或私有 API key 写进 Vite 变量。预览前先完成目标 schema/functions 对齐，生产构建仍使用已审核的生产配置。

历史带数据迁移路径可在明确配置迁移来源时复制旧云端凭据，保留旧存储项，并在路由开放前换取新 JWT；迁移完成标记阻止退出后重新导入旧身份。刷新失败、SDK 初始化丢弃过期凭据或后续再次广播旧 JWT 时，界面报告恢复失败，不把旧 JWT 放行到病历路由。浏览器原来已丢失的匿名凭据无法由服务器迁移恢复。2026-10-06 实际选择独立存储命名、不导入旧云会话，不能把这段兼容能力当作当前迁移步骤；当前上海已有会话继续按原 uid 恢复。

改认证环境后运行 `docker compose up -d auth`；改函数环境后运行 `docker compose up -d functions`；仅更新函数源码时运行 `docker compose restart functions`。这些都是部署操作，不能以容器健康代替真实功能验收。

## 当前 SaaS 版本发布要求

9 月预览曾使用线上旧版 `llm-proxy` 和 OCR 源码，不能继续作为当前前端的后端。

1. 对照目标数据库的实际 schema、迁移历史和备份核对 `supabase/migrations/`。已有手工 SQL 时不要盲目全量 `db push`。
2. 核对 `007` 至 `013` 的账号、使用量、计费、症状和随访能力，以及 `20260912051552_clinical_workflow_integrity.sql`。
3. 按 [病历完整性发布手册](record-integrity-release.md) 应用 10 月的病历/分享与原子额度迁移，同步发布当前 `llm-proxy`、OCR 和前端。新前端依赖这些 RPC；旧函数不能与新额度协议混用。
4. 核对全部已启用函数、共享模块、环境和网关认证策略。需要公开回调的函数必须有自己的有效签名校验，不能为一个 webhook 关闭全部函数的认证。
5. 用合成记录验收既有匿名 uid/会话与记录归属、登录、新建/编辑后重载、化验、症状/随访、跨账号隔离、分享撤销和真实 AI/OCR；不为访客体验新建匿名身份。
6. 按认证手册协调前端、邮件模板和 SMTP，分别验收目标收件箱、确认/重发、跨浏览器恢复、错误链接与限流。隔离本机成功不代替此项，访客 Demo 的零真实服务边界另验。

## 备份与恢复

将 `backup.sh` 和 `check-restore.sh` 安装为 `/usr/local/sbin/firefly-backup`、`/usr/local/sbin/firefly-check-restore`，权限 `700`；把同目录 service/timer 安装到 systemd 后启用 timer。每日北京时间 04:15 开始，随机延迟最多 5 分钟，错过后补跑。

`/var/backups/firefly/<UTC timestamp>/` 保留 14 天完整备份集：数据库 custom archive、敏感角色定义、运行配置/函数/Storage 文件、SHA256 和 archive 目录。所有备份按私有数据保管，不提交 Git。

手动执行 `systemctl start firefly-backup.service`，检查 `Result`、`ExecMainStatus` 与 journal。`firefly-check-restore <database.dump>` 在本轮新建的临时数据库恢复 auth/public/storage，从归档重放这三个 schema 的授权，再验证 authenticated 角色可调用 `auth.uid()`。七类计数由恢复账号查询。退出时只删除本次成功创建的测试库。

在独立验收环境，先在恢复端校验备份集的 SHA-256，并在专用实例准备归档依赖的角色和扩展。设置 `RESTORE_DB_CONTAINER`、`RESTORE_DB_USER` 指向该实例。可用 `RESTORE_EXPECTED_COUNTS` 传入备份时的七类计数 JSON，用 `RESTORE_VERIFY_SQL` 指向本机自备的受信 SQL 文件。该文件由恢复账号在同一临时库内执行，可切换普通角色验证本人可读、跨账号隔离和匿名分享，用 SQL 断言让差异返回非零。对象文件须解包读回，对照恢复库中的对象标识与源文件摘要。

数据库导出和 Storage 打包不是一个原子快照。存在上传对象时，必须协调停写或一致快照，不能仅靠这个脚本声称文件与数据库完全一致。定期将完整备份集送到独立存储，并演练固定上游版本、角色、数据库和 runtime 的整机恢复。临时数据库恢复成功不等于整机灾难恢复完成。

### 2026-12-03 合成恢复实测

从 `f0b930f` 的 20 份迁移建立 macOS 原生 PostgreSQL 17.6 合成源库，关闭源库后，在同一台 Mac 的 OrbStack Linux VM 内恢复到无网络、独立初始化的 PostgreSQL 17.6 实例。两端内核和数据库系统标识不同。两个合成账号、两份病历及关联记录共 11 张表的行数和内容 SHA-256 逐表一致，合成对象文件解包后的摘要与恢复库的元数据相符。源库使用最小 Auth 替身和合成对象元数据；本轮覆盖宿主到 VM 的恢复，独立物理主机、完整 Auth/Storage 服务启动及生产备份集另验。

原脚本会在七类计数吻合时报告成功，即使登录角色已失去 auth schema 的使用权。修复后，在同一恢复库实测本人读回病历、治疗、化验、症状、随访和导入回执，另一账号只读到自己的病历，匿名直读被拒，有效分享可读。最小 Data API 授权检查通过。计数不一致或读回 SQL 断言失败都会返回非零，本次两种失败均已验证临时库清理。

## 历史完整数据迁移方案（当前不执行）

下列停写、导入与解冻 SQL 属于早期“保留云端生产数据”的方案。2026-10-06 已另行选择不导入旧测试数据直接切换上海，因此本节不是当前待办，也不授权冻结或改写任何已有数据库；只保留为将来明确授权完整迁移时的参考。

1. 完成上述配置、schema/functions 对齐、预览与恢复验证，重新确认源库仍是生产数据真相源。备份当前目标并记录原主站 deployment ID。
2. 在切换窗口使用源库 `postgres` 连接执行 `ops/self-hosted/freeze-source.sql`。它在事务内添加临时阻写 trigger，冻结 public/auth/storage 写入及 refresh-token 轮换。
3. 停写后用一致快照重新导出 public/auth/storage，排除 `auth.schema_migrations` 与 `storage.migrations`。账号、identities、sessions、refresh_tokens、应用 trigger/RLS 和 Storage 元数据均需核对；文件对象另行同步。不能复用 9 月的快照。
4. 停止目标应用写入后，在事务内同步最终数据，保留目标系统迁移表和已核对的 schema。数据导入避免触发器重复生成或加密，重设 sequences，比较全表数量和内容指纹。
5. 先验证新 JWT、原匿名 uid、RLS、真实登录和业务行为；再审核生产 Vite URL、anon key、Functions URL 与 OAuth callback，并构建部署当前主线。此时才更新 `config/frontend.json` 的公开构建目标。
6. 从正式主站重新验证后台请求、原病历恢复、保存/重载、登录、AI/OCR、分享和既有 VPS 服务。成功后再退休云端部署目标或改成明确的 VPS 发布流程。
7. 保留旧项目为恢复快照。新库已有生产写入时，回滚须反向同步数据，不能只改 URL。

仅在另行执行上述历史方案、确认确由该次操作创建阻写 schema、尚未切换且目标没有生产新写入时，才按相应恢复授权评估 `DROP SCHEMA firefly_cutover CASCADE;`。当前无需执行该 SQL。不得在两个库均可接收生产写入的状态下继续运行。

## 验证依据

本地行为测试覆盖会话迁移、CSP/PWA、退出和恢复错误；运维脚本在隔离环境检查。2026-10-25 认证手册另记录八项本地真实 Auth/SMTP 检查通过，本轮文档同步未重跑、未部署。远端历史验收和本机通过均不代替当前上海邮件与发布验收。

官方参考：[平台项目恢复到自建](https://supabase.com/docs/guides/self-hosting/restore-from-platform)、[API_EXTERNAL_URL 的认证路径](https://supabase.com/changelog/47093-self-hosted-supabase-api-external-url-to-include-auth-v1)。本项目额外保留匿名 session/refresh-token 的迁移验证，不能仅凭账号表恢复就假设登录会延续。

## 2026-10-06 测试数据直接切换

用户确认旧站未正式投产，全部为可放弃测试数据，授权不迁移旧库而直接连接上海。仓库公开配置已改为上海 API 与函数地址，并使用 `myoncode-shanghai-auth-v1` 独立登录命名；旧浏览器会话不导入，须重新登录。不会清空旧库或删除旧 Cloudflare deployment。

准备检查：当前上海 Auth 已允许现有 Web/Pages 回调，核心容器 healthy；34 项认证/客户端相关测试、应用/工具类型与相关 lint 通过。Cloudflare 当前入口已于北京时间 2026-10-06 01:15 发布，部署 ID 为 `1368ab8f-2ea9-4bf9-88b2-4413d755d69f`，对应源码 `ce940bdc7d9e7031083c1deea6233e36555aecb5`。旧部署 ID `dc95230e-85e3-4524-a62c-5231338fd48e` 保留。项目 API 的 canonical_deployment 已指向新部署，状态 success。

实际网址匿名登录从空病历开始；浏览器网络记录确认 Auth、REST、medical-document-ocr、llm-proxy 和 persist_patient_record 全部请求上海域名并返回 200。两页 PDF 在严格 CSP 下识别成功、待人工确认；合成病历提取及保存成功，详情刷新后仍读回姓名、年龄和当前方案；上海服务端已按唯一 ID 核对该记录，确认属于本次匿名测试身份；登出后已删除该身份及其测试病历，写入服务器 `releases/7417f10-validation/public-site-cutover.json` 记录。SMTP/Google 不在本轮验收范围，均不得标为已可用。

发布期间发现完整对应源码包约 85 MiB，超过 Pages 单文件 25 MiB。构建现按 20 MiB 分卷，保留整体和每卷 SHA-256 及拼接说明；五卷已从公开源码入口完整下载并验证整体摘要。完整对应源码、许可通知均未裁减；748 项全量测试、类型、lint 与构建通过。网页文件仍通过 Cloudflare Pages 承载，腾讯云前端与备案域名另行推进。
