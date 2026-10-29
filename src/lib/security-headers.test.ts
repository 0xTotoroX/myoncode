/**
 * [INPUT]: 依赖 node:fs、public/_headers 与 edgeone.json 的两平台部署头。
 * [OUTPUT]: 对外提供腾讯云与 Cloudflare 安全响应头的回归测试。
 * [POS]: lib 的安全头合同测试，约束同源脚本、主题 hash 与仅 WASM 编译许可，继续禁止 JS eval/任意内联脚本，保留既有网络域与基础安全头。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

function readHeadersSource(platform: string) {
  if (platform === 'Cloudflare') return readFileSync(new URL('../../public/_headers', import.meta.url), 'utf8')
  const config = JSON.parse(readFileSync(new URL('../../edgeone.json', import.meta.url), 'utf8')) as {
    headers: Array<{ source: string; headers: Array<{ key: string; value: string }> }>
  }
  return config.headers.find((group) => group.source === '/*')!.headers.map(({ key, value }) => `${key}: ${value}`).join('\n')
}

describe.each(['Cloudflare', 'Tencent'])('%s deployment security headers contract', (platform) => {
  it('keeps clickjacking, sniffing and referrer protections', () => {
    const source = readHeadersSource(platform)

    expect(source).toContain('X-Frame-Options: DENY')
    expect(source).toContain('X-Content-Type-Options: nosniff')
    expect(source).toContain('Referrer-Policy: strict-origin-when-cross-origin')
  })

  it('declares HSTS and a CSP with frame-ancestors none', () => {
    const source = readHeadersSource(platform)

    expect(source).toContain('Strict-Transport-Security: max-age=')
    expect(source).toContain('Content-Security-Policy:')
    expect(source).toContain("frame-ancestors 'none'")
    expect(source).toContain("base-uri 'self'")
    expect(source).toContain("object-src 'none'")
  })

  it('allows only self, the theme hash and WASM compilation without enabling JS eval', () => {
    const source = readHeadersSource(platform)
    const csp = source.match(/Content-Security-Policy: (.*)/)?.[1] ?? ''

    const tokens = csp.match(/(?:^|;)\s*script-src ([^;]+)/)?.[1].split(/\s+/) ?? []
    expect(tokens).toHaveLength(3)
    expect(tokens).toEqual(expect.arrayContaining(["'self'", "'wasm-unsafe-eval'", expect.stringMatching(/^'sha256-[A-Za-z0-9+/]+=*'$/)]))
    expect(tokens).not.toContain("'unsafe-eval'")
    expect(tokens).not.toContain("'unsafe-inline'")
  })

  it('allows only supabase and google avatars as external origins', () => {
    const source = readHeadersSource(platform)
    const csp = source.match(/Content-Security-Policy: (.*)/)?.[1] ?? ''
    const allowedOrigins = new Set([
      'https://118.89.86.27',
      'https://api.myoncode.com',
      'https://supabase.ghibli1024.com',
      'https://*.supabase.co',
      'https://*.functions.supabase.co',
      'wss://*.supabase.co',
      'https://*.googleusercontent.com',
    ])
    const declaredOrigins = csp.split(/[\s;]+/).filter((token) => token.includes('://'))

    expect(declaredOrigins).toContain('https://*.supabase.co')
    expect(declaredOrigins).toContain('https://*.functions.supabase.co')
    expect(declaredOrigins).toContain('https://supabase.ghibli1024.com')
    expect(declaredOrigins).toContain('https://api.myoncode.com')
    expect(declaredOrigins).toContain('https://118.89.86.27')
    expect(csp).toContain('wss://*.supabase.co')
    expect(declaredOrigins.length).toBeGreaterThan(0)
    for (const origin of declaredOrigins) {
      expect(allowedOrigins.has(origin), `unexpected external origin: ${origin}`).toBe(true)
    }
  })
})
