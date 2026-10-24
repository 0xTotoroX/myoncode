# src/components/ui/
> L2 | 父级: [AGENTS.md](../AGENTS.md)

成员清单
button.tsx: Nova 衍生 Button，提供 default/contrast/outline/secondary/ghost/destructive/link 变体、触控尺寸、焦点/禁用态和 Radix asChild；当前变体表使用 cn，后续选型按统一依赖规则评估。
input.tsx: Nova 衍生 Input，保留原生 input 属性、ref、文件选择和浏览器校验。
textarea.tsx: Nova 衍生 Textarea，统一多行编辑的主题、焦点和错误态。
native-select.tsx: Nova 衍生 NativeSelect，保留原生箭头、option、onChange 和手机系统选择器，当前无额外包装层；可为新设计调整结构。
choice-input.tsx: 本地 Checkbox/Radio，保留原生 checked/onChange 与分组合同，统一强调色和焦点。
alert-dialog.tsx: Nova/Radix 衍生确认弹层；统一遮罩和主题，异步动作由调用方控制关闭与失败恢复。

法则: 基础 UI 保持薄层，不接触业务状态、认证或数据服务。原生属性与 ref 透传；页面只保留布局和业务状态差异。

来源: 根 components.json 当前配置 radix-nova 和 Lucide。Nova 衍生文件注明官方 registry 来源，MIT 原文位于 LICENSES/shadcn-MIT.txt。为兼容 React 18 使用 forwardRef；主题直接消费现有 --ff-* 变量，按钮/字段默认触控高度 44px。复合字段/工具条用 Button 的 content 尺寸保留布局；图标默认使用 Lucide 的 2px 描边并在装饰用途设 aria-hidden。品牌图形独立保留。

边界: 本文描述正式产品现状，不要求新设计继续采用 Nova/Radix 或原主题形状。统一 UI、状态和动效的来源，避免重复依赖；选型依据见[依赖规则](../../../docs/design/DEPENDENCIES.md)，调整时验证原生交互。生成器变更须审查，不能无差别覆盖用户工作。复合输入可去掉内部边框，但外层必须保留清晰焦点提示。

dialog.tsx: Radix 内容弹层，统一标题、焦点圈、Escape/点击外部关闭、原文/导出手机全屏内容；调用方可锁定进行中的操作。

[PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
