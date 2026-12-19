# Pearl 依赖选择与职责

上级：[DESIGN.md](../../DESIGN.md)。2026-10-24 用户已采用本方案，并整体授权正式项目本地接入。**原提示词中的库名不是用户约束；以下是按本产品做出的、允许修订的工程选择。** 正式实现按唯一 INTEGRATION 清单迁移、验证与本地提交；不推送、不发布。

## 当前采用

| 职责 | 最终选择与原因 | 当前落实范围 |
| --- | --- | --- |
| 视觉与布局 | Pearl 变量、组件 CSS、AppShell / DashboardLayout / MobileDock；控制配色、玻璃与信息层级 | 正式产品、5188 四页/组件/布局预览及 5190 产品预览共用同一源码；总览无 AI，任务页可三栏，手机玻璃 Dock |
| 基础交互 | React Aria Components：无预设视觉，适合字段、焦点、键盘、触控、日期与文件交互 | 正式及预览均使用 Pearl 控件；旧 Nova/Radix 和生成器已退出，删除确认/原件/导出弹层行为由 Aria 承接 |
| 样式 | CSS 变量 + 组件 CSS；Grid/Flex 负责响应式；Tailwind 仅作已有工具/preflight 辅助 | 不增加另一套主题、CSS-in-JS 或默认组件皮肤；不是每页必须使用 Tailwind |
| 功能图标 | Lucide：现有覆盖足够，统一线条语言与尺寸 | 正式壳和两个 Demo 已使用；品牌独立采用 unicorn-sign，来源与接入状态见根 DESIGN.md，不增加功能图标库 |
| 表单与校验 | React Hook Form + Zod + resolvers：字段编辑、校验与确认分离 | 正式人工核对与两预览使用同一方案；现有串行提交队列保留，简单搜索/筛选用局部 state |
| 已保存数据 | TanStack Query：读取、提交结果与缓存更新统一；不与表单草稿混在同一 state | 正式读取缓存按账号/模式/患者隔离，提交后失效；草稿仍由原队列管理。Demo对接纯内存仓库，关闭无意义重试/聚焦刷新 |
| 本地交互状态 | hooks / reducer + 有范围的 Context | 菜单、主题、AI 面板、步骤状态；不让 Query 管弹窗，不让表单状态成为已保存病历 |
| 图表 | 正式保留临床 SVG；独立预览使用 Recharts | 正式已有坐标轴、范围、不同单位、日期定位、局部滚动、等价表格与SVG导出；换库没有用户收益，因此从正式安装清单移除未用的 Recharts，5190 的实际消费者继续按需加载 |
| 文件输入与原件 | 原生文件能力 + React Aria DropZone；AnyDoc 0.2.4 WASM 在 Worker 中解析 Word/文字 PDF，PDF.js 检查含图页面与预览 | 正式本地摄入入口按需补图片 OCR；Word 提供原件下载核对；原有两个独立预览仍按各自已验收范围呈现，未代表生产发布 |
| 基础运行时 | React + TypeScript + Vite；正式路由继续 React Router | 三宿主统一 React 18；两个 Demo 共用自己的锁文件/物理依赖，正式使用本仓库锁文件及 Router 7；解析去重避免两份 React |
| 文档与预览 | Markdown + 真实组件/布局预览 | DESIGN.md 唯一合同；暂不添加 Storybook 或发布 npm 包 |

当前共享组件实际直接使用 React、React Aria 与 Lucide；这描述**当前实现**，不等于“以后只能用这三个包”。表单、查询、图表、PDF 等留在应用层，公共控件不认识患者、数据库或临床算法。React DOM 由宿主挂载。组件源码可控指 Pearl 封装、主题与 API 可维护，不意味着上游库无需版本与许可管理。

## 按需引入与暂不采用

| 能力 | 当前处理 | 触发条件与优先候选 |
| --- | --- | --- |
| 新增正式图表 | 当前临床图已有完整行为，不预装第二套实现 | 新增图表类型时优先评估 Recharts；验证单位/参考范围、键盘定位、手机与导出后，在职责登记中扩大宿主范围 |
| 动效 | CSS 过渡 + 已确认的 Dock 局部 rAF；本轮不换材质或动画 | 有跨布局过渡、复杂退出或弹簧需求时首选 Motion；验证 reduced-motion、清理及手机交互后采用，避免两套动效处理同一对象 |
| 可调分栏 | Grid/Flex + 公共布局；现阶段没有拖动分栏功能 | 用户确实需要调整内容/AI 宽度时选 react-resizable-panels，并验证键盘、最小宽度与手机降级 |
| 拖拽排序 | 文件拖入已由 React Aria 处理 | 仅有文件拖入不引入 dnd-kit；出现复杂排序/跨容器任务再比较 Aria 与 dnd-kit |
| 跨区域客户端状态 | hooks/reducer/Context 足够 | 多区域频繁订阅造成实际维护或性能问题时再评估 Zustand；不能用它替换服务端缓存或表单草稿职责 |
| AI 流式文本 | Pearl 组合内容、来源和输入区；现为固定演示 | 接真实流式消息时再评估 Markdown 渲染与安全清洗；不预装整套聊天 UI/第二套主题 |
| 大列表/大表格 | 当前数量按常规列表呈现 | 实测数据量与交互需要时再选 TanStack Table/Virtual 等；不能仅因 Dashboard 外形而安装 |
| 正式导出 | 现有 jsPDF/html2canvas-pro 已接 Pearl 冻结预览，PDF/PNG实物验收 | Demo 本机 Chromium 仅用于独立文档试验；不直接复制到正式架构。按分页、文字层、手机与完整性决定是否替换 |

