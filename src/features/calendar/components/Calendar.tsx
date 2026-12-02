import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from 'react'
import type { PopoverAnchor } from '../../../components/AnchoredPopover.tsx'
import { ErrorMessage } from '../../../components/StatusMessage.tsx'
import { useHost } from '../../../context/HostContext.ts'
import { useViewerTimeZone } from '../../../context/TimeZoneContext.ts'
import { nearestView } from '../../../domain/calendarView.ts'
import type { CategoryFilter } from '../../../domain/category.ts'
import {
  createAllDayEventInput,
  createEventInput,
  createEventInputForSlots,
  expandEvents,
  toDuplicateInput,
  toOccurrenceInput,
  ZONE_SHIFT_DAYS,
  type CalendarEvent,
  type EventInput,
  type EventOccurrence,
  type EventPeriod,
} from '../../../domain/event.ts'
import { useActionError } from '../../../hooks/useActionError.ts'
import { useKeyboardShortcuts } from '../../../hooks/useKeyboardShortcuts.ts'
import { useI18n } from '../../../i18n/index.ts'
import { addDaysToISODate, MINUTES_PER_HOUR, timeToMinutes, toISODate } from '../../../utils/date.ts'
import { isCaldavCalendarId } from '../../caldav/index.ts'
import { CategoryFilterModal, useCategories } from '../../categories/index.ts'
import { ChatProvider, type ChatAccess } from '../../chat/index.ts'
import {
  DeleteEventModal,
  preloadEventModal,
  RecurrenceScopeModal,
  useEvents,
  type CalendarChoice,
} from '../../events/index.ts'
import { useHolidays } from '../../holidays/index.ts'
import { isPeerCalendarId } from '../../peers/index.ts'
import { usePreferences } from '../../preferences/index.ts'
import { useStorage } from '../../storage/index.ts'
import {
  isPlanPreviewEvent,
  TaskPlanPreviewActions,
  TaskPlanPreviewBar,
  TasksProvider,
  LazyTasksView,
  preloadTaskModal,
  useTaskEditor,
  type TaskAccess,
  type TaskSetup,
  deadlineFor,
  isAfterDeadline,
  limitPeriod,
  periodFrom,
  placedBlockMinutes,
  toPlacedBlockInput,
  toTaskInput,
  type Task,
} from '../../tasks/index.ts'
import { applyEventTemplate } from '../../templates/index.ts'
import { VIEW_SHORTCUTS } from '../constants/views.ts'
import { CurrentUserEmailContext } from '../context/CurrentUserContext.ts'
import { DraggingEventContext } from '../context/DragContext.ts'
import { EventSourcesContext, NO_EVENT_SOURCES } from '../context/EventSourcesContext.ts'
import { HolidaysContext } from '../context/HolidaysContext.ts'
import { useAttendeeCandidates, type AttendeeCandidateLoader } from '../hooks/useAttendeeCandidates.ts'
import { useCalendarController } from '../hooks/useCalendarController.ts'
import { useCalendarOccurrences } from '../hooks/useCalendarOccurrences.ts'
import { useCalendarView } from '../hooks/useCalendarView.ts'
import { useEventDrag, type DragPreview } from '../hooks/useEventDrag.ts'
import { useEventEditor, type OpenEventRequest } from '../hooks/useEventEditor.ts'
import { useEventActions } from '../hooks/useEventActions.ts'
import { useEventNavigation } from '../hooks/useEventNavigation.ts'
import { useLiveEvents } from '../hooks/useLiveEvents.ts'
import { useNow } from '../hooks/useNow.ts'
import { useSwipeNavigation } from '../hooks/useSwipeNavigation.ts'
import { usePointerAnchor } from '../hooks/usePointerAnchor.ts'
import { useOverlapChecks } from '../hooks/useOverlapChecks.ts'
import { usePlanPreview } from '../hooks/usePlanPreview.ts'
import { useUndo } from '../hooks/useUndo.ts'
import type { EventSources } from '../types/eventSource.ts'
import type { CalendarView, CalendarViewProps } from '../types/view.ts'
import { isDraftEvent, toDraftEvent } from '../utils/draftEvent.ts'
import { readTourSeen, writeTourSeen } from '../utils/tourSeen.ts'
import { getEventActions } from '../utils/editorAccess.ts'
import { useRootElement } from '../../../context/RootElementContext.ts'
import { CalendarEventEditor } from './CalendarEventEditor.tsx'
import { CalendarEventPeek } from './CalendarEventPeek.tsx'
import { CalendarHeader } from './CalendarHeader.tsx'
import type { CalendarMenuItem } from './CalendarMenu.tsx'
import { MonthView } from './MonthView.tsx'
import { QuickCreate } from './QuickCreate.tsx'
import { TimeGridView } from './TimeGridView.tsx'
import { UndoNotice } from './UndoNotice.tsx'
import type { TrayTask } from './CalendarTaskTray.tsx'
import { ConfirmModal } from '../../../components/ConfirmModal.tsx'
import { insertIntoGroup } from '../utils/menuItems.ts'
import { CheckIcon } from '../../../components/Icons.tsx'
import type { DragPoint } from '../utils/eventDrag.ts'
import { lazyComponent } from '../../../utils/lazyComponent.ts'

