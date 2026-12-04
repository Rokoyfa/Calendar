import { useFeatures } from '../../../context/HostContext.ts'
import { useViewerTimeZone } from '../../../context/TimeZoneContext.ts'
import { usePreferences } from '../../preferences/index.ts'

export function useSecondTimeZone() {
  const { timeZones } = useFeatures()
  const { showSecondTimeZone, secondTimeZone } = usePreferences().preferences
  const viewerTimeZone = useViewerTimeZone()
  return timeZones && showSecondTimeZone ? { primary: viewerTimeZone, secondary: secondTimeZone } : null
}
