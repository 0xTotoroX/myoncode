# src/routes/
> L2 | 父级: [AGENTS.md](../AGENTS.md)

成员清单
demo-flow.dom.test.tsx: 真实 App 装配的演示逐页零 Supabase/网络调用、偏好隔离、模式内导航、公共许可入口与会话重置回归。
lab-analytics-page.dom.test.tsx: 验证指标加载/失败/真实空态互斥、重试读取同患者，以及携带 patient 参数进入化验上传。
record-saving.test.tsx: 真实 RecordPage 验证连续字段保存、失败后恢复、语言切换和迟到请求隔离。
workspace-state.test.tsx: 真实 React 生命周期下验证账号/患者隔离、主题语言保持、串行保存、幂等重试、OCR/追问互斥及迟到恢复隔离。
login-page.tsx: 邮箱登录、注册、确认信重发与找回密码的表单接线；有效登录 replace 到 /home，访客直接进入独立 Demo，不创建匿名身份。
login-page.logic.ts: 统一 Supabase 邮箱/OAuth 调用、redirect 与反馈；区分待确认、错误凭据、限流和服务故障。
login-page.logic.test.ts: 认证动作回归，验证待确认与重发、密码长度、邮箱规范化、错误分流、重置邮件和 OAuth。
login-success.dom.test.tsx: 登录恢复的路由回归，验证错误回调后的显式成功、重置入口切回登录、历史替换、待确认注册与旧会话错误优先。
auth-callback-page.tsx: 公开 OAuth / 邮箱确认回调路由；处理 query/hash 错误与失败恢复，成功后进入 /home。
auth-callback-page.logic.ts: PKCE code 与邮件 token hash 兑换去重、类型校验、旧会话恢复与失败映射；恢复密码必须取得本次链接凭据。
auth-callback-page.logic.test.ts: 回调错误优先、跨浏览器邮件确认/恢复、重放去重、类型拒绝及旧会话不能掩盖验证失败的回归。
privacy-page.tsx: 独立隐私条款页，对应 /privacy，消费 Pearl PublicLayout、阅读底面与减少动态支持，复用共享隐私真相源并提供可访问政策说明
lab-analytics-page.tsx: 真实病历或 Demo 内存会话的患者指标编排，复用 LabAnalyticsDashboard，区分加载/失败/真实空态并携带 patient 与 task=labs 进入 /add 上传；不读取公开分享码。
lab-analytics-page.test.tsx: 指标页 Demo route 回归测试，约束 /demo/analytics 使用正常产品呈现、模式内导航与完整血常规/血生化/肿瘤标志物数据
workspace-page.tsx: /add（兼容 /app）页面组合，连接 lib/workspace 控制器与病历/化验/随访任务选择、输入、折叠追问、草稿核对和显式保存；随访入口复用 FollowUpImport 的逐文件处理与事务读回，模型/OCR/保存互斥并按账号隔离，不承载正式导出。
workspace-page.test.tsx: 工作台输入/预览、真实缺失提示、公共壳层与中英文导航回归。
workspace-page-metrics.test.tsx: 病历字段、治疗经过和检查证据展示，追问/OCR 失败保持原记录的回归。
demo-mode.logic.ts: 默认虚构病历的兼容读取入口，不接触 Supabase 或公开分享码。
demo-mode.logic.test.ts: 默认 fixture 的独立副本读取回归。
record-page.logic.ts: 病例详情 route 逻辑层，复用 patient-record-storage 的 patients/treatment_lines/lab_results 读取，并保留 active load-state 归一，不导出 React 组件
record-page.tsx: 真实/演示病历编排，共享字段编辑队列、档案/表格/Gantt、保存屏障后的固定快照预览/导出与患者导航；Demo 保存到内存，AI 和分享只作预览。
use-record-shares.ts: 按账号和患者管理一次性链接，串行核对列表、创建和撤销，结果不明时先重新读取。
record-shares.dom.test.tsx: 使用合成分享验证到期、撤销正确的地址、晚到响应、跨账号及未确认结果下的禁用与恢复。
record-page.view.tsx: 病历三视图与独立治疗阶段浏览；共享原编辑队列、失败反馈和导出。病历姓名可直接编辑，阶段深链接由treatment-workspace承接。
record-page.test.tsx: 档案/表格/Gantt 三视图、完整字段及逐线资料、Demo 边界、患者导航与导出职责回归。
shared-record-page.tsx: 公开只读分享页，对应 /share/:code，通过授权码状态加载单份 PatientRecord，复用 RecordDossier 但禁用编辑、导出和 AI 分析动作，页面根节点只消费 route reveal
shared-record-page.test.tsx: 分享页源码合同测试，约束 /share/:code 公开装配、授权码加载、过期/撤销/错误反馈与只读能力边界