const AgendaView = lazyComponent(async () => (await import('./AgendaView.tsx')).AgendaView)
const YearView = lazyComponent(async () => (await import('./YearView.tsx')).YearView)
const CalendarTaskTray = lazyComponent(async () => (await import('./CalendarTaskTray.tsx')).CalendarTaskTray)
const EventSearchModal = lazyComponent(async () => (await import('./EventSearchModal.tsx')).EventSearchModal)
const OnboardingTour = lazyComponent(async () => (await import('./OnboardingTour.tsx')).OnboardingTour)
const ShortcutHelp = lazyComponent(async () => (await import('./ShortcutHelp.tsx')).ShortcutHelp)

const VIEW_COMPONENTS: Record<CalendarView, ComponentType<CalendarViewProps>> = {
  day: TimeGridView,
  week: TimeGridView,
  month: MonthView,
  year: YearView,
  agenda: AgendaView,
  tasks: LazyTasksView,
}

type CalendarProps = {
  calendarIds: readonly string[]
  targetCalendarId: string
  canCreate?: boolean
  calendarChoices?: readonly CalendarChoice[]
  canMoveEvent?: (event: CalendarEvent) => boolean
  readOnly?: boolean
  calendarNames?: ReadonlyMap<string, string>
  canManageCategories?: (calendarId: string) => boolean
  canEditEvent?: (event: CalendarEvent) => boolean
  currentUserId?: string | null
  eventSources?: EventSources
  initialView?: CalendarView
  headerContext?: ReactNode
  tour?: { scope: string }
  headerAccessory?: ReactNode
  menuItems?: readonly CalendarMenuItem[]
  currentUserEmail?: string | null
  loadAttendeeCandidates?: AttendeeCandidateLoader
  chat?: ChatAccess
  externalEvents?: readonly CalendarEvent[]
  isHistoryAvailable?: (calendarId: string) => boolean
  canSetVisibility?: (calendarId: string) => boolean
  openEvent?: OpenEventRequest
  openDate?: { date: string; view?: CalendarView }
  onOpenDateDone?: () => void
  onOpenEventDone?: () => void
  tasks?: TaskSetup
}

const NO_SHORTCUTS = {}
const NO_NAMES: ReadonlyMap<string, string> = new Map()
const ALWAYS = () => true
const NEVER = () => false
const NO_EXTERNAL_EVENTS: readonly CalendarEvent[] = []
const NO_CHOICES: readonly CalendarChoice[] = []
const READ_ONLY_TASKS: TaskAccess = { canCreateIn: NEVER, canEdit: NEVER, canProgress: NEVER, canDelete: NEVER }

