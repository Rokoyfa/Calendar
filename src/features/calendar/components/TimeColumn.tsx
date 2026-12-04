import { useI18n } from '../../../i18n/index.ts'
import { MINUTES_PER_HOUR } from '../../../utils/date.ts'
import { formatTimeZoneCity, formatTimeZoneOffset, toInstant } from '../../../utils/timeZone.ts'
import { classNames } from '../../../utils/classNames.ts'
import { HOURS } from '../constants/grid.ts'
import { getZoneHours } from '../utils/zoneHours.ts'

type ZoneColumn = { timeZone: string; viewerTimeZone: string; date: string; isSecondary: boolean }

type TimeColumnProps = { zone?: ZoneColumn }

function ZoneCaption({ timeZone, viewerTimeZone, date }: ZoneColumn) {
  const at = toInstant({ date, time: '12:00' }, viewerTimeZone)
  return (
    <span className="timeZoneCaption" title={timeZone}>
      <span className="timeZoneCity">{formatTimeZoneCity(timeZone)}</span>
      <span className="timeZoneOffset">{formatTimeZoneOffset(timeZone, at)}</span>
    </span>
  )
}

export function TimeColumn({ zone }: TimeColumnProps) {
  const { m, format } = useI18n()
  const isSecondary = zone?.isSecondary ?? false
  const labels =
    isSecondary && zone
      ? getZoneHours(zone.date, zone.viewerTimeZone, zone.timeZone).map((minutes) =>
          minutes % MINUTES_PER_HOUR === 0
            ? { full: format.hour(minutes / MINUTES_PER_HOUR), compact: format.compactHour(minutes / MINUTES_PER_HOUR) }
            : { full: format.time(minutes), compact: format.time(minutes) },
        )
      : HOURS.map((hour) => ({ full: format.hour(hour), compact: format.compactHour(hour) }))
  return (
    <div className={classNames('dayTime', isSecondary && 'dayTime--secondary')} aria-hidden="true">
      <div className="columnHeader">{zone && <ZoneCaption {...zone} />}</div>
      <div className="allDayLane allDayLabel">{isSecondary ? null : m.events.allDay}</div>
      <div className="slots">
        {labels.map(({ full, compact }, hour) => (
          <div key={hour} className="time">
            <span className="compactHidden">{full}</span>
            <span className="compactOnly">{compact}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
