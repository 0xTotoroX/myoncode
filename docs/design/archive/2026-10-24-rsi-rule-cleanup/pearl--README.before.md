# MyOncode 独立 Demo / Pearl

[设计入口](../myoncode/DESIGN.md) · [组件 API](docs/COMPONENTS.md) · [依赖规则](../myoncode/docs/design/DEPENDENCIES.md) · [历史归档](archive/README.md)

- [组件预览](http://127.0.0.1:5188/?view=components)：按钮、字段、导航、卡片与色系。
- [公共布局](http://127.0.0.1:5188/?view=layouts)：同一 AppShell 的总览/三栏，窄屏自动 Dock。
- [四页流程](http://127.0.0.1:5188/?version=v0.6)：固定虚构病例的上传、核对、阅读、导出。
- [产品布局预览](http://127.0.0.1:5190/) · [并排对比](http://127.0.0.1:5190/compare)。

## 运行

启动、缓存排查与恢复见 [本地预览操作手册](docs/DEV-RUNBOOK.md)。

在本目录使用现有锁文件 `npm ci`，然后 `npm run dev`（5188）。相邻 myoncode-layout-preview 的 node_modules 链接到这里，`npm run dev` 启动5190。两个目录共用一份依赖与 Pearl 源码；没有发布组件包。

`npm run check` 执行设计边界、归档完整性和 TypeScript；`npm run build` 再构建当前 Demo。仅需校验结构时运行 `npm run check:design`。`npm run build:history` 从冻结源码重建隔离历史查看器，平时无需重建。

Pearl 入口是 `src/design-system/index.ts`；CSS 由 theme.tsx 唯一装配。基础组件/主题与公共布局分别维护，workflow.css 只用于四页内容，组件预览不加载四页 CSS。

## 历史与行为

旧版切换使用冻结 iframe，当前 App 保持挂载；返回当前版保留病例与草稿，历史操作不改当前数据。历史组件、布局、CSS、素材及文档的完整快照见 archive；不得反向引入当前入口。

没有真实患者/认证/OCR/LLM；保存与处理失败为本地演示。原有四页 PDF/PNG 下载由本机 Chromium 生成虚构文档，不是正式导出验收。5190 仅前端，无后端。品牌暂停，既有候选和来源保留。

本轮正式项目只改设计文档，无运行代码改动、未推送、未发布。实测范围见 VALIDATION.md。
