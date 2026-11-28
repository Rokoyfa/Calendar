import type { RefObject } from 'react'
import { MINUTES_PER_DAY } from '../../../utils/date.ts'
import type { DragPoint } from '../utils/eventDrag.ts'
import { findDragPoint } from './useEventDrag.ts'
import { usePressDrag } from './usePressDrag.ts'

const DELAY = { mouse: 0, touch: 400 }
const SNAP_MINUTES = 15

type TaskPress<T> = { scope: Document | ShadowRoot; item: T; point: DragPoint | null }

type UseTaskDropOptions<T> = {
  trayRef: RefObject<HTMLElement | null>
  scrollerRef: RefObject<HTMLElement | null>
  enabled: boolean
  find: (id: string) => T | undefined
  onPreview: (item: T, point: DragPoint | null) => void
  onDrop: (item: T, point: DragPoint) => void
  onCancel: () => void
}

const isSamePoint = (a: DragPoint | null, b: DragPoint | null) =>
  a === b || (a !== null && b !== null && a.date === b.date && a.minutes === b.minutes)

export function useTaskDrop<T>({
  trayRef,
  scrollerRef,
  enabled,
  find,
  onPreview,
  onDrop,
  onCancel,
}: UseTaskDropOptions<T>) {
  usePressDrag<TaskPress<T>>({
    containerRef: trayRef,
    scrollerRef,
    enabled,
    delay: DELAY,
    mouseMoveActivates: true,
    vibrateMs: 15,
    start: (target) => {
      const element = target instanceof Element ? target.closest<HTMLElement>('[data-tray-task]') : null
      const item = element ? find(element.dataset.trayTask ?? '') : undefined
      if (!element || item === undefined) return null
      return { scope: element.getRootNode() as Document | ShadowRoot, item, point: null }
    },
    activate: (press) => {
      scrollerRef.current?.classList.add('isDraggingTask')
      onPreview(press.item, null)
    },
    move: (press, point) => {
      const found = findDragPoint(press.scope, point, 'minutes')
      const next =
        found && press.scope.elementFromPoint(point.x, point.y)?.closest('.slots')
          ? {
              date: found.date,
              minutes: Math.min(
                Math.floor(found.minutes / SNAP_MINUTES) * SNAP_MINUTES,
                MINUTES_PER_DAY - SNAP_MINUTES,
              ),
            }
          : null
      if (isSamePoint(press.point, next)) return
      press.point = next
      onPreview(press.item, next)
    },
    finish: (press, commit, wasActive) => {
      if (!wasActive) return
      scrollerRef.current?.classList.remove('isDraggingTask')
      if (commit && press.point) onDrop(press.item, press.point)
      else onCancel()
    },
  })
}
