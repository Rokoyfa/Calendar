import { PageSection } from '../../../components/PageSection.tsx'
import { ErrorMessage } from '../../../components/StatusMessage.tsx'
import { Switch } from '../../../components/Switch.tsx'
import { useAsyncAction } from '../../../hooks/useAsyncAction.ts'
import { useI18n } from '../../../i18n/index.ts'
import { usePreferences } from '../../preferences/index.ts'
import { useHostEvents } from '../context/HostEventsContext.ts'

export function HostEventsSettings() {
  const { m } = useI18n()
  const { isAvailable } = useHostEvents()
  const { preferences, updatePreferences } = usePreferences()
  const { run, error } = useAsyncAction(updatePreferences)

  if (!isAvailable) return null

  return (
    <PageSection title={m.hostEvents.title} description={m.hostEvents.description}>
      <Switch
        label={m.hostEvents.show}
        checked={preferences.showHostEvents}
        onChange={(showHostEvents) => void run({ showHostEvents })}
      />
      <ErrorMessage message={error} />
    </PageSection>
  )
}
