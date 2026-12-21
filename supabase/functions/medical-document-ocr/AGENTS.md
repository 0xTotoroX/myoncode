# supabase/functions/medical-document-ocr/
> L2 | 父级: [AGENTS.md](../AGENTS.md)

成员清单
index.ts: Edge Function Deno 启动壳，读取运行时 env 并挂载统一 handler
handler.ts: 可测试核心，负责 JWT 校验、图片与 PDF 页面输入校验、以 AI SDK 直连 deepseek-flash 多图 OCR、关闭 thinking、消费一次额度并在 45 秒截止，拒绝截断结果
handler.test.ts: DeepSeek 图片/PDF 多页请求、单次额度、额度拒绝、错误映射、截断和取消回归测试

法则: OCR 只提取原始文本；结构化 PatientRecord 仍交给现有提取链路。

[PROTOCOL]: 结构或契约事实变化时更新本文；仅在父级描述受影响时检查父级 AGENTS.md，已加载且未变化的内容不重读。
