## Purpose

定义正式病历档案页的 PDF/PNG 导出能力、文件命名、loading 状态与失败处理边界，入口由新信息架构决定，不固定在旧页面或视图中。
## Requirements
### Requirement: PDF 导出
系统 SHALL 支持在正式病历档案页将完整病历内容导出为 PDF 文件，使用 html2canvas 截图后经 jsPDF 生成，文件名包含当前日期。

#### Scenario: PDF 导出入口归属档案详情
- **WHEN** 用户访问真实 `/record/:id` 档案详情页
- **THEN** 页面 SHALL 提供导出预览，并在其中提供 PDF 动作
- **AND** 其他任务页面 MAY 提供同一患者的导出入口，保持对象和内容明确

#### Scenario: PDF 导出文件命名
- **WHEN** 用户在 `/record/:id` 触发 PDF 导出
- **THEN** 系统 SHALL 生成文件名格式为 `myoncode-{YYYY-MM-DD}.pdf` 的文件并触发浏览器下载

#### Scenario: PDF 导出内容完整性
- **WHEN** PDF 生成完成
- **THEN** 生成的 PDF SHALL 包含完整病历内容，不得截断任何行或列

### Requirement: PNG 图片导出
系统 SHALL 支持在正式病历档案页将完整病历内容导出为 PNG 图片，使用 html2canvas 截图，文件名包含当前日期。

#### Scenario: PNG 导出入口归属档案详情
- **WHEN** 用户访问真实 `/record/:id` 档案详情页
- **THEN** 页面 SHALL 提供导出预览，并在其中提供 PNG 动作
- **AND** 其他任务页面 MAY 提供同一患者的导出入口，保持对象和内容明确

#### Scenario: PNG 导出文件命名
- **WHEN** 用户在 `/record/:id` 触发 PNG 导出
- **THEN** 系统 SHALL 生成文件名格式为 `myoncode-{YYYY-MM-DD}.png` 的文件并触发浏览器下载

#### Scenario: PNG 导出分辨率
- **WHEN** PNG 生成完成
- **THEN** 图片 SHALL 以 2x 设备像素比（scale: 2）渲染，确保在高分屏上文字清晰

### Requirement: 导出中 loading 状态
系统 SHALL 在正式病历档案页的导出过程中向用户展示 loading 状态，禁止重复触发导出操作。

#### Scenario: 导出按钮 loading
- **WHEN** 用户在 `/record/:id` 点击导出按钮且导出尚未完成
- **THEN** 导出按钮 SHALL 显示 loading 指示器且变为不可点击状态

#### Scenario: 导出完成后恢复
- **WHEN** 导出操作成功或失败
- **THEN** 导出按钮 SHALL 恢复为可点击状态，loading 状态消失

### Requirement: 导出失败处理
系统 SHALL 在正式病历档案页导出失败时向用户展示错误提示，不得静默失败。

#### Scenario: 导出异常提示
- **WHEN** html2canvas 或 jsPDF 抛出异常
- **THEN** 系统 SHALL 向用户展示可读的错误信息；保留预览供重试，诊断不得泄露病历正文或凭据

### Requirement: Alternate record views preserve dossier export
The system SHALL keep formal PDF/PNG export behavior stable when `/record/:id` gains alternate views, including dossier, minimal TimelineTable, and Gantt views.

#### Scenario: Dossier export remains available
- **WHEN** a user opens a real `/record/:id` record
- **THEN** all record views SHALL provide access to the complete-record preview and its PDF/PNG actions
- **AND** those actions SHALL keep using the existing `myoncode-{YYYY-MM-DD}` file naming behavior

#### Scenario: Gantt view does not hijack export
- **WHEN** a user switches to the Gantt view
- **THEN** the page SHALL NOT silently redirect the existing PDF/PNG export actions to a different DOM target

#### Scenario: TimelineTable view does not hijack export
- **WHEN** a user switches to the minimal TimelineTable view
- **THEN** the page SHALL NOT silently redirect the existing PDF/PNG export actions to a different DOM target
- **AND** complete-record export SHALL remain available through the current design’s entry point


### Requirement: Confirmed snapshot and save barrier
The system SHALL export a captured copy of the saved complete record and the selected analysis result, with a preview before downloading.

#### Scenario: Edits are pending or failed
- **WHEN** field saves are pending, failed or the user is still editing
- **THEN** the system SHALL NOT open a new export preview from that uncertain state

#### Scenario: Record changes after preview opens
- **WHEN** the underlying record changes after the preview has captured its content
- **THEN** that preview and both download formats SHALL retain the captured record
- **AND** navigation, edit controls and download buttons SHALL be excluded from the exported document

#### Scenario: Download recovery
- **WHEN** rendering fails
- **THEN** the preview SHALL remain open with a recoverable error
- **AND** retry SHALL use the same snapshot
- **AND** switching patients or accounts SHALL invalidate callbacks from the old export scope
