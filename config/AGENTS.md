# config/
> L2 | 父级: [AGENTS.md](../AGENTS.md)

开发与构建配置集中在这里；日常命令仍在项目根通过 npm scripts 执行。

成员清单
dependency-policy.json: 统一依赖职责、宿主与当前/按需状态；正式和两个 Demo 共用，不在检查器硬编码库名。
vite.config.ts: Web 开发、生产构建、Vitest 与 PWA 清单；测试将固定版本的 Edge npm: 导入解析到本机 npm 锁定依赖；root、别名、环境文件和输出均以项目根定位，保留 SHA-256 缓存版本和 archive/work/output 测试排除；React/RAC去重，Query/RHF、PDF.js/AnyDoc等共享运行依赖显式预打包，避免懒路由或首次文档导入重建依赖图。
pdfjs-assets.ts: 开发和构建提供 PDF.js 同源 CMap、标准字体和图像解码资源。
edgeone-middleware.ts: 根据公开构建资产生成腾讯云中间件，保留缺失资源/API 的 404/no-store，通过同步 next 控制响应仅为真实 assets/icons 的 GET/HEAD 设置长期缓存，其余公开请求再验证。
edgeone-middleware.test.ts: 同步控制 Response 验证 404/no-store、真实静态读取长期缓存、公开文件/登录透传、产品深链接直达及部署头的缓存归属。
frontend.json: 已审核的公开 VITE_ 构建值；不保存服务端密钥，供腾讯云构建与 CI/CD 共用。
build-frontend.ts: 读取 frontend.json 公开 VITE_ 变量构建腾讯云前端产物，复制 EdgeOne 配置，不复制私有配置或 Cloudflare 微信运行适配。
source-distribution.ts: 构建对应源码归档（含确认/恢复邮件模板）、版本/内容摘要、运行依赖与许可，大包按20 MiB分卷并提供整体/分卷校验及公开/source/入口；白名单排除凭据、运行数据和历史私密资料，不执行发布。
source-distribution.test.ts: 合成Git/依赖的真实归档及邮件模板字节、隐私排除、工作区/构建中删除、源版本漂移、元信息冲突及无Git源码再构建回归。
eslint.js: ESLint规则与忽略范围；根入口转出，保留编辑器和CLI自动发现。与Vitest共同排除archive/work/output，临时验收副本不作活动源码。
capacitor.config.ts: 应用标识、显示名、mobile/ 平台路径和 dist 来源；根 capacitor.config.ts 转出供 CLI 发现。
tsconfig.app.json: 浏览器应用和同目录测试的类型边界，覆盖 ../src。
tsconfig.tooling.json: Vite/Capacitor 等 Node 构建工具配置的类型边界。
tsconfig.cloudflare-functions.json: Cloudflare Pages Functions 的类型边界，覆盖 ../functions。
tsconfig.supabase-functions.json: Supabase Edge Functions 的本地类型检查，覆盖 ../supabase/functions，并将 Edge npm: 导入映射为 npm 安装的类型。

根入口
- tsconfig.json 保留项目引用和 @/ 别名，供编辑器与 TypeScript/Vite 定位。
- npm scripts 显式选择本目录的 Vite/Vitest 配置；不要用没有 --config 的独立 vite/vitest 命令绕过它。
- wrangler.jsonc 保留工具默认发现位置；旧 shadcn 的 components.json 已归档；服务端密钥、本机 .env.local/.dev.vars 不迁移到这里；公开构建值以 frontend.json 为准。
- 相对 include/baseUrl/缓存路径以各配置文件所在目录解释；迁移时核对有效源码范围，避免空检查假通过。

verify-deploy-ci.ts: 发布前只读查询精确 SHA 的可信 main CI 最新尝试及 validate job；失败、缺失、跳过或进行中均不允许部署，不输出 token。
verify-deploy-ci.test.ts: 精确 SHA、分支、事件、最新尝试、job 结论和网络/API 失败的离线回归。

[PROTOCOL]: 配置职责或入口变化时更新本文；仅在父级描述受影响时检查父级 AGENTS.md。
