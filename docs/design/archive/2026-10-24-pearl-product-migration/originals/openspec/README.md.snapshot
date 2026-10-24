# OpenSpec 阅读入口

先读[当前行为合同地图](specs/AGENTS.md)，再按本次改动选择相关合同。产品范围和实际验收以[核心范围](../docs/products/core-scope.md)、[验收表](../docs/products/saas-acceptance.md)及当前实现交叉核对；设计方向从 [DESIGN.md](../DESIGN.md) 进入。

## 尚有待办的清单

以下为 2026-10-13 `openspec list --json` 的本地清单快照，不是新的执行顺序，也不代表远端状态。后续使用同一命令查询最新进度。清单仍有旧迁移方案等滞后项，实际交付先核对[最新验收记录](../docs/products/saas-acceptance.md#当前代码基线)，不按勾选数判断产品完成度。

| 变更 | 清单进度 | 入口 |
| --- | --- | --- |
| SaaS 用户流程 | 16 / 20 | [complete-saas-user-workflows](changes/complete-saas-user-workflows/tasks.md) |
| 自托管准备 | 11 / 15 | [self-host-supabase](changes/self-host-supabase/tasks.md) |
| 账户档案 | 10 / 11 | [add-account-profiles](changes/add-account-profiles/tasks.md) |

## 清单完成但尚未归档

以下目录仍保留原位置。勾选完成仅反映任务文件，不能证明生产部署、设计选型或真机验收完成。

- [已登录空工作区导航](changes/fix-authenticated-empty-navigation/tasks.md)
- [背景音默认暂停](changes/default-background-audio-paused/tasks.md)
- [依赖与 CI 工具](changes/upgrade-dependencies-and-ci-tools/tasks.md)

## 2026-10-24 设计重规划

[全产品结构方案](../docs/design/PRODUCT-STRUCTURE-PROPOSAL.md)已采纳并授权正式 Web 本地实施。唯一执行清单与检查证据见 [INTEGRATION.md](../docs/design/INTEGRATION.md)。`integrate-ai-native-workspace` 保留未完成的人工确认/事务保存等能力清单，不固定整理页为首页，也不执行发布项。

以下四份历史方案已实际移入 archive，以“旧设计已被取代”归档，没有把旧视觉 delta 重新合入 baseline：

- [登录叙事](changes/archive/2026-10-24-superseded-add-scroll-story-landing/tasks.md)
- [病历阅读界面](changes/archive/2026-10-24-superseded-calm-record-reading-surface/tasks.md)
- [产品动效](changes/archive/2026-10-24-superseded-refine-product-motion-feedback/tasks.md)
- [隐私与旧阅读弹层](changes/archive/2026-10-24-superseded-remove-private-origin-story-content/tasks.md)

来源、原文与仍有效的行为见[旧约束归档](../docs/design/archive/2026-10-24-superseded-constraints/README.md)。归档不证明新设计、历史净化或产品发布已验收。

<details>
<summary>已归档技术变更与历史依据（按需展开）</summary>

[历史变更目录](changes/archive/) 保留 proposal、design、tasks 和旧 delta。理解旧决策时按需查阅，不把历史视觉方案当成当前界面要求，也不将归档任务重新加入执行队列。

</details>

模块维护入口：[specs 地图](specs/AGENTS.md) · [changes 地图](changes/AGENTS.md)。新增行为、权限或跨模块合同按贡献规范处理；文档导航和目录浏览调整无需新增 OpenSpec 变更。
