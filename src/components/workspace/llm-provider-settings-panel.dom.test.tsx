// @vitest-environment happy-dom
/** [INPUT]: Provider panel and synthetic settings/connection clients.
 * [OUTPUT]: Failed reads, retry, unsaved key recovery and quota/service distinction.
 * [POS]: No real credentials or requests. [PROTOCOL]: Update workspace/AGENTS.md. */
import '@testing-library/jest-dom/vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ChatError } from '@/lib/llm/types'
const api = vi.hoisted(() => ({ get:vi.fn(), save:vi.fn(), reset:vi.fn(), test:vi.fn() }))
vi.mock('@/lib/llm/provider-settings', () => ({ getLlmProviderSetting:api.get, saveLlmProviderSetting:api.save, resetLlmProviderSetting:api.reset, testLlmProviderConnection:api.test }))
vi.mock('@/lib/locale', () => ({ useLocale:() => ({ locale:'zh' }) }))
import { LlmProviderSettingsPanel } from './llm-provider-settings-panel'

beforeEach(() => { vi.clearAllMocks(); api.get.mockResolvedValue({ mode:'system', provider:'deepseek', keySet:false }) })
async function openPanel() {
  render(<LlmProviderSettingsPanel theme="dark"/>)
  await waitFor(() => expect(screen.queryByText('正在读取模型设置…')).toBeNull())
  await userEvent.click(screen.getByRole('button', { name:'展开模型设置' }))
}
describe('provider settings recovery', () => {
  it('shows a failed saved-settings read and allows a retry', async () => {
    api.get.mockRejectedValueOnce(new Error('unavailable'))
    await openPanel()
    expect(screen.getByRole('alert')).toHaveTextContent('读取模型设置失败')
    await userEvent.click(screen.getByRole('button', { name:'重试' }))
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull())
    expect(api.get).toHaveBeenCalledTimes(2)
  })
  it('keeps an entered key on failed save and clears it only after success', async () => {
    api.save.mockRejectedValueOnce(new Error('temporary')).mockResolvedValueOnce({ keySet:true })
    await openPanel()
    await userEvent.click(screen.getByRole('radio', { name:'API 自提供' }))
    const key = screen.getByLabelText('API Key')
    await userEvent.type(key,'synthetic-test-key')
    await userEvent.type(screen.getByLabelText('模型名'),'synthetic-model')
    await userEvent.click(screen.getByRole('button', { name:'保存模型设置' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('保存失败')
    expect(key).toHaveValue('synthetic-test-key')
    await userEvent.click(screen.getByRole('button', { name:'保存模型设置' }))
    await screen.findByText('模型设置已保存')
    expect(key).toHaveValue('')
  })
  it.each([[429,'请求频率或额度已达上限'],[503,'模型服务暂不可用']] as const)('distinguishes connection failure %s', async (status, message) => {
    api.test.mockRejectedValueOnce(new ChatError('LLMUpstreamError','synthetic error',status))
    await openPanel()
    await userEvent.click(screen.getByRole('button', { name:'测试 DeepSeek 服务' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(message)
  })
})
