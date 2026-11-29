import { useCallback } from 'react'
import { useViewerTimeZone } from '../../../context/TimeZoneContext.ts'
import { useI18n } from '../../../i18n/index.ts'
import { timeToMinutes } from '../../../utils/date.ts'
import { optionInZone, type PollOption } from '../utils/poll.ts'

export function useOptionLabel(durationMinutes: number, timeZone: string) {
  const { m, format } = useI18n()
  const viewerTimeZone = useViewerTimeZone()
  return useCallback(
    (option: Pick<PollOption, 'date' | 'start'>) => {
      const { start, end } = optionInZone(option, durationMinutes, timeZone, viewerTimeZone)
      return m.polls.period(
        format.longDate(start.date),
        format.time(timeToMinutes(start.time)),
        end.date === start.date
          ? format.time(timeToMinutes(end.time))
          : `${format.shortDay(end.date)}, ${format.time(timeToMinutes(end.time))}`,
      )
    },
    [m, format, durationMinutes, timeZone, viewerTimeZone],
  )
}
