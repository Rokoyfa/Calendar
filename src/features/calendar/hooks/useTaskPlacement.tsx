import { useMemo, useState } from 'react'
import { CheckIcon } from '../../../components/Icons.tsx'
import { useHost } from '../../../context/HostContext.ts'
import type { EventInput, EventPeriod } from '../../../domain/event.ts'
import { useI18n } from '../../../i18n/index.ts'
import { timeToMinutes } from '../../../utils/date.ts'
import { isPeerCalendarId } from '../../peers/index.ts'
import { useStorage } from '../../storage/index.ts'
import {
  deadlineFor,
  isAfterDeadline,
  limitPeriod,
  periodFrom,
  placedBlockMinutes,
  toPlacedBlockInput,
  toTaskInput,
  type Task,
  type TaskSetup,
} from '../../tasks/index.ts'
import type { CalendarMenuItem } from '../components/CalendarMenu.tsx'
import type { TrayTask } from '../components/CalendarTaskTray.tsx'
import type { DragPoint } from '../utils/eventDrag.ts'
import { insertIntoGroup } from '../utils/menuItems.ts'

export type TaskPlacement = { task: Task; period: EventPeriod }

type UseTaskPlacementOptions = {
  taskSetup: TaskSetup | undefined
  hasTasks: boolean
  canCreate: boolean
  calendarIds: readonly string[]
  targetCalendarId: string
  isTimeGrid: boolean
  isPreviewingPlan: boolean
  viewerTimeZone: string
  attempt: (action: () => Promise<unknown>) => Promise<boolean>
  createEvent: (input: EventInput, calendarId: string) => Promise<unknown>
  setError: (message: string | null) => void
  menuItems: readonly CalendarMenuItem[] | undefined
  calendarLabel: string
}

const pointPeriod = ({ remaining }: TrayTask, point: DragPoint) =>
  periodFrom(point.date, point.minutes, placedBlockMinutes(remaining))

export function useTaskPlacement({
  taskSetup,
  hasTasks,
  canCreate,
  calendarIds,
  targetCalendarId,
  isTimeGrid,
  isPreviewingPlan,
  viewerTimeZone,
  attempt,
  createEvent,
  setError,
  menuItems,
  calendarLabel,
}: UseTaskPlacementOptions) {
  const { m } = useI18n()
  const { features } = useHost()
  const { invalidate, tasks: taskRepository } = useStorage()
  const planningCalendarId = taskSetup?.planning?.calendarId
  const blockCalendarId =
    planningCalendarId !== undefined && calendarIds.includes(planningCalendarId) ? planningCalendarId : targetCalendarId
  const canPlaceTasks = hasTasks && canCreate && !isPeerCalendarId(blockCalendarId)
  const blockCalendarIds = useMemo(
    () => [...new Set([blockCalendarId, ...(planningCalendarId === undefined ? [] : [planningCalendarId])])],
    [blockCalendarId, planningCalendarId],
  )
  const [isTrayOpen, setTrayOpen] = useState(false)
  const showTray = isTrayOpen && canPlaceTasks && isTimeGrid && !isPreviewingPlan
  const [placingTask, setPlacingTask] = useState<TrayTask | null>(null)
  const placing = showTray ? placingTask : null
  const [taskDrop, setTaskDrop] = useState<TaskPlacement | null>(null)
  const [pendingPlacement, setPendingPlacement] = useState<TaskPlacement | null>(null)
  const [isPlacing, setIsPlacing] = useState(false)

  const toggleTray = () => {
    setTrayOpen((current) => !current)
    setPlacingTask(null)
  }

  const createBlock = (task: Task, period: EventPeriod, moveDeadline: boolean) => {
    setIsPlacing(true)
    return attempt(async () => {
      if (moveDeadline && taskRepository)
        await taskRepository.update(task.id, { ...toTaskInput(task), ...deadlineFor(task, period) }, task.version)
      await createEvent(toPlacedBlockInput(task, period, viewerTimeZone), blockCalendarId)
    })
      .then((done) => {
        if (!done) invalidate()
      })
      .finally(() => {
        setIsPlacing(false)
        setTaskDrop(null)
        setPendingPlacement(null)
      })
  }

  const placeTask = ({ task, remaining }: TrayTask, wanted: EventPeriod) => {
    setPlacingTask(null)
    const period = limitPeriod(wanted, remaining)
    if (!isAfterDeadline(task, period)) return void createBlock(task, period, false)
    setTaskDrop(null)
    if (!taskSetup?.access.canEdit(task)) {
      setError(m.tasks.tray.deadline.notAllowed(task.title))
      return
    }
    setPendingPlacement({ task, period })
  }

  const placeAt = ({ startDate, start, endDate, end, allDay }: EventInput, isSingleSlot: boolean) => {
    if (!placing || allDay) return
    placeTask(
      placing,
      isSingleSlot
        ? periodFrom(startDate, timeToMinutes(start), placedBlockMinutes(placing.remaining))
        : { startDate, start, endDate, end },
    )
  }

  const planTasksItem: CalendarMenuItem | null =
    canPlaceTasks && isTimeGrid
      ? {
          key: 'planTasks',
          group: menuItems?.find((item) => item.group)?.group ?? m.calendar.menu.calendarGroup(calendarLabel),
          label: m.tasks.tray.title,
          icon: <CheckIcon size={18} />,
          shortcut: features.shortcuts ? 'P' : undefined,
          badge: isTrayOpen ? m.calendar.menu.active : undefined,
          onSelect: toggleTray,
        }
      : null

  return {
    blockCalendarIds,
    canPlace: canPlaceTasks && isTimeGrid,
    showTray,
    placing,
    shown: pendingPlacement ?? taskDrop,
    pendingPlacement,
    isPlacing,
    blockCalendarId,
    menuItems: planTasksItem ? insertIntoGroup(menuItems ?? [], planTasksItem) : menuItems,
    toggleTray,
    pick: setPlacingTask,
    stopPlacing: placing ? () => setPlacingTask(null) : undefined,
    placeAt,
    previewDrop: (item: TrayTask, point: DragPoint | null) =>
      setTaskDrop(point ? { task: item.task, period: limitPeriod(pointPeriod(item, point), item.remaining) } : null),
    drop: (item: TrayTask, point: DragPoint) => placeTask(item, pointPeriod(item, point)),
    cancelDrag: () => setTaskDrop(null),
    confirmPending: (placement: TaskPlacement) => createBlock(placement.task, placement.period, true),
    cancelPending: () => setPendingPlacement(null),
  }
}
