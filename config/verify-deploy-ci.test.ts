/**
 * [INPUT]: 合成 workflow/jobs 响应及离线 fetch。
 * [OUTPUT]: 精确 SHA、可信分支/事件、最新运行、实际 validate 和网络失败拒绝部署的回归。
 * [POS]: CD 门槛测试；不读取账号或连接 GitHub。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import { describe, expect, it, vi } from 'vitest'
import { verifyDeployCi } from './verify-deploy-ci'
const sha = 'a'.repeat(40)
const run = { id: 101, head_sha: sha, head_branch: 'main', event: 'push', status: 'completed', conclusion: 'success', run_number: 3, run_attempt: 1 }
function fixture(runs: object[], jobs = [{ name: 'validate', status: 'completed', conclusion: 'success' }]) {
  const fetcher = vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({ workflow_runs: runs })).mockResolvedValueOnce(Response.json({ jobs }))
  return { fetcher, options: { repository: 'fixture/project', sha, token: 'synthetic-token', fetcher } }
}
describe('deployment CI gate', () => {
  it('accepts the exact commit only after a full successful validation', async () => {
    const { options, fetcher } = fixture([run])
    await expect(verifyDeployCi(options)).resolves.toBe(101)
    expect(fetcher.mock.calls[1][0]).toContain('/attempts/1/jobs')
  })
  it.each([{ head_sha: 'b'.repeat(40) }, { head_branch: 'codex/example' }, { event: 'pull_request' }, { status: 'in_progress' }, { conclusion: 'failure' }])('rejects mismatched or unsuccessful CI: %j', async (patch) => {
    await expect(verifyDeployCi(fixture([{ ...run, ...patch }]).options)).rejects.toThrow('has not passed')
  })
  it('does not fall back to an older green run after a newer failure', async () => {
    await expect(verifyDeployCi(fixture([run, { ...run, id: 102, run_number: 4, conclusion: 'failure' }]).options)).rejects.toThrow('has not passed')
  })
  it('rejects a skipped validation job even if the workflow says success', async () => {
    await expect(verifyDeployCi(fixture([run], [{ name: 'validate', status: 'completed', conclusion: 'skipped' }]).options)).rejects.toThrow('validate job')
  })
  it('fails closed on an unavailable API', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response('', { status: 503 }))
    await expect(verifyDeployCi({ repository: 'fixture/project', sha, token: 'synthetic-token', fetcher })).rejects.toThrow('503')
  })
})
