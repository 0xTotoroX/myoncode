# 独立 Demo · 验证记录

## 柔白底面与减少容器层级 · 2026-10-24

本轮仅改两个独立 Demo 的源码、接口说明与验证记录。正式目录（包括 DESIGN.md）保持不动；柔白候选规则与正式摘录暂未同步的范围已写入 [COMPONENTS.md](docs/COMPONENTS.md#底面与容器层级)，没有新增第二份 DESIGN 入口。未安装依赖、修改图标或发布。

- Pearl 增加内容、阅读、输入三个底面角色，浅色为 `#FAFBFA`；深色沿用对应的原实底。公共 Card 新增 `tone="reading"`，原 plain 内容卡片和 Field/TextareaField 使用各自角色。5188 核对/阅读与5190内容/病历共用同一实现；报告原件和导出纸张保持原样。
- 随访“问医生”移除外卡、边框、阴影和内缩，用带标题的 section 保留整理提纲、采用/撤销、问题清单与备注。不新增装饰性说明。
- 5190：1280px桌面、390px手机浅深主题及320px窄屏检查。手机整理提纲打开 AI 弹层，关闭后采用→已加入→撤销→可再次采用；3条问题、已勾选待办和多行备注完整保留。320px无横向溢出，输入16px、宽292px；滚动输入后下边缘780.5px，Dock上缘819px，输入可完整置于Dock上方。
- 浅色390px的页面、彩色复查卡、Dock、选中层、准备资料按钮的背景/文字/边框/阴影/模糊/字号与修改前计算值完全一致；深色页面、卡片和Dock一致。深色按钮背景/边框/模糊一致，首次基线取到了主题动画中间颜色/阴影，因此未把逐字不等记作稳态材质变化；源码所有既有 token 声明及玻璃实现保留。
- 5190门诊记录浅深主题390px、5188长治疗段落320/390px可读且无横向溢出。正文18px、行高35.1px、无模糊；浅色正文与柔白底的计算对比度13.40:1，深色12.92:1。5190化验阅读是柔白，原件弹层和浅色导出预览仍为纯白。未重做PDF下载/打印或软键盘真机验收，文档生成源码未改。
- 组件页增加内容/输入底面示例，阅读示例使用真实 reading Card；390px无横向溢出。样式变量列表同步新增三个角色。
- 两 Demo 的类型与构建通过，设计边界检查47份源码、15项依赖职责、542份源码/参考归档及154份历史查看器摘要通过。原大包、依赖 use-client 和未来 Vite 配置加载器提示仍在，没有为样式新增测试或依赖。
- 正式1063份跟踪文件摘要全部一致，Git状态保持clean；共享package/lock、卡片色系算法、公共Dock布局与动态、文档生成和病例模型未改。

证据：[手机随访](../myoncode-layout-preview/output/soft-surfaces/followup-mobile.png)、[桌面随访](../myoncode-layout-preview/output/soft-surfaces/followup-desktop.png)、[手机正文](../myoncode-layout-preview/output/soft-surfaces/reading-mobile.png)、[范围核对](../myoncode-layout-preview/output/soft-surfaces/scope-check.json)、[组件预览](output/soft-surfaces/components-mobile.png)。备份：`/Users/Totoro/Documents/Backups-archive/myoncode/pearl-soft-surfaces-20261024-123727`，含两个Demo源码/文档与正式跟踪文件摘要；恢复应按单个文件进行，避免覆盖后续工作。

维护反馈：已更新并回读 [DEV-RUNBOOK.md](docs/DEV-RUNBOOK.md) 的底面评审、主题过渡稳态、重复变量声明和截图尺寸核对；没有修改全局规则、技能或记忆。

## 依赖方案采用与职责登记 · 2026-10-24

用户已采纳按产品需求比较后的方案；此前外部 prompt 的库名不是永久约束。正式仓库仅修改 DESIGN.md、DEPENDENCIES.md 和设计地图；两个独立 Demo 是本轮实现与验证范围，没有安装/升级依赖、修改品牌或发布。

- 依赖规则从平面白名单改为15项可修订职责，记录 active / on-demand / deferred、provider、层级与启用理由。检查器不内置库名；候选不预装，未登记、未启用、错层和重复登记仍报错。4项规则测试通过，涵盖替换 provider、scoped 子路径、业务库误入核心、传递依赖、候选启用与重复登记。
- 5190 核对使用 React Hook Form + Zod；已保存快照使用 TanStack Query 和每个预览实例独立的内存仓库。原来已保存后继续编辑会串改阅读/导出的状态已拆开。局部菜单、AI、筛选仍由 hooks 管理，未引入 Zustand。
- 5190 完整指标图使用 Recharts 并在进入指标页时加载，总览三点微图保留原生SVG；颜色仍读 Pearl 变量，原单位、参考范围和来源入口保留。图表支持键盘切换读数，提供包含日期/数值/单位的可访问名称；没有增加常驻说明。公共壳、手机 Dock 和全部公共材质代码未改。
- 手机390px：上传示例→核对，0无效并禁止保存；改7.2自动取消旧确认；重新确认保存后阅读显示7.2。返回改8.3不保存，病历、趋势和导出仍显示7.2，回到核对仍保留8.3。刷新后恢复6.1；未接真实服务或持久化。
- 桌面1280px和手机390px、深浅主题共4组：背景、侧栏、顶栏、Dock、治疗/下一步卡片、添加按钮的背景/文字/边框/圆角/投影/模糊/字体与开工计算值一致。320px总览和指标、390px核对和导出均无横向溢出。总览无AI入口；桌面核对仍三栏。
- 5188既有四页：示例处理→38改3.8并添加虚构备注→模拟保存失败→草稿完整保留→重试→病历和导出iframe包含3.8及备注。本轮未重复PDF/PNG下载、真实文件上传或PDF.js资源释放验收，其源码未改。
- 两 Demo 类型和构建通过；47份源文件边界检查、542份源/参考归档及154份历史查看器摘要通过。5190初次接入主JS约932kB；改为指标页按需加载后，最终主JS约582kB（gzip176kB），图表块351kB（gzip102kB）。接入前主JS约425kB（gzip127kB），新增表单/查询仍有成本，不能把拆包当成总量减少。当前有大chunk及依赖use-client指令提示；5188保留原大包/未来config-loader提示，不作为正式上线性能验收。浏览器未观察到应用来源错误；测试键盘时记录到一条浏览器扩展的isolated.js错误，与应用源码分开记录。
- 正式311份src/public/config/package等文件摘要一致，共享锁文件未改；14份Pearl公共运行源码摘要一致。仅共享目录的规则/说明及5190应用接入变化。

证据：[依赖接入记录](output/dependency-adoption/README.md)、[样式比较](output/dependency-adoption/appearance-after.json)、[范围核对](output/dependency-adoption/scope-check.json)。本轮备份位于 `/Users/Totoro/Documents/Backups-archive/myoncode/pearl-dependency-adoption-20261024-113758`；包含88份独立Demo文件及正式运行文件的开工摘要。浏览器视口不等于真机、软键盘或完整读屏验收；内存保存不等于真实身份、请求或权限验收。

维护反馈：已更新并回读 [DEV-RUNBOOK.md](docs/DEV-RUNBOOK.md) 的职责变更、候选启用、校验命令及草稿/快照回归步骤；按用户纠正解除项目内库名永久限制，没有修改全局规则、技能或记忆。

## Pearl 设计系统与公共布局整理 · 2026-10-24

本轮仅修改两个独立 Demo，以及正式仓库的设计文档；没有改正式运行代码、升级依赖、修改品牌或发布。根入口统一到 `myoncode/DESIGN.md`，两个 Demo 的 DESIGN.md 和旧 DESIGN-SYSTEM.md 保留导航作用。

- 三栏工作台、无 AI 总览、手机 Dock、标题与纵向组合收进 `src/design-system/layouts.tsx`，5190 产品预览和新增布局样例复用同一入口。总览在类型与运行时均排除 AI；AI 在窄屏使用 React Aria 模态。
- 拆开公共基础样式与四页内容样式，移走活动源码中的旧材质/参考布局。先完整归档再移除：542 份源文件/参考文件均带原路径、字节数和 SHA-256；154 份冻结历史查看器文件单独校验。正式前端参考副本不等于完整部署备份。
- 两个 Demo 的最终 `npm run build` 通过，包含设计边界和 TypeScript 检查。四页 Demo 保留 >500 kB chunk 警告；布局预览保留 Lucide 的 `use client` 打包提示。正式仓库仅文档变化，未跑无关产品构建。
- 设计检查覆盖44份活动源文件，禁止公共层反向依赖页面、绕过公开入口和引用历史源码；两 Demo 共用原有依赖目录，分别使用 Vite 预构建缓存。没有安装第二套控件、图标或状态库。
- `tokens.css`、accent/card-tint、controls/surfaces/navigation 六个视觉源文件与归档逐字一致。按钮、字段、卡片和 Dock 的背景、前景、边框、圆角、阴影、模糊、字号与修改前计算样式一致；正文和配色未重设计。
- 5190 实际交互：总览无 AI；病历三栏可收起/打开；同一虚构报告上传→人工核对（6.1→7.2）→阅读→导出预览数据一致。手机 AI 关闭后焦点返回入口；390px 上传/核对/导出无横向溢出，320px 深色总览保留 Dock 且无 AI。
- 5188 原四页：资料处理→人工核对（38→3.8）→保存→病历→导出预览完成；切到冻结 v0.2 再返回，数值和备注草稿保留。历史 iframe 只显示一份版本工具栏。未重复执行原有 PDF/PNG 下载服务验收。
- 组件页与公共布局样例在320px无横向溢出；补齐新增布局入口与同排章节的44px触控区。布局样例可切换总览/任务模式，手机 Dock 与产品预览同源。
- 正式项目292份源码和静态文件与开工摘要一致。当前文档本地链接检查通过；旧依赖建议移入已冻结档案，当前规则不要求复刻正式旧展示实现。

证据：本 Demo 的 `output/system-material-comparison.json`、`output/system-source-comparison.json`、`output/system-components-320.png`、`output/system-layouts-320.png`、`output/system-build.log`；布局预览的 `output/system-overview-desktop.png`、`output/system-overview-mobile.png`、`output/system-overview-320-dark.png`、`output/system-compare-desktop.png` 与构建日志。手机均为浏览器视口模拟，未做真机/软键盘/完整读屏、真实后端或正式接入验收。

维护反馈：本轮出现两个 Vite 宿主共用依赖目录的缓存隔离需求，已在范围内新增并回读核对 [DEV-RUNBOOK.md](docs/DEV-RUNBOOK.md)，记录启动、缓存、冻结历史恢复和验收边界；未修改全局规则、技能或记忆。视觉基线仍是已确认的 v0.6，不因代码整理另起外观版本。

## v0.6 确认与四页接入评审 · 2026-10-24

用户确认当前四页。本轮只读查阅正式工作区源码、组件接口、领域控制器、导出实现和相关测试用例，更新独立 Demo 的接入清单、依赖判断和基线状态；未改两边应用实现，未发布，图标暂停。

评审区分两组正式入口：`/app` 内的上传/核对（病历资料与化验报告两条分支），以及 `/record/:id` 内的阅读/导出。正式基础控件和业务流程可复用；PDF 原件查看、独立导出预览和保存队列与导出快照的衔接需适配。源码发现不等于已复现运行时故障或已通过正式验收。

范围证据位于 [output/reviews/integration-20261024/](output/reviews/integration-20261024/)，含编辑前摘要、文档备份位置与收尾核对。本轮仅检查文档内容/链接和文件改动范围，不运行应用测试、构建或真机验收；下面的浏览器结果属于此前轮次。

维护反馈：没有安装、服务启动、配置排障或新操作流程；只读核对与文档更新无新增 Runbook 经验，不修改全局规则或记忆。

## 四页采用淡色玻璃按钮 · 2026-10-23

用户认可上一轮按钮并授权统一四页。v0.6 的上传主操作、确认/重试保存、准备就诊摘要、下载 PDF 共用现有薄荷预设；每页一个淡色主操作，其余按钮保持原色。备份：`/Users/Totoro/Documents/Backups-archive/myoncode-interactive-demo/four-page-buttons-20261023-234709`。只改独立 Demo，未发布。

- 最终 `npm run build`（含 TypeScript）通过，保留既有大 chunk 与未来 Vite config loader 提示，无新依赖。
- 同一虚构病例四页 × 320/390/430/1280px × 浅深主题，共 32 组修改前后对照。背景、卡片、正文、字段、临床状态、Dock/侧栏含高光伪元素、次操作和工具按钮的计算样式零差异。
- 32 组均无横向溢出，每页只有一个显式淡色按钮；主操作至少 48px，其他可见按钮至少 44px。滚到主操作时未被 Dock 遮挡。修正手机阅读页主按钮被标题行规则压至 44px 的问题；保留正常文本大小。
- 浏览器实测发现淡色玻璃的 supports 规则优先级低于实底默认值，已修正选择器；正常偏好读取到半透明底面。高对比度和减少透明度实底回退通过，不增加新材质或高光。
- 26 项手机流程检查通过：处理可取消/失败重试；未人工确认不可保存；38→3.8 的原文核对仍强制；原文/结果往返保留草稿；保存失败保留数值和长备注；保存中禁用重复操作与跨页；键盘焦点及空格重试有效。
- 阅读与导出使用同一份人工确认数据；备注开关同步预览。模拟导出失败后仍可重试；PDF/PNG 下载实际完成，文件签名及 PNG 尺寸已检查，下载期间两种格式互斥。本轮不新增打印排版或医学内容验收。
- v0.2/v0.5 不传淡色，v0.6 恢复淡色；版本切换不清空草稿。无页面运行时错误。
- 已查看手机四页、失败恢复、320px 深色及桌面导出截图。手机检查是浏览器视口模拟，未做真机软键盘/系统读屏验收。
- 设计合同、基线、API、README 与相关地图已记录采用范围；正式项目 HEAD/status/diff 与所有追踪/未追踪文件摘要保持，依赖锁不变。

证据在 `output/playwright/four-page-buttons/`：baseline/current、visual-check、flow-check、download-check、scope-check JSON，检查脚本、32 组截图和虚构导出文件。沿用已有服务、浏览器与导出入口，无新环境配置或可复用操作手册步骤；未写入全局技能/记忆。

## 原有玻璃按钮与可选淡色 · 2026-10-23

按用户最新反馈取消金属候选，组件页默认恢复原色；仅显式选择色点时给现有 Button 增加与卡片共用的低饱和底面。原玻璃层、高光、边框、阴影、按压及尺寸保留。备份：`/Users/Totoro/Documents/Backups-archive/myoncode-interactive-demo/glass-button-tint-20261023-233433`。

- 最终 `npm run build`（含 TypeScript）通过。初轮发现 React Aria Radio 不接受 `title`，已将提示放到内部原生色点后重建；保留既有大 chunk 和未来 Vite config loader 提示。
- 浏览器 98 项检查、18 组色调样本通过：默认原色与金属探索前的浅深主题计算样式完全一致；九色仅改变指定按钮的底面和适配文字，其他按钮、原有/扩展卡片、正文、Dock、临床状态和隐藏四页按钮不变。
- 换色不改变尺寸、边框、阴影和模糊；颜色不施加到文字/图标，显式淡色与强调色独立。保留指针跟随高光、按压、保存中/成功、键盘焦点/空格保存与色点方向键导航，选色不丢其他输入。
- 320/390/764/1280px × 浅深主题无横向溢出；主按钮至少 48px，色点至少 44px，截图已留存并实际查看桌面浅色与手机双主题。手机为模拟视口，未做真机验收。
- 减少动态、提高对比度和系统强制颜色回退通过；减少透明度与提高对比度共用实底规则，本轮未单独模拟前者。无页面运行时错误。
- 移除 ButtonMaterial、金属 CSS 和材质选择入口；组件 API、设计合同、目录地图与历史反馈同步。未增加依赖；正式项目 HEAD/status/diff 与已追踪及未追踪文件摘要保持，未发布。

证据：`output/playwright/glass-button-tint/` 的 `check.js`、`check.json`、八组截图与范围摘要。复用现有开发服务器、React Aria 和光泽机制，无新增环境操作；项目设计纠正留在本 Demo，不写入全局技能或记忆。

## 主按钮金属材质 · 2026-10-23（已取消，仅存历史验证）

只改独立 Demo 的组件预览。主按钮可选原版/柔光金属/液态金属；公共 Button 默认和四页仍为原版。无依赖、品牌或发布变更。备份：`/Users/Totoro/Documents/Backups-archive/myoncode-interactive-demo/button-material-20261023-231314`。

- 最终 `npm run build`（含 TypeScript）通过；保留原有大 chunk 和未来 Vite config loader 提示。
- 47 项浏览器检查通过：双主题下原版恢复，其他按钮/卡片/正文/Dock/状态/四页计算样式不变，三种材质按钮尺寸一致。
- 两种金属的反射坐标随指针约从 15% 到 85%，反射图案改变、文字不变；无自动循环。材料只采用 CSS，不加载品牌 WebGL 或新包。
- 渐变端点按最深反射色/最大反射 alpha 叠加计算保守对比度，柔光约 8.07:1、液态约 6.57:1；这是本实现颜色范围的计算，不代表物理渲染或全站可访问性认证。
- 两种金属键盘 Tab/Shift+Tab 可见焦点、Space 保存、处理中与成功状态通过。测试初轮曾误把鼠标模式下程序化 focus 当键盘焦点，已改为真实键盘移动后复测通过。
- 银色候选不被强调色染色；原版仍响应强调色。减少动态固定反射，高对比度/强制颜色实底回退通过；减少透明度与高对比度共享回退规则，本轮未单独模拟此媒体条件。
- 320/390/764/1280px × 双主题截图与布局检查，材质控件无横向溢出，主按钮至少 48px；真机与系统读屏未验收。
- 正式项目 HEAD/status/diff 与所有已追踪/未追踪文件摘要不变；依赖锁不变。证据在 `output/playwright/button-material/` 的 baseline/check/scope-check JSON、检查脚本和八组截图。

设计 API 与目录地图已同步。复用原开发服务器和光泽机制，无新增环境操作或操作手册经验；未修改全局技能/记忆。

## 卡片色系与材质 / 设计文档 · 2026-10-23

仅独立 Demo；新组合只在组件预览启用，原四页/四张样例/品牌/依赖不变，未发布。修改前副本：`/Users/Totoro/Documents/Backups-archive/myoncode-interactive-demo/card-material-20261023-224306`。

- 最终 `npm run build`（含 TypeScript）通过；仍有原有 >500 kB chunk 与未来 Vite config loader 提示。
- 九色预设 + 黑/白/黄/绿/品红/蓝极端输入，双主题 × 玻璃/实色，共 60 组。色系与材质独立，原四张样例、病历正文、确认/警告状态、Dock 及隐藏四页主按钮的计算样式与修改前一致。
- 读取浏览器实际渐变两端，将透明端点分别合成在纯黑/纯白背景上计算正文和辅助文字对比度，所有检查至少 4.85:1。过程中发现浅色玻璃辅助文字的极端背景对比度不足 4.5，已加深为 `#465158` 并重测。此界限检验不等于全站可访问性认证，也不等于任意外部 CSS 覆盖下都合格。
- 320/390/430/1280px × 双主题无页面横向溢出，色系点击区至少 44px；实际查看手机和桌面截图。自定义错误态在 320px 同样不溢出。
- 自定义 HEX 空白/大小写规范化、错误提示/保留最后有效值、修正恢复、原生取色事件同步、色系键盘选择与可见焦点通过。没有逐平台测试系统取色弹窗。
- 换卡色不改强调色，换强调色不染卡片；主题切换保留色系，选色/材质保留其他组件输入。重新进入/刷新恢复默认。
- 提高对比度、系统强制颜色与减少透明度的实底回退在 Chromium 中通过；移除偏好后玻璃恢复。无 backdrop-filter 的默认实底路径完成源码检查，未另启动不支持该属性的浏览器。
- 主脚本 `check.json` 239 项、60 组颜色；补充 `check-tail.json` 6 项。启动测试时曾修正不正确的嵌套选择器定位，最终结果全部通过，无页面运行时错误。
- DESIGN.md 成为当前合同，旧文完整保存在 DESIGN-HISTORY.md；BASELINE、API、README 与地图同步。9 份入口文档的本地链接检查无缺失，核心章节无重复。官方来源、版本/适用范围与未采用事项见 DESIGN-SOURCES.md；未执行 Google schema/lint、Stitch 导入或 Figma 往返。
- 正式项目 HEAD、status、diff 与全部已追踪/未追踪文件摘要未变化；Demo package/lock 未变化。详见 `scope-check.json`。

证据位于 `output/playwright/card-material/`：修改前样式 `baseline.json`、检查脚本/JSON、八组截图及 `overview.png`。手机是模拟 CSS 视口，本轮未做真机、软键盘和全套读屏验收。

维护反馈：复用原 Vite 与 Playwright，无新增安装/服务/环境操作，未新增操作手册；把“四种颜色只是样例”的纠正写入当前合同与本 Demo 的 AGENTS，未修改全局指令或记忆。

## 组件预览强调色 · 2026-10-23

只修改独立 Demo。默认、八预设和自定义六位 HEX 已接入组件预览；四页不启用强调色。没有新增依赖、修改品牌或正式项目，也没有发布。变更前副本：`/Users/Totoro/Documents/Backups-archive/myoncode-interactive-demo/accent-preview-20261023-220634`。

- `npm run build`（含 TypeScript）通过。保留原有 >500 kB chunk 和 Vite 未来 config loader 提示。
- 默认样式：修改前后 1280/320px × 浅/深主题共四组计算样式完全一致，包含按钮、选中控件、卡片、正文、确认/警告状态、Dock 和分段玻璃的背景、阴影、边框、模糊及伪元素。
- 换色检查：八预设与纯白、纯黑、亮黄、品红四种自定义色 × 1280/320px × 两主题，共 48 组。按钮、导航选中图标实际换色；卡片、阅读正文、临床状态、Dock/侧栏/分段玻璃材质不变；根主题与隐藏的四页按钮不受影响。
- 同组检查文字、勾选/开关前景、按钮渐变两端的计算对比度，均至少 4.5:1；按钮派生另为悬停和既有高光保留亮度余量。此处不是整站无障碍认证。
- 自定义支持大小写/外侧空格规范化；错误色值失焦提示并保留最后有效色，合法输入恢复；浏览器原生颜色输入事件与色值框同步。取色器的系统弹窗未逐浏览器/真机验收。
- 方向键切换色点、键盘焦点、输入框焦点、主题切换保留色值和字段、成功状态独立、弹窗关闭恢复焦点均通过。
- 320/390/430/1280px × 两主题检查自定义入口、错误态与页面布局，没有横向溢出；色点点击区域至少 44px。手机为模拟 CSS 视口，未做手机真机检查。
- 高对比度与减少动态偏好下，玻璃和主按钮回退有效；等待浏览器应用媒体偏好后读取计算样式。换色后 Dock 指针光泽仍从约 13% 移至 87%。
- 从核对页进入预览、换色后返回，数值草稿仍保留；重新进入及刷新恢复默认。正式项目 HEAD/status/diff 和全部已追踪/未追踪文件摘要与开工快照一致。

证据：`output/playwright/accent-preview/` 的 `baseline.json`、`current-default.json`、`default-diff.json`（零差异）、`check-accent.json`（332 项检查、48 组颜色）、`check-tail.json`（10 项范围/导航/玻璃检查）、`scope-check.json` 和深浅主题截图。预览色值计算和相关地图已同步到 [设计系统说明](DESIGN-SYSTEM.md)。本轮沿用已运行的本机 Vite 与 Playwright CLI，没有新增安装、环境配置或操作手册步骤。

## v0.6 设计系统与组件预览 · 2026-10-23

仅修改独立 Demo。没有新增依赖、变更图标、连接真实服务、修改正式项目或发布。原有目录没有 Git 仓库，未初始化；修改前源码保存在 `/Users/Totoro/Documents/Backups-archive/myoncode-interactive-demo/design-system-20261023-212323`。

| 检查 | 实际结果 |
| --- | --- |
| 类型与构建 | 最终 `npm run build` 通过，包含 TypeScript；仍有既有 >500 kB chunk 和未来 Vite config loader 提示 |
| 视觉参数 | 同一虚构病例的四页 × 1280/390px × 浅深主题，16 组修改前后计算样式对照。配色、可见 Dock 高光/背景/阴影/模糊、正文大小与行高保持。36 个原始属性字符串差异为桌面隐藏 Dock 的复用几何与透明输入背景的 `0%`/`0px` 等价序列，不代表可见颜色变化 |
| 组件状态 | 处理中、禁用、只读、字段错误/恢复、标签点击、空格勾选/开关、分段箭头移动焦点及空格选择、Dock 当前项、错误重试通过 |
| 弹窗 | 可打开；Escape 等待退出动画后关闭，焦点回到触发按钮 |
| 手机预览 | 320/390/430px、桌面 1280px，浅深主题均无页面横向溢出；阅读正文 18px |
| 四页窄屏 | 320/430px 处理失败重试、结果/原文切换、人工修改、保存失败保留草稿、重试保存、长备注阅读、导出预览均通过 |
| 导出 | 430px 实际下载 PDF 与 PNG；长备注出现在阅读和导出中；320/430px iframe 高度随内容展开且内容宽度未溢出 |
| 预览隔离 | 往返组件页保留当前核对页、数值和备注；预览字段不写入病例；切换 v0.2/v0.5/v0.6 及浏览器前进/后退保留草稿 |
| 后台状态 | 模拟处理期间打开预览并滚动；处理完成不重置预览滚动，返回后进入核对页 |
| 玻璃与偏好 | 指针左右移动时 Dock 高光从约 13% 到 87%；减少动态时清理局部光泽；减少动态/提高对比度回退通过 |
| 范围 | 正式项目 HEAD、status、tracked diff、index 摘要与开工快照相同；Demo 依赖锁、品牌源码、病例仓库和文档导出模板未改变 |

可复查资料在 `output/playwright/design-system/`：`baseline.json`、`current.json`、`style-differences.json`、`preview-check.json`、`flow-check.json`、`background-state-check.txt`、`scope-check.json`。`current-*.png` 为当前四页；`components-*.png` 为组件页；`sample-export.pdf/png` 是完全虚构资料的本机导出。

样式提取中曾发现标准 backdrop-filter 丢失，以及根级变量提前解析局部光泽坐标，已修复并复查。浏览器检查使用模拟 CSS 视口，未做 iPhone/Android 真机、软键盘或全套读屏验收；不据此宣称已可直接接入正式业务。


2026-10-23，仅独立 Demo；单个黑白候选，没有正式接入或发布。

- SVG 两次实际渲染并目视检查，v2 五个闭合实色路径、20 个锚点；结构审核无发现项。使用内置 imagegen 构思后手工矢量重绘，[提示词](output/firefly-design/PROMPT.md)与[过程](output/firefly-design/BRIEF.md)保留。
- 1440×1000、390×844、320×800 实际 CSS 视口检查，无页面或比较板横向溢出；16/24/32px 均为真实尺寸，另有 16×16 源画布的黑白栅格放大。深浅主题实际检查。手机未做真机。
- 萤火虫与原四叶草、现有独角兽同屏；方向键可切原四叶草并返回萤火虫，URL 与下载链接随之变化。新增系列固定黑白，其他系列保持原材质选项。
- 并行新增的短颈独角兽入口保留且实际打开；入口条件合并时曾产生 JSX 编译错误，修复后 `npm run build`（含 TypeScript）通过。原有配置加载和 >500kB 包体积提示保留；最终新加载的浏览器 error/warn 日志为空。
- 当前脚本生成 21 组、84 份基础 SVG 与4份历史多彩 SVG；新增 firefly 不增加产品依赖。HTTP 读取新 SVG 为200且与源文件字节一致。UI 点击下载后的浏览器事件等待超时，未取得下载文件，不将此项记为完成下载验收；用户可直接读取本地 SVG。
- 本轮未改病例逻辑，也未重跑 PDF/PNG 病历实际导出；不沿用旧证据宣称本轮全流程通过。正式项目 HEAD、tracked diff 与未跟踪文件摘要与开工快照一致。v0.6 配色、Dock 与病例正文相关文件未改。

截图：[桌面对比](output/firefly-design/demo-desktop.png)、[390px](output/firefly-design/demo-mobile.png)、[320px 深色](output/firefly-design/demo-dark-320.png)。独立 Demo 非 Git 仓库，没有初始化或提交。候选的昆虫物种辨识仍偏抽象，待用户审核。

---

# 现有独角兽耳部光晕微调

2026-10-23。用户否决最新三稿，现有 unicorn-sign 更受认可。本轮仅局部光照与设计记录，不更改任何候选的 SVG 轮廓。

- 原稿耳根原为象限式压暗；改为椭圆衰减、曲面弯折和低强度环境反射。同帧前后经过三次微调并目视检查，见 [前后页](output/unicorn-ear-refinement/compare.html)、[过渡帧截图](output/playwright/unicorn-ear-before-after.png)、[完整光带](output/playwright/unicorn-ear-flow.png)。
- 真实 WebGL 固定帧 6000/7500/9000/10800 以及 10200 过渡帧均 linked=true、error=0。10800 末帧角/耳/头颈峰值约 253/77/156，最亮像素位于角的 (50.34,5.09) 邻域；与调整前的角峰值及位置相同。10200 时角约 255、耳约 137，耳根不再有硬分界，仍低于角。数值只针对这次 1100×660 画布。
- 主 Demo 桌面 1280×720：四款 ready=true、无失败标记，实际 canvas=496×256，暂停 frame 全部为 23974.8。主网格 12 个小样实测为 16/24/32px；播放、暂停、重播可用，控制台 warn/error 为空。
- 临时请求 390×844 浏览器尺寸未作用于受检标签，实际仍为 1280×720；已复位，不报告为本轮手机验收。响应布局本轮未改，前轮手机证据保留。记录见 viewport-check.json。
- 所有十四款 SVG 文本逐一比较相同，未重导出静态品牌文件。其他三款独角兽的 shader 在去掉注释/空白及同一 passTime 声明的位置差异后相同；四叶草 baseline 未变。design-lab 四个来源文件摘要一致。
- `npm run build` 通过，材质 chunk=40.58 kB / gzip=12.97 kB；保留既有主包 >500 kB 与未来 Vite configLoader 提示，没有新增依赖。正式项目 HEAD、status、tracked diff 和 12 个未跟踪文件摘要与开工快照一致；未发布。
- 旧 Demo 标签在开发期间停留于 ERR_CONNECTION_RESET；本地服务返回 HTTP200，在仍可用的本轮比较标签进入主 Demo 后已正常加载。没有改代理、网络或安全设置；沿用此前恢复方式，无新增操作手册经验。本轮记录和浏览器能力的尺寸限制不视为产品缺陷已复现。

证据与制作复盘：[本轮记录](output/unicorn-ear-refinement/BRIEF.md)、[像素结果](output/unicorn-ear-refinement/flow-pixels.json)、[范围检查](output/unicorn-ear-refinement/integrity.json)、[运行检查](output/unicorn-ear-refinement/desktop-check.json)。审美与双关图形仍待用户评审，本轮没有绘制新的语义方案。

---

# 历史：独角兽三种复杂度探索验收

2026-10-23。仅独立 Demo；新增 A 一角、B 折光、C 长风，与现有 unicorn-sign 并排。四叶草旧稿及原图保留。

| 检查 | 实际结果 |
| --- | --- |
| 轮廓与迭代 | 三种构图从一体曲线、几何折面到分层鬃毛。实际浏览器检查 v1/v2，之后修正光学位置、角边和 B 的近似角度。最终 audit 无 WARN/FAIL，A/B 的光学居中保留 INFO。没有把脚本分数当审美认可 |
| 显示条件 | 黑白 / 多彩平面 / 光晕均可切换。每款下方始终保留 16/24/32px 黑白样张，主网格 12 个 SVG 的实测宽高一致为对应尺寸。多彩是纯色色块，深色主题读取对应亮色；无渐变、位图和五官 |
| 光带路径 | 按每款的实际三角形角坐标生成上行材质；固定帧 6000/7500/9000/10800 均 linked=true、error=0。亮部由下端约 y=55 经颈部 y=47、头颈 y=39，到角尖邻域 y=6–7。新稿末帧峰值 A=235/B=234/C=243，均在角内；相应耳部约 19/20/21，头颈约 158/155/160。见 flow-pixels.json。数学顶点无面积，测量的是实际有覆盖的尖端像素 |
| 同步与生命周期 | 四款 ready=true、flow=bottom-to-top；桌面暂停时 frame 均为 54246.390000001345。手机从下端重播后显示暂停按钮并开始约 frame=6000 的新一轮。非光晕模式 canvas 数为 0；material 模式和系列选择写入 URL |
| 桌面 | 1280×720、DPR=1，四栏及全套小尺寸均位于首屏；样张最下端 y≈549，固定页脚顶端 y≈623。比较板 clientWidth/scrollWidth=1230/1230 |
| 手机 | 390×844 浅色、320×800 深色均为双列，无页面或面板横向溢出。面板宽度分别 372/372、302/302，小样区分别 144/144、115/115。已滚动检查 B/C 的小样和应用场景、反白。修复 320px 光晕控制挤压：三种显示模式独占一行，播放/重播在下一行；实测显示开关下边界 204.59、播放控制上边界 208.59，无重叠 |
| 交互与下载 | 键盘从 B ArrowRight 选择 C，URL、预览、favicon 与下载链接同步。实际下载 A 多彩 SVG，与生成文件 SHA-256 相同。恢复原图后 current 被选中、焦点回到 current，favicon=/favicon.svg；切换四叶草旧稿后仍有四个自有单选、两个只读参照，参照 input 数为 0 |
| 构建与日志 | 最终 npm run build 通过，含 TypeScript；材质 39.54 kB / gzip 12.71 kB。未添加依赖。最终验收页 error/warn 日志为空；构建保留既有大包和未来 Vite configLoader 提示 |
| 范围和来源 | 正式项目 HEAD、tracked diff、status 与 12 个未跟踪文件摘要均与开工快照一致。design-lab 来源哈希与本地适配摘要匹配。独立 Demo 非 Git 仓库，未初始化/提交/发布 |

证据：[简报](output/unicorn-exploration/BRIEF.md)、[固定帧像素](output/unicorn-exploration/flow-pixels.json)、[同步运行记录](output/unicorn-exploration/runtime-check.json)、[黑白](output/playwright/unicorn-exploration-mono.png)、[多彩](output/playwright/unicorn-exploration-color.png)、[光晕](output/playwright/unicorn-exploration-glass.png)、[完整光带](output/playwright/unicorn-exploration-flow.png)、[390px](output/playwright/unicorn-exploration-mobile-390.png)、[390px 下排和应用](output/playwright/unicorn-exploration-mobile-390-lower.png)、[320px 深色](output/playwright/unicorn-exploration-dark-320.png)、[320px 光晕修复后](output/playwright/unicorn-exploration-glass-320.png)。runtime-check 的 diagnostics 为材质刚创建时的尺寸，固定帧像素记录使用布局完成后的真实画布。

检查范围是品牌视觉与评审交互；手机为浏览器视口，非真机。此次没有重跑病例流程、PDF/PNG 导出或模拟系统减少动态/后台切换。A 最干净，B 更硬朗，C 的 16px 更密；仍待用户审美选择，未做品牌定稿或商标核准。

中途旧检测标签页出现 ERR_CONNECTION_RESET，而本机 HTTP 检查为 200、5188 服务仍在；新建检测标签后恢复，最终页面正常。未改网络、环境或服务配置。Runbook 收尾：查阅浏览器手册索引未命中 IAB 专用手册，本次重复已有的服务/标签页分层核对与恢复，没有新增根因或操作经验；不把推测写成运行手册。临时视口已恢复。

---

# 四叶草结构重做验收

2026-10-23，仅独立 Demo；三款新稿与原图、两家 Clover 同屏。正式项目、design-lab 上游与 v0.6 业务页面未修改。

| 检查 | 实际结果 |
| --- | --- |
| 结构与迭代 | A 连叶、B 环叶、C 向生；分别改变连接、环形负空间和生长轴。保存 v1/v2/v3 原稿，实际打开概念页检查后收窄中心、拉开叶间距、加深凹口并圆收短茎。最终 SVG audit 无 WARN/FAIL；A/C 的光学偏置有 INFO，未把审核分数当视觉验收 |
| 真实小尺寸 | 1280×900、DPR=1 下，六栏全部 18 个样张 DOM 尺寸精确为 16/24/32px；目视检查黑白与反白。16px 中 A 墨量较大，B 中空轮廓最轻，C 的四叶/主茎可辨，但更偏新芽 |
| 官方参照 | 两家 Clover 直接在主网格显示；两份 PNG SHA-256 与原来源记录一致。参照区没有品牌单选输入或应用按钮；官方链接独立。黑白与光晕使用同一裁切、同一画布比例 |
| 同材质对照 | 六块 WebGL 均 ready=true、linked=true、error=0，全部 baseline。暂停重入时均 frame=6000，播放后再暂停六个 frame 均为 56405.31000000201；黑白模式 canvas 数为 0。运行数据见 output/clover-redesign/runtime-check.json |
| 选择与导出 | 方向键从原图到 A、B 可用；URL、所选预览、favicon 与下载链接同步。实际下载 B 的 SVG，SHA-256 与 public/brand/clover-orbit-mark.svg 相同。恢复原图后焦点回到 current，favicon=/favicon.svg |
| 历史兼容 | 七款历史方案仍可展开、选择；独角兽选中后出现原上行光晕，ready=true、linked=true、error=0、flow=bottom-to-top。既有角尖适配未变，本轮没有重复像素峰值测量 |
| 手机与主题 | 390×844 浅色、320×800 深色均为两列；页面 scrollWidth 分别 390、320。比较区 clientWidth/scrollWidth 分别 372/372、302/302。320px 六个小样容器均 115/115，无横向溢出。官方参照并排、反白和下方应用预览已目视检查；材质工具栏随内部滚动固定在顶部 |
| 构建与日志 | 最终 npm run build 通过，含 TypeScript。材质 chunk 39.23 kB / gzip 12.58 kB，未增 npm 依赖。浏览器 error/warn 日志为空；保留原有 >500 kB 主包与未来 Vite configLoader 提示 |
| 范围 | 正式项目 HEAD、tracked diff、status 与 12 份未跟踪文件摘要和开工快照相同。独立 Demo 无 Git 仓库，未初始化、提交或发布；第三方原始文件未变 |

证据：[设计简报](output/clover-redesign/BRIEF.md)、[黑白桌面](output/playwright/clover-structures-mono.png)、[光晕桌面](output/playwright/clover-structures-glass.png)、[390px](output/playwright/clover-structures-mobile-390.png)、[手机参照](output/playwright/clover-structures-mobile-references.png)、[320px 深色](output/playwright/clover-structures-dark-320.png)。

宽窄屏通过浏览器视口验收，非手机真机。业务状态、病例 PDF/PNG 导出、系统减少动态及后台切换未在本轮重测；保留已有实现与上一轮证据。本轮验证的是视觉区别与可用性，不是商标检索结果。恢复了临时视口设置；没有新增安装、配置或运行手册步骤，Runbook 收尾为无新增操作经验。

---

# 原/新四叶草并排与独角兽上行光带验收

2026-10-23，仅独立 Demo。原图与新四叶草共用材质；独角兽按用户补充明确为下端尖点 → 颈部 → 头部 → 角尖，最高高光落在角上，耳部保持次要亮度。

| 检查 | 实际结果 |
| --- | --- |
| 同材质比较 | 主面板四列：原四叶草、新四叶草、鹿、独角兽。两版四叶草均为 baseline 光照，原图保留四叶透明度和倾斜；各 WebGL 程序 linked=true、error=0 |
| 动画与切换 | 四个实例共用时间轴，暂停时 DOM 中记录的 frame 完全一致；重新切换到光晕的暂停画面均为 6000。黑白状态无光晕 canvas，播放按钮能恢复动画 |
| 独角兽方向与峰值 | 固定帧 6000 / 7500 / 9000 / 10800，光带由下端经过颈部/头部，收尾到角尖。末帧最亮点位于 SVG 坐标 (50,5.43)，接近角尖 (52,3)；0–255 加权像素亮度峰值：角约 251、耳约 95、头颈/鬃毛约 156。四帧均 linked=true、error=0。仅 unicorn-sign 使用 bottom-to-top，其余均 baseline |
| 手机 | 390×844 与 320×800 均保留左右两列。页面 scrollWidth 分别为 390、320，比较板宽度与 scrollWidth 相同；320px 小尺寸样张容器 115px，无内部横向溢出。浅色、深色均目视检查 |
| 选择与焦点 | 恢复原图后焦点在 value=current 的单选项，favicon 恢复 /favicon.svg；ArrowRight 可选新四叶草，URL、所选预览和 SVG 下载链接同步 |
| 构建 | 最终 npm run build（包含 TypeScript）通过；材质 chunk 39.23 kB / gzip 12.58 kB。浏览器 error/warn 日志为空；构建保留原有大包和未来 Vite 配置加载提示 |
| 范围与来源 | 正式项目 HEAD、tracked diff、12 个未跟踪文件摘要与开工快照相同。上游四份来源哈希及本地适配摘要匹配；没有新增依赖、发布或修改正式项目。文档本地链接检查通过 |

截图：`output/playwright/clover-old-new-glass.png`、`clover-old-new-mono.png`、`clover-old-new-mobile.png`、`clover-old-new-dark-320.png`、`unicorn-upward-frames.png`。固定帧检查页为 `output/playwright/unicorn-flow-frames.html`，只用于本机验证，不是产品入口。最终像素读回见 `unicorn-horn-peak.json`；读取前等待真实画布完成布局，使用与组件相同的 256px SVG 输入。手机截图记录两列布局；角尖最新效果以最终桌面与固定帧截图为准。

本轮没有修改 SVG 几何、业务状态或导出实现，未重复验收整条病例流程/PDF/PNG 下载；手机结果是浏览器视口，非真机。减少动态/后台暂停逻辑保留，本轮未主动模拟系统偏好切换。材质方向是待用户目视确认的候选。

---

# 三款产品图标与 Cursor 材质验收

2026-10-23，仅独立 Demo、完全虚构病例。用户要求鹿、独角兽、四叶草各一版，并评估与既有 Cursor 光晕复刻的适配。

| 检查 | 实际结果 |
| --- | --- |
| 黑白母版 | 三个新 ID：deer-sign / unicorn-sign / clover-sign；保留前稿，不覆盖原图。经历 v1/v2/v3 几何修正并渲染目视检查。最终审核没有 WARN/FAIL；鹿与独角兽仅有略高于几何中心的 INFO，保留视觉居中 |
| 材质来源 | 从本机 design-lab 读取共享 render.js / image-input.js，固定 Paper Shaders 0.0.81；参数与视觉算法保持一致。生成快照只适配局部诊断和 pagehide 解绑，SOURCE.json 记录来源哈希，保留 LICENSE/NOTICE |
| 实际运行 | 三块 WebGL2 均 linked=true、error=0、ready=true；目视可见不同反光相位。暂停后全部 paused=true；重新播放后可见部分恢复，离屏四叶草保持暂停。黑白模式及关闭面板后画布被移除 |
| 原稿与导出 | 三款都显示 16/24/32px 黑白原稿，页首和 favicon 随选择更新。方向键从鹿切到独角兽成功；恢复原图删除品牌参数并将焦点放回原图。UI 下载四叶草 SVG 与源码字节一致 |
| 手机与主题 | 1280px 桌面三列；390px / 320px 手机单列。页面及比较板无横向溢出；320px 深色光晕与反白小图已目视检查。渲染与播放控件仍能使用 |
| 病例连续性 | 320px 上传示例，将白细胞 38 改为 3.8，填写备注并勾选。打开光晕评审、切换图标、返回后草稿保留；保存到病历及导出预览仍含 3.8、18.2、同一备注与完整治疗经过。预览含独角兽新路径，不含材质 canvas 或第三方参照 |
| 构建 | npm run build 通过，包含 TypeScript；材质单独输出 37.23 kB / gzip 11.73 kB chunk，按需加载。没有新增 npm 安装。原有配置扩展名提示与 >500 kB 主包提示保留 |
| 问题修复 | 初版将动态模块放 public 导致 Vite 拒绝源码导入，已改为 src/vendor。开发服务短暂重载后的旧浏览器标签停在连接重置页，HTTP200 验证后新标签正常；最终检查标签 error/warn 日志为空 |
| 修改边界 | 正式项目 HEAD、tracked diff 与 12 份未跟踪文件摘要均和开工快照一致；design-lab 共享实现、设计方法与 lockfile 哈希未变化。未发布，Demo 无 Git 仓库且未初始化 |

截图：`output/playwright/trio-mono-desktop.png`、`trio-glass-desktop.png`、`trio-dark-320.png`。迭代 SVG 与审核 JSON 保存在 [三款设计简报目录](output/brand-trio/BRIEF.md)。来源和更新步骤见 [依赖说明](DEPENDENCIES.md)。

手机为浏览器视口，未做真机；本轮没有重复下载病例 PDF/PNG。减少动态、后台暂停和 WebGL 失败回退有代码实现，但本轮没有逐项模拟系统偏好和硬件故障。三款仍是待用户选择的候选。

---

# 独角兽产品图标与 logo-design Skill 验收

2026-10-23，仅独立 Demo、完全虚构病例；Codex 内置浏览器。用户本轮明确授权安装 Skill，并重新制作一版极简黑白独角兽。

| 检查 | 实际结果 |
| --- | --- |
| Skill 安装 | `kaankiziltug/logo-design-skill` 固定修订 `734090317a2155c5bf1ae8bd4cc85c6848a0128f`，安装在共享主目录 `/Users/Totoro/.agents/skills/logo-design`；完整目录验证通过，实际执行素材搜索、SVG 审核、预览与渲染脚本 |
| 设计过程 | imagegen 生成单一轮廓方向，随后手工重绘为原生 SVG。经过两轮角长、留白、曲线和视觉居中修正；最终 3 个实色闭合路径、25 个锚点，无渐变、描边、嵌入图片或外部素材。结构检查无发现项，评分不代表审美验收 |
| 主比较与历史 | 原四叶草和新独角兽并排；16 / 24 / 32px 真实大小预览，以及浏览器、页首、手机图标和反白样张。上一轮两款梅花鹿与留白四叶草仍可展开、选择并切回 |
| 切换与下载 | 恢复原图后 URL 清除品牌参数、favicon 恢复；键盘方向键可重新选择独角兽。实际点击下载 SVG，下载文件与 `public/brand/unicorn-mark.svg` 字节一致 |
| 病例连续性 | 390px 从上传示例进入核对，将 38 改为 3.8、填写备注并勾选确认。切换与恢复图标后输入仍保留；保存后的病历和导出预览保留 3.8、18.2 及同一备注。预览含新独角兽路径，不含第三方参照资源 |
| 响应式与主题 | 实际 CSS 视口 1440 × 1000、390 × 844、320 × 800 检查；页面和比较板没有横向溢出。浅色、深色及小尺寸均已目视检查；保留 v0.6 配色与 Dock |
| 构建与运行 | `npm run build` 通过，包含 TypeScript；实际导出 20 份品牌 SVG。当前浏览器 error / warn 日志为空；原有 Vite 配置加载提示和 >500 kB 包体积提示仍在。没有新增产品依赖 |
| 范围 | 正式项目 HEAD、tracked diff 与 12 份未跟踪文件摘要均与本轮开工快照一致；未发布。独立 Demo 没有 Git 仓库，未初始化或提交 |

设计过程与素材位置见 [本轮设计简报](output/unicorn-design/BRIEF.md)，比较入口见 [品牌评审](BRAND-REVIEW.md)。截图为 `output/playwright/unicorn-desktop.png`、`unicorn-mobile.png`、`unicorn-dark-mobile.png`、`unicorn-dark-320.png`。最终矢量渲染为 `output/unicorn-design/unicorn-v2.png`。

手机检查为浏览器视口，未做真机；本轮未重复下载 PDF/PNG 病历文件。该图标仍为待用户评审的候选，原四叶草仍是无品牌参数时的默认值。本轮 Skill 安装沿用既有安装手册，安装、完整性、实际脚本调用和目录归属已核对；没有新增需要另建操作手册的机制。

---

# 吉祥物第二轮草图验收

2026-10-23，仅独立 Demo；Codex 内置浏览器、虚构病例。

用户否定鹪鹩、睡鼠、鼠兔后，主对比保留独角兽，新增小鹿、燕子、麒麟。原四叶草继续作为每款的配对品牌。

| 检查 | 实际结果 |
| --- | --- |
| 草图与来源 | 四张当前 PNG 均为 1254 × 1254；内置 image_gen 生成并复制进 public/mascots，完整提示词已保存。三个已否决小动物只作归档 |
| 比较交互 | 四款可点选或键盘选择，浅底/深底组合随之更新。小鹿向右键可选燕子；切到四叶草再回来、关闭再打开都保留选择 |
| 响应式 | 1440px 四列；390px / 320px 双列。页面和比较板无横向溢出，320px 顶部入口仍完整，关闭和返回操作可用；手机内部纵向滚动查看组合 |
| 视觉 | 浅色与深色目视检查，黑白轮廓、细节和反白清楚；评审面板计算样式中包含渐变的元素数为 0。未修改原 v0.6 配色或 Dock |
| 病例保留 | 对比前后完整导出 srcdoc 字符串相同；原白细胞 3.8、指标 18.2、已保存备注和原品牌均保留。没有把吉祥物写入病历或导出 |
| 直接入口 | 新临时标签从 ?version=v0.6&review=mascots 直接打开评审，六个图片实例全部成功加载；该次新加载的 error / warn 日志为空。临时检查页已关闭 |
| 构建 | npm run build 通过，含 TypeScript；原有 >500 kB 包体积提示与未来 Vite 配置加载提示保留，没有新增依赖 |
| 范围 | 正式项目 HEAD、tracked diff 与未跟踪文件摘要均与本轮开工快照一致；未发布。Demo 自身没有 Git 仓库，未初始化或提交 |

截图：output/playwright/mascot-round2-desktop.png、mascot-round2-mobile.png、mascot-round2-dark-320.png。生成说明与资产入口见 [吉祥物记录](MASCOT-DIRECTIONS.md) 和 [提示词](public/mascots/PROMPTS.md)。

手机检查为浏览器视口，未做真机。此轮未改 PDF/PNG 导出逻辑，也未重复执行下载验收。角色仍是待用户选择的位图草图，不代表完成正式矢量稿、角色动作库或品牌定稿。本次没有新增环境配置或需独立运维手册的步骤；用户反馈已进入 DESIGN.md 与 MASCOT-DIRECTIONS.md。

---

# 四叶草黑白微调与官方参照验收

2026-10-23，独立 Demo、虚构病例；Codex 内置浏览器。当前候选为 A 舒叶 / B 圆心 / C 相连，原图仍是默认选项。

| 检查 | 实际结果 |
| --- | --- |
| 六图比较 | 1440px 同行显示原图、三个候选与两个官方参照；390px 双列显示。第三方图片成功加载，参照区没有单选框或套用按钮，仅有来源链接 |
| 黑白要求 | 浅色、深色均目视检查；比较面板中计算样式包含渐变的元素数为 0，九份新增 SVG 中无渐变。原图保留原透明度差异，其余候选为实色轮廓 |
| 宽度 | 320 / 390 / 768 / 1024 / 1440px 页面宽度与 scrollWidth 相同；比较板滚动区 clientWidth 与 scrollWidth 相同，无横向溢出 |
| 选择与恢复 | 原图可用方向键选到 A，B/C 可切换；URL、页首与 favicon 随候选变化。恢复原图后清除品牌参数、favicon 回到 `/favicon.svg`，焦点回到原图单选项 |
| 草稿与阅读 | 390px 将 38 改为 3.8，填写备注并确认；B → C 后字段、备注和勾选保留。保存后病历显示 3.8、18.2 和同一条备注 |
| 预览与实际导出 | C 预览两页署名均含正确的单路径与旋转变换，不含任何第三方参照资源；UI 实际下载 PDF，PDF.js 文本检查确认 2 页、3.8、18.2、备注与末尾第二阶段治疗均在。此轮未另测 PNG 下载 |
| 输入边界 | 可选值仅原图与三个新候选；两个品牌参照 ID 和上轮 jianguang ID 均回退原图。候选 SVG 不含外部资源引用或渐变 |
| 类型与构建 | `npm run build` 通过，含 TypeScript；原有大包体积与未来 Vite 配置加载提示仍在。本轮无新增依赖 |
| 文档与范围 | 33 个本轮相关本地文档链接有效；已记录两份参照原资源的来源与 SHA-256。正式项目 HEAD、tracked diff 和未跟踪文件摘要与开工快照一致；未改正式项目、未发布 |

截图：`output/playwright/clover-compare-desktop.png`、`clover-compare-mobile.png`、`clover-compare-dark.png`。PDF：`output/playwright/clover-linked-summary.pdf`。原始参照素材仅用于本机比较，不作为自有品牌发布。

手机为浏览器视口模拟，未做真机/软键盘/PWA 验收。三组候选尚待用户选择，也未完成商标排查；吉祥物仅提供方向建议，未制作或接入角色。本轮常规本机构建、资源读取与视口验证没有新增环境配置或可复用运维步骤。

---

# v0.6 设计基线与品牌候选验收（历史，彩色候选已否决）

2026-10-23，独立 Demo、完全虚构病例；本轮使用 Codex 内置浏览器，手机检查为视口模拟。

| 检查 | 实际结果 |
| --- | --- |
| 设计与接入文档 | 完成 `BASELINE-v0.6.md`、`INTEGRATION-PLAN.md`、`DEPENDENCIES.md`、`BRAND-REVIEW.md`，并更新 README、DESIGN 与目录地图；45 个本地文档链接均可解析 |
| 品牌候选 | A「见光」、B「同程」、C「知页」使用同一套尺寸与色彩比较；候选切换同步页首、浏览器 favicon、导出预览与实际导出署名。恢复原图标后删除 URL 的品牌参数并恢复 `/favicon.svg` |
| 键盘与焦点 | 品牌组使用 RadioGroup；方向键可从 A 切到 B，Escape 关闭后回到入口。恢复原图标后焦点落在 A 的单选项，可继续用空格选择 |
| 窄屏 | 320 / 390 / 430 / 768 / 1024 / 1440 px 检查无整页或品牌面板横向溢出；手机三方案纵向排列，底部操作固定。320px 顶部两个操作按钮均高 44px，与下一行版本按钮不重叠 |
| 草稿保留 | 390px 下白细胞从 38 改为 3.8，填写两行备注并确认；B → C、v0.2 → v0.6、深浅主题切换均保留数值、备注、确认状态与流程位置，保存后的病历仍包含同一份数据 |
| 导出预览 | C 方案预览包含两处正确的品牌署名与备注；预览与实际导出共用同一份模板，品牌参数只接受固定候选 ID |
| 实际下载 | 从页面下载 C 方案 PDF 与 PNG：PDF 为 2 页，文本检查包含 3.8、18.2、两行备注与末尾治疗阶段；PNG 为 794 × 2270，已目视检查品牌、正文与末尾内容 |
| 构建 | 最终代码 `npm run build` 通过，含 TypeScript；JS 约 1.34 MB / gzip 370 KB。原有大包提示及未来 Vite 配置加载器提示仍在；控制台保留编辑期间的 HMR 失败记录，最终构建与上述交互已通过 |
| 修改边界 | 正式项目 HEAD、tracked diff 摘要与未跟踪文件摘要均与开工快照一致；未改正式项目、未安装或升级依赖、未发布。v0.6 材质、Dock 光效、卡片配色与病例模型未修改 |

本轮证据位于 `output/playwright/`：`brand-compare-desktop.png`、`brand-compare-mobile.png`、`brand-compare-dark-mobile.png`、`brand-applied-mobile.png`、`brand-zhiye-summary.pdf`、`brand-zhiye-summary.png`。

候选尚待用户选择。手机桌面图标是应用场景样张；本轮未做 iPhone/Android 真机、软键盘、PWA 安装图标或原生包验收。实际下载检查针对 C 方案，A/B 共用渲染代码但未分别下载验收。Demo 目录不是 Git 仓库，本轮未初始化仓库或执行提交。

---

# v0.6 四页统一与手机细节验收

2026-10-23，独立 Demo、完全虚构病例；本机 Chrome，包含 390 × 844 移动触控模拟。

| 检查 | 实际结果 |
| --- | --- |
| 配色与 Dock | 深浅两种主题下，v0.6 背景与三张首页卡片渐变均与 v0.2 一致；Dock 选中层背景与模糊参数仍与 v0.5 一致。未改动 materials.css、materials/v0.6.css 或 liquid.ts |
| 四页适配 | 上传、核对、阅读、导出分别检查 320 / 360 / 390 / 430 / 768 / 1024 / 1440 px；28 个页面/宽度组合均无整页横向溢出。320px 检查包含桌面滚动条占用后的 305px 实际可用宽度 |
| 上传 | 390px 主按钮完整位于 Dock 上方；手机提示为选择示例文件。历史截图可以打开 v0.6 融合基线，原图文件未重绘 |
| 核对 | 两个结果字段 inputMode 为 decimal，数值字号 26px；常规字段与备注字号 16px。切换原文后保留 3.8 与备注；触控勾选、保存正常 |
| 失败恢复 | 触控模拟开启下一次保存失败；长备注和 3.8 均保留，重试成功。含长连续字符、换行和尖括号的虚构备注完成保存 |
| 病历阅读 | 手机检查记录逐条显示日期、数值、单位和来源；阶段开始日期可见。深色正文 18px / 35.1px 行高，原文入口保留文字 |
| 来源原件 | PDF.js 实际加载原报告；放大后画布显示宽度从 309px 增至约 371px，滚动限制在原件容器内 |
| 导出预览 | 触控长备注预览高度与内容高度均为 3458px，宽度与内容宽度均为 348px；无内部截断或横向溢出。关闭补充记录后高度降至 2562px，末尾标记消失；窄屏正文 16px，备注保持自然左对齐 |
| 实际导出 | 页面按钮生成 PDF 与 PNG。长备注 PDF 为 3 页，PDF.js 读取确认 3.8、18.2、尖括号原文与“长备注末尾标记”均在；长图宽 794px、高 2503px |
| 运行检查 | TypeScript 与构建通过；触控连续流程没有 pageerror。原有大包体积、未来 Vite 配置加载器提示仍存在 |

截图在 `output/playwright/`：`polish-upload-mobile.png`、`polish-review-mobile.png`、`polish-record-mobile-top.png`、`polish-labs-mobile.png`、`polish-export-mobile-top.png`、`polish-record-dark-touch.png`、`polish-export-dark-touch.png`、`polish-save-error-touch.png`、`polish-source-pdf-mobile.png`。桌面为 `polish-*-1440.png`；导出文件为 `polish-summary.pdf` 和 `polish-summary.png`。

本轮继续使用 v0.6，只修改独立 Demo。没有真实账号、患者数据、远程模型或新增依赖。手机检查为浏览器视口与触控模拟，未进行 iPhone/Android 真机和软键盘验收。正式项目与部署均未修改。

---

# 版本对比与 v0.6 融合候选验收（历史）

2026-10-23，独立 Demo、本机 Chrome + Playwright；仅完全虚构病例。

- `npm run build` 通过，含 TypeScript 检查。对比页同时包含各版 CSS，主包约 1.32 MB / gzip 363 KB；原有体积与 Vite 配置加载提示保留。
- v0.2–v0.6 可在顶部互斥切换；`?version=v0.2` 直接打开正确版本，无参数默认 v0.6。所有版本共用当前 App 实例。
- v0.6 与 v0.2 的三张首页卡片渐变、页面背景计算样式一致；明暗背景分别为 `rgb(244,245,245)`、`rgb(23,25,28)`。v0.6 导航选中层的光学背景和模糊值与 v0.5 一致。
- 核对页将 38 修正为 3.8，填写备注、勾选确认并切换版本后，数值、备注、勾选和主题保留。保存后检查表显示同一份 3.8；阅读页滚动位置与导出页“包含补充记录”开关也能跨版本保留。
- 320 / 390 / 768 / 900 / 1024 / 1440 px 无整页横向溢出；评审栏在 900 px 及以下分成两行。v0.6 桌面、390 px 手机首页和深色病历截图已目视检查；病历正文仍为 18px。
- 历史截图 v0.1–v0.5 均能加载，文件与原始截图字节一致；Escape 关闭查看器后焦点回到“历史截图”。v0.2 为原始材质恢复，v0.3 按变更记录复原，共用当前布局；完整历史页面以原图为准。
- v0.6 导航指针光泽从 24.30% 移至 73.69%；切到 v0.2 后变量清空且停止响应，切回 v0.6 后恢复至 73.60%。控制台记录仅有 React 开发工具提示。

本轮截图：`output/playwright/compare-v0.6-desktop.png`、`compare-v0.6-mobile.png`、`compare-v0.6-record-dark.png`；各历史交互材质截图为 `compare-v0.2-desktop.png` 至 `compare-v0.5-desktop.png`。

只修改独立 Demo，没有新增依赖或修改正式项目。手机为浏览器视口检查；PDF/PNG 文件生成沿用 v0.2 的证据，本轮检查导出预览及设置保留。光效仍为 Web 近似；v0.6 待用户视觉评审。

---

# v0.5 控件光泽与按压验收（历史）

2026-10-23，本机 Chrome + Playwright；独立 Demo、虚构病例。

- 构建与 TypeScript 通过。原有包体积与 Vite 配置加载提示保留。
- 鼠标左右移动，按钮局部光泽位置从 24% 变到 76.42%；仅装饰层移动。独立浏览器复查移出后的回落：75.55% → 35.16%。
- 390px 导航按压时选中层 scale 实测约 1.020 / 0.976，松开后正常进入目标页面。
- 减少动态与透明度时 scale 为 1、backdrop-filter 为 none、按钮光泽隐藏；深色选中层回退到实色 rgb(38,45,50)。
- 使用示例报告，将 38 修正为 3.8，键盘勾选并保存，导出预览显示同一份 3.8；无 pageerror。
- 深色病历正文仍为 18px / 35.1px，实色底 rgb(38,45,50)；390px 导出没有整页横向溢出。
- 截图：output/playwright/v5-desktop-upload.png、v5-dark-record.png、v5-mobile-record.png。

Web 光学近似，不宣称原生实时折射；手机仅浏览器视口检查。卡片颜色、病历正文、导出模板、数据逻辑和正式项目均未修改，PDF/PNG 文件生成证据沿用 v0.2。

---

# v0.4 轻量玻璃材质验收（历史）

2026-10-23，独立 Demo、本机 Chrome + Playwright，仅虚构病例。

- `npm run build` 通过，含类型检查。原有包体积与未来 Vite 配置加载提示未变化。
- 桌面 1440px、手机 390px 的上传页和核对页截图检查；按钮与卡片不再生成第二圈边框。
- 手动修正白细胞 38 → 3.8，键盘勾选确认并保存；阅读与导出预览中的此次结果为同一个 3.8。
- 浅色与深色病历已检查：正文 18px、35.1px 行高；正文底色分别为不透明白色和 rgb(38,45,50)。卡片沿用 v0.3 配色。
- 导出页在 320 / 390 / 768 / 1440px 无整页横向溢出；390px 核对页也无溢出。
- 模拟减少透明度：导航 backdrop-filter 为 none；主按钮在浅色/深色模式下分别恢复不透明 rgb(66,90,99) / rgb(206,222,230)。
- 刷新与切换后没有 pageerror，控制台仅有开发工具提示。

本轮只改 `src/materials.css` 与版本记录，没有修改流程、共享导出模板、导出服务或正式项目。PDF/PNG 实际文件生成与分页仍沿用 v0.2 的验收证据，不表述为本轮重新执行。手机为浏览器视口检查，未进行真机验收。

当前截图：`output/playwright/v4-desktop-upload.png`、`v4-mobile-upload.png`、`v4-mobile-review.png`、`v4-desktop-record.png`、`v4-desktop-record-dark.png`。

---

# v0.3 玻璃层次与阅读验收（历史）

2026-10-23，独立 Demo、本机 Chrome + Playwright。仅完全虚构的林知秋病例。

| 检查 | 实际结果 |
| --- | --- |
| 类型与构建 | `npm run build` 通过，包含 TypeScript 检查；主包约 1.14 MB、gzip 330 KB，原有体积与未来配置加载提示仍在 |
| 连续流程 | 手机使用示例报告，切换原文与结果，手动将 38 改为 3.8，填写备注并勾选确认，保存后进入病历；数据与备注可见 |
| 导出预览 | 同一份已保存的记录进入 iframe；关闭“包含补充记录”后备注消失，重新打开后恢复；下载按钮保留 |
| 窄屏 | 上传、导出页在 320 / 390 / 768 / 1024 / 1440 px 无整页横向溢出；390 px 核对与阅读画面检查 |
| 排版与主题 | 桌面浅色、深色病历截图检查；长正文为 18px、35.1px 行高，深色正文底色为不透明的 rgb(38,45,50) |
| 材质偏好 | Chromium 模拟减少透明度、减少动态、增强对比度：浅色导航为不透明白色且 backdrop-filter 为 none，动态时长为 0.00001s；深色为不透明 rgb(38,45,50) |
| 导航与设置 | 桌面选中层与按钮顶部同为 116px；手机选中层与按钮左边缘同为 182.5px、宽度同为 84.75px；设置对话框正常开关，复查期间没有 pageerror |
| 发现并修复 | 公共卡片 position 样式让手机导出设置下移 96px；恢复正确定位后，设置卡片与预览间距为 22px，没有覆盖 |

本轮没有更改共享导出模板或导出服务，PDF/PNG 实际生成与分页证据沿用下方 v0.2 验收，不表述为本轮重新执行。

v0.3 截图在 `output/playwright/`：`v3-desktop-upload.png`、`v3-mobile-upload.png`、`v3-mobile-review.png`、`v3-desktop-record.png`、`v3-desktop-record-dark.png`、`v3-mobile-export.png`。

只修改独立 Demo，没有变更正式项目或增加依赖。浏览器视口与偏好模拟不代表 iPhone/Android 真机验收。视觉方向仍待用户确认。

---

# v0.2 浏览器与导出验收（上一轮）

2026-10-23，本机 Chrome + Playwright，独立 Vite 服务 `127.0.0.1:5188`。仅完全虚构的林知秋病例。

| 检查 | 实际结果 |
| --- | --- |
| 类型与构建 | `npm run build` 通过，包含 TypeScript 检查 |
| 视口 | 320 / 390 / 768 / 1024 / 1440 px 核对页无页面横向溢出；桌面与 390 px 手机画面检查 |
| 上传 | 示例入口可用；从页面下载 PDF 后，经文件选择器重新上传进入核对，模拟初值为 38 |
| 人工核对 | 38 手动修正为 3.8；原文保留 3.8；X 指标参考范围缺失保留；勾选确认后保存 |
| 草稿 | 原文/结果切换、深浅主题切换保留输入；模拟保存失败后保留 3.8 和备注，重试成功 |
| 阅读 | 治疗经过、检查表和趋势显示同一份保存数据；检查表为三次记录、此次来源正确 |
| 原件 | PDF.js 画布实际渲染；放大后画布显示宽度从 529 增至约 635 px |
| 导出 | 界面按钮实际下载 PDF 和 PNG；iframe 预览保留修改与转义后的尖括号文本 |
| PDF 复核 | 最终常规文件 2 页、264683 bytes，PDF.js 读取确认包含 3.8、18.2 与备注；长备注 3 页并保留末尾标记 |
| 包含备注开关 | 关闭后 iframe 正文不再出现对应备注 |
| 视觉 | 浅色上传/核对、深色阅读、手机上传/阅读/导出及文档预览已截图检查 |

图片及虚构文档在 `output/playwright/`。主要入口：

- `glass-desktop-upload.png`：v0.2 桌面首页。
- `glass-mobile-upload.png`：v0.2 手机首页。
- `glass-desktop-review.png`：桌面核对。
- `glass-desktop-record-dark.png`：深色病历。
- `glass-mobile-paper.png`：手机滚动到文档预览后的可读画面。
- `verified-summary.pdf` / `verified-summary.png`：最终模板的导出样本。
- `long-note.pdf`：长内容自动分页样本。

构建仍有体积提示（主包约 1.15 MB、gzip 331 KB），以及未来 Vite 原生配置加载器的扩展名提示；当前构建通过。这些尚未按正式上线性能标准优化。

浏览器窄屏检查不等于 iPhone/Android 真机验收。OCR、AI 提取与保存为本机内存模拟；没有真实认证、患者库或远程模型。正式项目未修改，方案尚待用户采用。

---

# 紧凑独角兽简化稿验收

2026-10-23，仅独立 Demo。`unicorn-quiet` 两轮原生 SVG 精修，单路径、16 个锚点；512px 与浏览器真实 16/24/32px、16×16 canvas 放大均已目视检查。1280px 桌面与 320px 窄屏无页面或比较板横向溢出。

原图恢复、键盘从原图经上版切回简化稿、URL 保留本轮系列、SVG 实际下载通过。`npm run build` 含 TypeScript 通过，原有 Vite 配置和大包提示保留。未增加依赖；没有改病例模型、正文、配色或 Dock。本轮不重复病历 PDF/PNG 下载或真机验收。

[设计过程和证据](output/unicorn-quiet/BRIEF.md)。结构审核有一项短额边角度提示；该提示不是渲染失败，也不以脚本分数表示审美通过。

---

# 线条独角兽验收

2026-10-23，独立 Demo。两轮 SVG 构建/渲染，最终一条圆头开放描边加尖角，保留可编辑 stroke。16/24/32px 计算尺寸、5/64 等比描边、fill=none、16×16 canvas 源尺寸已读取核对；浅色桌面与深色 320px 窄屏已目视检查，手机无页面/比较板横向溢出。

页面实际下载 `unicorn-line-mark.svg` 与生成源一致。`npm run build` 包含 TypeScript 通过，既有配置/大包提示保留。原有品牌 SVG 全部与开工摘要字节一致；病例、v0.6 和 Dock 源码未变。未做真机或本轮病历文件导出复验，未发布。见 [设计及截图](output/unicorn-line/BRIEF.md)。

---

# 用户附图的长角双流线线描

2026-10-23，仅独立 Demo。内置 imagegen 编辑用户原图，保留长角、耳形与双流线，随后三轮 SVG 精修；不以旧短颈稿代替附图。原图与转换图可在新 `flow-line` 系列展开，运行时使用可编辑原生 SVG。

构建和末尾类型检查通过；904px 面板、320×820 窄屏、真实 16/24/32px 和反白已目视检查。320px 无横向溢出，原始 PNG 和转换图成功加载。原图恢复、重新套用和实际 SVG 下载通过；下载与源文件一致。122 项原有源码/资产摘要一致，正式项目开工前后摘要一致。当前浏览器 error/warn 日志为空；既有构建警告保留。

16px 线条偏淡是当前候选的视觉限制；此轮保留原图造型，尚未另做微型简化版。未做真机或重测病历文件导出，未发布。过程、完整提示词和截图见 [原图线描记录](output/unicorn-flow-line/BRIEF.md)。

2026-10-23 R1 精修：独立 Demo 新增 unicorn-r1 与现有 unicorn-sign 并排。类型与构建通过；1280×720 / 390×844 浏览器检查无横向溢出，真实 16px 和固定 16×16 正反白栅格可见。黑白/光晕、选择 URL、暂停、来源展开均已验证；固定时点角尖收尾像素检查通过，未改现有候选和正式项目。证据见 [R1 精修](output/unicorn-r1-refinement/BRIEF.md)。
