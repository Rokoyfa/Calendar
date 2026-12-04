import { useAbsence } from '../features/absence/index.ts'
import { isPersonalCalendar, useCalendars } from '../features/calendars/index.ts'

export function useCanSetAbsence() {
  const { isAvailable, absence } = useAbsence()
  const { calendars } = useCalendars()
  return isAvailable && (absence !== null || calendars.some((calendar) => !isPersonalCalendar(calendar)))
}
