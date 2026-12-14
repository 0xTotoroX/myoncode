# Pearl 组件与布局 API

从[项目设计总纲](../../DESIGN.md)查视觉取舍和完整任务。这里记录 Pearl 的公开接口与调用方式。使用正式仓库的[公共导出](../../src/design-system/index.ts)，独立预览另行启动和验收。

[任务布局](#公共布局) · [控件](#公共组件) · [图标](#图标按钮) · [表单](#原生表单接入) · [确认与导出](#受控确认与导出弹层) · [接入记录](INTEGRATION.md) · [历史](archive/README.md)

## 源码职责

| 内容 | 唯一位置 |
| --- | --- |
| 配色、材质、字号、间距、圆角 | `src/design-system/tokens.css` |
| 基础重置、控件光学与状态 | `foundation.css`、`components.css` |
| 协作对话布局 | `assistant.tsx`、`assistant.css` |
| 公共布局与断点 | `layouts.tsx`、`layouts.css` |
| 控件、容器、导航 | `controls.tsx`、`disclosure.tsx`、`surfaces.tsx`、`navigation.tsx` |
| 色值与色系派生 | `color.ts`、`accent.ts`、`card-tint.ts` |
| 局部高光 | `liquid.ts` |
| 公共导出、主题装配 | `index.ts`、`theme.tsx`、`styles.css` |

正式代码使用 `@/design-system`。独立预览的兼容入口和 `@pearl` 指向同一份源码。React、React DOM 与 React Aria 显式去重。Pearl 随项目维护，未单独发布 npm 包。

页面可编排内容与局部间距，不能另建主题、覆盖公共布局或从归档导入 CSS。四页 `workflow.css` 只由四页入口装配，组件预览和 5190 不加载它。`pages.css` 只组织产品内容；`comparison.css` 只组织评审双栏。

## 公共布局

| 接口 | 责任 |
| --- | --- |
| `AppShell mode="overview"` | 左侧导航＋工作区；类型禁止 assistant，运行时也不渲染 AI 栏/入口 |
| `AppShell mode="workspace"` | 导航＋工作区＋可选 AI 区；窄屏复用同一内容到 React Aria 弹层 |
| `AppShell brand / mobileBrand` | `brand` 供桌面侧栏；可选 `mobileBrand` 在≤700px放在患者上下文前。品牌由宿主传入，省略则保留原布局 |
| `useAssistantPanel()` | 侧栏/弹层的 UI 状态；桌面与手机开合状态分别保留，不持有患者或模型任务 |
| `DashboardLayout` | primary/activity/next/summary 插槽；手机将下一步排在近期变化前 |
| `MobileDock` | Navigation 的手机宿主；使用现有玻璃、高光、safe-area 与触控尺寸 |
| `WorkspaceHeading` | 标题、返回操作、必要日期；不默认生成说明 |
| `AssistantConversation` | `context/children/empty/actions` 插槽；`input/onInput/onSend/busy/disabled/labels/revision`，独立滚动结果、常驻输入、回车发送/Shift+Enter换行，输入法组合期间不发送；宿主负责会话与人工核对 |
| `Stack` | 按统一间距组织纵向内容 |

```tsx
const panel = useAssistantPanel()
<AppShell mode="overview" brand={brand} mobileBrand={compactBrand} context={patient}
  navigation={items} value="overview" onNavigate={navigate}>
  <WorkspaceHeading title="总览" />
  <DashboardLayout primary={treatment} activity={recent}
    next={tasks} summary={metrics} />
</AppShell>

<AppShell mode="workspace" brand={brand} mobileBrand={compactBrand} context={patient}
  navigation={items} value="records" onNavigate={navigate}
  assistant={{ content: conversation, state: panel }}>
  {records}
</AppShell>
```

总览可以有卡片内操作，但没有 AI 总入口。手机端主任务内容不被抽屉挤成窄列；打开 AI 后可 Escape/关闭并返回焦点。布局不调用路由、OCR、数据库或模型服务。导航前置条件由调用方提供。

## 公共组件

| 组件 | 用途与关键接口 |
| --- | --- |
| `Button` | `kind` 主/次/文字/危险；透传 `ref`、`type`、`onPress`、禁用、`isPending` 和 React Aria render props |
| `Field` | `label`、`error`、`value/onChange`；原生日期/数字键盘、只读、禁用、onBlur 和输入 ref；单位放在 children |
| `TextareaField` | 标签、备注、错误和 textarea ref；不持有表单数据 |
| `Disclosure` | `summary`、`children` 和原生 details 属性/ref；44px 摘要、展开箭头与键盘焦点；收起不卸载子内容，适合次要设置和补充资料 |
| `Checkbox` / `Switch` | 受控选择、可点标签、键盘、焦点与禁用状态；不把“核对”和“保存”合为一个动作 |
| `SegmentedControl` | `label`、`items`、`value/onChange`；单选、禁用项，选中层随项数计算 |
| `Navigation` | `layout="sidebar"` 或 `"dock"`，项目含图标、禁用状态及可选 href；提供 href 时保留真实链接和修饰键行为；导航不替业务判断前置条件 |
| `Card` | `as` 保留 section/article/aside/div 语义；`tone="plain"` 内容实底、`tone="reading"` 阅读实底；彩色样例保留；新色系用 `tint="#RRGGBB"` 与 `material="glass" / "solid"`，两套接口互斥；页面保留布局类 |
| `PageHeading` | `title`、必要的 `meta`、`actions`、heading ref；默认不生成副标题 |
| `StatusPill` / `InlineNotice` | 状态与阻塞反馈；错误在当前任务附近呈现，不用装饰色代替临床判断 |
| `Dialog` | trigger、title、children；焦点限制、Escape、焦点返回；允许点击外部关闭需显式 `isDismissable` |

复杂字段的业务校验、来源、人工确认、保存互斥、失败重试仍在应用业务层中。组件不能调用 OCR、模型、云服务，也不能导入病例仓库。品牌在应用层 `ProductBrand.tsx` / `BrandMark.tsx`，不进入 Pearl 核心。

当前品牌为 `unicorn-sign`。`ProductBrand` 桌面使用32px轮廓与名称，`compact` 使用24px轮廓和44px操作区域；导航事件由宿主管理，避免整页重载丢失草稿。16px和favicon使用同一单色矢量；界面图标跟随主题文字色，favicon跟随浏览器系统主题。光效仅用于可切换的品牌预览，不给小图标增加Canvas或WebGL。

```tsx
import { Button, Field, Card, Dialog } from '@/design-system'

<Field label="检查结果" value={value} onChange={setValue}
  inputMode="decimal" error={error}>
  <span>×10⁹/L</span>
</Field>

<Button kind="primary" isPending={saving} onPress={save}>
  确认并保存
</Button>

<Card tone="sage">{content}</Card>

<Dialog title="报告原文" trigger={<Button>查看原文</Button>}>
  {source}
</Dialog>
```

这些是项目内源码组件，当前依赖 React Aria/Lucide，样式经 `styles.css` 静态装配，避免正式 CSP 下的内联样式表。新增工具按[依赖规则](DEPENDENCIES.md)评估。全宿主维持 React 18，Button/Field/TextareaField 使用 forwardRef。正式偏好由 ThemeScope 受控适配，Demo ThemeProvider 仅管理内存。原 Nova/Radix 消费者已完成替换并归档，Demo 模拟数据层不进入真实分支。

### 图标按钮

| 场景 | 组合方式 | 验收 |
| --- | --- | --- |
| 导航 | [Navigation](../../src/design-system/navigation.tsx) 接收 `icon`、`label`、`href` 和当前值。由宿主传患者相关路径 | 当前页用 `aria-current="page"` 表明，链接保留原生打开方式 |
| 收起侧栏、主题、添加报告 | 动作用 `Button`，实际跳转用链接。复用 [布局样式](../../src/design-system/layouts.css) 与图标按钮类，给按钮或链接提供可访问名称 | `.pearl-icon-button` 点击区为 44 × 44px。协作栏头部按钮桌面 36px，手机 44px。标题提示不取代名称 |
| 请求或保存 | [对话输入](../../src/design-system/assistant.tsx) 保留输入和状态，阻止重复发送。核对页用写明后果的文字按钮 | 忙碌时不丢草稿，完成图形与已确认的结果文字一致，异常可找到恢复入口 |

只共享控件和键盘行为。患者、版本、来源原文及授权由[产品适配](../../src/components/product/patient-assistant.tsx)与工作区负责。视觉规则见[功能图标与动效](../../DESIGN.md#功能图标与动效)。

## 底面与容器层级

| 用途 | 公共接口 | 浅色 / 深色 | 使用边界 |
| --- | --- | --- | --- |
| 页面画布 | `--bg` | `#F4F5F5` / `#17191C` | 承载布局，保持原色；标题、待办和问题清单可直接排布 |
| 普通内容 | `Card tone="plain"` / `--surface-content` | `#FAFBFA` / `#25282C` | 独立内容集合需要边界时使用，不为每个标题/段落套卡 |
| 病历阅读 | `Card tone="reading"` / `--surface-reading` | `#FAFBFA` / `#25282C` | 不透明、无模糊、无装饰渐变；正文保持 18px / 1.95 与原文字颜色 |
| 输入 | `Field`、`TextareaField` / `--surface-input` | `#FAFBFA` / `#2A2D31` | 一层柔白实底和细边，保留焦点、错误、禁用及 16px 输入字号 |
| 彩色摘要 | 原 `tone` / `tint` 接口 | 沿用现有色系 | 低饱和色与现有玻璃材质不变；不把颜色扩散到正文 |
| 浮动操作 | Button、Navigation、MobileDock、Dialog 的既有玻璃变量 | 沿用现有材质 | 不随内容底面改变高光、透色、模糊、阴影或减少透明度回退 |
| 原件 / 导出纸张 | 原文、PDF 画布、导出自身样式 | 保留原样 | 与界面阅读区区分；不把柔白滤镜盖到真实原件或打印内容上 |

- `--surface`、`--surface-soft` 暂保留控件兼容、原文预览及旧状态的含义；新内容与输入选用上述角色，不全局替换兼容变量。内容与阅读当前同色，仍分别命名以明确不透明阅读的使用边界。
- 标题、操作、清单和输入框用顺序、间距与对齐组织。已有输入框边界时，外层只为分组而存在的大白卡应移除；随访“问医生”使用带标题的原生 `section`，保留整理、采用/撤销与补充问题。
- 不把所有容器都改成透明：病历正文、核对字段保持稳定实底；卡片内嵌输入框确有任务分组时可以保留。正文不因淡化背景降低文字对比度。
- 公共实现同时用于 5188 和 5190；页面 CSS 只选择角色和排布，不硬编码另一组柔白。组件页 `#surfaces` 展示内容、输入、阅读及现有彩色样例，`#navigation` 展示既有玻璃。

```tsx
<section aria-labelledby="questions-heading">
  <h2 id="questions-heading">问医生</h2>
  {questions}
  <TextareaField label="补充问题" value={note} onChange={setNote} />
</section>
<Card as="article" tone="reading">{record}</Card>
```

## 变量使用

- 底面与文字：`--bg`、`--surface-content`、`--surface-reading`、`--surface-input`、`--text`、`--muted`、`--border`；兼容变量见上表说明。
- 卡片：`--card-sage` / `--card-sage-subtle`、`--card-blue`、`--card-peach` / `--card-peach-subtle`、`--card-lavender`。原样例渐变保留，只作参照，不限制其他色系。
- 玻璃：`--glass`、`--glass-face`、`--glass-edge`、`--glass-shadow`、`--glass-selection`；选中层高光继续消费 `--light-x`。包含局部坐标的渐变变量在光泽元素上解析，不能放在根级提前固定；标准 `backdrop-filter` 与 WebKit 前缀同时保留。
- 尺寸：`--space-*`、`--control-height`、`--action-height`、`--radius-*`；表单 16px、病历 18px / 1.95。
- 动态：`--duration-press`、`--duration-surface`、`--duration-select`。缩小动态和提高对比度的回退继续保留。

### 强调色预览

默认不覆盖强调色，保持 v0.6 深浅主题的原有值。红、橙、黄、绿、青、蓝、靛、紫八种预设来自[强调色实现](../../src/design-system/accent.ts)。[产品偏好](../../src/lib/accent.ts)与独立预览分别管理选择，共用颜色派生函数。自定义支持浏览器原生取色和 `#RRGGBB` 输入。非法输入保留最后有效颜色，失焦显示错误，修正即恢复。

覆盖限定在预览 `main.accent-scope`：按钮、勾选、开关、导航选中图标、分段选中项和焦点使用强调色。按钮填充与文字颜色分别派生，深浅主题分别调整可读性，并为既有按钮高光留余量。不会改页面背景、卡片渐变、阅读正文、Dock 的背景/模糊/阴影/折射高光。确认状态使用独立 `--status-confirmed` / `--status-confirmed-soft`，警告与错误继续使用既有语义色。

强调色在预览内存中保存，切换主题和编辑示例不重置；离开/重新进入或刷新恢复默认。它不写 URL、localStorage、病例和根级主题。弹窗的阅读面维持基线。色值展示读取实际预览作用域，而非只读取根节点。

```tsx
import { deriveAccentStyle } from '@/design-system'

// selectedHex 为已校验的六位 HEX；null 表示默认。
<main className="accent-scope" data-accent-active={selectedHex ? '' : undefined}
  style={deriveAccentStyle(selectedHex, dark)}>
  {children}
</main>
```

选择器使用已安装的 [React Aria RadioGroup](https://react-aria.adobe.com/RadioGroup)，保留单选语义与方向键导航；无需新增依赖。手机色点点击区至少 44px，名称通过无障碍标签提供。浅色/深色使用现有分段组件。正式设置已接入八色及自定义强调色，调用原有偏好适配器；Demo 只使用会话内偏好，不读写真实用户设置。

公共工作台在 ≤1180px 将 AI 区改为弹层，≤900px 收窄侧栏，≤700px 使用 Dock，≤370px 进一步缩小边距；四页内容自己的重排由 workflow.css 维护。不能把所有圆角或间距强制改成一个值；已有差异有布局用途时保留。

## 卡片色系与材质

`src/design-system/card-tint.ts` 生成卡片局部变量；`components.css` 统一材质，`color.ts` 供卡片/强调色共享六位 HEX 校验。`CardPlayground.tsx` 只编排真实 Card，不重画预览专用卡片。

```tsx
<Card tint="#BC7C95" material="glass">{content}</Card>
<Card tint="#BC7C95" material="solid">{content}</Card>
<Card tone="sage">{originalExample}</Card>
```

- 新接口 `tint` 必填、`material` 默认 `glass`；类型禁止同时给 `tone` 与 `tint/material`，避免优先级不清。`as` 和原生 section 属性保持。
- 九种便利预设与自定义任意六位 HEX；输入色相保留，HSL 饱和度最多 28%，灰色不强制着色，亮度由主题确定。
- 浅色渐变亮度 97→91%、玻璃 alpha .94→.88；深色亮度 22→16%、饱和度再乘 .55→.65、alpha .94→.91。实色同端点、alpha 1。材质使用 18px blur / 110% saturate、单层淡边与已有轻投影。
- `--card-tint-*-light/dark` 在组件内生成；`--card-background` 按主题/材质选择。正文继续 `--text`，卡片必要辅助文字用 `--card-caption`。不覆盖 `--accent`、临床状态和 Dock 光学变量。
- 不支持 blur 时默认实底；减少透明度/提高对比度回退实底，forced-colors 使用系统颜色。旧 `tone` 渐变不悄悄改用新算法。
- 非法外部 API 色值落回中性；预览输入保留最后有效颜色，失焦报错，修正即恢复。自定义取色与文本同步；色系、材质、透色参照仅存在预览内存，主题切换不丢选择。
- “显示透色参照”只在预览卡片后放置灰/白参照条，帮助看玻璃与实色的差异；不进入四页。

卡片按内容需要显式选择色系，原四张样例不是枚举上限。正式摘要已消费同一 Card；病历阅读、表单、临床状态与 Dock 的角色保持独立。

## 如何迭代

1. 从真实页面指出具体问题，在预览中展示相关状态。
2. 修改公共变量或组件，让四页同步使用；不在预览里另做更好看的复制品。
3. 验证浅深主题、320/390/430px、焦点与错误恢复；对照既有配色和 Dock。
4. 用户认可后记录采用范围；改变外观另记候选，工程整理不自动冒充新视觉版本。

独立 Demo 的「组件预览」从顶部进入，返回时保留页面与草稿。预览内的修改仅影响示例，刷新后恢复初始内容。正式产品的 `/demo` 按[项目设计总纲](../../DESIGN.md)进入。旧独立预览的记录名为 `myoncode-interactive-demo/VALIDATION.md`。本仓库以[接入记录](INTEGRATION.md)和[当前验收范围](../products/saas-acceptance.md)为准。

受控选择沿用 [React Aria ToggleButtonGroup](https://react-aria.adobe.com/ToggleButtonGroup) 的键盘交互。用方向键移动焦点，空格确认选择，检查焦点与选中项能否区分。


## 玻璃按钮的可选淡色

复用现有 `Button`，省略 `tint` 时维持原样；`primary` / `secondary` 可以显式传入六位 HEX。`ghost` 和 `danger` 不接受装饰色调，避免覆盖操作语义。取消之前的金属候选、`ButtonMaterial` 和单独材质样式文件。

```tsx
<Button kind="primary" isPending={saving} onPress={save}>确认并保存</Button>
<Button kind="primary" tint="#6C9A80" onPress={save}>确认并保存</Button>
<Button tint="#6D96B3" onPress={preview}>打开预览</Button>
```

按钮与卡片共用 `deriveCardTint`：饱和度上限 28%，深色进一步降低，灰色保持中性，非法色值回退中性。原有玻璃面叠在淡色底层上，文字继续使用可读的主题前景，不对文字和图标做滤镜。原来的局部高光、按压、尺寸、ref、React Aria 状态和 style/className 回调保留。

色调仅作用于显式按钮；可选强调色继续负责焦点与其他选择状态，不能覆盖该按钮的淡色。无模糊支持使用实底；减少透明度/提高对比度关闭透色，系统强制颜色使用 ButtonFace/ButtonText，减少动态沿用原回退。

组件预览默认原色，九个便利色点与卡片共享数据；这不是颜色上限，API 接受任意六位 HEX。预览选择仅在内存中，不联动卡片，不覆盖四页的固定主操作色或用户偏好。金属探索的历史验证保留在 VALIDATION.md，已不属于当前设计。

四页采用范围（2026-10-23）：`Review` 从现有 `cardTints` 取 `mint`，只在 v0.6 把 `actionTint` 传入保持挂载的 `App`，再传给阅读页；四个主操作共用 `Button tint`。其他按钮无需传色；历史版本在独立 iframe 中使用冻结源码。返回当前版保留当前草稿，历史版不读写当前草稿。手机阅读页主操作与其他三页统一为至少 48px。

## 内容视图

`ContentTabs` 用于完整病历/表格/治疗进程等同一任务的内容切换：传入 `label`、`value`、`items`、`onChange`、当前 `children`，`trailing` 可放当前任务动作。React Aria提供tab/tabpanel关联、方向键、Home/End和焦点；普通开关继续用SegmentedControl，不以Button强行覆写role来模拟页签。

### 原生表单接入

`NativeInput`、`NativeTextarea`、`NativeSelect` 保留原生属性、事件和ref；已有受控表单不为换外观重写保存逻辑。标签通过label关联，输入16px；`pearl-field-grid`、`pearl-field-wide`、`pearl-actions`负责排列，窄屏单列。组合Field继续由React Aria提供验证和可访问能力。

临床趋势图保留现有SVG、参考范围、读数表、定位与SVG下载；少量读数适应容器，长历史局部滚动。不是第二套控件主题，颜色/底面/操作均由Pearl提供。

原生字段直接用 NativeInput/NativeSelect；组合 Field 由 `.input-wrap` 提供单层边界，页面不再给其内部 input 叠加边框。窄屏指标选择器与桌面列表共享同一选择状态；显示设置用 Disclosure，表格行保留原生语义，日期/指标单元格中的按钮承接点击、键盘和图表定位焦点。短横屏侧栏的导航局部滚动，保持每项48px，不缩小触控区。

### 公开与账户流程

PublicLayout提供品牌/操作/页脚插槽，不读取业务会话；公开读取、认证恢复与隐私页均消费它。ModalDialog承接受控阅读弹层；账户页面用平铺分区和已有Pearl控件，不复制另一套按钮或表面。

## 受控确认与导出弹层

`ModalDialog` 接收 `isOpen/onOpenChange`、`title/closeLabel`、可选 `actions` 和 `isBusy`。忙态阻止 Escape、外部点击和关闭按钮，冻结内容由业务层持有；原件/阅读继续允许正常关闭。

`ConfirmationDialog` 接收 `isOpen/onCancel`、`title` 和 `isBusy`；使用 alertdialog，不点外部关闭。调用方提供取消/确认按钮、错误反馈和请求互斥，取消项优先自动焦点；不在公共组件里调用删除服务。

临床状态读取 `--danger`、`--clinical-low/success/warning`，与用户强调色独立。业务 CSS 直接使用 Pearl 角色变量，正式源码不再加载 `--ff-*` 桥接。
