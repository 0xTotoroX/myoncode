// @vitest-environment happy-dom
/**
 * [INPUT]: 真实 React 指标面板、合成读数和用户交互。
 * [OUTPUT]: 验证监测回选、搜索、日期定位、范围切换及分类重置。
 * [POS]: components/analytics 的交互回归，确保职责拆分仍保留指标查看闭环。
 * [PROTOCOL]: 行为变化时同步本测试及模块地图。
 */
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { LabResult } from '@/types/patient'
import { LabAnalyticsDashboard } from './lab-analytics-dashboard'

const readings: LabResult[] = [
  ...['2024-12-01', '2025-01-01', '2025-02-01'].map((testDate, index): LabResult => ({
    category: 'blood-routine', itemCode: 'wbc', itemName: '白细胞', referenceLow: 3.5,
    referenceHigh: 9.5, testDate, unit: '10^9/L', value: 3.4 - index * 0.3,
  })),
  ...[20, 25, 32].map((value, index): LabResult => ({
    category: 'tumor-marker', itemCode: 'ca15_3', itemName: 'CA15-3', referenceLow: 0,
    referenceHigh: 25, testDate: `2025-0${index + 1}-01`, unit: 'U/mL', value,
  })),
]

function renderAnalytics(labResults = readings) {
  return render(<MemoryRouter><LabAnalyticsDashboard labResults={labResults} theme="light" /></MemoryRouter>)
}

beforeEach(() => {
  // Run focus callbacks; only scroll geometry is delegated to browser verification.
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => { callback(0); return 1 })
  HTMLElement.prototype.scrollIntoView = vi.fn()
  HTMLElement.prototype.scrollTo = vi.fn()
})
afterEach(() => { vi.restoreAllMocks() })

