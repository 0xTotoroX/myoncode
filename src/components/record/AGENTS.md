# src/components/record/
> L2 | 父级: [AGENTS.md](../AGENTS.md)

成员清单
types.ts: 病例详情展示类型边界，定义 ExportFormat、带字段保存 target 的 Metric/EvidenceCard、带日期范围 target 的 TimelineEntry 等 UI 数据形状
ClinicalAnalysisPanel.tsx: Pearl任务分析内容，保留生成入口、加载态、失败态、治疗线摘要、指标趋势摘要、复核关注点、就诊前问题与非诊断免责声明；生成按钮通过截图忽略标记排除导出，侧栏/手机弹层由公共壳负责
RecordSharePanel.tsx: 分享管理默认折叠。只有关联分享仍有效才显示链接、复制和查看入口，到期自动收起，结果不明时提供核对入口。
LabTrendsTable.tsx: 平面实验室趋势章节，消费 PatientRecord.labResults 并渲染最新值、参考范围、持续增高提示与空态，不额外制造卡片层级
LabTrendsTable.test.tsx: 实验室趋势表回归测试，约束持续增高高亮、非诊断文本与空态渲染
demo-record.ts: 统一虚构 fixture 的默认病历兼容导出，供展示派生与测试使用。
record-copy.ts: 病例详情静态文案模块，提供无装饰性认证状态的 labels、含癌种/体格占位/多段检查证据的 summaryMetrics 与带字段保存 target 的 BL/Ln 标记/补充资料/rail 时间段/每线 PFS 归一逐线演示时间线组装
record-line-labels.ts: 治疗线中文线别命名工具，把 lineNumber 归一成一线/二线治疗或英文 Line N Therapy，供 demo 与真实记录派生共享
record-timeline-time.ts: 病例详情时间显示 facade，提供 rail 日期、含 ongoing 终点的时间段与 PFS 标签命名入口，真实日期解析和 PFS 口径委托 src/lib/records/timeline-duration
record-derived.ts: PatientRecord 展示派生层，把真实病历转换为含癌种、身高、体重、BMI的概要指标，以及带字段保存/日期范围 target 的 BL/Ln 标记、补充资料、rail 时间段与每线 PFS 紧凑时间线条目，避免基础信息重复进入 timeline
record-dossier.tsx: 连续阅读档案，按概要、各治疗阶段及所属证据、完整指标表和备注排序。患者页支持从指标和治疗直达对应章节，导出及分享副本使用各自的章节 ID；导出标记排除阅读工具。
record-dossier-sections.tsx: 可编辑字段、概要与连续治疗阶段展示；日期只呈现一次，阶段证据不汇入全局摘要，保留原字段/范围提交。
reading.css: 病历连续正文、概要与阶段排版；18px/1.95阅读，稳定Pearl底面；纸张模式独立浅色，保留导出标记。
record-dossier.test.tsx: 章节锚点、阶段跳转、导出排除与不可用状态回归。
patient-record-list.tsx: Pearl平面病历列表；保留姓名、病种、更新时间、任务链接、稳定分页、空态和失败重试。

clinical-record-nav.tsx: 历史患者子导航；主任务已由Pearl侧栏/Dock承接，F阶段核对消费者后退出。

delete-record-button.tsx: Pearl/React Aria 删除确认，提供焦点管理、请求锁、失败重试和窄屏布局

record-load-feedback.tsx: 共享加载和读取失败重试提示，避免把请求失败呈现为空记录

法则: route 只给数据和动作，record 展示层只渲染 dossier/分析/分享表现；Supabase row 映射留在 lib/records/patient-record-storage.ts，LLM 与分享调用留在 route/lib 边界。

visit-preparation.tsx: 按日期组合已保存的检查、症状和随访事实；显示计划、复制摘要和完整病历导出入口；日期设置/摘要使用Disclosure，收起不重置范围，不生成治疗建议或保存第二份事实。

visit-preparation.dom.test.tsx: 日期范围内治疗、检查、症状摘要的来源和失败重试回归。

[PROTOCOL]: 结构或契约事实变化时更新本文；仅在父级描述受影响时检查父级 AGENTS.md，已加载且未变化的内容不重读。

D阶段接入：
- treatment-workspace.tsx · treatment.css：阶段/时间轴切换，支持#baseline、#line-N深链接；共享原字段队列，检测不跨阶段汇总。
- treatment-workspace.dom.test.tsx：深链接、证据归属、字段保存目标与页签/面板关系。
- visit-questions.tsx：随访任务AI问题，明确采用后才进入草稿；已采用反馈、关闭手机面板不丢草稿。
- clinical-workflow.css：随访/症状的表单、历史、计划和事实摘要，阅读与表单底面使用Pearl角色。
