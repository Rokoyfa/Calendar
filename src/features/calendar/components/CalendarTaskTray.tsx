import { useMemo, useRef, useState, type RefObject } from 'react'
import { remainingMinutes, TaskTray, useOpenTasks, usePlannedMinutes, type Task } from '../../tasks/index.ts'
import { useTaskDrop } from '../hooks/useTaskDrop.ts'
import type { DragPoint } from '../utils/eventDrag.ts'

export type TrayTask = { task: Task; remaining: number | null }

type CalendarTaskTrayProps = {
  scrollerRef: RefObject<HTMLElement | null>
  blockCalendarIds: readonly string[]
  placing: Task | null
  isSaving: boolean
  isPaused: boolean
  onPick: (item: TrayTask | null) => void
  onPreview: (item: TrayTask, point: DragPoint | null) => void
  onDrop: (item: TrayTask, point: DragPoint) => void
  onCancelDrag: () => void
  onClose: () => void
}

export function CalendarTaskTray({
  scrollerRef,
  blockCalendarIds,
  placing,
  isSaving,
  isPaused,
  onPick,
  onPreview,
  onDrop,
  onCancelDrag,
  onClose,
}: CalendarTaskTrayProps) {
  const trayRef = useRef<HTMLElement>(null)
  const tasks = useOpenTasks()
  const planned = usePlannedMinutes(tasks, blockCalendarIds)
  const remaining = useMemo(
    () => new Map(tasks.map((task) => [task.id, remainingMinutes(task, planned.data.get(task.id) ?? 0)])),
    [tasks, planned.data],
  )
  const [initialData] = useState(planned.data)
  const [wasSaving, setWasSaving] = useState(isSaving)
  const [isAwaitingRefresh, setIsAwaitingRefresh] = useState(false)
  if (wasSaving !== isSaving) {
    setWasSaving(isSaving)
    if (!isSaving) setIsAwaitingRefresh(true)
  }
  if (isAwaitingRefresh && !isSaving && !planned.isLoading) setIsAwaitingRefresh(false)
  const isLocked = isSaving || isPaused || isAwaitingRefresh || (planned.isLoading && planned.data === initialData)
  const toItem = (task: Task): TrayTask => ({ task, remaining: remaining.get(task.id) ?? null })
  useTaskDrop<TrayTask>({
    trayRef,
    scrollerRef,
    enabled: !isLocked,
    find: (id) => {
      const task = tasks.find((entry) => entry.id === id)
      return task && toItem(task)
    },
    onPreview,
    onDrop,
    onCancel: onCancelDrag,
  })
  return (
    <TaskTray
      ref={trayRef}
      placing={placing}
      remaining={remaining}
      isBusy={isLocked}
      onPick={(task) => onPick(task && toItem(task))}
      onClose={onClose}
    />
  )
}
