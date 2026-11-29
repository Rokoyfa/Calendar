import type { BuiltinCategory } from '../../../domain/category.ts'
import type { EventOccurrence } from '../../../domain/event.ts'
import {
  addDaysToISODate,
  addMonthsToISODate,
  DAYS_PER_WEEK,
  endOfMonthISO,
  endOfYearISO,
  listISODates,
  MINUTES_PER_DAY,
  startOfMonthISO,
  startOfWeekISO,
  startOfYearISO,
  timeToMinutes,
} from '../../../utils/date.ts'

export const STATS_PERIODS = ['week', 'month', 'year'] as const

export type StatsPeriod = (typeof STATS_PERIODS)[number]

export type StatsRange = { from: string; to: string }

export type CategoryKey = `builtin:${BuiltinCategory}` | `custom:${string}` | 'none'

export type StatsBucket = { key: string; minutes: number }

export type TimeStats = {
  totalMinutes: number
  eventCount: number
  allDayCount: number
  activeDays: number
  byCalendar: Map<string, number>
  byCategory: Map<CategoryKey, number>
  buckets: StatsBucket[]
}

type StatsEvent = Pick<
  EventOccurrence,
  'id' | 'calendarId' | 'startDate' | 'start' | 'endDate' | 'end' | 'allDay' | 'categoryIds' | 'builtinCategories'
>

export const periodRange = (period: StatsPeriod, anchor: string, firstDay: number): StatsRange => {
  if (period === 'week') {
    const from = startOfWeekISO(anchor, firstDay)
    return { from, to: addDaysToISODate(from, DAYS_PER_WEEK - 1) }
  }
  if (period === 'month') return { from: startOfMonthISO(anchor), to: endOfMonthISO(anchor) }
  return { from: startOfYearISO(anchor), to: endOfYearISO(anchor) }
}

export const shiftAnchor = (period: StatsPeriod, anchor: string, direction: 1 | -1) => {
  if (period === 'week') return addDaysToISODate(anchor, direction * DAYS_PER_WEEK)
  if (period === 'month') return addMonthsToISODate(startOfMonthISO(anchor), direction)
  return addMonthsToISODate(startOfYearISO(anchor), direction * 12)
}

export const minutesByDay = (event: StatsEvent, range: StatsRange) => {
  const result = new Map<string, number>()
  if (event.allDay) return result
  const from = event.startDate > range.from ? event.startDate : range.from
  const to = event.endDate < range.to ? event.endDate : range.to
  if (from > to) return result
  for (const date of listISODates(from, to)) {
    const start = date === event.startDate ? timeToMinutes(event.start) : 0
    const end = date === event.endDate ? timeToMinutes(event.end) : MINUTES_PER_DAY
    if (end > start) result.set(date, end - start)
  }
  return result
}

const categoryKeys = (event: StatsEvent): CategoryKey[] => {
  const keys: CategoryKey[] = [
    ...(event.builtinCategories ?? []).map((category) => `builtin:${category}` as const),
    ...event.categoryIds.map((id) => `custom:${id}` as const),
  ]
  return keys.length > 0 ? keys : ['none']
}

const add = <K>(map: Map<K, number>, key: K, minutes: number) => map.set(key, (map.get(key) ?? 0) + minutes)

const bucketKey = (period: StatsPeriod, date: string) => (period === 'year' ? date.slice(0, 7) : date)

const bucketKeys = (period: StatsPeriod, range: StatsRange) =>
  period === 'year'
    ? Array.from({ length: 12 }, (_, index) => addMonthsToISODate(range.from, index).slice(0, 7))
    : listISODates(range.from, range.to)

export const computeTimeStats = (events: readonly StatsEvent[], period: StatsPeriod, range: StatsRange): TimeStats => {
  const byCalendar = new Map<string, number>()
  const byCategory = new Map<CategoryKey, number>()
  const byBucket = new Map<string, number>()
  const days = new Set<string>()
  let totalMinutes = 0
  let eventCount = 0
  let allDayCount = 0
  for (const event of events) {
    if (event.allDay) {
      if (event.startDate <= range.to && event.endDate >= range.from) allDayCount += 1
      continue
    }
    const perDay = minutesByDay(event, range)
    const minutes = [...perDay.values()].reduce((sum, value) => sum + value, 0)
    if (minutes === 0) continue
    eventCount += 1
    totalMinutes += minutes
    add(byCalendar, event.calendarId, minutes)
    for (const key of categoryKeys(event)) add(byCategory, key, minutes)
    for (const [date, value] of perDay) {
      days.add(date)
      add(byBucket, bucketKey(period, date), value)
    }
  }
  return {
    totalMinutes,
    eventCount,
    allDayCount,
    activeDays: days.size,
    byCalendar,
    byCategory,
    buckets: bucketKeys(period, range).map((key) => ({ key, minutes: byBucket.get(key) ?? 0 })),
  }
}

export type TaskStatsTask = { completedAt: string | null; estimateMinutes: number | null }

export type TaskStats = { completed: number; estimatedMinutes: number; plannedMinutes: number }

export const computeTaskStats = (
  tasks: readonly TaskStatsTask[],
  blocks: readonly StatsEvent[],
  range: StatsRange,
  dateOf: (instant: string) => string,
): TaskStats => {
  const done = tasks.filter((task) => {
    if (!task.completedAt) return false
    const date = dateOf(task.completedAt)
    return date >= range.from && date <= range.to
  })
  return {
    completed: done.length,
    estimatedMinutes: done.reduce((sum, task) => sum + (task.estimateMinutes ?? 0), 0),
    plannedMinutes: blocks.reduce(
      (sum, block) => sum + [...minutesByDay(block, range).values()].reduce((total, value) => total + value, 0),
      0,
    ),
  }
}

export const sortedEntries = <K>(map: ReadonlyMap<K, number>) =>
  [...map].filter(([, minutes]) => minutes > 0).sort((a, b) => b[1] - a[1])
