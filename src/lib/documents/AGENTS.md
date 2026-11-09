# src/lib/documents/
> L2 | 父级: [AGENTS.md](../AGENTS.md)

病历与化验共用的文档摄入边界；文件只留当前会话，不保存原件或解析缓存。

成员清单
document-plan.ts: AnyDoc 内容探测和文档块适配；Markdown/TXT 本地解码，XLSX 保留多工作表，CSV/TSV 保留单元格；链接仅取可见标签，二进制改名不绕过验证，8 MiB 限制。
csv.ts: CSV/TSV 引号、分隔符、空单元格和换行读取；不执行公式，不访问链接。
formats.test.ts · fixtures/: 实际 WASM/XLSX、Markdown、CSV/TSV 和编码/改名失败测试；夹具全为合成资料。
document-plan.test.ts: 图片位置、失败完整性和临床表格符号回归。
parser.worker.ts: 加载同源 AnyDoc 0.2.4 WASM，隔离同步解析，返回计划或明确错误码。
parse-document.ts: 一次性 Worker 生命周期，30 秒超时、AbortSignal 和资源释放。
read-medical-document.ts: 发起账号绑定与最终核验；纯文字本地解析、含图 PDF 整份 OCR、Word 图片去重并按原引用补回；返回本次分段耗时。
read-medical-document.test.ts: 不必要 OCR 的跳过、同页图文 PDF 分流、图片失败阻断与跨账号拒绝。

边界：沿用 medical-document-ocr.ts 的服务端鉴权、配额与错误。Word 中每张不同图片各请求一次，失败不返回部分成功；不以解析库成功返回证明不存在图片。未知或外链图片不自动下载，改用 PDF 或原始图片。人工审核前不写病历；Demo 不调用此入口。

[PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
