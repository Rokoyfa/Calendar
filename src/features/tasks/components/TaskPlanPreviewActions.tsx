import { Button } from '../../../components/Button.tsx'
import { useI18n } from '../../../i18n/index.ts'

type TaskPlanPreviewActionsProps = {
  isSaving: boolean
  onSave: () => void
  onCancel: () => void
}

export function TaskPlanPreviewActions({ isSaving, onSave, onCancel }: TaskPlanPreviewActionsProps) {
  const { m } = useI18n()
  return (
    <span className="planPreviewActions">
      <Button variant="secondary" disabled={isSaving} onClick={onCancel}>
        {m.common.cancel}
      </Button>
      <Button isPending={isSaving} pendingLabel={m.tasks.plan.saving} onClick={onSave}>
        {m.tasks.plan.save}
      </Button>
    </span>
  )
}
