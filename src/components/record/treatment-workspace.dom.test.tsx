// @vitest-environment happy-dom
/** [INPUT]: 真实治疗工作区与合成阶段。[OUTPUT]: 深链接、证据归属、可编辑字段与页签关系回归。[POS]: 治疗任务验收。 */
import '@testing-library/jest-dom/vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import { TreatmentWorkspace } from './treatment-workspace'
import type { PatientRecord } from '@/types/patient'

const record: PatientRecord = { id: 'fictional', initialOnset: { treatment: '初始方案', geneticTest: '初始基因', triggerDate: '2025-01-01' }, treatmentLines: [
  { lineNumber: 1, startDate: '2025-03-01', regimen: '一线方案', geneticTest: '一线基因' },
  { lineNumber: 2, startDate: '2026-03-01', regimen: '二线方案', immunohistochemistry: '二线免疫组化' },
] }
it('opens the requested stage, keeps evidence attached, and targets edits to that stage', async () => {
  const commit = vi.fn()
  render(<MemoryRouter initialEntries={['/record/fictional/treatment#line-1']}><TreatmentWorkspace record={record} locale="zh" isEditable onCommitField={commit} onCommitRange={() => {}}/></MemoryRouter>)
  expect(screen.getByRole('tab', { name: '一线治疗' })).toHaveAttribute('aria-selected', 'true')
  expect(screen.getByText('一线基因')).toBeVisible()
  expect(screen.queryByText('二线免疫组化')).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('tab', { name: '二线治疗' }))
  expect(screen.getByText('二线免疫组化')).toBeVisible()
  expect(screen.queryByText('一线基因')).not.toBeInTheDocument()
  const tab = screen.getByRole('tab', { name: '二线治疗' })
  const panel = screen.getByRole('tabpanel', { name: '二线治疗' })
  expect(tab.getAttribute('aria-controls')).toBe(panel.id)
  const field = within(panel).getByRole('textbox', { name: '编辑免疫组化' })
  field.textContent = '人工核对后的检测'
  fireEvent.blur(field)
  expect(commit).toHaveBeenCalledWith({ section: 'treatmentLine', lineNumber: 2, field: 'immunohistochemistry' }, '人工核对后的检测')
})
