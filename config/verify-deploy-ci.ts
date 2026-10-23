/**
 * [INPUT]: GitHub Actions read-only token、仓库和明确待部署 SHA；可注入 fetch 进行离线测试。
 * [OUTPUT]: verifyDeployCi，仅在同一 SHA 的最新可信 main CI 和 validate job 均成功时返回。
 * [POS]: CD 发布前门槛；不触发 workflow，不部署，不输出凭据。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import { pathToFileURL } from 'node:url'

type Run = { id: number; head_sha: string; head_branch: string; event: string; status: string; conclusion: string | null; run_number: number; run_attempt: number }
type Job = { name: string; conclusion: string | null; status: string }
export async function verifyDeployCi({ repository, sha, token, fetcher = fetch }: { repository: string; sha: string; token: string; fetcher?: typeof fetch }) {
  if (!/^[\w.-]+\/[\w.-]+$/.test(repository) || !/^[a-f0-9]{40}$/.test(sha) || !token) throw new Error('Missing or invalid deployment verification inputs.')
  async function read<T>(path: string): Promise<T> {
    const response = await fetcher(`https://api.github.com/repos/${repository}/${path}`, { headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}`, 'X-GitHub-Api-Version': '2022-11-28' }, signal: AbortSignal.timeout(20_000) })
    if (!response.ok) throw new Error(`CI verification request failed (${response.status}). Deployment remains blocked.`)
    return response.json() as Promise<T>
  }
  const { workflow_runs: runs } = await read<{ workflow_runs: Run[] }>(`actions/workflows/ci.yml/runs?head_sha=${sha}&branch=main&per_page=100`)
  const latest = runs.filter((run) => run.head_sha === sha && run.head_branch === 'main' && ['push', 'workflow_dispatch'].includes(run.event)).sort((a, b) => b.run_number - a.run_number || b.run_attempt - a.run_attempt)[0]
  if (!latest || latest.status !== 'completed' || latest.conclusion !== 'success') throw new Error('The latest main CI for this exact SHA has not passed. Complete CI and retry the deployment.')
  const { jobs } = await read<{ jobs: Job[] }>(`actions/runs/${latest.id}/attempts/${latest.run_attempt}/jobs?per_page=100`)
  if (!jobs.some((job) => job.name === 'validate' && job.status === 'completed' && job.conclusion === 'success')) throw new Error('The full validate job did not succeed for this CI attempt.')
  return latest.id
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const runId = await verifyDeployCi({ repository: process.env.GITHUB_REPOSITORY ?? '', sha: process.env.DEPLOY_SHA ?? '', token: process.env.GH_TOKEN ?? '' })
  console.log(`Verified CI run ${runId} for the deployment commit.`)
}
