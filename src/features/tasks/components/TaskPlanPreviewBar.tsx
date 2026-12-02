import { Button } from '../../../components/Button.tsx'
import { useI18n } from '../../../i18n/index.ts'
import type { TaskPlanPreview } from '../types/task.ts'

type TaskPlanPreviewBarProps = {
  preview: TaskPlanPreview
  isSaving: boolean
  onBack: () => void
}

export function TaskPlanPreviewBar({ preview, isSaving, onBack }: TaskPlanPreviewBarProps) {
  const { m, format } = useI18n()
  const text = m.tasks.plan
  const total = preview.blocks.reduce((sum, block) => sum + block.minutes, 0)
  return (
    <section className="planPreviewBar" aria-label={text.previewTitle(preview.task.title)}>
      <div className="planPreviewText">
        <strong>{text.previewTitle(preview.task.title)}</strong>
        <span>{text.previewSummary(preview.blocks.length, format.effort(total))}</span>
        <span className="planPreviewHint">
          {text.previewHint}
          {preview.replacedIds.length > 0 && ` ${text.previewReplaced}`}
        </span>
        {preview.missingMinutes > 0 && (
          <span className="planPreviewMissing">{text.missing(format.effort(preview.missingMinutes))}</span>
        )}
      </div>
      <Button variant="outline" disabled={isSaving} onClick={onBack}>
        {text.back}
      </Button>
    </section>
  )
}
