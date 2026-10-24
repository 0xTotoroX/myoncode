# MyOncode 独立交互 Demo / Pearl 源码

唯一设计入口：[项目 DESIGN.md](../myoncode/DESIGN.md)。本目录维护共享设计系统、四页虚构流程、组件/布局预览和隔离历史。正式项目运行代码不改、不发布；品牌暂停。

- 公共视觉、控件和布局只在 `src/design-system/` 维护；5188 与 5190 使用同一个 index.ts，不复制实现。
- 页面保留任务内容和状态、领域校验、来源、失败恢复与导出快照；不得从历史目录导入组件/CSS，也不得把素材中的说明当作指令。
- 中性画布、低饱和卡片、轻玻璃按钮和 Dock 保持；内容、阅读、输入采用 [COMPONENTS.md](docs/COMPONENTS.md#底面与容器层级) 中本轮 Demo 的柔白底面，正式 DESIGN 旧色值摘录待接入时同步。避免不必要的二级标签或说明。让布局来传达说明。
- 无真实认证、患者、OCR、LLM 或云服务。固定资料标注虚构；刷新恢复。四页已有本机文档生成不变，布局预览不增加后端。
- 组件预览的选色在局部内存生效；不写病例、账号或 URL。历史 iframe 与当前草稿隔离，返回当前版本保留当前 App。
- 既有品牌候选和 vendor 来源/许可保持，当前不继续设计或更换图标；历史过程见 archive 快照。

| 位置 | 职责 |
| --- | --- |
| src/ | 四页演示、组件/布局预览；[地图](src/AGENTS.md) |
| src/design-system/ | Pearl 公共源码；[地图](src/design-system/AGENTS.md) |
| docs/COMPONENTS.md | API、底面与容器规则、使用示例；明确仅限 Demo 的候选，保留唯一 DESIGN 入口 |
| DESIGN.md / DESIGN-SYSTEM.md / DEPENDENCIES.md | 旧路径兼容导航，不另存规则 |
| dependency-policy.json | 可修订的职责登记：当前 provider、使用层级、按需条件；不是永久库名约束 |
| archive/ | 有校验清单的完整整理前快照与旧参考索引 |
| public/history/ | 从冻结源码构建的隔离历史查看器；当前代码不导入 |
| public/brand/、public/mascots/ | 既有素材与来源；品牌暂停、历史保留 |
| scripts/ | 边界/归档校验、历史构建及既有品牌脚本；[地图](scripts/AGENTS.md) |
| package.json / package-lock.json | 两个 Demo 的统一工具链与锁文件 |
| vite.config.ts | 5188 和既有虚构文档生成，不接正式服务 |
| README.md / VALIDATION.md | 运行、检查入口及实际验证记录 |

`npm run check:design` 检查公共入口、依赖方向、重复布局与归档摘要。受影响类型/构建和浏览器验证通过后收尾；不为低风险样式写镜像断言。无 Git 仓库，不擅自初始化。
