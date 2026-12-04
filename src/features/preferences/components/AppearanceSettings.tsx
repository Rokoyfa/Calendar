import { PageSection } from '../../../components/PageSection.tsx'
import { SegmentedField } from '../../../components/SegmentedField.tsx'
import { ErrorMessage } from '../../../components/StatusMessage.tsx'
import { useAsyncAction } from '../../../hooks/useAsyncAction.ts'
import { useI18n } from '../../../i18n/index.ts'
import { useHost } from '../../../context/HostContext.ts'
import { nearestView } from '../../../domain/calendarView.ts'
import { THEMES } from '../../../domain/preferences.ts'
import { getViewOptions } from '../../calendar/index.ts'
import { usePreferences } from '../hooks/usePreferences.ts'

export function AppearanceSettings() {
  const { m } = useI18n()
  const { preferences, updatePreferences } = usePreferences()
  const { run, error } = useAsyncAction(updatePreferences)
  const themeOptions = THEMES.map((theme) => ({
    value: theme,
    label: m.themes[theme],
  }))
  const { views, features } = useHost()
  const viewOptions = getViewOptions(m, views, features.shortcuts)

  return (
    <>
      <PageSection title={m.settings.themeTitle}>
        <SegmentedField
          label={m.settings.themeLabel}
          value={preferences.theme}
          options={themeOptions}
          onChange={(theme) => void run({ theme })}
        />
      </PageSection>

      {views.length > 1 && (
        <PageSection title={m.settings.startViewTitle} description={m.settings.startViewDescription}>
          <SegmentedField
            label={m.settings.desktop}
            value={nearestView(preferences.defaultView, views)}
            options={viewOptions}
            onChange={(defaultView) => void run({ defaultView })}
          />
          <SegmentedField
            label={m.settings.mobile}
            value={nearestView(preferences.mobileDefaultView, views)}
            options={viewOptions}
            onChange={(mobileDefaultView) => void run({ mobileDefaultView })}
          />
        </PageSection>
      )}

      <ErrorMessage message={error} />
    </>
  )
}
