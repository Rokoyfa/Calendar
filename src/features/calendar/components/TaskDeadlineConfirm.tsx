import { ConfirmModal } from '../../../components/ConfirmModal.tsx'
import { useI18n } from '../../../i18n/index.ts'
import { timeToMinutes } from '../../../utils/date.ts'
import type { TaskPlacement } from '../hooks/useTaskPlacement.tsx'

type TaskDeadlineConfirmProps = {
  placement: TaskPlacement
  onConfirm: (placement: TaskPlacement) => Promise<unknown>
  onClose: () => void
}

export function TaskDeadlineConfirm({ placement, onConfirm, onClose }: TaskDeadlineConfirmProps) {
  const { m, format } = useI18n()
  const { task, period } = placement
  const wallTime = (date: string, time: string | null) =>
    time === null ? format.fullDay(date) : `${format.fullDay(date)}, ${format.time(timeToMinutes(time))}`

  return (
    <ConfirmModal
      title={m.tasks.tray.deadline.title}
      confirmLabel={m.tasks.tray.deadline.confirm}
      pendingLabel={m.tasks.tray.deadline.pending}
      tone="neutral"
      onConfirm={async () => {
        await onConfirm(placement)
      }}
      onClose={onClose}
    >
      {m.tasks.tray.deadline.message(
        task.title,
        wallTime(task.dueDate ?? '', task.dueTime),
        wallTime(period.endDate, period.end),
      )}
    </ConfirmModal>
  )
}
