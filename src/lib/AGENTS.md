# src/lib/
> L2 | 父级: [AGENTS.md](../AGENTS.md)

前端的业务逻辑、客户端和共享状态。服务端实现位于 `supabase/` 与 `functions/`。

业务目录
records/: 病历读写、字段编辑队列、分享、体格指标与病程时间；见目录 AGENTS.md。
labs/: 化验字典、来源列/限定值复核、趋势计算与批次保存；见目录 AGENTS.md。
documents/: AnyDoc Worker、本地文档计划与按需图片 OCR，含图 PDF 复用整份识别；见目录 AGENTS.md。
workspace/: 工作台状态、提取/OCR/编辑动作与页面控制器；见目录 AGENTS.md。
llm/: 模型请求适配、provider 设置客户端与协议类型。
theme/: surface、文字、边框和动效 token。

账号与服务边界
supabase.ts: 客户端初始化、独立 Auth 存储命名、可选旧会话导入、PKCE 回调和环境变量边界。
auth.tsx: 认证初始化、会话广播与退出；Demo 可通过 useOptionalAuth 读取空身份。
supabase-session-migration.ts: 自建目标的旧会话导入与迁移标记，保留源凭据。
password-recovery.ts: 用独立内存 AuthClient 将改密绑定到回调身份。
profile-settings.ts: 档案读写与注销，仅缺少可选 profiles 表时允许读取降级。
read-rows-by-id.ts: 按不可变主键读取完整集合，首屏可用精确计数收口，短页不视为结束；病历子记录与账号导出复用。
account-data-export.ts: 按当前身份分页导出账号数据，排除密钥和分享 hash。
side-effect-storage.ts: 当前用户的症状 CRUD、日期和写入结果校验。
follow-up-storage.ts: 随访 CRUD、按稳定游标跨 API 行数上限读回日期依据/项目/来源，绑定所有者的手工草稿幂等创建、批量事务导入及日期顺序校验。
follow-up-review.ts: 无服务副作用的随访校验、精确去重、来源合并、人工合并；按日期依据、项目和内容索引对比已有及本批记录；Demo 共用。
follow-up-import.ts · follow-up-import.test.ts: 文件文字/结构化表格生成待核对随访，区分检查/采样/报告日期，保留原值与来源；长文按3000字符分段，能容纳的日期标题段保持完整，仅在当前任务内保留通过解析校验的段，失败返回段号与继续入口。
dashboard-data.ts: 计数与最新指标/随访聚合，保留各分区错误。

提取与记录输出
extraction.ts: 结构化提取请求、JSON 解析、缺失字段追问与失败恢复；纯数据清洗/补全/合并委托 records/patient-record-normalization，保留既有导出入口。
extraction-prompt.ts: 紧凑的 PatientRecord 输出字段合同；资料按数据处理，禁止补写临床事实/建议，初发与明确的晚期线次分组。
medical-document-ocr.ts: 图片/PDF 校验、发起账号快照、可取消的单次 OCR 请求和文档/OCR 错误映射。
pdf-report-images.ts: PDF.js 同源内容检查与预览、按页排序转图、整份报告载荷限制和资源释放。
clinical-analysis.ts: 非诊断辅助分析 prompt、响应校验与调用入口。
export-record.ts: 等待克隆外部样式与字体后隔离浅色正文，按内容块/文字行分页生成 PDF/PNG；失败阻止无样式下载，下载前复核账号/页面作用域。
model-catalog.ts: 声明式模型目录与文字/图像默认模型。

