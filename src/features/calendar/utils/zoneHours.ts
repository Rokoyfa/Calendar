import { MINUTES_PER_HOUR, minutesToTime, timeToMinutes } from '../../../utils/date.ts'
import { convertWallTime } from '../../../utils/timeZone.ts'
import { HOURS } from '../constants/grid.ts'

export const getZoneHours = (date: string, viewerTimeZone: string, timeZone: string) =>
  HOURS.map((hour) =>
    timeToMinutes(
      convertWallTime({ date, time: minutesToTime(hour * MINUTES_PER_HOUR) }, viewerTimeZone, timeZone).time,
    ),
  )
