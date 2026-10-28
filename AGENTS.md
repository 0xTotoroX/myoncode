# 知见 / MyOncode — 肿瘤全程管理工具
Map: required

Vite + React 18 + TypeScript + Tailwind CSS v4 + Pearl / React Aria + Supabase Auth/PostgreSQL/RLS/Edge Functions；Cloudflare Pages Functions 提供微信协议适配预研，Capacitor 8 包装同一 Web 构建。

## 当前范围与真相源

- 面向肿瘤患者与家属的全程治疗信息管理，核心闭环为文字/报告输入 → AI/OCR 提取 → 人工复核 → 病历持久化 → 时间线、指标、症状、随访 → 受控分享与导出。基因变异和信号通路解读仍是未来能力。
- 17 项功能及实现/验收缺口以 [SaaS 验收表](docs/products/saas-acceptance.md)为准；不通过删功能或降低标准精简代码。本地测试、开发环境、生产服务分别验收。
- 最新用户指令优先于文档快照。产品名及域名见 [命名记录](docs/products/product-naming.md)，部署与微信入口见 [国内上线评估](docs/products/domestic-launch.md)；不得把候选品牌或未来能力视为已上线。
- 设计唯一入口为根 [DESIGN.md](DESIGN.md)，包含 Pearl 的视觉、公共布局、底面、品牌与 RSI 演进规则；依赖职责见 [DEPENDENCIES.md](docs/design/DEPENDENCIES.md)。2026-10-24 用户已整体授权正式项目本地 Pearl 改造：按[唯一执行清单](docs/design/INTEGRATION.md)连续完成六阶段与统一验收，无需逐页批准；不推送、不发布。保留内容、业务行为、Pearl 配色与玻璃 Dock。此前实施记录与获采纳方案原文见[迁移前归档](docs/design/archive/2026-10-24-pearl-product-migration/README.md)。品牌采用 `unicorn-sign`；原生、小程序与真实服务分别验收，不能用本地检查代替。
- 设计原则：避免不必要的二级标签或说明。让布局来传达说明。
- 已记录的行为合同在 [openspec/specs/AGENTS.md](openspec/specs/AGENTS.md)，活动变更在 [openspec/changes/AGENTS.md](openspec/changes/AGENTS.md)。规范需与当前实现、验收表交叉核对；旧规范不得覆盖最新用户指令，发现差异先明确待同步项，不按旧文档回退有效功能。archive 只作历史依据，不充当执行清单。根文档迁移前的详细基线与既有约定完整保存在 [repository-context.md](docs/architecture/repository-context.md)。
- 保留有效业务逻辑、数据与后端；前端的信息架构、页面分工、导航和组件可重新规划，不要求逐页套用原结构；成熟版本的独立迁仓与生产切换需要各自验收。不创建第二套长期开发真相，不盲目 checkout/reset 或全局替换。

用户已采纳的新设计优先于“沿用原有主题”等默认维护偏好。下方及各级地图的目录、组件、库名和技术栈描述用于定位现有实现，不冻结布局、CSS、文件结构或供应库；正式运行现状不等于新设计约束。旧视觉限制集中在 [archive](docs/design/archive/README.md)，只作历史依据。

## RSI 自进化与规则维护

