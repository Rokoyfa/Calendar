import { Button } from '../../../components/Button.tsx'
import { ActionFeedback } from '../../../components/StatusMessage.tsx'
import { useAsyncAction } from '../../../hooks/useAsyncAction.ts'
import { useI18n } from '../../../i18n/index.ts'
import { useAbsence } from '../context/AbsenceContext.ts'
import { useAbsenceLabel } from '../hooks/useAbsenceLabel.ts'

export function AbsenceBanner() {
  const { m } = useI18n()
  const { absence, end } = useAbsence()
  const label = useAbsenceLabel()
  const { run, isPending, error } = useAsyncAction(end)
  if (!absence) return null

  return (
    <div className="banner" role="region" aria-label={m.absence.title}>
      <p>{m.absence.banner(label(absence, true))}</p>
      <Button
        variant="outline"
        className="bannerAction"
        isPending={isPending}
        pendingLabel={m.absence.ending}
        onClick={() => void run()}
      >
        {m.absence.end}
      </Button>
      <ActionFeedback error={error} />
    </div>
  )
}
