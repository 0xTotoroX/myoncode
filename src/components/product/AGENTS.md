# product/

父级：[components](../AGENTS.md)。设计：[DESIGN.md](../../../DESIGN.md)。

- product-layout.tsx：路由/患者/草稿/账户到 Pearl AppShell 的适配；五目的地、添加菜单、退出确认与账户设置/退出入口；总览无 AI。普通PUSH导航从顶部打开，锚点与历史返回不强制回顶。
- brand.tsx：选定的 unicorn-sign 静态轮廓，桌面32px、手机24px；不加载光效运行时。
- product.css：产品品牌、菜单与内容排列；不复制 Pearl 壳/材质/断点。


patient-assistant.tsx：当前患者对话、输入/发送/重试、报告/模型入口和人工核对交接；状态归 WorkspaceSession，不直接写病历。patient-assistant.dom.test.tsx 覆盖跨页、显式确认、失败重试与版本冲突。账户菜单仅账户入口/访客/退出，其余工具归设置或患者上下文。

[PROTOCOL]: 入口与契约变化时同步本地图。

- public-layout.tsx：公开页的品牌、本地偏好与 Pearl PublicLayout 适配；页脚展示本站已核实的工信部备案查询入口，不读账号或患者。
- account.css：账户分区、模型/用量与数据操作排列；颜色/材质消费Pearl。

- product-layout.dom.test.tsx：主目的地、患者上下文、添加、账户退出、精简菜单、焦点恢复和 Demo 偏好隔离。
