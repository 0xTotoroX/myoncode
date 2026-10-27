<!--
[INPUT]: 依赖 ../authentication.md、../supabase-self-hosted.md、当前认证源码与 /supabase/migrations/；保留早期云项目配置记录。
[OUTPUT]: 提供 MyOncode 当前认证配置/排障入口与历史 Supabase Cloud、SQL、Storage 恢复参考；历史部署事实需现场复核。
[POS]: docs/operations/supabase 的兼容 runbook；当前上海部署按相应手册执行，不直接重放早期云项目步骤。
[PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
-->

# MyOncode Supabase 操作手册

核对日期：2026-10-25。当前架构为腾讯上海自托管 Supabase Auth/PostgreSQL，认证唯一操作入口见[访客与账户认证](../authentication.md)，目标部署见[自托管手册](../supabase-self-hosted.md)。本轮只同步本地文档，未部署、未改服务器或旧匿名账户。

当前 `/login` 直接显示邮箱表单；注册等待确认并支持重发，真实登录成功进入 `/home`；访客通过原生链接进入 `/demo/home`，不创建 Supabase 用户。手机与微信尚未接入，入口隐藏。旧匿名 uid、session、病历和 RLS 保留。隔离本机八项真实 Auth/SMTP 检查已通过，但上海 SMTP 缺失，不能标为真实邮箱已可投递。

以下新加坡区域、project_ref、早期单份 SQL 和部署命令均保留为历史参考，不能当作当前部署证据或直接重放。正式目标按[病历完整性发布手册](../record-integrity-release.md)和[验收表](../../products/saas-acceptance.md)核对，全部当前迁移以仓库 `supabase/migrations/` 为准。

## 0. 早期云项目事实（历史）

- 项目 `project_ref`：`irkjblpzmclqekxbexll`
- 区域：新加坡 `ap-southeast-1`
- 前端环境变量：
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`
  - `VITE_SUPABASE_EDGE_FUNCTION_URL`
- 已落库迁移：`supabase/migrations/001_init.sql`
- 已创建 Storage bucket：`patient-assets`
- 已验证完成的阶段：OpenSpec `3.1 ~ 3.7`
- 当时实现的 5.x 代码边界：
  - `supabase/functions/llm-proxy/index.ts`
  - `supabase/functions/llm-proxy/handler.ts`
  - `src/lib/llm/index.ts`
  - `src/lib/llm/types.ts`
- 当时从零重建云项目需要配置 Gemini / DeepSeek LLM proxy secrets 并部署 `llm-proxy`；当前自托管目标的函数与配置另按发布手册核对。

早期记录对应文件：

- `supabase/migrations/001_init.sql`
- `.env.local.example`
- `src/lib/supabase.ts`
- `openspec/changes/archive/2026-04-13-mvp-core/tasks.md`
- `openspec/changes/archive/2026-04-13-mvp-core/design.md`

## 1. 历史建项目步骤与当前认证配置

### 1.1 创建项目

以下为早期 Supabase Cloud 项目记录，不是当前上海自托管环境的创建要求：

- 当时 Region 选择 `Singapore (ap-southeast-1)`
- 记下 `project_ref`
- 保存数据库密码，不要只记在脑子里

当前没有“必须选新加坡”的要求；如另行恢复该历史云项目，先核对授权目标、URL、pooler host 和函数域名，不以旧区域替换上海运行配置。

### 1.2 当前认证设置

邮箱服务按[认证手册](../authentication.md)配置并独立验收：

- Email provider 开启，Confirm email 保持开启；自托管对应 `ENABLE_EMAIL_AUTOCONFIRM=false`。注册返回用户但没有 session 是正常待确认状态，不要求直接进入工作区。
- 配置真实 SMTP 发件账号与投递能力；SMTP 缺失时修发信配置，不以关闭邮箱确认绕过。上海当前尚未配置；本地 Mailpit 成功不证明外部邮箱可投递。
- Site URL 指向实际前端，Additional Redirect URLs 精确包含 `/auth/callback` 与 `/auth/reset-password`；本地使用实际启动的 origin，不混用主机名或端口。
- 确认/恢复模板分别使用 `.RedirectTo`、`.TokenHash`，落到 `type=email` / `type=recovery`；支持新链接的前端与模板协调发布。邮件可跨浏览器完成验证，既有 PKCE `code` 流程仍兼容；失效链接不得用旧账号 session 兜底改密。
- 访客不调用 `signInAnonymously()`，不依赖开启 Anonymous Sign-In。新部署示例默认关闭新增匿名身份；这不是修改当前服务器开关或清理旧匿名账户的操作指令。
- 旧匿名 uid、刷新会话和病历必须保留，仍按 `auth.uid()` 与 owner/RLS 隔离；手机与微信未接入时保持隐藏。

复验入口为 `node scripts/check-auth-email.mjs`，默认只对新建本机隔离项目与 Mailpit 执行；显式 `--smtp-env` 才向用户授权的自有邮箱投递。10月26日指定 Gmail 真实链路通过，10月27日目标 Auth 2.196.0 的九项隔离检查含旧匿名兼容通过；版本、端口、清理范围统一见认证手册。上海实际 SMTP 尚未启用，手机号/微信暂停。

## 2. CLI 与 Token（历史云项目流程）

下列登录、link 与部署步骤只适用于另行获准操作 Supabase Cloud 时，不是当前上海认证验收的前置步骤。

### 2.1 安装 CLI

如果本机还没装：

```bash
brew install supabase/tap/supabase
supabase --version
```

### 2.2 获取访问令牌

在 Supabase 账号设置里创建 Personal Access Token，然后执行：

```bash
supabase login
```

如果你更喜欢显式 token，也可以先导出环境变量：

```bash
export SUPABASE_ACCESS_TOKEN="<your-personal-access-token>"
```

### 2.3 可选：link 项目

```bash
supabase link --project-ref irkjblpzmclqekxbexll
```

这一步只记录历史云项目；不要把该 project_ref 当作当前上海目标。历史曾使用显式 `--db-url` 迁移，实际目标和迁移历史仍须重新核对。

## 3. 前端环境变量（历史云项目示例）

下方 URL 属于旧新加坡项目。当前公开构建目标由 `config/frontend.json` 管理，自托管预览按自托管手册配置，不能直接复制旧值覆盖。

### 3.1 复制模板

```bash
cp .env.local.example .env.local
```

### 3.2 填入项目值

```dotenv
VITE_SUPABASE_URL=https://irkjblpzmclqekxbexll.supabase.co
VITE_SUPABASE_ANON_KEY=<dashboard anon key>
VITE_SUPABASE_EDGE_FUNCTION_URL=https://irkjblpzmclqekxbexll.functions.supabase.co
```

注意：

- `VITE_SUPABASE_ANON_KEY` 从 Dashboard 复制，不写进 git
- `VITE_SUPABASE_EDGE_FUNCTION_URL` 可以先填好；在 `llm-proxy` 未部署前，请求它会 404，这是正常现象
- 三个值里的 `project_ref` 必须一致

## 4. 早期数据库迁移记录（历史）

本节只记录旧云项目的初始 SQL 和连接方式；不是当前完整 schema、迁移清单或恢复验收。已有数据库须先核对实际迁移历史与备份，不能直接执行下方 `db push`。

### 4.1 迁移文件

当时初始迁移文件（当前已不止此文件）：

- `supabase/migrations/001_init.sql`

它负责：

- 创建 `patients`
- 创建 `treatment_lines`
- 启用 RLS
- 创建 owner-only policies
- 创建 `patients.updated_at` trigger

### 4.2 获取 session pooler 连接串

早期 Supabase Cloud 曾使用 Dashboard 的 session pooler URI，主机模式为：

```text
postgresql://postgres.<project_ref>:<db_password>@aws-1-ap-southeast-1.pooler.supabase.com:5432/postgres
```

重点：

- 用 session pooler / PgBouncer 地址
- 不要把 `.temp/pooler-url` 里的无密码片段当成最终连接串
- 不要依赖记忆里的旧密码

### 4.3 推送迁移

```bash
supabase db push --db-url 'postgresql://postgres.<project_ref>:<db_password>@aws-1-ap-southeast-1.pooler.supabase.com:5432/postgres'
```

这条显式 `--db-url` 路径是历史云项目的成功记录，不证明当前自托管目标可按同一命令升级。

### 4.4 推送后检查清单

在 SQL Editor 或数据库检查里确认：

- `public.patients` 存在
- `public.treatment_lines` 存在
- 两张表的 RLS 都开启
- `patients_set_updated_at` trigger 存在
- `treatment_lines.patient_id -> patients.id` 级联删除存在

以下只读 SQL 仅覆盖早期两张表；当前还需按实际迁移与权限合同核验：

```sql
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
  and tablename in ('patients', 'treatment_lines');

select policyname, tablename
from pg_policies
where schemaname = 'public'
  and tablename in ('patients', 'treatment_lines')
order by tablename, policyname;

select tgname
from pg_trigger
where tgname = 'patients_set_updated_at';
```

## 5. Storage bucket（历史配置参考）

### 5.1 创建 bucket

在 Dashboard → Storage 中手动创建：

- bucket 名：`patient-assets`
- 公有访问：关闭

早期 MVP 仅建立 Storage 基础设施，未把上传流程接入主 UI；当前功能范围以验收表为准。

### 5.2 对象路径约定

所有对象 key 必须以用户 uid 作为第一段目录：

```text
<uid>/<filename>
<uid>/images/<filename>
<uid>/attachments/<filename>
```

不要把文件直接丢到 bucket 根目录。路径第一段如果不是 uid，后面的 policy 会直接拒绝访问。

## 6. Storage policy（历史手工 SQL）

以下保留早期手工策略脚本，不代表当前迁移缺失或应直接执行。恢复时先核对当前 `supabase/migrations/` 与目标策略，避免覆盖已有权限。

```sql
drop policy if exists patient_assets_select_own on storage.objects;
create policy patient_assets_select_own
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'patient-assets'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists patient_assets_insert_own on storage.objects;
create policy patient_assets_insert_own
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'patient-assets'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists patient_assets_update_own on storage.objects;
create policy patient_assets_update_own
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'patient-assets'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'patient-assets'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists patient_assets_delete_own on storage.objects;
create policy patient_assets_delete_own
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'patient-assets'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
```

为什么是 `to authenticated` 而不是额外给 `anon`：

- 历史 Supabase Anonymous Sign-In 创建的用户拥有真实 uid，属于 `authenticated` 角色
- 当前访客 Demo 不创建身份、不访问 Storage；不能与旧匿名会话混为一谈
- 因此仍然走 `auth.uid()` 和 `authenticated` 角色逻辑

### 6.1 Storage 验证清单

至少做一次人工验证：

- 用户 A 上传 `A_UID/test.txt`，自己可读
- 用户 B 读取 `A_UID/test.txt` 失败
- 其他旧匿名 uid 或未认证请求读取 `A_UID/test.txt` 失败
- 上传到 `wrong-prefix/test.txt` 失败

## 7. 术语表

### project_ref

Supabase Cloud 项目的短标识。历史新加坡项目为 `irkjblpzmclqekxbexll`，其 URL、函数域名、pooler 用户名使用该值；当前上海目标不是这个云项目。

### anon key

前端可见的匿名公钥。它不是 service role key，但也不能乱提交进仓库。

### service role key

高权限后端密钥。前端绝不能使用，也不应该放进 `.env.local`。

### session pooler / PgBouncer

数据库连接池入口。历史云项目曾验证显式 `--db-url` + pooler URI；不把该记录当作当前上海升级证据。

### cmux

`cmux` 不是本项目概念。

如果你脑子里想的是“为什么 `db push` 这里有个特殊地址”，你要找的其实不是 `cmux`，而是：

- session pooler
- PgBouncer
- 连接池地址

一句话：本项目没有 `cmux`，这里只有 Supabase 的 pooler / PgBouncer 连接池地址。

## 8. 常见错误

### 8.1 `Missing Supabase environment variables in .env.local`

原因：`.env.local` 没填全，或者 key 名拼错。

检查：

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_SUPABASE_EDGE_FUNCTION_URL`

### 8.2 `supabase db push` 连接失败

常见原因：

- 用了旧密码
- 用了非 pooler 地址
- 复制了不完整连接串
- region host 不匹配

以上针对历史云项目。先确认操作目标和授权，再核对对应连接串与迁移状态，不直接对上海重试旧命令。

### 8.3 查询/写入被 RLS 拒绝

典型症状：

- 查不到自己刚写入的数据
- 插入时报 policy error

优先检查：

- 当前 session 是否真的登录成功
- `patients.user_id` 是否等于当前 `auth.uid()`
- `treatment_lines.patient_id` 指向的 patient 是否属于当前用户

### 8.4 Storage 返回 403

优先检查：

- bucket 是否真叫 `patient-assets`
- policy 是否已创建
- 对象 key 第一段是否为当前 uid
- 当前用户是否真的有 session

### 8.5 Edge Function URL 404（历史云部署参考）

本节保留云端 secrets/deploy 排障方式；上海函数部署使用自托管手册，真实配置与验收按当前目标核对。

原因通常是：

- `VITE_SUPABASE_EDGE_FUNCTION_URL` 已填
- 但 `llm-proxy` 还没部署，或者部署后函数名不匹配

也就是说：URL 可以存在，但函数可能尚未上线。

当前实现真相源：

- `supabase/functions/llm-proxy/index.ts` 是 Deno 启动壳
- `supabase/functions/llm-proxy/handler.ts` 是 Gemini / DeepSeek provider proxy 核心
- 前端统一入口是 `src/lib/llm/index.ts`
- 真正对外可用仍取决于：
  - `supabase secrets set GEMINI_API_KEY="..." DEFAULT_GEMINI_MODEL="gemini-2.5-flash" DEEPSEEK_API_KEY="..." DEFAULT_DEEPSEEK_MODEL="deepseek-v4-flash" DEFAULT_LLM_PROVIDER="deepseek" DEEPSEEK_BASE_URL="https://api.deepseek.com"`
  - `supabase functions deploy llm-proxy`

当前系统内置路径使用 `DEFAULT_LLM_PROVIDER=deepseek`。DeepSeek key、余额、限流和结构化提取 live 验证必须在发布前复核；回滚时改回 `gemini` 并记录原因。

### 8.6 旧匿名请求返回 422

典型返回：

```json
{"code":"anonymous_provider_disabled","message":"Anonymous sign-ins are disabled"}
```

当前访客入口不应发送匿名认证请求；若触发此错误，先核对访问的前端版本和网络请求，不以开启 Anonymous Sign-In 修复 Demo。历史客户端的新增匿名请求与已有匿名 session 刷新是不同链路；旧 uid、病历和会话应单独保护、复验，不能通过删除账户排障。

### 8.7 邮箱注册、确认与恢复失败

当前注册显式传入 `/auth/callback` 作为 `emailRedirectTo`；找回密码显式使用 `/auth/reset-password`。注册成功但没有 session 时显示待确认与重发，不是“注册未返回有效会话”的失败。

- 注册或发信失败：核对 Email provider、Site URL、精确回调白名单、SMTP 和受控邮件模板；保持 Confirm email 开启。响应成功只说明请求被接受，不证明目标邮箱已收到邮件。
- `email_not_confirmed`：先完成确认或重发；不要反复改密码，也不要关闭确认。
- 错误凭据：显示中性登录失败；429/邮件或请求限流提示稍后重试，5xx/`unexpected_failure` 提示服务故障，不能都归为密码错误。
- 邮件跨浏览器：使用确认 `token_hash` + `type=email` 或恢复 `token_hash` + `type=recovery`；旧 PKCE 链接仍依赖发起浏览器的 verifier，不能把该条件套到新模板。
- 恢复链接过期、被消费、类型错误、缺少凭据或验证失败：显示链接错误并重新申请；浏览器已有 session 不能授权修改另一个账号密码。
- 改密失败保留表单供重试；账号切换或链接变化后不应用旧提交结果。日志不得记录密码、链接 token 或完整认证响应。

具体模板变量、隔离验证与正式投递步骤见[认证手册](../authentication.md)。

## 9. 发布前 Supabase 安全与可用性复核

早期清单曾对应 11.5 阶段。当前发布仍需按目标逐项核验，不能用隔离本机八项 Auth/SMTP 通过代替上海 SMTP、真实收件箱和完整登录链路。

### 9.1 RLS / 数据隔离复核

- 用两个不同已登录账户验证：用户 A 看不到用户 B 的 `patients` / `treatment_lines`
- 对既有匿名会话验证：原 uid 及记录归属保持，刷新后仍只能读写自己的数据；不为访客验收新建匿名用户
- 随机抽查新建、编辑、刷新恢复、退出后重登这几条链路，确认 `user_id = auth.uid()` 约束没有被绕开
- 若发布环境更换后端，按当前迁移和发布手册复核完整 schema/RLS；`4.4` 仅为早期局部检查

### 9.2 Storage 访问策略复核

- `patient-assets` bucket 仍为私有
- `storage.objects` 上的 policy 仍存在，且路径第一段必须是 uid
- 用户 A 无法读取用户 B 的对象
- 匿名会话无法读取其他匿名 uid 或注册用户的对象
- 错误前缀（如 `wrong-prefix/test.txt`）仍会被拒绝

### 9.3 Edge Function / 核心链路复核

- `llm-proxy` 已部署到当前发布环境，对应 `VITE_SUPABASE_EDGE_FUNCTION_URL` 可达
- 前端请求仍只打到 Supabase Edge Function，不直接暴露模型 API key
- Gemini / DeepSeek API key 均只存在于 Supabase secrets；浏览器网络请求只包含 Supabase JWT
- `DEFAULT_LLM_PROVIDER=deepseek` 与 `DEFAULT_DEEPSEEK_MODEL=deepseek-v4-flash` 符合当前系统内置发布策略；临时回滚到 Gemini 时记录原因
- 发布环境里至少手动走一遍真实账户：登录 → 提取 → 追问 → 渲染 → 编辑 → 导出；旧匿名会话另验身份与数据连续性
- 访客单独验证 `/demo/home`、虚构数据、刷新重置与零真实服务调用，不因 Demo 改开匿名 provider
- 邮箱确认保持开启，分别验收注册、重发、跨浏览器确认/恢复、错误链接与限流；手机/微信仍隐藏

### 9.4 早期 11.5 缺口记录（历史）

以下只记录当时缺口，不能当作当前状态；现状以验收表、自托管与认证手册为准：

- 当时尚无发布环境的已执行 11.5 勾选记录。
- 当时 Storage policy 为手工 SQL，`llm-proxy` 还需核对外部 secret、provider 与部署。
- 当时匿名入口依赖 Auth provider；当前入口已改纯 Demo，旧匿名数据兼容仍保留。

## 10. 一次性恢复清单

当前上海目标恢复按[自托管手册](../supabase-self-hosted.md)执行；下面仅列核对顺序，不授权重建、迁移或发布：

1. 确认目标、当前数据库与备份；保留既有 uid、session 和病历，不直接重放本页历史新加坡命令。
2. 对齐固定上游、运行配置和全部当前迁移/函数；已有手工 SQL 先核对，Storage 策略也以实际版本为准。
3. 配置 Email provider、开启邮箱确认、SMTP、确认/恢复模板及精确回调白名单；不要以关闭确认解决发信问题。
4. 配套支持 `token_hash` 的前端与模板；新访客只进 Demo，旧匿名会话单独复验，手机/微信保持隐藏。
5. 完成本机隔离认证检查后，在获授权的目标验证真实发信、收件、确认、重发、登录和恢复；分别记录结果。
6. 用不同账户与既有匿名身份验证隔离、刷新、退出与业务读写；模型/OCR、Storage 和恢复按各自手册验收。
7. 完成目标环境验收后再进入发布流程。本轮未部署。

## 11. 历史文档漂移

这不是阻塞，但下次排查时别被旧文档带偏：

- `docs/products/archive/spec.md` 仍写 `001_initial_schema.sql`，真实文件是 `001_init.sql`

当这些旧文档和本手册冲突时，以迁移文件和实际目录为准。
