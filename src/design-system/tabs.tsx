/**
 * [INPUT]: React Aria Tabs、受控选项及内容插槽。
 * [OUTPUT]: ContentTabs；完整tab/tabpanel关系、键盘与焦点，由React Aria负责。
 * [POS]: Pearl内容视图切换，工具栏可注入当前任务动作，无业务状态。
 * [PROTOCOL]: 变更时更新此头部，然后检查AGENTS.md。
 */
import type { CSSProperties, ReactNode } from 'react'
import { Tabs, TabList, Tab, TabPanel } from 'react-aria-components'
export function ContentTabs({ label, value, items, onChange, trailing, children }: {
  label: string
  value: string
  items: readonly { id: string; label: ReactNode }[]
  onChange: (value: string) => void
  trailing?: ReactNode
  children: ReactNode
}) {
  const index = Math.max(0, items.findIndex(item => item.id === value))
  return <Tabs className="pearl-tabs" selectedKey={value} onSelectionChange={key => onChange(String(key))}>
    <div className="pearl-tabs-toolbar">
      <TabList className="segmented-control pearl-tab-list" aria-label={label}
        style={{ '--segment-index': index, '--segment-count': items.length } as CSSProperties}>
        {items.map(item => <Tab className="pearl-tab" key={item.id} id={item.id}>{item.label}</Tab>)}
      </TabList>
      {trailing}
    </div>
    <TabPanel className="pearl-tab-panel" key={value} id={value}>{children}</TabPanel>
  </Tabs>
}