共享状态与浏览器能力
demo-breast-cancer.json: “佚名”乳腺癌的唯一合成数据源；公开 Demo 与隔离预览共用，扩展临床背景不等于已实现字段。
demo-fixtures.ts: 单乳腺癌病例的浏览器内存适配，含化验、症状、随访、病例基准日期和同患者固定提取。
demo-session.tsx: Demo 跨页内存 CRUD、派生统计与重置，不访问真实服务或本机持久化。
demo-routes.ts: Demo 与账户模式分类，兼容旧 Demo 路径；Provider 与退出护栏共用。
theme.tsx: 主题、强调色和 DOM 同步；persist=false 时仅保留会话偏好。
locale.tsx: 语言、页面标题与文档语义同步；lang=en/zh 指定首次进入语言并在账户模式保存，persist=false 时仅在会话内生效且不读写本机偏好。
accent.ts: v0.6 默认青灰、八色预设、实际阅读底色上的可读强调文字及独立临床语义色。
brand.ts: 知见 / MyOncode 名称、简介、页面标题和下载前缀；不修改持久化技术标识。
brand.test.ts: 跨格式展示、PWA identity、存储/导出兼容及 CSP 引导脚本 hash 回归。
copy.ts: 页面、壳层与操作反馈的中英文文案。
privacy.ts: 隐私门控和隐私页共享文案；区分正式云端数据、纯内存访客与保留的历史匿名身份。
background-audio.tsx: 单一音频实例、播放意图、曲目切换与浏览器拦截状态。
background-audio-tracks.ts: 本地授权歌单 manifest 和稳定曲目 id。
pwa.ts: 生产 service worker 注册与敏感请求缓存边界。
network-status.ts: 在线检测与需要网络的操作反馈。
error-reporting.ts: 仅上报固定路由及已知错误类别，清理任意文本和堆栈。
async-resource.ts: 异步加载、重新加载与迟到结果隔离。
calendar-date.ts: 本地日历日期校验、日数差和日期偏移。
clipboard.ts: 剪贴板写入与兼容降级。
utils.ts: 类名合并等无业务状态工具。

测试
同名 *.test.ts / *.test.tsx: 对应模块的协议、边界和行为回归。
auth-session-migration.test.tsx / supabase-session-client.test.ts: 真实认证/客户端入口的迁移与存储失败行为。
auxiliary-record-storage.test.ts: 症状/随访写入归属及失败传播。
error-reporting.dom.test.tsx: 上报隐私、监听清理和失败不递归。
extraction-identity.test.ts: 模型身份清洗、可信身份保留与重复读数合并。
preference-storage.dom.test.tsx: 浏览器偏好存储不可用时，主题和语言仍可在当前会话切换。
locale-entry.dom.test.tsx: 语言入口参数优先级、刷新后的偏好、手动切换与 Demo 存储隔离。
security-headers.test.ts: 腾讯云/Cloudflare 两平台 CSP、主题引导 hash 与安全响应头。
file-size-contract.test.ts: src、functions、supabase 中源码文件的 800 行上限。

边界: 页面组合数据和动作，不重复实现存储/权限协议。Demo、账户会话与真实服务保持隔离。

patient-context.tsx: 同一账号/演示会话的当前患者记忆，深链接优先；不写浏览器存储，跨账号卸载。
product-queries.tsx: 每个产品会话独立的Query缓存，仅存已保存事实；按模式/账号/患者/资源隔离并在保存后失效，草稿仍属原控制器。
product-queries.dom.test.tsx: 患者/账号迟到结果隔离，以及显式保存后才刷新缓存的生命周期回归。


patient-assistant.ts：真实 chat 的只读对话、字段补丁校验与有限本地整理器；不保存患者。patient-assistant.test.ts 校验越界拒绝、阶段归属及原文保留。

[PROTOCOL]: 结构或契约事实变化时更新本文；仅在父级描述受影响时检查父级 AGENTS.md。

use-record-analysis.ts · use-record-analysis.dom.test.tsx：病历/随访共用的显式任务分析；同步请求锁、已保存病历变化及卸载后的迟到结果隔离，Demo固定结果零真实调用。分析本身不持久化。
Demo内存编号生成会避开fixture及已有患者/治疗线/化验/症状/随访编号；新增和编辑不覆盖其他样例，reset仍按原合同恢复。

dashboard-data.ts同时提供loadAiUsage30d：复用现有owner/RLS用量计数，先验证登录；统计失败不返回零，未修改服务端合同。