follow-up-page.tsx: Pearl复诊准备、就诊历史与无外围白卡的表单；按检查/采样/报告/就诊日期依据展示项目和来源，携带患者进入文件导入；上下文AI问题可采用/撤销到草稿，手工新增草稿按患者复用请求编号，已保存草稿改动须核对确认后编辑；保留随访状态、校验与删除。

follow-up-page.dom.test.tsx: 随访编辑、日期逆序、读取/写入失败、删除确认与患者切换的 DOM 回归

side-effects-page.tsx: 随访下的Pearl症状表单/历史；症状预设、患者/治疗线、日期和严重程度保留；事实摘要按需展开，条件变化清空旧摘要。

side-effects-page.dom.test.tsx: 症状 CRUD、摘要范围与失效、数据不完整、日期验证和患者切换的 DOM 回归

dashboard-page.tsx: 真实计数、逾期/今日随访、我的病历分页列表与分区错误恢复，列表独立加载并按账号隔离迟到响应

dashboard-page.dom.test.tsx: 真实计数、病历分页与患者链接、空态、失败重试、账号切换、导航及日历提醒的 DOM 回归

record-navigation.dom.test.tsx: 患者导航、默认折叠分享及方向键/Home/End 页签切换与焦点回归

auth-callback-pages.dom.test.tsx: 真实 React/Router 生命周期验证回调终态、错误优先、恢复凭据与表单重试，验证账号切换取消迟到密码提交。
donate-page.tsx: routes 的一次性捐赠页。功能全免费，这里只发起 Stripe payment checkout；未配置密钥时展示说明而不假装可支付。
models-page.dom.test.tsx: routes 的模型配置页 DOM 测试，约束目录条目渲染、DeepSeek v4 默认标记、自带密钥面板承载与设置页入口。
models-page.tsx: routes 的模型配置页，按 Codex++ 目录协议展示默认模型目录（文字 deepseek-v4-flash / 图像 deepseek-flash），并承载从工作区输入区迁移过来的自带密钥设置面板。
reset-password-page.tsx: /auth/reset-password 公共入口；链接/账号 key 隔离表单与迟到提交，不用浏览器会话替代有效链接。
settings-page.dom.test.tsx: routes 的账户设置 DOM 测试，验证账户身份展示、显示名称保存链路、语言/主题偏好即时应用与档案写入、档案服务缺失时的降级提示。
settings-page.tsx: 账户身份、档案和本地语言/主题/强调色偏好编排，提供完整 JSON 导出与确认词注销；Demo 仅预览，缺可选 profiles 表时明示本地降级。

法则: 路由页负责组合页面块；认证动作可局部抽离为同目录逻辑层，但不能绕过 Supabase Auth 或复制全局 session 状态机；分享页只能消费授权码换回的单份只读记录。

home-page.tsx · home-page.css: /home 无AI的Pearl总览和 /follow-up 选择入口；读取已保存病例/症状/随访，组合当前治疗、近期变化、下次安排和最新指标，分区失败分别重试。

[PROTOCOL]: 结构或契约事实变化时更新本文；仅在父级描述受影响时检查父级 AGENTS.md，已加载且未变化的内容不重读。

router-upgrade.dom.test.tsx: 真实 BrowserRouter 验证匿名守卫、患者链接、公开分享与认证回调。
升级兼容：SettingsPage 同时绑定 Demo 会话和真实账号，普通重渲染保留草稿，身份变化清空旧档案；症状摘要随范围/源数据/语言条件变化清除。

D阶段：全部病历的治疗/指标选择返回正确任务；分区统计与稳定分页继续复用原服务。测试不再冻结旧双DOM、边框或类名，仍验证数据/来源/可达操作。

E阶段：设置以账户/外观语言/数据/关于分区，模型页显示实际近30天调用数，读取失败不伪装为零。登录/回调/重置/隐私/分享采用Pearl公开布局，无AI与患者菜单；分享页保留只读限制。支持捐赠仅改展示，不调用真实支付验收。
