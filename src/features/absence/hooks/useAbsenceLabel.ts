import { useCallback } from 'react'
import { useViewerTimeZone } from '../../../context/TimeZoneContext.ts'
import { getAbsenceLastDay, type Absence } from '../../../domain/absence.ts'
import { useI18n } from '../../../i18n/index.ts'

export function useAbsenceLabel() {
  const { m, format } = useI18n()
  const timeZone = useViewerTimeZone()
  return useCallback(
    (absence: Absence, own = false) => {
      const lastDay = getAbsenceLastDay(absence, timeZone)
      const day = lastDay ? format.shortDay(lastDay) : null
      return own ? m.absence.ownStatus(day) : m.absence.status(day)
    },
    [m, format, timeZone],
  )
}
