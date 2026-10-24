import test from 'node:test'
import assert from 'node:assert/strict'
import { compilePolicy, checkManifest, checkImport } from './dependency-policy.mjs'

const rule = (provider, status = 'active', scopes = ['application']) => ({ provider, status, kind: 'runtime', scopes, reason: '测试职责', trigger: '出现需求时启用' })
const registry = roles => compilePolicy({ version: 2, roles })

test('更换职责 provider 即可采用新库，旧库不再混用；支持 scoped 子路径', () => {
  const entries = registry({ interaction: rule(['@example/new-ui'], 'active', ['design-system', 'application']) })
  const pkg = { dependencies: { '@example/new-ui': '1.0.0' } }
  assert.deepEqual(checkManifest(pkg, entries), [])
  assert.equal(checkImport('@example/new-ui/field', 'design-system', entries, pkg), undefined)
  assert.match(checkImport('old-ui', 'design-system', entries, pkg), /未登记/)
})

test('阻止业务库反向进入核心、未登记包和未声明的传递依赖', () => {
  const entries = registry({ query: rule(['query-lib']) })
  assert.match(checkImport('query-lib', 'design-system', entries, { dependencies: { 'query-lib': '1' } }), /不属于/)
  assert.match(checkImport('query-lib', 'application', entries, {}), /未声明/)
  assert.match(checkManifest({ dependencies: { extra: '1' } }, entries).join('\n'), /未登记/)
})

test('按需候选无需安装，安装或导入前必须启用', () => {
  const entries = registry({ motion: rule(['motion-candidate'], 'on-demand'), state: rule(['store-candidate'], 'deferred') })
  assert.deepEqual(checkManifest({}, entries), [])
  assert.match(checkManifest({ dependencies: { 'motion-candidate': '1' } }, entries).join('\n'), /尚未启用/)
  assert.match(checkImport('store-candidate', 'application', entries, {}), /尚未启用/)
})

test('阻止重复登记和运行时/工具依赖错层', () => {
  assert.throws(() => registry({ a: rule(['same']), b: rule(['same']) }), /重复/)
  assert.match(checkManifest({ devDependencies: { ui: '1' } }, registry({ ui: rule(['ui']) })).join('\n'), /层级不符/)
})

test('宿主按职责筛选，Demo工具不会成为正式依赖；未知宿主拒绝', () => {
  const policy = { version: 2, hosts: ['product', 'demo'], roles: {
    shared: rule(['ui']), demo: { ...rule(['local-export']), hosts: ['demo'] },
  } }
  const product = compilePolicy(policy, 'product')
  assert.deepEqual(checkManifest({ dependencies: { ui: '1' } }, product), [])
  assert.match(checkImport('local-export', 'application', product, {}), /未登记/)
  assert.equal(compilePolicy(policy, 'demo').has('local-export'), true)
  assert.throws(() => compilePolicy(policy, 'unknown'), /未登记宿主/)
})
