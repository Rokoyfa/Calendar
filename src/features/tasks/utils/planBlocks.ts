import { WORK_CATEGORY } from '../../../domain/category.ts'
import {
  createEventInputForSlots,
  type CalendarEvent,
  type EventInput,
  type EventPeriod,
} from '../../../domain/event.ts'
import { addDaysToISODate, daysBetween, MINUTES_PER_DAY, minutesToTime, timeToMinutes } from '../../../utils/date.ts'
import type { Task, TaskPlanPreview } from '../types/task.ts'
import type { PlannedBlock } from './taskPlanner.ts'

const PLAN_PREVIEW_PREFIX = 'planPreview:'
const DEFAULT_PLACED_MINUTES = 60
const MAX_PLACED_MINUTES = 240

export const remainingMinutes = (task: Pick<Task, 'estimateMinutes'>, plannedMinutes: number) =>
  task.estimateMinutes === null ? null : Math.max(0, task.estimateMinutes - plannedMinutes)

export const placedBlockMinutes = (remaining: number | null) =>
  Math.min(remaining ?? DEFAULT_PLACED_MINUTES, MAX_PLACED_MINUTES)

export const periodMinutes = ({ startDate, start, endDate, end }: EventPeriod) =>
  daysBetween(startDate, endDate) * MINUTES_PER_DAY + timeToMinutes(end) - timeToMinutes(start)

export const limitPeriod = (period: EventPeriod, remaining: number | null): EventPeriod =>
  remaining === null || periodMinutes(period) <= remaining
    ? period
    : periodFrom(period.startDate, timeToMinutes(period.start), remaining)

const wallEnd = ({ endDate, end }: EventPeriod) =>
  end === '00:00'
    ? { date: addDaysToISODate(endDate, -1), minutes: MINUTES_PER_DAY }
    : { date: endDate, minutes: timeToMinutes(end) }

export const isAfterDeadline = (task: Pick<Task, 'dueDate' | 'dueTime'>, period: EventPeriod) => {
  if (task.dueDate === null) return false
  const end = wallEnd(period)
  const due = task.dueTime === null ? MINUTES_PER_DAY : timeToMinutes(task.dueTime)
  return daysBetween(task.dueDate, end.date) * MINUTES_PER_DAY + end.minutes > due
}

export const deadlineFor = (
  task: Pick<Task, 'dueDate' | 'dueTime' | 'recurrence' | 'seriesDate' | 'seriesTime'>,
  period: EventPeriod,
) => {
  const end = wallEnd(period)
  return {
    dueDate: end.date,
    dueTime: task.dueTime === null || end.minutes === MINUTES_PER_DAY ? null : minutesToTime(end.minutes),
    seriesDate: task.recurrence ? (task.seriesDate ?? task.dueDate) : null,
    seriesTime: task.recurrence ? (task.seriesDate ? task.seriesTime : task.dueTime) : null,
  }
}

export const periodFrom = (date: string, startMinutes: number, durationMinutes: number): EventPeriod => {
  const end = startMinutes + durationMinutes
  return {
    startDate: date,
    start: minutesToTime(startMinutes),
    endDate: addDaysToISODate(date, Math.floor(end / MINUTES_PER_DAY)),
    end: minutesToTime(end % MINUTES_PER_DAY),
  }
}

export const toPlacedBlockInput = (task: Task, period: EventPeriod, timeZone: string): EventInput => ({
  ...createEventInputForSlots({ date: period.startDate, hour: 0 }, { date: period.startDate, hour: 0 }, timeZone),
  ...period,
  title: task.title,
  visibility: 'private',
  builtinCategories: task.builtinCategories.length > 0 ? task.builtinCategories : [WORK_CATEGORY],
  taskId: task.id,
})

export const toBlockInput = (task: Task, block: PlannedBlock, timeZone: string): EventInput => ({
  ...createEventInputForSlots({ date: block.date, hour: 0 }, { date: block.date, hour: 0 }, timeZone),
  title: task.title,
  start: block.start,
  endDate: block.date,
  end: block.end,
  visibility: 'private',
  builtinCategories: task.builtinCategories.length > 0 ? task.builtinCategories : [WORK_CATEGORY],
  taskId: task.id,
})

export const isPlanPreviewEvent = (event: Pick<CalendarEvent, 'id'>) => event.id.startsWith(PLAN_PREVIEW_PREFIX)

export const toPlanPreviewEvents = ({ task, calendarId, timeZone, blocks }: TaskPlanPreview): CalendarEvent[] =>
  blocks.map((block, index) => {
    const id = `${PLAN_PREVIEW_PREFIX}${index}`
    return {
      ...toBlockInput(task, block, timeZone),
      id,
      calendarId,
      uid: id,
      attachmentCount: 0,
      version: 0,
      createdBy: null,
      createdAt: task.updatedAt,
      updatedAt: task.updatedAt,
    }
  })