export function Calendar({
  calendarIds,
  targetCalendarId,
  canCreate: mayCreate = true,
  calendarChoices = NO_CHOICES,
  canMoveEvent = NEVER,
  readOnly: forcedReadOnly = false,
  calendarNames = NO_NAMES,
  canManageCategories = ALWAYS,
  canEditEvent = ALWAYS,
  currentUserId = null,
  eventSources = NO_EVENT_SOURCES,
  initialView,
  headerContext,
  tour,
  headerAccessory,
  menuItems,
  currentUserEmail = null,
  loadAttendeeCandidates,
  chat,
  externalEvents = NO_EXTERNAL_EVENTS,
  isHistoryAvailable = NEVER,
  canSetVisibility = NEVER,
  openEvent: linkedEvent,
  onOpenEventDone,
  openDate,
  onOpenDateDone,
  tasks,
}: CalendarProps) {
  const i18n = useI18n()
  const { features, views: hostViews, readOnly: hostReadOnly = false } = useHost()
  const { invalidate, events: eventRepository, tasks: taskRepository } = useStorage()
  const readOnly = forcedReadOnly || hostReadOnly
  const canCreate = mayCreate && !readOnly
  const now = useNow()
  const today = toISODate(now)
  const {
    view,
    setView,
    anchor,
    range,
    dates,
    definition,
    title,
    subtitle,
    previous,
    next,
    goToToday,
    goToDate,
    show,
  } = useCalendarView(openDate?.view ?? initialView, linkedEvent?.date ?? openDate?.date)
  const [tasksUnsupported, setTasksUnsupported] = useState(false)
  const markTasksUnsupported = useCallback(() => setTasksUnsupported(true), [])
  const taskSetup = useMemo(
    () =>
      !tasks || !features.tasks || tasksUnsupported
        ? undefined
        : readOnly
          ? { ...tasks, access: READ_ONLY_TASKS }
          : tasks,
    [tasks, features.tasks, tasksUnsupported, readOnly],
  )
  const hasTasks = taskSetup !== undefined && taskRepository !== undefined
  const canCreateTasks =
    hasTasks &&
    (taskSetup.access.canCreateIn(taskSetup.targetCalendarId) ||
      taskSetup.choices.some((choice) => taskSetup.access.canCreateIn(choice.id)))
  const hasPlanner = taskSetup?.planning !== undefined
  const tourOptions = useMemo(
    () => ({
      isTouch: typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches,
      hasShortcuts: features.shortcuts,
      canCreateTasks,
      hasTasks,
      hasPlanner,
    }),
    [features.shortcuts, canCreateTasks, hasTasks, hasPlanner],
  )
  const views = useMemo(
    () => (hasTasks ? hostViews : hostViews.filter((name) => name !== 'tasks')),
    [hasTasks, hostViews],
  )
  useEffect(() => {
    if (views.length > 0 && !views.includes(view)) setView(nearestView(view, views))
  }, [views, view, setView])
  const showView = (wanted: CalendarView, date: string) => {
    const target = nearestView(wanted, views)
    if (target === wanted || target !== view) show(target, date)
    else goToDate(date)
  }
  const openDateRef = useRef((request: { date: string; view?: CalendarView }) =>
    showView(request.view ?? view, request.date),
  )
  useEffect(() => {
    openDateRef.current = (request) => showView(request.view ?? view, request.date)
  })
  useEffect(() => {
    if (!openDate) return
    openDateRef.current(openDate)
    onOpenDateDone?.()
  }, [openDate, onOpenDateDone])
  const taskEditor = useTaskEditor()
  const isTaskView = view === 'tasks'
  const eventData = useEvents({
    ...range,
    calendarIds,
    targetCalendarId,
  })
  const { events, error, moveEvent, respond, setReminders } = eventData
  const holidays = useHolidays(range)
  const viewerTimeZone = useViewerTimeZone()
  const categoryCalendarIds = useMemo(
    () => calendarIds.filter((id) => !isCaldavCalendarId(id) && !isPeerCalendarId(id)),
    [calendarIds],
  )
  const { isAvailable: hasCategories, categories, create: createCategory } = useCategories(categoryCalendarIds)
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>(null)
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const activeFilter = hasCategories ? categoryFilter : null
  const { error: actionError, setError: setActionError, attempt } = useActionError()
  const planPreview = usePlanPreview({
    view,
    anchor,
    show,
    showView,
    attempt,
    clearError: () => setActionError(null),
    openTask: taskEditor.openEdit,
  })
  const [dragPreview, setDragPreview] = useState<DragPreview | null>(null)
  const [peek, setPeek] = useState<{ occurrence: EventOccurrence; anchor: PopoverAnchor } | null>(null)
  const [quickDraft, setQuickDraft] = useState<{ input: EventInput; anchor: PopoverAnchor } | null>(null)
  const isTimeGrid = view === 'day' || view === 'week'
  const planningCalendarId = taskSetup?.planning?.calendarId
  const blockCalendarId =
    planningCalendarId !== undefined && calendarIds.includes(planningCalendarId) ? planningCalendarId : targetCalendarId
  const canPlaceTasks = hasTasks && canCreate && !isPeerCalendarId(blockCalendarId)
  const blockCalendarIds = useMemo(
    () => [...new Set([blockCalendarId, ...(planningCalendarId === undefined ? [] : [planningCalendarId])])],
    [blockCalendarId, planningCalendarId],
  )
  const [isTrayOpen, setTrayOpen] = useState(false)
  const showTray = isTrayOpen && canPlaceTasks && isTimeGrid && !planPreview.preview
  const [placingTask, setPlacingTask] = useState<TrayTask | null>(null)
  const placing = showTray ? placingTask : null
  const [taskDrop, setTaskDrop] = useState<{ task: Task; period: EventPeriod } | null>(null)
  const [pendingPlacement, setPendingPlacement] = useState<{ task: Task; period: EventPeriod } | null>(null)
  const [isPlacing, setIsPlacing] = useState(false)
  const shownPlacement = pendingPlacement ?? taskDrop
  const draftEvent = useMemo(
    () =>
      quickDraft
        ? toDraftEvent(
            quickDraft.input,
            targetCalendarId,
            quickDraft.input.title || i18n.m.calendar.quickCreate.untitled,
          )
        : shownPlacement
          ? toDraftEvent(
              toPlacedBlockInput(shownPlacement.task, shownPlacement.period, viewerTimeZone),
              blockCalendarId,
              shownPlacement.task.title,
            )
          : null,
    [quickDraft, shownPlacement, targetCalendarId, blockCalendarId, viewerTimeZone, i18n],
  )
  const { occurrences, draggableByKey, segmentsByDate } = useCalendarOccurrences({
    events,
    externalEvents,
    range,
    viewerTimeZone,
    categories,
    filter: activeFilter,
    planPreview: planPreview.preview,
    draft: draftEvent,
    dragPreview,
    canEditEvent,
  })
  const undo = useUndo(features.undo, attempt)
  const mainRef = useRef<HTMLElement>(null)
  const pointerAnchor = usePointerAnchor(mainRef)
  const editor = useEventEditor({
    occurrences,
    canCreate,
    viewerTimeZone,
    linkedEvent,
    onLinkedEventDone: onOpenEventDone,
  })
  const shownEditor = editor.shown
  useLiveEvents({
    enabled: features.liveUpdates,
    calendarIds,
    onChange: ({ eventId, version, changedBy }) => {
      if (eventId === null || (changedBy !== null && changedBy === currentUserId)) return
      editor.noteRemoteChange({ eventId, version })
    },
  })

  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [shortcutHelp, setShortcutHelp] = useState<{ canSwitchCalendar: boolean } | null>(null)
  const tourScope = tour && features.tips && !readOnly ? tour.scope : null
  const [tourStart, setTourStart] = useState<'auto' | 'manual' | null>(() =>
    tourScope !== null && !readTourSeen(tourScope) ? 'auto' : null,
  )
  const closeTour = () => {
    if (tourScope !== null) writeTourSeen(tourScope)
    setTourStart(null)
  }
  const editorCalendarId = shownEditor
    ? (shownEditor.calendarId ?? shownEditor.occurrence?.calendarId ?? targetCalendarId)
    : null
  const attendeeCandidates = useAttendeeCandidates(loadAttendeeCandidates, editorCalendarId)
  const { checkOverlaps, checkPlanConflicts, planCalendarIds } = useOverlapChecks({
    eventRepository,
    calendarIds,
    editorCalendarId,
    externalEvents,
    viewerTimeZone,
    currentUserEmail,
    planning: taskSetup?.planning,
  })

  const createNow = () =>
    isTaskView ? taskEditor.openCreate() : editor.openCreate(view === 'day' ? anchor : today, now.getHours())
  const canCreateHere = isTaskView ? canCreateTasks : canCreate

  const isCreatingEvent = shownEditor !== null && !shownEditor.occurrence
  const isCreatingTask = taskEditor.shown !== null && !taskEditor.shown.task

  useEffect(() => {
    if (isCreatingEvent && canCreateTasks) preloadTaskModal()
  }, [isCreatingEvent, canCreateTasks])

  useEffect(() => {
    if (isCreatingTask && canCreate) preloadEventModal()
  }, [isCreatingTask, canCreate])

  const switchToTask = ({ title, date }: { title: string; date: string | null }) => {
    editor.close()
    taskEditor.openCreate({
      title,
      dueDate: date,
      calendarId: editorCalendarId && taskSetup?.access.canCreateIn(editorCalendarId) ? editorCalendarId : undefined,
    })
  }

  const switchToEvent = ({ title, date }: { title: string; date: string | null }) => {
    taskEditor.close()
    editor.openDraft({
      ...createEventInput(date ?? (view === 'day' ? anchor : today), now.getHours(), viewerTimeZone),
      title,
    })
  }

  const closeEditor = editor.close

  const print = async () => {
    const [{ buildPrintDocument }, { printDocument }] = await Promise.all([
      import('../utils/print.ts'),
      import('../utils/printDocument.ts'),
    ])
    printDocument(
      buildPrintDocument({
        title,
        subtitle,
        view,
        dates,
        occurrences,
        holidays,
        calendarName: (calendarId) => calendarNames.get(calendarId) ?? eventSources.get(calendarId)?.name,
        language: i18n.locale,
        format: i18n.format,
        texts: { allDay: i18n.m.events.allDay, empty: i18n.m.calendar.print.empty },
      }),
    )
  }

  const { openEdit: openTaskEdit } = taskEditor
  const planningDistribution = usePreferences().preferences.planningDistribution
  const replanTask = useCallback(
    async (taskId: string) => {
      if (!taskSetup || !taskRepository) return
      const open = await taskRepository.list({ calendarIds: taskSetup.calendarIds, completed: false })
      const task = open.find((entry) => entry.id === taskId)
      if (task) openTaskEdit(task, planningDistribution)
    },
    [taskSetup, taskRepository, openTaskEdit, planningDistribution],
  )

  const openSearchResult = (event: CalendarEvent, date: string) => {
    setIsSearchOpen(false)
    const occurrence = expandEvents(
      [event],
      addDaysToISODate(date, -ZONE_SHIFT_DAYS),
      addDaysToISODate(date, ZONE_SHIFT_DAYS),
      viewerTimeZone,
    ).find((candidate) => candidate.occurrenceDate === date)
    goToDate(occurrence?.startDate ?? date)
    if (occurrence) editor.openEdit(occurrence)
  }

  const duplicate = (input: EventInput) =>
    editor.duplicate(toDuplicateInput(input), i18n.m.events.duplicateNotice(input.title))

  const actions = useEventActions({
    events: eventData,
    undo,
    attempt,
    setError: setActionError,
    editedOccurrence: shownEditor?.occurrence,
    targetCalendarId,
    viewerTimeZone,
    closeEditor,
    goToDate,
    setDragPreview,
  })

  useEventDrag({
    containerRef: mainRef,
    enabled: canCreate && !planPreview.preview,
    occurrences: draggableByKey,
    onPreview: setDragPreview,
    onDrop: actions.drop,
  })

  const toggleTray = () => {
    setTrayOpen((current) => !current)
    setPlacingTask(null)
  }
  const pointPeriod = ({ remaining }: TrayTask, point: DragPoint) =>
    periodFrom(point.date, point.minutes, placedBlockMinutes(remaining))
  const createBlock = (task: Task, period: EventPeriod, moveDeadline: boolean) => {
    setIsPlacing(true)
    return attempt(async () => {
      if (moveDeadline && taskRepository)
        await taskRepository.update(task.id, { ...toTaskInput(task), ...deadlineFor(task, period) }, task.version)
      await eventData.createEvent(toPlacedBlockInput(task, period, viewerTimeZone), blockCalendarId)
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
    if (!taskSetup?.access.canEdit(task)) {
      setTaskDrop(null)
      setActionError(i18n.m.tasks.tray.deadline.notAllowed(task.title))
      return
    }
    setTaskDrop(null)
    setPendingPlacement({ task, period })
  }
  const formatWallTime = (date: string, time: string | null) =>
    time === null ? i18n.format.fullDay(date) : `${i18n.format.fullDay(date)}, ${i18n.format.time(timeToMinutes(time))}`

  const planTasksItem: CalendarMenuItem | null =
    canPlaceTasks && isTimeGrid
      ? {
          key: 'planTasks',
          group:
            menuItems?.find((item) => item.group)?.group ??
            i18n.m.calendar.menu.calendarGroup(
              calendarNames.get(targetCalendarId) ?? eventSources.get(targetCalendarId)?.name ?? '',
            ),
          label: i18n.m.tasks.tray.title,
          icon: <CheckIcon size={18} />,
          shortcut: features.shortcuts ? 'P' : undefined,
          badge: isTrayOpen ? i18n.m.calendar.menu.active : undefined,
          onSelect: toggleTray,
        }
      : null
  const withPlanTasksItem = planTasksItem ? insertIntoGroup(menuItems ?? [], planTasksItem) : menuItems

  const selectView = (wanted: CalendarView) => (views.includes(wanted) ? () => setView(wanted) : undefined)
  const rootElement = useRootElement()
  const clickControl = (selector: string) => () => {
    const control = rootElement.querySelector<HTMLElement>(selector)
    if (!control) return false
    control.click()
  }
  const focusedOccurrence = () => {
    const active = (rootElement.getRootNode() as Document | ShadowRoot).activeElement
    const key =
      active instanceof HTMLElement ? active.closest<HTMLElement>('[data-event-target]')?.dataset.eventTarget : null
    const occurrence = key ? occurrences.find((candidate) => candidate.occurrenceKey === key) : undefined
    return occurrence && !isPlanPreviewEvent(occurrence) && !isDraftEvent(occurrence) ? occurrence : null
  }
  const onFocusedEvent = (kind: 'open' | 'duplicate' | 'remove') => () => {
    const occurrence = focusedOccurrence()
    if (!occurrence) return false
    const allowed = getEventActions({
      occurrence,
      readOnly,
      canCreate,
      supportsMove: moveEvent !== undefined,
      canEditEvent,
      canMoveEvent,
      canDuplicate: features.duplicate,
    })
    setPeek(null)
    if (kind === 'open') editor.openEdit(occurrence)
    else if (kind === 'duplicate' && allowed.canDuplicate) duplicate(toOccurrenceInput(occurrence))
    else if (kind === 'remove' && allowed.canDelete) void actions.requestDelete(occurrence)
    else return false
  }
  const viewNumbers = Object.fromEntries(
    views.slice(0, 9).map((name, index) => [String(index + 1), () => setView(name)]),
  )
  const openSearch = features.search ? () => setIsSearchOpen(true) : undefined
  const openShortcutHelp = () =>
    setShortcutHelp({ canSwitchCalendar: rootElement.querySelector('.activeCalendarButton') !== null })

  useKeyboardShortcuts(
    features.shortcuts
      ? {
          ...viewNumbers,
          ArrowLeft: definition.isFixed ? undefined : previous,
          ArrowRight: definition.isFixed ? undefined : next,
          t: definition.isFixed ? undefined : goToToday,
          g: definition.isFixed ? undefined : clickControl('.headerTitleButton'),
          s: clickControl('.activeCalendarButton'),
          '/': openSearch,
          'mod+k': openSearch,
          n: canCreateHere ? createNow : undefined,
          f: hasCategories && !isTaskView ? () => setIsFilterOpen(true) : undefined,
          'mod+p': features.print && !isTaskView ? print : undefined,
          r: invalidate,
          e: onFocusedEvent('open'),
          'mod+d': onFocusedEvent('duplicate'),
          Delete: onFocusedEvent('remove'),
          Backspace: onFocusedEvent('remove'),
          Escape: planPreview.preview ? planPreview.end : placing ? () => setPlacingTask(null) : undefined,
          p: canPlaceTasks && isTimeGrid ? toggleTray : undefined,
          [VIEW_SHORTCUTS.day]: selectView('day'),
          [VIEW_SHORTCUTS.week]: selectView('week'),
          [VIEW_SHORTCUTS.month]: selectView('month'),
          [VIEW_SHORTCUTS.year]: selectView('year'),
          j: selectView('year'),
          [VIEW_SHORTCUTS.agenda]: selectView('agenda'),
          [VIEW_SHORTCUTS.tasks]: selectView('tasks'),
          'mod+z': undo.offer ? () => void undo.run() : undefined,
          '?': () => openShortcutHelp(),
        }
      : NO_SHORTCUTS,
  )

  useCalendarController({
    view,
    views,
    anchor,
    dates,
    today,
    now,
    viewerTimeZone,
    canCreate,
    editor,
    setView,
    goToDate,
    next,
    previous,
    goToToday,
    refresh: invalidate,
  })
  useEventNavigation(mainRef)
  useSwipeNavigation(mainRef, !definition.isFixed && !planPreview.preview, previous, next)

  const selectEvent = (occurrence: EventOccurrence) => {
    if (!isPlanPreviewEvent(occurrence) && !isDraftEvent(occurrence)) setPeek({ occurrence, anchor: pointerAnchor() })
  }
  const startCreate = (input: EventInput, isSingleSlot = false) => {
    if (!canCreate) return
    if (placing) {
      const { startDate, start, endDate, end } = input
      if (!input.allDay)
        placeTask(
          placing,
          isSingleSlot
            ? periodFrom(startDate, timeToMinutes(start), placedBlockMinutes(placing.remaining))
            : { startDate, start, endDate, end },
        )
      return
    }
    if (isPeerCalendarId(targetCalendarId)) editor.openDraft(input)
    else setQuickDraft({ input, anchor: pointerAnchor() })
  }
  const saveQuickDraft = (input: EventInput) => attempt(() => eventData.createEvent(input, targetCalendarId))
  const canCreateInView = canCreate && !planPreview.preview

  const ViewComponent = VIEW_COMPONENTS[view]

  return (
    <HolidaysContext value={holidays}>
      <ChatProvider access={chat} calendarIds={calendarIds}>
        <EventSourcesContext value={eventSources}>
          <CurrentUserEmailContext value={currentUserEmail}>
            <DraggingEventContext value={dragPreview?.occurrenceKey ?? null}>
              <CalendarHeader
                view={view}
                views={views}
                title={title}
                subtitle={subtitle}
                onViewChange={setView}
                navigation={definition.isFixed ? undefined : { onPrevious: previous, onNext: next, onToday: goToToday }}
                onSearch={features.search ? () => setIsSearchOpen(true) : undefined}
                onPrint={features.print && !isTaskView ? print : undefined}
                onFilter={hasCategories && !isTaskView ? () => setIsFilterOpen(true) : undefined}
                isFiltered={activeFilter !== null}
                onCreate={canCreateInView && !isTaskView ? createNow : undefined}
                context={headerContext}
                jump={
                  definition.isFixed
                    ? undefined
                    : { anchor, today, range: { from: dates[0], to: dates[dates.length - 1] }, onSelect: goToDate }
                }
                accessory={
                  planPreview.preview ? (
                    <TaskPlanPreviewActions
                      isSaving={planPreview.isSaving}
                      onSave={() => void planPreview.save()}
                      onCancel={planPreview.end}
                    />
                  ) : (
                    headerAccessory
                  )
                }
                menuItems={withPlanTasksItem}
                onShortcuts={features.shortcuts ? openShortcutHelp : undefined}
                onTour={tourScope !== null ? () => setTourStart('manual') : undefined}
              />

              {pendingPlacement && (
                <ConfirmModal
                  title={i18n.m.tasks.tray.deadline.title}
                  confirmLabel={i18n.m.tasks.tray.deadline.confirm}
                  pendingLabel={i18n.m.tasks.tray.deadline.pending}
                  tone="neutral"
                  onConfirm={async () => {
                    await createBlock(pendingPlacement.task, pendingPlacement.period, true)
                  }}
                  onClose={() => setPendingPlacement(null)}
                >
                  {i18n.m.tasks.tray.deadline.message(
                    pendingPlacement.task.title,
                    formatWallTime(pendingPlacement.task.dueDate ?? '', pendingPlacement.task.dueTime),
                    formatWallTime(pendingPlacement.period.endDate, pendingPlacement.period.end),
                  )}
                </ConfirmModal>
              )}

              {planPreview.preview && (
                <TaskPlanPreviewBar
                  preview={planPreview.preview}
                  isSaving={planPreview.isSaving}
                  onBack={planPreview.back}
                />
              )}
              <ErrorMessage message={error} className="textCenter" />
              <ErrorMessage message={actionError} className="textCenter" />

              <TasksProvider
                setup={taskSetup}
                range={range}
                today={today}
                categories={hasCategories ? categories : undefined}
                onCreateCategory={hasCategories && !readOnly ? createCategory : undefined}
                includeList={isTaskView || showTray}
                editor={taskEditor}
                onSwitchToEvent={canCreate ? switchToEvent : undefined}
                onPlanPreview={views.includes('week') || views.includes('day') ? planPreview.start : undefined}
                onUnsupported={markTasksUnsupported}
                onError={setActionError}
              >
                {showTray && (
                  <Suspense fallback={null}>
                    <CalendarTaskTray
                      scrollerRef={mainRef}
                      blockCalendarIds={blockCalendarIds}
                      placing={placing?.task ?? null}
                      isSaving={isPlacing}
                      isPaused={pendingPlacement !== null}
                      onPick={setPlacingTask}
                      onPreview={(item, point) =>
                        setTaskDrop(
                          point
                            ? { task: item.task, period: limitPeriod(pointPeriod(item, point), item.remaining) }
                            : null,
                        )
                      }
                      onDrop={(item, point) => placeTask(item, pointPeriod(item, point))}
                      onCancelDrag={() => setTaskDrop(null)}
                      onClose={toggleTray}
                    />
                  </Suspense>
                )}
                <main
                  ref={mainRef}
                  className="main scrollArea"
                  data-view={view}
                  data-placing={placing ? 'task' : undefined}
                >
                  <Suspense fallback={null}>
                    <ViewComponent
                      anchor={anchor}
                      dates={dates}
                      today={today}
                      currentMinutes={now.getHours() * MINUTES_PER_HOUR + now.getMinutes()}
                      segmentsByDate={segmentsByDate}
                      canCreate={canCreateInView}
                      onCreate={(date, hour) => startCreate(createEventInput(date, hour, viewerTimeZone), true)}
                      onCreateRange={({ first, last }) =>
                        startCreate(
                          createEventInputForSlots(first, last, viewerTimeZone),
                          first.date === last.date && first.hour === last.hour,
                        )
                      }
                      onCreateAllDay={(date) => startCreate(createAllDayEventInput(date))}
                      onEventSelect={selectEvent}
                      onShowDay={(date) => showView('day', date)}
                      onShowMonth={(date) => showView('month', date)}
                    />
                  </Suspense>
                </main>
              </TasksProvider>

              {peek && (
                <CalendarEventPeek
                  occurrence={peek.occurrence}
                  anchor={peek.anchor}
                  readOnly={readOnly}
                  canCreate={canCreate}
                  supportsMove={moveEvent !== undefined}
                  canEditEvent={canEditEvent}
                  canMoveEvent={canMoveEvent}
                  onOpen={() => {
                    setPeek(null)
                    editor.openEdit(peek.occurrence)
                  }}
                  onDuplicate={() => {
                    setPeek(null)
                    duplicate(toOccurrenceInput(peek.occurrence))
                  }}
                  onDelete={() => {
                    setPeek(null)
                    void actions.requestDelete(peek.occurrence)
                  }}
                  onClose={() => setPeek(null)}
                />
              )}

              {quickDraft && (
                <QuickCreate
                  draft={quickDraft.input}
                  anchor={quickDraft.anchor}
                  calendarName={
                    calendarIds.length > 1
                      ? (calendarNames.get(targetCalendarId) ?? eventSources.get(targetCalendarId)?.name)
                      : undefined
                  }
                  onTitleChange={(title) =>
                    setQuickDraft((current) => current && { ...current, input: { ...current.input, title } })
                  }
                  onApplyTemplate={(template) =>
                    setQuickDraft(
                      (current) =>
                        current && { ...current, input: applyEventTemplate(current.input, template.content) },
                    )
                  }
                  onSave={(title) => saveQuickDraft({ ...quickDraft.input, title })}
                  onMore={(title) => {
                    setQuickDraft(null)
                    editor.openDraft({ ...quickDraft.input, title })
                  }}
                  onClose={() => setQuickDraft(null)}
                />
              )}

              {shownEditor && editorCalendarId && (
                <CalendarEventEditor
                  key={shownEditor.occurrence?.occurrenceKey ?? 'new'}
                  editor={editor}
                  shown={shownEditor}
                  calendarId={editorCalendarId}
                  readOnly={readOnly}
                  canCreate={canCreate}
                  supportsMove={moveEvent !== undefined}
                  canEditEvent={canEditEvent}
                  canMoveEvent={canMoveEvent}
                  calendarChoices={calendarChoices}
                  calendarNames={calendarNames}
                  eventSources={eventSources}
                  categories={categories}
                  hasCategories={hasCategories}
                  canManageCategories={canManageCategories}
                  createCategory={createCategory}
                  checkOverlaps={checkOverlaps}
                  planConflicts={{
                    calendarIds: planCalendarIds,
                    check: checkPlanConflicts,
                    onReplan: (taskId) => void replanTask(taskId),
                  }}
                  attendeeCandidates={attendeeCandidates}
                  currentUserEmail={currentUserEmail}
                  respond={respond}
                  setReminders={setReminders}
                  canSetVisibility={canSetVisibility}
                  isHistoryAvailable={isHistoryAvailable}
                  chat={chat}
                  onSwitchToTask={canCreateTasks ? switchToTask : undefined}
                  onSave={(...args) => actions.save(editorCalendarId, ...args)}
                  onDelete={actions.requestDelete}
                  onDuplicate={duplicate}
                />
              )}

              {isFilterOpen && (
                <CategoryFilterModal
                  categories={categories}
                  calendarNames={calendarNames}
                  value={activeFilter}
                  onChange={setCategoryFilter}
                  onClose={() => setIsFilterOpen(false)}
                />
              )}

              {shortcutHelp && features.shortcuts && (
                <Suspense fallback={null}>
                  <ShortcutHelp
                    views={views}
                    canNavigate={!definition.isFixed}
                    canCreate={canCreateHere}
                    hasSearch={features.search}
                    hasUndo={features.undo}
                    hasFilter={hasCategories && !isTaskView}
                    hasPrint={features.print && !isTaskView}
                    canSwitchCalendar={shortcutHelp.canSwitchCalendar}
                    hasDuplicate={features.duplicate && canCreate}
                    canPlanTasks={canPlaceTasks && isTimeGrid}
                    onClose={() => setShortcutHelp(null)}
                  />
                </Suspense>
              )}

              {tourStart && tourScope !== null && (
                <Suspense fallback={null}>
                  <OnboardingTour options={tourOptions} focusOnStart={tourStart === 'manual'} onClose={closeTour} />
                </Suspense>
              )}

              {isSearchOpen && features.search && (
                <Suspense fallback={null}>
                  <EventSearchModal
                    calendarIds={calendarIds}
                    today={today}
                    onSelect={openSearchResult}
                    onClose={() => setIsSearchOpen(false)}
                  />
                </Suspense>
              )}

              {actions.pendingDrop && (
                <RecurrenceScopeModal
                  options={actions.pendingDrop.options}
                  onSelect={(scope) => {
                    const { occurrence, period } = actions.pendingDrop!
                    void actions.saveDrop(occurrence, period, scope)
                  }}
                  onClose={actions.cancelDrop}
                />
              )}

              {actions.eventToDelete && (
                <DeleteEventModal
                  occurrence={actions.eventToDelete}
                  onConfirm={(scope) => actions.removeEvent(actions.eventToDelete!, scope)}
                  onClose={actions.cancelDelete}
                  movesToTrash={features.trash && Boolean(eventRepository.restore)}
                />
              )}
              {undo.offer && (
                <UndoNotice
                  key={undo.offer.id}
                  message={undo.offer.message}
                  onUndo={() => void undo.run()}
                  onDismiss={undo.dismiss}
                />
              )}
            </DraggingEventContext>
          </CurrentUserEmailContext>
        </EventSourcesContext>
      </ChatProvider>
    </HolidaysContext>
  )
}
