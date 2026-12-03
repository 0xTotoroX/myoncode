# src/components/workspace/
> L2 | 父级: [AGENTS.md](../AGENTS.md)

成员清单
follow-up-import.tsx: 多文件随访提取与逐条核对、日期依据、内容差异/附件缺失确认；事务提交与独立读回重试、患者/账号迟到结果隔离；分段失败展示本地化提示和原文，同一文件任务从失败段重试，取消或丢弃后清除分段进度；保存后核对患者归属，原件仅保留在当前内存。
follow-up-import.dom.test.tsx: 显式保存、请求重试、读回失败、差异确认、来源完整性、断点重试和新文件、取消、丢弃、患者切换的隔离测试。
lab-report-import.tsx: 患者 key 隔离三类化验队列与迟到请求，支持未知指标映射/排除、逐行校验、重复确认和保存/读回分离重试；审核期间锁住同页病历写入，进入核对后收起上传区；统一日期由当前草稿派生，切换报告进入核对焦点，手机保留带标签字段与Dock上方操作。
lab-report-import.dom.test.tsx: 验证三类化验患者绑定、人工修正、重复取消/替换、失败保留草稿、只重试读回和迟到 OCR 隔离。
extraction-composer.tsx: 整理首页的极简输入、文件入口、处理/错误反馈、OCR 确认和折叠选项；模型设置仍在 /models，保存由控制器负责。
follow-up-panel.tsx: 追问输入和提交；处理期间禁用重复请求，失败由工作台提供原答重试。
llm-provider-settings-panel.tsx: 由 /models 承载的 BYOK 配置面板；保存、脱敏读取、系统恢复与连接测试通过 settings client，Demo 只保存非敏感预览状态。
llm-provider-settings-panel.test.ts: 模型设置字段显隐合同测试，约束系统内置无第二行、API 自提供显示 Provider/API Key/模型名、自定义显示 Base URL/API Key/模型名且 URL 在前，并渲染 DeepSeek 服务测试入口
report-preview-frame.tsx: 平面草稿预览，组合基本信息、完整治疗经过、分阶段检测、备注与真实缺失提示；保留正式病历入口及 setReportRef。
report-preview-field.tsx: Pearl字段阅读/编辑；RHF/Zod保留草稿、数值校验和焦点，保存委托既有控制器，处理期间锁住输入和重复提交。
report-preview-field.dom.test.tsx: 字段提交、取消和异步锁定行为回归。

法则: feature 层承载任务内容，展示结构由 Pearl 统一；输入、提取、核对和导出按新流程组合，模型设置与完整病历导出仍可达。/app 等旧地址作为兼容入口，不固定页面分工。

edit-review.tsx: 展示自然语言修改前后的字段值及阶段；追加长备注突出新增内容并保留原文展开，确认/放弃由工作台动作执行。
source-document.tsx: 图片/PDF 分页缩放、Word 原件下载与文字核对；按需加载 PDF.js，关闭/切换释放资源，手机原文弹层保留焦点返回。
intake.css · review.css: 上传、原文对照和分阶段核对的内容排列；小屏原文/字段切换保留挂载和未提交值，颜色与材质消费Pearl变量。

[PROTOCOL]: 结构或契约事实变化时更新本文；仅在父级描述受影响时检查父级 AGENTS.md，已加载且未变化的内容不重读。

llm-provider-settings-panel.dom.test.tsx：读取失败重试、保存失败保留输入、成功清空密钥、429/503分别反馈；仅合成服务。模型面板采用Pearl原生字段，未保存设置受退出护栏保护。
