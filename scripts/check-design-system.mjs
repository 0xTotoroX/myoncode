/** Validate dependency roles and the single Pearl source without freezing visual details. */
import { readFile, readdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { resolve, dirname, relative, sep } from 'node:path'
import { compilePolicy, checkManifest, checkImport } from './dependency-policy.mjs'
import ts from 'typescript'

const root = fileURLToPath(new URL('..', import.meta.url))
const system = resolve(root, 'src/design-system')
const policy = JSON.parse(await readFile(resolve(root, 'config/dependency-policy.json'), 'utf8'))
const registry = compilePolicy(policy, 'product')
const pkg = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'))
const errors = checkManifest(pkg, registry)
async function files(dir) {
  return (await Promise.all((await readdir(dir, { withFileTypes: true })).map(e => e.isDirectory() ? files(resolve(dir, e.name)) : resolve(dir, e.name)))).flat()
}
function imports(path, source) {
  if (path.endsWith('.css')) return [...source.matchAll(/@import\s*(['"])([^'"\n]+)\1/g)].map(match => match[2])
  const ids = []
  const ast = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true)
  function visit(node) {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) ids.push(node.moduleSpecifier.text)
    if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword && node.arguments[0] && ts.isStringLiteral(node.arguments[0])) ids.push(node.arguments[0].text)
    if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument) && ts.isStringLiteral(node.argument.literal)) ids.push(node.argument.literal.text)
    ts.forEachChild(node, visit)
  }
  visit(ast)
  return ids
}
const sources = (await files(resolve(root, 'src'))).filter(p => /\.(tsx?|css)$/.test(p))
for (const path of sources) {
  const source = await readFile(path, 'utf8')
  const inSystem = path.startsWith(system + sep) && !/\.(test|spec)\.[^.]+$/.test(path)
  for (const id of imports(path, source)) {
    const label = relative(root, path)
    if (/(?:^|\/)archive\//.test(id)) errors.push(`${label}: 运行源码导入归档 ${id}`)
    if (inSystem && ((id.startsWith('.') && !resolve(dirname(path), id).startsWith(system + sep)) || id.startsWith('@/'))) errors.push(`${label}: Pearl 反向依赖业务 ${id}`)
    if (!inSystem && /^@\/design-system\//.test(id) && id !== '@/design-system/index') errors.push(`${label}: 请使用 Pearl 公共入口 ${id}`)
    if (!id.startsWith('.') && !id.startsWith('/') && !id.startsWith('@/') && !id.startsWith('node:')) {
      const error = checkImport(id, inSystem ? 'design-system' : 'application', registry, pkg)
      if (error) errors.push(`${label}: ${error}`)
    }
  }
}
if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1 }
else console.log(`Pearl 边界通过：${sources.length} 个源文件；依赖按职责和宿主登记，公共组件无业务反向依赖。`)
