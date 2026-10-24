/**
 * [INPUT]: 无运行时外部依赖，只承载隐私文案、独立隐私页路由与本地确认 key。
 * [OUTPUT]: 对外提供隐私页 href、隐私门控存储 key、摘要文案与条目列表。
 * [POS]: lib 的隐私真相源，为首次门控与独立隐私页提供同一份文本基础。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
export const PRIVACY_PAGE_HREF = '/privacy'

export const PRIVACY_ACCEPTED_STORAGE_KEY = 'privacy_accepted'

export const PRIVACY_POLICY_SUMMARY =
  '正式账户的病历在确认保存后写入受访问控制的云端；访客体验不保存病历。'

export const PRIVACY_POLICY_ITEMS = [
  {
    body: '正式账户使用 AI/OCR 时，提交的资料会发送至服务端处理；病历和检查结果经人工核对、确认保存后写入当前账户的受限数据空间。',
    title: '数据用途',
  },
  {
    body: '正式账户与既有匿名账户使用独立 uid，数据库访问由 Supabase Auth 与 RLS 隔离控制，其他用户无法直接读取。',
    title: '访问边界',
  },
  {
    body: '访客体验复用完全虚构的演示资料，不创建云端账户、不上传或保存病历，也不调用真实 AI/OCR。修改仅保留在当前页面会话中，刷新或退出后恢复。',
    title: '访客体验',
  },
  {
    body: '旧匿名账户及其病历继续保留，不会因访客入口调整而删除。尚未绑定登录方式的旧匿名账户，在浏览器清除会话后仍可能无法恢复访问。',
    title: '历史匿名账户',
  },
] as const
