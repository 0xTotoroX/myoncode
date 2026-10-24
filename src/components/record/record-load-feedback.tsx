/**
 * [INPUT]: 共享 UI 控件；加载/失败状态、重试动作与当前 locale。
 * [OUTPUT]: 病历辅助页面共用的加载和失败恢复提示。
 * [POS]: 区分读取失败与无记录，避免页面在未知病历上继续写入。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
import { Button } from '@/design-system'
import { copy, getCopy } from '@/lib/copy'
import { useLocale } from '@/lib/locale'

export function RecordLoadFeedback({ isLoading, message, onRetry }: { isLoading: boolean; message: string; onRetry: () => void }) {
  const { locale } = useLocale()
  return (
    <div className="my-6" role={isLoading ? 'status' : 'alert'}>
      <p className="text-sm leading-6 text-[var(--ff-text-secondary)]">{isLoading ? getCopy(copy.clinicalWorkflow.loading, locale) : message}</p>
      {!isLoading ? (
        <Button className="mt-3" onPress={onRetry} type="button">
          {getCopy(copy.clinicalWorkflow.retry, locale)}
        </Button>
      ) : null}
    </div>
  )
}
