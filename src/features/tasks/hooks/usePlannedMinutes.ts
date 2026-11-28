import { useCallback } from 'react'
import { useViewerTimeZone } from '../../../context/TimeZoneContext.ts'
import { useAsyncResource } from '../../../hooks/useAsyncResource.ts'
import { addDaysToISODate, maxISODate, minISODate } from '../../../utils/date.ts'
import { fromInstant, toInstant } from '../../../utils/timeZone.ts'
import { useStorage } from '../../storage/index.ts'
import type { Task } from '../types/task.ts'
import { NO_DEADLINE_DAYS } from '../utils/taskPlanner.ts'

const MS_PER_MINUTE = 60_000
const NO_PLANS: ReadonlyMap<string, number> = new Map()

export function usePlannedMinutes(tasks: readonly Task[], calendarIds: readonly string[]) {
  const { events: repository, version } = useStorage()
  const timeZone = useViewerTimeZone()
  const taskKey = tasks.map((task) => `${task.id}:${task.createdAt.slice(0, 10)}:${task.dueDate ?? ''}`).join('|')
  const calendarKey = calendarIds.join('|')

  const load = useCallback(async (): Promise<ReadonlyMap<string, number>> => {
    if (!taskKey || !calendarKey) return NO_PLANS
    const entries = taskKey.split('|').map((entry) => entry.split(':'))
    const today = fromInstant(Date.now(), timeZone).date
    const from = addDaysToISODate(entries.map(([, created]) => created).reduce(minISODate, today), -1)
    const to = addDaysToISODate(
      entries
        .map(([, , due]) => due)
        .filter(Boolean)
        .reduce(maxISODate, addDaysToISODate(today, NO_DEADLINE_DAYS)),
      1,
    )
    const ids = new Set(entries.map(([id]) => id))
    const events = await repository.list({ from, to, calendarIds: calendarKey.split('|') })
    const planned = new Map<string, number>()
    const seen = new Set<string>()
    for (const event of events) {
      if (!event.taskId || !ids.has(event.taskId) || seen.has(event.id)) continue
      seen.add(event.id)
      const zone = event.timeZone ?? timeZone
      const minutes =
        (toInstant({ date: event.endDate, time: event.end }, zone) -
          toInstant({ date: event.startDate, time: event.start }, zone)) /
        MS_PER_MINUTE
      planned.set(event.taskId, (planned.get(event.taskId) ?? 0) + Math.max(0, Math.round(minutes)))
    }
    return planned
  }, [taskKey, calendarKey, repository, timeZone])

  return useAsyncResource(load, NO_PLANS, version)
}
