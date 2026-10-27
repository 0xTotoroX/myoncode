# product/

父级：[components](../AGENTS.md)。设计：[DESIGN.md](../../../DESIGN.md)。

- product-layout.tsx：路由/患者/草稿/账户到 Pearl AppShell 的适配；五目的地、添加菜单、退出确认与本机会话恢复/退出入口；总览无 AI。普通PUSH导航从顶部打开，锚点与历史返回不强制回顶。
- brand.tsx：选定的 unicorn-sign 静态轮廓，桌面32px、手机24px；不加载光效运行时。
- product.css：产品品牌、菜单与内容排列；不复制 Pearl 壳/材质/断点。

[PROTOCOL]: 入口与契约变化时同步本地图。

- public-layout.tsx：公开页的品牌/本地偏好与Pearl PublicLayout适配，不读账号/患者。
- account.css：账户分区、模型/用量与数据操作排列；颜色/材质消费Pearl。

- product-layout.dom.test.tsx：主目的地、患者上下文、添加、账户退出、焦点恢复、音乐/反馈和 Demo 偏好隔离。
