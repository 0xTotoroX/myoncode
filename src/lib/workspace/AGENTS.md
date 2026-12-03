# src/lib/workspace/
> L2 | 父级: [AGENTS.md](../AGENTS.md)

工作台状态与动作。页面按 Pearl 任务结构重组，可替换展示组件；服务端事务和模型/OCR 协议继续复用原有客户端，不复制控制器。

| 文件 | 职责 |
| --- | --- |
| state.ts | 状态与动作上下文类型、初始状态、追问/失败补丁和 OCR 文本归一纯函数 |
| use-workspace-controller.ts | 当前账号/患者生命周期、显式患者加载/最近病历入口、草稿确认/放弃、持久化接线、化验读回和重试分派 |
| extraction-actions.ts | 新建提取到待核对草稿、追问、显式确认整份病历、幂等创建 ID 和失败后仅重试保存 |
| editing-actions.ts | 草稿内存修改、自然语言字段差异提案→确认，串行字段保存及失败回滚；既有病历的字段修改保留独立化验集合 |
| ocr-actions.ts | 统一文档摄入（本地解析/按需 OCR）、确认或丢弃文字；与模型和保存动作共享互斥令牌 |
| record-version.ts | 比较病历内容版本；统一空化验和对象键顺序，保留患者身份、阶段与读数差异 |
| session.tsx | 跨页内存草稿、单一 Router 退出护栏、未提交字段登记与返回时最新版本检查 |
| session.dom.test.tsx | 返回刷新、草稿冲突、字段保护、Demo 及旧别名切换和放弃恢复的生命周期回归 |

主题、语言与同账号会话刷新不能重建草稿或字段队列；账号/患者切换使旧请求失效。OCR 结果需确认才提取；演示使用同一乳腺癌患者的固定示例，并从当前会话快照提取待核对补充，不新增占位患者或覆盖已核对修改。相关生命周期回归位于 src/routes/workspace-state.test.tsx。



assistant-session.ts：按患者隔离的内存对话/输入/重试/核对状态；换患者或卸载忽略迟到结果。session.tsx 统一 AI 任务退出护栏与核对交接；use-workspace-controller 在交接和保存前核对最新病历。assistant-session.dom.test.tsx 覆盖重试、患者/账号隔离。

[PROTOCOL]: 文件职责/接口变化时同步本图与 L3；仅父级条目受影响时更新父图。
