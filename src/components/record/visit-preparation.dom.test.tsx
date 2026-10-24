// @vitest-environment happy-dom
/**
 * [INPUT]: VisitPreparation with synthetic records and mocked read/clipboard boundaries.
 * [OUTPUT]: Date-range selection, incomplete-date transparency and failure/retry coverage.
 * [POS]: Clinical summary assembly regression; no model or real patient services.
 * [PROTOCOL]: Update the record component map when responsibilities change.
 */
import '@testing-library/jest-dom/vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import { LocaleProvider } from '@/lib/locale'
import { ThemeProvider } from '@/lib/theme'
import { VisitPreparation } from './visit-preparation'
import type { PatientRecord } from '@/types/patient'

const mocks = vi.hoisted(() => ({ symptoms: vi.fn(), copy: vi.fn() }))
vi.mock('@/lib/side-effect-storage', () => ({ loadSideEffects: mocks.symptoms }))
vi.mock('@/lib/clipboard', () => ({ writeClipboardText: mocks.copy }))
const record: PatientRecord = {
  id: 'synthetic', basicInfo: { name: '虚构病例' },
  initialOnset: { triggerDate: '2025-01-01', treatment: '既往初发方案' },
  treatmentLines: [
    { lineNumber: 1, startDate: '2026-01-01', endDate: '2026-05-01', regimen: '已结束方案' },
    { lineNumber: 2, startDate: '2026-08-01', regimen: '本期方案' },
  ],
  labResults: [
    { category: 'blood-routine', itemCode: 'WBC', itemName: '白细胞', value: 3.8, unit: '×10⁹/L', referenceLow: 3.5, referenceHigh: 9.5, testDate: '2026-10-10' },
    { category: 'blood-routine', itemCode: 'WBC', itemName: '旧读数', value: 4.2, testDate: '2026-01-01' },
  ],
}
beforeEach(() => {
  vi.resetAllMocks()
  mocks.copy.mockResolvedValue(true)
  mocks.symptoms.mockResolvedValue([
    { id: 's1', symptom: '持续乏力', occurredOn: '2026-09-01', severity: 'mild' },
    { id: 's2', symptom: '已缓解症状', occurredOn: '2026-08-01', resolvedOn: '2026-09-01', severity: 'mild' },
  ])
})
function mount() {
  render(<MemoryRouter><LocaleProvider persist={false}><ThemeProvider persist={false}><VisitPreparation patientId="synthetic" record={record} visits={[]} /></ThemeProvider></LocaleProvider></MemoryRouter>)
  fireEvent.click(screen.getByText(/摘要范围 ·/, { selector: 'summary span' }))
  fireEvent.change(screen.getByLabelText('开始日期'), { target: { value: '2026-10-01' } })
  fireEvent.change(screen.getByLabelText('结束日期'), { target: { value: '2026-10-24' } })
}
it('copies relevant saved facts with dates and reference ranges, without inventing treatment end dates', async () => {
  mount()
  fireEvent.click(await screen.findByRole('button', { name: '复制复诊摘要' }))
  await waitFor(() => expect(mocks.copy).toHaveBeenCalledOnce())
  const summary = mocks.copy.mock.calls[0][0]
  expect(summary).toContain('本期方案')
  expect(summary).toContain('结束日期未填写')
  expect(summary).toContain('白细胞 3.8 ×10⁹/L (参考 3.5–9.5)')
  expect(summary).toContain('持续乏力')
  for (const omitted of ['已结束方案', '既往初发方案', '旧读数', '已缓解症状']) expect(summary).not.toContain(omitted)
})
it('withholds an incomplete summary after a source read fails and can recover', async () => {
  mocks.symptoms.mockRejectedValueOnce(new Error('offline'))
  mount()
  expect(await screen.findByRole('alert')).toHaveTextContent('症状未读取成功')
  expect(screen.queryByRole('button', { name: '复制复诊摘要' })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: '重新读取' }))
  expect(await screen.findByRole('button', { name: '复制复诊摘要' })).toBeVisible()
})
