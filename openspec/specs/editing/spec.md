## Purpose

定义字段编辑、保存、关键缺失提示与状态稳定性，确保人工修订正确写回当前患者并保留完整的阶段信息；旧预览字段分组、精确行高和轨道样式不约束新设计。
## Requirements
### Requirement: 点击字段进入编辑模式
系统 SHALL 支持用户点击表格中任意字段单元格，将其切换为可编辑的 input 或 textarea 控件。

#### Scenario: 点击触发编辑
- **WHEN** 用户点击时间线表格中的任意字段单元格
- **THEN** 系统 SHALL 将该单元格替换为对应类型的 input 控件，并自动聚焦（focus）

### Requirement: blur 后保存编辑结果
系统 SHALL 在编辑控件失去焦点（blur）时，立即将修改值保存到 PatientRecord 状态中，无需用户点击「保存」按钮。

#### Scenario: blur 触发自动保存
- **WHEN** 用户完成编辑后点击其他区域导致 input 失焦
- **THEN** 系统 SHALL 将新值写入对应的 PatientRecord 字段，并将单元格切换回展示模式

#### Scenario: 编辑值为空字符串时的处理
- **WHEN** 用户清空字段内容后触发 blur
- **THEN** 系统 SHALL 将对应字段设为 undefined，而非保存空字符串

### Requirement: 空白字段高亮提示
系统 SHALL 对 PatientRecord 中临床重要字段（tumorType、stage、regimen）的空值单元格应用高亮样式，提示用户补充。

#### Scenario: 空白关键字段高亮
- **WHEN** 渲染时间线表格且 tumorType、stage 或 regimen 为 undefined
- **THEN** 对应单元格 SHALL 显示明显的视觉提示（如虚线边框或浅色背景），区别于已填写字段

#### Scenario: 非关键空白字段不高亮
- **WHEN** height、weight 等非核心字段为 undefined
- **THEN** 对应单元格 SHALL 以普通空白样式渲染，不应用高亮

### Requirement: 编辑不影响表格布局
系统 SHALL 确保编辑模式下 input 控件不导致表格行高或列宽发生明显跳变。

#### Scenario: 编辑时布局稳定
- **WHEN** 单元格切换为 input 控件
- **THEN** 页面 SHALL 保持编辑目标、焦点和保存状态可追踪；可为长内容展开空间，不锁定旧行列尺寸

### Requirement: 自然语言编辑复用字段编辑边界
系统 SHALL 允许自然语言修改指令复用现有 PatientFieldTarget 字段编辑边界，并与逐格编辑保持一致的保存语义。

#### Scenario: 自然语言修改进入同一字段边界
- **WHEN** 用户用自然语言修改已有 PatientRecord 字段
- **THEN** 系统 SHALL 将修改归一为 PatientFieldTarget 支持的字段目标
- **AND** 系统 SHALL 使用与逐格编辑相同的字段归一化和持久化逻辑保存修改

#### Scenario: 工作台预览字段可编辑边界
- **WHEN** 工作台预览渲染姓名、性别、年龄、身高、体重、肿瘤类型、分期、治疗方案、诊断日期、基因检测、免疫组化或临床备注
- **THEN** 对应字段 SHALL 通过 PatientFieldTarget 进入可编辑状态
- **AND** 工作台预览 SHALL 不渲染 BMI 编辑入口；BMI 由详情页根据身高体重自动计算展示
- **AND** 工作台预览 SHALL 不渲染独立“其他信息”格，其他信息 SHALL 收敛到临床备注

#### Scenario: 重新组织检测与病程内容
- **WHEN** 工作台呈现多次检测和治疗经过
- **THEN** 各次检测 SHALL 保留日期与所属阶段，不能用单一最新摘要覆盖历史结果
- **AND** 初发及治疗线 SHALL 保持临床顺序，具体分组、位置和导航形态由新设计决定

#### Scenario: 自然语言清空字段
- **WHEN** 用户明确要求删除或清空某个支持的字段
- **THEN** 系统 SHALL 将对应字段设为 undefined，而非保存空字符串