describe('analytics navigation', () => {
  it('keeps equal item codes in different report categories on separate charts', () => {
    renderAnalytics([
      { category: 'blood-routine', itemCode: 'local', itemName: '项目甲', testDate: '2026-01-01', value: 1 },
      { category: 'blood-biochemistry', itemCode: 'local', itemName: '项目乙', testDate: '2026-02-02', value: 2 },
    ])
    const dates = () => within(screen.getByTestId('lab-chart-equivalent-table')).getAllByRole('button').map(button => button.textContent)
    expect(dates()).toEqual(['2026-01-01'])
    fireEvent.click(screen.getByRole('button', { name: '血生化' }))
    expect(dates()).toEqual(['2026-02-02'])
  })

  it('selects a rise alert and clears its highlight when changing category', async () => {
    const { container } = renderAnalytics()
    screen.getByRole('button', { name: '查看 肿瘤标志物 CA15-3 趋势图并标出连续上涨段' }).focus()
    await userEvent.keyboard('{Enter}')
    fireEvent.click(screen.getByText('显示与时间范围'))
    expect((screen.getByRole('switch', { name: '显示状态文字' }) as HTMLInputElement).checked).toBe(true)
    expect(screen.getByRole('heading', { name: 'CA15-3' })).toBeTruthy()
    expect(container.querySelectorAll('[data-rise-highlight-date]').length).toBe(3)
    expect(screen.getByRole('button', { name: '定位到 2025-03-01 的趋势点' }).getAttribute('aria-pressed')).toBe('true')

    fireEvent.click(screen.getByRole('button', { name: '血常规' }))
    expect(screen.getByRole('heading', { name: '白细胞' })).toBeTruthy()
    expect(container.querySelector('[data-rise-highlight]')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '肿瘤标志物' }))
    expect(container.querySelector('[data-rise-highlight]')).toBeNull()
    expect(screen.getByRole('button', { name: '定位到 2025-03-01 的趋势点' }).getAttribute('aria-pressed')).toBe('false')
  })

  it('keeps native table semantics and links keyboard selection and focus in both directions', async () => {
    const { container } = renderAnalytics()
    const table = screen.getByTestId('lab-chart-equivalent-table')
    expect(within(table).getAllByRole('row')).toHaveLength(4)
    expect(within(table).getAllByRole('cell')).toHaveLength(12)
    within(table).getByRole('button', { name: '定位到 2024-12-01 的趋势点' }).focus()
    await userEvent.keyboard(' ')
    expect(screen.getByLabelText('2024-12-01 当前定位点')).toBeTruthy()
    const secondPoint = container.querySelector('[data-chart-point-date="2025-01-01"]')!
    fireEvent.click(secondPoint)
    expect(within(table).getByRole('button', { name: '定位到 2025-01-01 的趋势点' }).getAttribute('aria-pressed')).toBe('true')
    expect(document.activeElement).toBe(within(table).getByRole('button', { name: '定位到 2025-01-01 的趋势点' }))
    const selectedPoint = screen.getByRole('button', { name: '定位到 2025-01-01 的表格日期，当前定位点' })
    selectedPoint.focus()
    await userEvent.keyboard('{Enter}')
    expect(document.activeElement).toBe(within(table).getByRole('button', { name: '定位到 2025-01-01 的趋势点' }))

    fireEvent.click(screen.getByText('显示与时间范围'))
    fireEvent.click(screen.getByRole('button', { name: '2025 年' }))
    expect(within(table).queryByText('2024-12-01')).toBeNull()
    expect(within(table).getAllByRole('button')).toHaveLength(2)
    fireEvent.click(screen.getByRole('button', { name: '全部' }))
    expect(within(table).getAllByRole('button')).toHaveLength(3)
  })

  it('keeps empty search recoverable and preserves the patient upload destination', () => {
    const { unmount } = renderAnalytics()
    fireEvent.click(screen.getByRole('button', { name: '搜索指标' }))
    const search = screen.getByRole('searchbox', { name: '搜索指标名称' })
    fireEvent.change(search, { target: { value: '不存在的指标' } })
    expect(screen.getByText('没有匹配的指标')).toBeTruthy()
    fireEvent.change(search, { target: { value: 'wbc' } })
    expect(screen.queryByText('没有匹配的指标')).toBeNull()
    expect(screen.getByRole('heading', { name: '白细胞' })).toBeTruthy()
    unmount()
    render(<MemoryRouter><LabAnalyticsDashboard labResults={[]} theme="light" uploadHref="/app?patientId=fictional" /></MemoryRouter>)
    expect(screen.getByRole('link', { name: '上传化验报告' }).getAttribute('href')).toBe('/app?patientId=fictional')
  })

  it('preserves the selected indicator and display settings across disclosure toggles', async () => {
    renderAnalytics()
    await userEvent.click(screen.getByRole('button', { name: '肿瘤标志物' }))
    await userEvent.selectOptions(screen.getByLabelText('当前指标'), 'ca15_3')
    await userEvent.click(screen.getByText('显示与时间范围'))
    await userEvent.selectOptions(screen.getByLabelText('选择趋势数据范围'), '2')
    await userEvent.click(screen.getByRole('radio', { name: '隐藏日期' }))
    await userEvent.click(screen.getByText('显示与时间范围'))
    expect(screen.getByRole('heading', { name: 'CA15-3' })).toBeTruthy()
    await userEvent.click(screen.getByText('显示与时间范围'))
    expect((screen.getByLabelText('选择趋势数据范围') as HTMLSelectElement).value).toBe('2')
    expect(screen.getByRole('radio', { name: '隐藏日期' }).getAttribute('aria-checked')).toBe('true')
  })

  it('does not select a point when a drag gesture finishes on it', () => {
    const { container } = renderAnalytics()
    const scroller = screen.getByTestId('lab-trend-chart-scroll')
    Object.assign(scroller, {
      hasPointerCapture: vi.fn().mockReturnValue(false),
      setPointerCapture: vi.fn(),
      releasePointerCapture: vi.fn(),
    })
    const firstPoint = container.querySelector('[data-chart-point-date="2024-12-01"]')!
    fireEvent.pointerDown(scroller, { pointerId: 1, clientX: 200 })
    fireEvent.pointerMove(scroller, { pointerId: 1, clientX: 250 })
    expect(scroller.className).toContain('cursor-grabbing')
    fireEvent.pointerUp(scroller, { pointerId: 1, clientX: 250 })
    fireEvent.click(firstPoint)
    expect(screen.getByLabelText('2025-02-01 当前定位点')).toBeTruthy()
    fireEvent.click(firstPoint)
    expect(screen.getByLabelText('2024-12-01 当前定位点')).toBeTruthy()
  })

  it('keeps the global status text setting available in an empty category', async () => {
    renderAnalytics()
    await userEvent.click(screen.getByText('显示与时间范围'))
    await userEvent.click(screen.getByRole('switch', { name: '显示状态文字' }))
    await userEvent.click(screen.getByRole('button', { name: '血生化' }))
    expect(screen.getByText('该分类暂无已保存读数')).toBeTruthy()
    await userEvent.click(screen.getByText('显示设置'))
    const toggle = screen.getByRole('switch', { name: '显示状态文字' }) as HTMLInputElement
    expect(toggle.checked).toBe(false)
    await userEvent.click(toggle)
    expect(toggle.checked).toBe(true)
    expect(screen.getByRole('button', { name: '查看 血常规 白细胞 趋势图' })).toBeTruthy()
  })

  it('disables export until enough dated readings exist to draw a chart', () => {
    renderAnalytics(readings.slice(0, 1))
    expect((screen.getByRole('button', { name: '导出图表' }) as HTMLButtonElement).disabled).toBe(true)
    expect(screen.getByText('需要更多读数才能形成趋势线')).toBeTruthy()
  })
})
