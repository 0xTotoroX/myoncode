# changes/
> L2 | 父级: [AGENTS.md](../../AGENTS.md)

先读 [阅读入口](../README.md) 区分清单进度；未归档不等于仍在实施，已勾选不等于产品已发布。本文保留各合同的职责定位。2026-10-24 已撤销历史视觉方案对新设计的约束；登录叙事、平面阅读、V3 动效与旧创作说明弹层四份方案已移入 archive，固定外观条款不再作为活动合同。

成员清单
import-follow-up-documents/: Markdown/TXT、XLSX、CSV/TSV 随访导入闭环；原件不入库，日期依据/来源/重复审核、事务与读回，实际进度以其中 tasks.md 为准。
integrate-ai-native-workspace/: 首轮接入的未完成能力清单，保留显式患者选择与人工确认后事务保存；旧首页规定已归档，整体结构已采纳，实施证据统一见 docs/design/INTEGRATION.md。
complete-saas-user-workflows/: 十部分任务书下的化验审核、失败恢复、完整导出、诊断脱敏、捐赠原子状态、Demo 与云端验收合同；正式布局以已采纳任务结构为准，云端/真实服务待办继续保留。
self-host-supabase/: 自建后端准备已整合；SMTP/OAuth、当前 schema/functions 验收与正式切换仍待完成。
fix-authenticated-empty-navigation/: 未归档变更合同，定义已登录/匿名空工作区不得把病历或统计入口降级到公开 `/demo/*`、真实空态/选择且不得默认写入未指定患者、公开 Demo 壳层闭环保持不变的边界
default-background-audio-paused/: 未归档的背景音乐默认静音合同，定义首次打开保持暂停、已保存播放意图恢复与历史偏好兼容边界

add-account-profiles/: 未归档的账户档案合同，定义 profiles schema（007 迁移 + 自动建档触发器）、profile-settings 客户端读写、/settings 账户设置页与缺表降级边界

upgrade-dependencies-and-ci-tools/: main 已合入的依赖/CI 升级合同与验收记录；整合保留升级成果，同时维护 SaaS 的新增依赖和 AGENTS.md 单入口。

<details>
<summary>历史变更地图（按需展开）</summary>

archive/2026-10-24-superseded-add-scroll-story-landing/: 原方案和历史验收原文；已被整体重规划取代，未重新应用旧视觉delta。
archive/2026-10-24-superseded-calm-record-reading-surface/: 原方案和历史验收原文；已被整体重规划取代，未重新应用旧视觉delta。
archive/2026-10-24-superseded-refine-product-motion-feedback/: 原方案和历史验收原文；已被整体重规划取代，未重新应用旧视觉delta。
archive/2026-10-24-superseded-remove-private-origin-story-content/: 原方案和历史验收原文；已被整体重规划取代，未重新应用旧视觉delta。

archive/2026-10-02-harden-record-integrity-and-simplify/: 已完成并归档的病历/报告事务、授权码分享、配额、状态修复、代码精简及独立设计交付；当前行为见 record-integrity baseline，当前视觉决定见根 DESIGN.md，不沿用当时待确认状态。
archive/2026-10-02-superseded-refresh-product-visual-system-v4/: 废弃 V4 候选的历史证据；未应用其 delta，预览代码已移除。
archive/: 已归档 OpenSpec 变更集合，保存历史 proposal/design/spec/tasks 作为 rationale，不作为当前 baseline 直接入口
archive/2026-05-16-add-capacitor-mobile-shell/: 已归档 Capacitor 移动壳合同，定义 iOS/Android 外壳、平台工程配置、WebView 隐私边界、移动构建脚本、native 检查受限记录与商店发布延后语义
archive/2026-05-16-add-cross-platform-pwa-foundation/: 已归档 PWA foundation 合同，定义 Web-first 跨平台入口、manifest、隐私优先 service worker、离线/弱网边界、移动 installed shell 适配与平台验证矩阵；归档时仍保留 6 个真机 installed PWA 验证任务 warning
archive/2026-05-16-add-clinical-ai-analysis/: 已归档 P0 合同，定义 /record/:id 非诊断 AI 辅助分析、PatientRecord + lab_results 输入、llm-proxy 调用边界、schema 校验、失败态和免责声明
archive/2026-05-16-add-lab-analytics-page/: 已归档统计页合同，记录当时 /app 输入、/analytics/:id 与 /analytics/demo 展示、Supabase lab_report_batches / lab_results 扩展及历史 V3 视觉基准；旧路由分工和视觉不约束新设计
archive/2026-05-16-add-secure-record-sharing/: 已归档 P0 合同，定义单份病历只读分享、授权码 hash、过期撤销、分享只读路由与 record_shares 权限边界
archive/2026-05-16-make-demo-mode-cover-full-product/: 已归档 Demo 合同，定义公开 /demo 全产品演示、统一 Demo 病历/指标、静态 AI/分享预览、真实工作区空白态与 Demo 导航 fallback
archive/2026-05-16-restore-minimal-timeline-table-view/: 已归档 P0 合同，定义 /record/:id 极简 TimelineTable 视图回归、三视图切换、复用 PatientRecord 与导出不劫持边界
archive/2026-09-12-improve-clinical-workflows/: 已归档的临床工作流优化，包含 owner CRUD、最新状态 RPC、表单/摘要一致性、V3 可读性与隔离数据库验证；远端迁移另行发布。

</details>

法则: 未归档 change 保留待办或完成清单，实际执行按最新用户范围与验收；archive 是历史证据；baseline 在 /openspec/specs。

[PROTOCOL]: 结构或契约事实变化时更新本文；仅在父级描述受影响时检查父级 AGENTS.md，已加载且未变化的内容不重读。
