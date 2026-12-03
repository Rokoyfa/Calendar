import { useEffect, useRef } from 'react'
import { nearestView } from '../../../domain/calendarView.ts'
import type { CalendarView } from '../types/view.ts'

type DateRequest = { date: string; view?: CalendarView }

type UseShowViewOptions = {
  views: readonly CalendarView[]
  view: CalendarView
  show: (view: CalendarView, date: string) => void
  goToDate: (date: string) => void
  openDate: DateRequest | undefined
  onOpenDateDone: (() => void) | undefined
}

export function useShowView({ views, view, show, goToDate, openDate, onOpenDateDone }: UseShowViewOptions) {
  const showView = (wanted: CalendarView, date: string) => {
    const target = nearestView(wanted, views)
    if (target === wanted || target !== view) show(target, date)
    else goToDate(date)
  }
  const openDateRef = useRef((request: DateRequest) => showView(request.view ?? view, request.date))
  useEffect(() => {
    openDateRef.current = (request) => showView(request.view ?? view, request.date)
  })
  useEffect(() => {
    if (!openDate) return
    openDateRef.current(openDate)
    onOpenDateDone?.()
  }, [openDate, onOpenDateDone])
  return showView
}