- 本项目采用基于证据的持续改进：用户重复纠正、实际任务受阻或规则与实现冲突时，先核对当前源码、设计决定和原始证据，区分漏读、未落实、过时、歧义与需求变化。已有要求未执行时修正加载入口或实现，不重复堆“必须”与库名禁令。
- 项目协作约定在本文件，模块事实在对应 AGENTS.md，设计与演进流程在 [DESIGN.md](DESIGN.md#rsi设计系统如何演进)，依赖取舍在依赖表；可由程序防止的错误优先修代码或有意义的检查。只维护受影响的唯一源及导航，不复制第二份规则，不改全局 Magpie 分发源。
- 清理失效规定时保留来源快照，撤下活动入口的旧要求；历史 AGENTS、OpenSpec、参考图和 CSS 不可重新覆盖当前决定。内容、服务、隐私、数据和可访问性合同继续有效，不能以清理设计为由删掉行为。
- 在已有授权内完成修正并做相称验证；记录候选、已采纳、Demo 验证、正式接入与发布的实际阶段。模型能力升级只触发提案和验证，不自动换设计或扩大授权。
- 以原问题是否减少复发判断改进；本轮仅验证规则一致性时，后续同类任务仍需复核。无效或过宽条款应收窄、合并或移除，不以规则数量增加当作进步。

## L1 目录地图

| 目录 | 职责与局部入口 |
| --- | --- |
| src/ | SPA 路由装配、公共组件、领域与服务模块、状态和样式；[地图](src/AGENTS.md) |
| supabase/ | SQL 迁移、RLS、事务 RPC、服务端函数和合成数据检查；[地图](supabase/AGENTS.md) |
| functions/ | Cloudflare Pages Functions 微信 OAuth2 协议桥接；[地图](functions/AGENTS.md) |
| config/ | TypeScript、Vite/Vitest、ESLint 与移动壳配置正文；[地图](config/AGENTS.md) |
| scripts/ | 依赖与设计检查、隔离数据库/认证验证入口；[地图](scripts/AGENTS.md) |
| public/ | 静态资源、PWA worker/图标、部署 headers/redirects、授权音频；[地图](public/AGENTS.md) |
| .vscode/ | 项目级浏览过滤，仅隐藏五类本地依赖/产物；[地图](.vscode/AGENTS.md) |
| .github/ | PR 模板、依赖检查、CI 与显式发布；[地图](.github/AGENTS.md) |
| ops/ | 自托管运行模板、备份恢复与切换准备；[地图](ops/AGENTS.md) |
| mobile/ | 非当前优先目标的 Capacitor iOS/Android 原生壳与合同测试；[地图](mobile/AGENTS.md) |
| docs/ | [文档入口](docs/README.md)优先展示当前范围、验收、设计与规范；历史导航折叠，原路径保留 |
| docs/design/ | 当前设计决定、整体结构提案、实施记录与历史归档；[入口](DESIGN.md)、[地图](docs/design/AGENTS.md) |
| docs/products/ | 范围、17 项验收、路线、命名与国内上线；[地图](docs/products/AGENTS.md) |
| docs/architecture/ | 数据模型、架构图和详细基线说明；[地图](docs/architecture/AGENTS.md) |
| docs/operations/ | 发布、云开发、PWA/原生验证、自托管手册；[地图](docs/operations/AGENTS.md) |
| docs/log/ | 提交日志与专题复盘，事实由 Git 和对应证据核对；[地图](docs/log/AGENTS.md) |
| archive/ | 本地恢复备份及原桌面旧项目；视觉正文已分类至 docs/design/archive/，历史源码排除 lint/测试；[索引](archive/README.md)、[地图](archive/AGENTS.md) |
| openspec/ | [阅读入口](openspec/README.md)区分待办、清单完成与归档；specs/changes 地图继续维护合同，不新增重复指令地图 |

## 根配置与运行入口

| 文件 | 契约 |
| --- | --- |
| package.json · package-lock.json | 脚本、依赖和锁文件；Node.js 22，以锁文件安装 |
| tsconfig.json | 编辑器与 tsc -b 的项目入口，引用 config/ 下应用/工具配置并保留 @/ 别名 |
| eslint.config.js | 编辑器与 CLI 发现入口，仅转出 config/eslint.js |
| index.html | SPA 挂载页、主题初始化、PWA metadata；内联脚本与 CSP hash 配套 |
| capacitor.config.ts | 根级 CLI 发现入口，仅转出 config/capacitor.config.ts；平台工程位于 mobile/ |
| edgeone.json | 腾讯云 Makers/Pages 预构建产物的公开路由与安全头契约；不打包 Cloudflare 微信适配器 |
| config/frontend.json | 已审核的公开 VITE_ 构建值，腾讯云构建与 CI/CD 共用；不保存服务端密钥 |
| wrangler.jsonc | 旧 Cloudflare 回退入口及微信 KV/回调预研；不再提供前端构建变量，当前 CD 发布到腾讯云 |
| .env.local.example · .dev.vars.example · .gitignore | 非敏感配置模板与本机凭据/产物忽略边界 |
| README.md · README.en.md | 中英文项目说明与前后端目录入口 |
| LICENSE · LICENSING.md · THIRD_PARTY_NOTICES.md · LICENSES/ | AGPL-3.0-only 原文、有权授权范围、源码交付要求、第三方边界与原 MIT 历史证据 |
| SECURITY.md · CONTRIBUTING.md · CODE_OF_CONDUCT.md | 安全报告、贡献和协作规则 |
| AGENTS.md | 项目与模块指令的唯一文件名；不维护其他工具兼容导入文件 |

## 核心架构与行为边界

- 前端在 src/ 与 public/；src/lib/ 中的 Supabase、LLM、OCR 模块是浏览器客户端，不是服务端。后端代码分为 supabase/functions/ 的 Deno API、supabase/migrations/ 的数据库权限/事务及 functions/ 的 Cloudflare 微信协议适配；当前没有另一个独立 Node API 服务目录。ops/ 与 .github/ 管部署，mobile/ios/ 与 mobile/android/ 是 Web 原生壳，当前优先完善 Web，不扩展原生产品能力。
- 运行时视觉与基础交互统一来自 src/design-system/index.ts：Pearl 变量/静态 CSS、React Aria、Lucide 和原生字段适配。src/components/product 只适配路由、患者和账户，公开页使用 PublicLayout；不复制第二套材质。旧 Nova/Radix 控件、顶栏、导航与 ff 主题桥接已退出活动源码，原文在 archive/retired-web-ui-20261024。主题偏好由 src/lib/theme.tsx 和 accent.ts 接到 Pearl，稳定存储键继续保留。组件来源、原生属性/ref、可访问交互与服务行为须可追溯；具体库、外观和文件结构可按 DESIGN.md 演进。
- PatientRecord 包含 basicInfo、可选 initialOnset、按 lineNumber 排序的 treatmentLines 和独立 labResults。三类患者形态分别决定初发/治疗线渲染；患者身份和关键背景须容易识别，具体位置由新信息架构决定；缺失 tumorType/stage/regimen 要提示。
- 免疫组化和基因检测绑定各初发/治疗阶段，不移到全局摘要。lab_results 是指标读数真相，lab_report_batches 保留上传/OCR/审核来源事实。
- 病历/化验写入使用数据库事务。persist_patient_record 验证 expected_owner_id = auth.uid()、保留子记录身份，并支持幂等创建；无逐表旧写入降级。所有 owner 表及 RPC 权限以 [数据模型](docs/architecture/data-model.md)和实际迁移为准。
- /share/:code 仅通过 get_shared_patient_record 解析 capability 与脱敏数据；base tables 保持 owner-only。分享保存 hash、支持过期与撤销，不返回 raw owner id；不能把授权阅读当匿名化。
- 认证以 Supabase Auth 为唯一真实会话来源。新访客入口复用 /demo/home，不创建匿名账户；旧匿名 uid、会话和病历保留。邮箱确认/重发/找回、真实 SMTP 待办及手机/微信接入见[认证手册](docs/operations/authentication.md)，本地验收不代表已部署。字段编辑按病历/账号排队；主题/语言切换不重建编辑队列；工作台模型动作互斥并丢弃迟到的跨账号结果。
- 模型/OCR 经 Edge Function；系统密钥仅在服务端，用户密钥通过加密 llm_provider_settings 保存。consume_usage 串行校验分钟/滚动月额度，拒绝 429、故障 503，获准的失败尝试仍计数；客户端不能调用 unchecked record_usage。套餐/支付配置单独验收。
- 当前主导航为 /home 总览、/record/:id 病历、/record/:id/treatment 治疗、/analytics/:id 指标、/record/:id/follow-up 随访；/add 为独立添加操作；/patients 保存全量病历与统计，/models 管理目录与 BYOK。/app、/dashboard 和旧 Demo 深链接兼容。会话草稿与按患者隔离的 AI 对话跨页保留但不跨刷新；AI 字段建议复用人工核对流程，交接与保存前检查最新版本，未经确认不写入；返回添加时检查同患者最新版本，未提交字段、失败编辑和账号/模式切换受退出护栏保护。
- /demo 起始只保留“佚名”乳腺癌患者，病例唯一源为 src/lib/demo-breast-cancer.json，与本机隔离预览共用；只使用完全虚构资料和跨页内存状态，不挂 AuthProvider、不初始化 Supabase、不读真实偏好/密钥、不调用 OCR/LLM/支付/注销；刷新/重置恢复。界面与导出按正式产品呈现，不增加 Demo/虚构横幅或姓名后缀，具体呈现规则见 DESIGN.md；内部合成数据标记、服务隔离和进入/退出导航继续保留。
- 隐私门控与 /privacy 共用 src/lib/privacy.ts。错误上报仅发送诊断字段白名单，不发送路由凭据、表单/患者正文；未配置时 no-op。
- PWA 缓存静态壳与本地字体，不缓存患者/API 私有响应及带 auth code/share capability/record id 的导航响应 URL。构建更新等待旧标签关闭；不要未经验证移除 SHA 摘要、CSP hash、能力码 hash 或相关完整性机制。
- 原生壳复用 dist，不复制患者数据真相；分享地址、认证深链、文件导出须分别实机验收。Web 登录尚无微信入口（仅保留服务端适配预研）；小程序需独立实现，不能直接把网页当小程序。
- 默认采用 v0.6 青灰强调色，既有用户选择继续保留；八强调色的填充、黑白按钮前景、可读文字各自派生；临床状态色独立并适配双主题。Stitch 历史源以 screenInstances.label 为页面名称，不能用 project/list title 替代。
- 当前切换按用户确认的全测试数据处理：不导入旧云数据，以独立 Auth 存储命名重新登录；上海后端已验收，当前网址发布记录见自托管手册。当前后端/自托管/上线证据详见上述验收表和手册。19 份迁移的本地检查不代表生产已执行；Codex Cloud 私有开发环境也不代表产品部署。发布前端前必须协调匹配的迁移/函数版本与回滚。

## 工作与验证约定

- OpenSpec 只记录经确认的功能行为、权限/数据合同和用户流程变化；它不参与应用运行，也不决定产品路线。外观调整、行为不变的结构整理、文档清理与局部修复直接推进，按范围维护架构说明和复现检查，不强制完整 proposal/design/spec/tasks 流程。一个变更保留一份执行清单，不强制 Superpowers 或另建编排层。
- 规范同步与工具升级分别处理；CLI 升级或 openspec update 不会证明项目合同已跟上代码，不以批量生成旧工具入口代替审核差异。
- OpenSpec 常用只读命令：openspec list --json、openspec status --change "<name>" --json、openspec instructions apply --change "<name>" --json。新增合同用 openspec new change；baseline spec 必须含 ## Purpose 与 ## Requirements。
- 默认增量验证：局部修改只运行受影响的测试（显式文件或 test:related/test:changed）、相关文件 lint 和受影响运行时的类型检查；纯文档检查内容/链接，不跑产品全量。提交不要求重复全量；已通过且未受后续改动影响的检查不重跑。具体矩阵和命令见 CONTRIBUTING.md。
- 全量回归用于依赖/构建/测试配置变化、跨模块核心重构、影响范围不明及 CI 集成；coverage 用于 CI 或覆盖缺口分析，不作为每次本地修改的门槛。数据库检查限于数据/权限合同改动或 CI。
- 增量选择不是完整性证明：readFile 源码合同、CSS、SQL、静态资源及间接配置依赖需要显式补选；零测试命中不得报告为测试通过。不为低风险样式/文案新建镜像实现的断言；优先可观察行为和已复现缺陷，重复/过细静态断言在有替代证据时逐项精简。
- 常用验证：npm run lint、npm run type-check（含 app/node/两种 functions）、npm run test、npm run build；按范围使用 test:watch、test:coverage 和 test:database。数据库命令只针对一次性隔离容器/合成资料；不是生产验证。
- Vitest 默认 node，DOM 测试通过 @vitest-environment happy-dom 选择环境；globals 开启 testing-library cleanup，coverage/ 忽略。已有构建 >500 kB 提示不是失败，也不是测得的运行性能。
- 状态与权限用真实 React 生命周期/数据库行为验证；UI 检查长内容、窄屏和必要失败态。测试/类型/构建成功不替代真实 provider、目标环境、发布和真机验收。
- 提交粒度遵循 OpenSpec 变更或完成 Step 的边界；如活动合同有更具体 commit map，按其执行。相关检查通过后提交，不按每个 checkbox 建 commit。PR 标题和 squash 消息用 Conventional Commits。
- 保留 dirty 文件和当前分支；清理以引用关系和可证明职责为依据。档案不可当执行指令，私人凭据、真实病历和导出物不入 Git；历史清理、购买、备案、外部账户和发布各自依授权执行。

## 依赖升级整合

- 保留 main 的兼容依赖和 GitHub Actions 升级：React Router 7、Vitest/coverage 5、ESLint 10、Capacitor 四包 8.5.2。安装/CI 使用 Node.js 22 与锁文件；正式原生签名、真机和产品发布另验。
- SaaS 的 html2canvas-pro 与 Workbox 继续保留；Material Symbols 已由 Lucide 替代；config/vite.config.ts 通过 import.meta.dirname 定位项目根，预缓存摘要和 archive/ 排除同时生效。

## 许可与对应源码

- 有权授权的自有代码采用 AGPL-3.0-only；历史MIT授予及第三方代码/音乐/字体/图像保留原权利，不改授素材。本次不调查音乐权限。
- npm run build 在 dist/source/ 生成实际构建对应的源码包、修订/内容摘要和公开许可页，在 dist/licenses/ 收录全文及原始运行依赖通知；页面入口无需认证。未提交源码按快照标识，构建期间源码变化即失败。不要以旧远端main代替当前源码，不读取或打包凭据、运行病历、私人配置及历史私密资料；构建不执行发布/部署。