按需候选不是预安装清单。迁移前 Demo 精确版本以 5188 的 package-lock.json 为准；正式接入后由正式 package-lock.json 管理实际使用的包。React 18 / Router 7 保持兼容，基础字段使用 forwardRef；两个 Demo 的运行时与模块解析须隔离，不能加载第二份 React。归档查看器的冻结依赖仅在隔离 iframe 中加载，不属于当前依赖图。

## 已比较但没有选为当前底座

| 方案 | 取舍 |
| --- | --- |
| shadcn / Radix | 源码可控、正式已有积累；它仍是有效备选。此次选择 Aria 是为了让表单、文件、触控和焦点沿同一交互底座发展，不因 Nova 默认外观限制 Pearl |
| Base UI | 无预设视觉，适合自有设计系统；是替换底座时的主要候选。当前 Aria 已满足独立预览，暂不承担再迁移成本 |
| Mantine 等整套组件系统 | 覆盖广，但要维护额外主题映射；当前已有 Pearl 公共控件与布局，收益不足以支持并行引入 |

这是结合当前需求与源码的判断，不宣称某库在所有产品中最优。React Aria 的 [交互质量](https://react-aria.adobe.com/quality)、[无预设样式](https://react-aria.adobe.com/styling)、[表单接入](https://react-aria.adobe.com/forms#react-hook-form)，以及 [Query 默认行为](https://tanstack.com/query/latest/docs/framework/react/guides/important-defaults) 是实现核对依据；引用文档不替代项目中的实际验证。

## 准入、替换与检查

1. 从用户任务和现有能力缺口出发，不为凑齐技术栈安装包。同一职责默认一个主要实现；库名可以换，职责边界和行为合同要保留。
2. 新增/替换记录场景、选择理由、许可、兼容与验证。临时并行写明适用范围和旧入口退出条件；改用更合适的包不自动要求额外审批，仍遵守当轮授权范围。
3. [dependency-policy.json](../../config/dependency-policy.json) 是本表的可执行登记：按职责记录当前/按需/暂缓、包名、宿主和允许层级。正式与 Demo 共享登记及检查引擎，Demo 本机导出工具不成为正式依赖。修改职责中的 provider 即可换库，检查器不内置品牌名单。未登记包、未启用候选、错误层级和重复登记仍报错；同义职责是否重复需评审，不靠脚本猜测。
4. 公共控件不持有患者状态；表单不直连数据库；图表不重新定义临床规则；病历与导出只读同一已确认快照。修改核对草稿不能改掉已保存读数。
5. 两 Demo 共用一份依赖和锁文件；公共入口、反向依赖、历史隔离、归档摘要检查继续执行。换库不等于解除这些边界。
6. 库引入、版本升级、视觉迭代与正式接入分别验收。保持当前配色、玻璃、Dock；运行相关类型/构建、规则测试和桌面/窄屏的真实流程，不以安装成功代替采用成功。

## 正式接入边界

正式 Web 和两预览已共用 Pearl / React 18；Nova/Radix 控件、shadcn 生成器、旧主题桥接及无消费者的正式 Recharts 已退出。字段ref、模态焦点、未保存护栏和导出由行为回归与实际浏览器检查承接，具体证据以 INTEGRATION 为准。

领域队列、按身份失效、事务、人工复核、失败恢复、权限、日期选择和可读等价数据必须承接。当前图表预览不等于完整日期/来源交互验收；当前内存 Query 不等于真实请求、鉴权或缓存隔离验收。PDF 页码、失败恢复、资源释放及正式导出另验。

[迁移前的依赖评审快照](archive/2026-10-24-pearl-product-migration/originals/docs/design/DEPENDENCIES.md.snapshot)保留了各候选的取舍与采用条件。原独立预览的评审记录归档于 `myoncode-interactive-demo/archive/2026-10-24-before-consolidation/`，当前采用方案以本文为准。

正式检查：`npm run check:design` 校验全部 src 的实际导入与依赖职责；`npm run test:design-policy` 验证 provider 替换、未启用候选、层级、重复登记和宿主隔离。两 Demo 的 check 额外校验共享源码、依赖去重和历史摘要。登记、源码和锁文件同批修改；按需项不预装。

## 2026-10-27安全维护记录

仅更新四个根因包：fast-uri 3.1.9、happy-dom 21.0.4、serialize-javascript 7.1.4；xcode 3.0.1下的uuid定向覆盖为11.1.1。前三者按直接依赖或原有传递范围更新；happy-dom 20.x未有对应修复，21默认关闭CSS/iframe外部资源加载，现有DOM回归已复验。uuid保留CommonJS与v4能力，现有PBX解析/UUID生成通过；当xcode上游修复其版本范围并通过同样检查后移除覆盖，不全局固定uuid，不采用audit给出的Capacitor降级。React18、Router7、Vitest/coverage5、ESLint10、Capacitor8.5.2保持。

全量与生产audit均零已知漏洞，是本次registry返回结果，不能解释为永久无风险。完整回归、设计边界和实际流程证据见[发布前清单](../operations/release-checklist.md)。此次不新增UI库，不改变设计语言或按需候选。
