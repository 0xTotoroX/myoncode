/** 按职责解析依赖；这里不内置任何第三方库名。 */
export function packageName(id) {
  const path = id.split(/[?#]/, 1)[0]
  return path.split('/').slice(0, path.startsWith('@') ? 2 : 1).join('/')
}

export function compilePolicy(policy, host) {
  if (host && !policy.hosts?.includes(host)) throw new Error(`未登记宿主: ${host}`)
  const entries = new Map()
  if (policy.version !== 2 || !policy.roles || !Object.keys(policy.roles).length) throw new Error('依赖规则缺少 version 2 / roles')
  for (const [role, rule] of Object.entries(policy.roles)) {
    if (!['active', 'on-demand', 'deferred'].includes(rule.status) || !['runtime', 'tooling'].includes(rule.kind)
      || !Array.isArray(rule.provider) || !rule.provider.length || !rule.reason?.trim()
      || !Array.isArray(rule.scopes) || !rule.scopes.length
      || rule.scopes.some(scope => !['design-system', 'application', 'tooling'].includes(scope))
      || (rule.status === 'on-demand' && !rule.trigger?.trim())) throw new Error(`职责登记不完整: ${role}`)
    if (rule.hosts && (!rule.hosts.length || rule.hosts.some(value => !policy.hosts?.includes(value)))) throw new Error(`宿主登记不完整: ${role}`)
    for (const name of rule.provider) {
      if (typeof name !== 'string' || !name || packageName(name) !== name) throw new Error(`请登记包名而非子路径: ${role}`)
      if (entries.has(name)) throw new Error(`重复职责登记: ${name}`)
      entries.set(name, { ...rule, role })
    }
  }
  return host ? new Map([...entries].filter(([, rule]) => !rule.hosts || rule.hosts.includes(host))) : entries
}

export function checkManifest(pkg, entries) {
  const errors = []
  for (const [key, kind] of [['dependencies', 'runtime'], ['devDependencies', 'tooling']]) {
    for (const name of Object.keys(pkg[key] ?? {})) {
      const rule = entries.get(name)
      if (!rule) errors.push(`未登记的 ${key}: ${name}`)
      else if (rule.status !== 'active') errors.push(`尚未启用的依赖: ${name} (${rule.status})`)
      else if (rule.kind !== kind) errors.push(`依赖层级不符: ${name} 应为 ${rule.kind}`)
    }
  }
  for (const [name, rule] of entries) {
    const key = rule.kind === 'runtime' ? 'dependencies' : 'devDependencies'
    if (rule.status === 'active' && !pkg[key]?.[name]) errors.push(`已采用但未声明: ${name}`)
  }
  return errors
}

export function checkImport(id, scope, entries, pkg) {
  const name = packageName(id), rule = entries.get(name)
  if (!rule) return `未登记依赖: ${id}`
  if (rule.status !== 'active') return `尚未启用的依赖: ${id} (${rule.status})`
  if (!rule.scopes.includes(scope)) return `${rule.role} 不属于 ${scope}: ${id}`
  const key = rule.kind === 'runtime' ? 'dependencies' : 'devDependencies'
  if (!pkg[key]?.[name]) return `未声明直接依赖: ${id}`
}
