# 2026-10-24：已失效的设计约束

用户要求从产品内容和用户任务重新规划整体结构。此处集中归档旧视觉与页面规定；**归档表示不再约束新设计，不表示旧功能已删除、新方案已实现或历史验收已完成。**

当前入口是根 [DESIGN.md](../../../../DESIGN.md)，整体提案见 [PRODUCT-STRUCTURE-PROPOSAL.md](../../PRODUCT-STRUCTURE-PROPOSAL.md)。原文中的“当前”“必须”“唯一输入”、工具命令和待办均保留其历史含义，不执行、不恢复为当前要求。

## 原文与来源

| 归档内容 | 原位置或版本 | 本次保存位置 |
| --- | --- | --- |
| 首轮 OpenDesign 六份文件，含地图和虚构数据 | `docs/design/current/` | [历史输入包](opendesign-input/README.md)；原目录已移出当前入口 |
| SaaS 旧阶段中的 V3 设计、配色及布局限制 | `docs/products/saas-refactoring-plan.md` | [完整阶段记录](saas-refactoring-plan.md)；原位置只保留归档指针 |
| 上一轮约束清理事实、测试与暂停记录 | `docs/design/CONSTRAINT-AUDIT.md` | [清理记录](CONSTRAINT-AUDIT.md)；原位置只保留导航 |
| 固定八章叙事、登录弹层、CTA 及旧动效编排 | `openspec/changes/add-scroll-story-landing/` | [已退出活动目录的合同](../../../../openspec/changes/archive/2026-10-24-superseded-add-scroll-story-landing/) |
| 固定平面病历、文字页签及分享位置 | `openspec/changes/calm-record-reading-surface/` | [历史阅读方案](../../../../openspec/changes/archive/2026-10-24-superseded-calm-record-reading-surface/) |
| V3 不变、固定时长/位移、禁止滑块等动效规定 | `openspec/changes/refine-product-motion-feedback/` | [历史动效方案](../../../../openspec/changes/archive/2026-10-24-superseded-refine-product-motion-feedback/) |
| 创作说明固定 V3 弹层、来源文字位置等规定 | `openspec/changes/remove-private-origin-story-content/` | [历史隐私与呈现方案](../../../../openspec/changes/archive/2026-10-24-superseded-remove-private-origin-story-content/)；公开内容和隐私要求继续有效 |
| 清理前已提交的根规则与九份相关行为规范 | `0fbaf69f65f227915448a759f738e04e1913d648` | [逐文件清单](manifest.json)中的 `committed-baseline/`，逐字节保存，文件使用 `.snapshot` 后缀 |
| 本轮归档前的产品范围、迁移记录、首轮接入计划和空态约束 | 归档开始时的工作区 | 清单中的 `previous-working-documents/`；与已提交基线严格区分 |

Image-2 V1—V4、A/B、Stitch 与其他更早视觉稿已经在[历史设计总索引](../README.md)中；这次不重复复制，不改写它们原有的归档清单。

## 撤销了哪些限制

以下是旧要求的分类摘要，原句以对应原件为准。

| 旧规定 | 当前处理 | 仍保留的内容或行为 |
| --- | --- | --- |
| 沿用旧主题、排版、壳层和组件树，只逐页换外观 | 撤销；整体信息架构和页面分工可重做 | 业务模型、服务、数据与用户偏好 |
| V3 唯一生产视觉、橙色主色、固定 8px 圆角和边框 | 撤销；不限制 v0.6 材质的应用 | 双主题、强调色可读性、独立临床状态语义 |
| 拖拽侧栏、右侧证据列、固定导航位置或核对布局 | 撤销 | 患者上下文、内容可达、手机与键盘操作 |
| 登录页必须八章、指定海岸背景、固定 CTA 数量和弹窗结构 | 撤销 | 真实认证、隐私确认、Demo 隔离、资源清理 |
| 禁止卡片/滑块、保持旧文字页签、固定动画预算和字体 | 撤销 | 阅读清楚、真实状态、减少动态偏好、触控与焦点 |
| 基本信息必须第一块、指标必须独立旧页面、甘特左右固定栏 | 撤销 | 患者身份、阶段归属、日期和单位、趋势与治疗时长含义 |
| 模型设置必须独立页面且使用指定折叠箭头/紧凑面板 | 撤销 | 设置可达、供应商选择、加密密钥与第三方数据发送披露 |
| 输出入口只能放原病历页、原 /app 和 /record 分工不可变 | 撤销 | 完整导出、保存一致性、权限与已有深链接可达 |
| 仅首轮五文件输入、原型三状态、必须先选 A/B | 退出当前输入 | 原始生成与评审证据，可在需要时追溯 |
| 初期接入要求登录后只能先到整理页、按旧页面逐个迁移 | 退出当前任务约束 | 人工确认后保存、幂等重试及既有 17 项能力 |

## 未被归档掉的保护

患者和账号隔离、真实身份、阶段内检测、人工核对、事务保存、编辑队列、失败恢复、分享到期与撤销、完整导出、隐私门控和 Demo 隔离继续由[行为合同](../../../../openspec/specs/AGENTS.md)、[产品范围](../../../products/core-scope.md)与当前实现共同约束。

另外，旧混合方案中的以下要求仍有效：不使用无来源的 AI 认证/就绪文案；不展示非公开故事正文；保留来源归属；模态焦点和关闭可达；减少动态下内容完整；动效和后台资源卸载后清理。取消原设计几何不等于取消这些行为。历史净化任务的勾选不作为本次已完成远端净化的证明，本次也不执行 Git 历史重写或原生同步。

## 保存方式与检查

[manifest.json](manifest.json)记录源提交、原路径、新路径、源 SHA-256 和归档 SHA-256。34 份文件移动、21 份规则/计划快照保存；移动文件只调整必要的相对 Markdown 链接，正文、历史命令和任务勾选不改写。快照逐字节不变，使用 `.snapshot` 后缀防止被当成活动 Agent 指令。

四份旧 OpenSpec change 按“设计已被取代”移入 `changes/archive/`，**没有执行将旧 delta 合入 baseline 的归档命令**。未完成的 `integrate-ai-native-workspace` 保持活动但暂停；只解除其固定首页、导航和旧原型要求，不勾选未验收事项。

本次是文档与规范归档。运行代码、测试、依赖、配置、静态资源、真实数据和独立 Demo 不因归档而修改；产品构建和上线不在本轮范围。

本轮核对：55 份移动原件和快照的归档哈希一致；受影响 Markdown 的 231 个本地链接可达；`openspec validate --all --strict --no-interactive` 为 36 项通过、0 失败；diff 空白检查通过。与本轮开始的文件哈希比较，产品代码、测试、依赖、配置与静态资源无新增改动。这里只验证文档整理，不将格式检查作为新交互或生产服务验收；未运行产品测试、构建或发布。
