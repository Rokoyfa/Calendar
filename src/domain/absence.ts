import { addDaysToISODate, DAYS_PER_WEEK } from '../utils/date.ts'
import { isRecord } from '../utils/parse.ts'
import { fromInstant, toInstant } from '../utils/timeZone.ts'

export const ABSENCE_DURATIONS = ['day', 'week', 'date', 'open'] as const

export type AbsenceDuration = (typeof ABSENCE_DURATIONS)[number]

export type Absence = { until: string | null }

export const MAX_ABSENCE_DAYS = 365

export const parseAbsence = (value: unknown): Absence | null => {
  if (!isRecord(value)) return null
  const { until } = value
  if (until === null) return { until: null }
  return typeof until === 'string' && Number.isFinite(Date.parse(until)) ? { until } : null
}

const lastDayOf = (duration: Exclude<AbsenceDuration, 'open'>, today: string, date: string) => {
  if (duration === 'day') return today
  if (duration === 'week') return addDaysToISODate(today, DAYS_PER_WEEK - 1)
  return date
}

export const getAbsenceUntil = (duration: AbsenceDuration, today: string, date: string, timeZone: string) =>
  duration === 'open'
    ? null
    : new Date(
        toInstant({ date: addDaysToISODate(lastDayOf(duration, today, date), 1), time: '00:00' }, timeZone),
      ).toISOString()

export const getAbsenceLastDay = ({ until }: Absence, timeZone: string) =>
  until === null ? null : fromInstant(Date.parse(until) - 1, timeZone).date

const endOf = ({ until }: Absence) => (until === null ? Number.POSITIVE_INFINITY : Date.parse(until))

export const isAbsentAt = (absence: Absence | null | undefined, instant: number) =>
  absence !== null && absence !== undefined && instant < endOf(absence)
