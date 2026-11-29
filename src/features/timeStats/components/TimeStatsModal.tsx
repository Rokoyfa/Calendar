import { useCallback, useMemo, useState, type CSSProperties } from 'react'
import { IconButton } from '../../../components/IconButton.tsx'
import { ChevronLeftIcon, ChevronRightIcon } from '../../../components/Icons.tsx'
import { Modal } from '../../../components/Modal.tsx'
import { SegmentedControl } from '../../../components/SegmentedControl.tsx'
import { ErrorMessage } from '../../../components/StatusMessage.tsx'
import { TextButton } from '../../../components/TextButton.tsx'
import { useViewerTimeZone } from '../../../context/TimeZoneContext.ts'
import { BUILTIN_CATEGORIES, type Category } from '../../../domain/category.ts'
import { expandEvents, getEventColorAttributes, type EventColor } from '../../../domain/event.ts'
import { useAsyncResource } from '../../../hooks/useAsyncResource.ts'
import { useI18n } from '../../../i18n/index.ts'
import { fromISODate } from '../../../utils/date.ts'
import { fromInstant } from '../../../utils/timeZone.ts'
import { useStorage } from '../../storage/index.ts'
import {
  computeTaskStats,
  computeTimeStats,
  periodRange,
  shiftAnchor,
  sortedEntries,
  STATS_PERIODS,
  type CategoryKey,
  type StatsPeriod,
  type TaskStats,
} from '../utils/timeStats.ts'

export type StatsCalendar = { id: string; name: string; color: EventColor }

export type TimeStatsModalProps = {
  calendars: readonly StatsCalendar[]
  onClose: () => void
}

type Loaded = {
  events: Awaited<ReturnType<ReturnType<typeof useStorage>['events']['list']>>
  categories: Category[]
  tasks: Parameters<typeof computeTaskStats>[0] | null
}

const EMPTY: Loaded = { events: [], categories: [], tasks: null }

type Row = { key: string; label: string; minutes: number; color?: EventColor }

function BarList({ title, rows, total }: { title: string; rows: readonly Row[]; total: number }) {
  const { m, format } = useI18n()
  const max = Math.max(1, ...rows.map((row) => row.minutes))
  const percent = new Intl.NumberFormat(format.locale, { style: 'percent', maximumFractionDigits: 0 })
  return (
    <section className="statsSection" aria-label={title}>
      <h3 className="formSubtitle">{title}</h3>
      <ul className="statsBars">
        {rows.map((row) => {
          const color = getEventColorAttributes(row.color ?? 'blue', 'statsBarFill')
          return (
            <li key={row.key} className="statsBar">
              <span className="statsBarLabel">{row.label}</span>
              <span className="statsBarTrack" aria-hidden="true">
                <span
                  className={color.className}
                  style={{ ...color.style, width: `${(row.minutes / max) * 100}%` } as CSSProperties}
                />
              </span>
              <span
                className="statsBarValue"
                title={m.timeStats.share(percent.format(row.minutes / Math.max(total, 1)))}
              >
                {format.effort(row.minutes)}
              </span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export function TimeStatsModal({ calendars, onClose }: TimeStatsModalProps) {
  const i18n = useI18n()
  const { m, format } = i18n
  const text = m.timeStats
  const viewerTimeZone = useViewerTimeZone()
  const storage = useStorage()
  const [openedAt] = useState(() => Date.now())
  const today = fromInstant(openedAt, viewerTimeZone).date
  const [period, setPeriod] = useState<StatsPeriod>('week')
  const [anchor, setAnchor] = useState(today)
  const range = useMemo(() => periodRange(period, anchor, format.firstDay), [period, anchor, format.firstDay])
  const calendarIds = useMemo(() => calendars.map(({ id }) => id), [calendars])
  const { events, categories: categoryRepository, tasks: taskRepository, version } = storage

  const load = useCallback(async (): Promise<Loaded> => {
    const [listed, categories, tasks] = await Promise.all([
      events.list({ from: range.from, to: range.to, calendarIds }),
      categoryRepository ? categoryRepository.list(calendarIds) : Promise.resolve([]),
      taskRepository ? taskRepository.list({ calendarIds, completed: true }) : Promise.resolve(null),
    ])
    return { events: listed, categories, tasks }
  }, [events, categoryRepository, taskRepository, calendarIds, range])
  const { data, error, isLoading } = useAsyncResource(load, EMPTY, version)

  const occurrences = useMemo(
    () => expandEvents(data.events, range.from, range.to, viewerTimeZone),
    [data.events, range, viewerTimeZone],
  )
  const stats = useMemo(() => computeTimeStats(occurrences, period, range), [occurrences, period, range])
  const taskStats = useMemo<TaskStats | null>(
    () =>
      data.tasks
        ? computeTaskStats(
            data.tasks,
            occurrences.filter((occurrence) => occurrence.taskId),
            range,
            (instant) => fromInstant(Date.parse(instant), viewerTimeZone).date,
          )
        : null,
    [data.tasks, occurrences, range, viewerTimeZone],
  )

  const calendarById = new Map(calendars.map((calendar) => [calendar.id, calendar]))
  const categoryNames = new Map(data.categories.map((category) => [category.id, category.name]))
  const categoryLabel = (key: CategoryKey) => {
    if (key === 'none') return text.uncategorized
    const [kind, id] = key.split(':') as ['builtin' | 'custom', string]
    if (kind === 'builtin')
      return (BUILTIN_CATEGORIES as readonly string[]).includes(id)
        ? m.events.categories.builtin[id as (typeof BUILTIN_CATEGORIES)[number]]
        : id
    return categoryNames.get(id) ?? text.uncategorized
  }
  const calendarRows: Row[] = sortedEntries(stats.byCalendar).map(([id, minutes]) => ({
    key: id,
    label: calendarById.get(id)?.name ?? id,
    color: calendarById.get(id)?.color,
    minutes,
  }))
  const categoryRows: Row[] = sortedEntries(stats.byCategory).map(([key, minutes]) => ({
    key,
    label: categoryLabel(key),
    minutes,
  }))
  const bucketRows: Row[] = stats.buckets.map(({ key, minutes }) => ({
    key,
    label:
      period === 'year'
        ? format.monthName(`${key}-01`)
        : `${format.shortWeekday(fromISODate(key))}, ${format.shortDay(key)}`,
    minutes,
  }))
  const title =
    period === 'week'
      ? text.range(format.shortDay(range.from), format.shortDay(range.to))
      : period === 'month'
        ? format.monthYear(range.from)
        : range.from.slice(0, 4)
  const isCurrent = today >= range.from && today <= range.to

  return (
    <Modal title={text.title} size="large" onClose={onClose}>
      <div className="formSection timeStats" aria-busy={isLoading}>
        <SegmentedControl
          label={text.period}
          value={period}
          options={STATS_PERIODS.map((value) => ({ value, label: text.periods[value] }))}
          onChange={setPeriod}
        />
        <div className="bookingWeek">
          <IconButton label={text.previous} onClick={() => setAnchor(shiftAnchor(period, anchor, -1))}>
            <ChevronLeftIcon size={18} />
          </IconButton>
          <h3 className="bookingWeekTitle">{title}</h3>
          <IconButton label={text.next} onClick={() => setAnchor(shiftAnchor(period, anchor, 1))}>
            <ChevronRightIcon size={18} />
          </IconButton>
        </div>
        {!isCurrent && (
          <div className="buttonRow">
            <TextButton onClick={() => setAnchor(today)}>{text.today}</TextButton>
          </div>
        )}
        <ErrorMessage message={error} />
        {isLoading ? (
          <p className="emptyHint">{m.common.loading}</p>
        ) : (
          <>
            <dl className="statsTiles">
              <div className="statsTile">
                <dt>{text.total}</dt>
                <dd>{format.effort(stats.totalMinutes)}</dd>
              </div>
              <div className="statsTile">
                <dt>{text.events}</dt>
                <dd>{stats.eventCount}</dd>
              </div>
              <div className="statsTile">
                <dt>{text.perDay}</dt>
                <dd>{format.effort(stats.activeDays ? Math.round(stats.totalMinutes / stats.activeDays) : 0)}</dd>
              </div>
              <div className="statsTile">
                <dt>{text.allDay}</dt>
                <dd>{stats.allDayCount}</dd>
              </div>
            </dl>
            {stats.totalMinutes === 0 ? (
              <p className="emptyHint">{text.empty}</p>
            ) : (
              <>
                {calendars.length > 1 && (
                  <BarList title={text.byCalendar} rows={calendarRows} total={stats.totalMinutes} />
                )}
                <BarList title={text.byCategory} rows={categoryRows} total={stats.totalMinutes} />
                <BarList
                  title={period === 'year' ? text.byMonth : text.byDay}
                  rows={bucketRows}
                  total={stats.totalMinutes}
                />
              </>
            )}
            {taskStats && (
              <section className="statsSection">
                <h3 className="formSubtitle">{text.tasks}</h3>
                <p>{text.tasksDone(taskStats.completed)}</p>
                {taskStats.estimatedMinutes > 0 && (
                  <p className="formHint">{text.tasksEstimate(format.effort(taskStats.estimatedMinutes))}</p>
                )}
                {taskStats.plannedMinutes > 0 && (
                  <p className="formHint">{text.tasksPlanned(format.effort(taskStats.plannedMinutes))}</p>
                )}
              </section>
            )}
            <p className="formHint">{text.hint}</p>
          </>
        )}
      </div>
    </Modal>
  )
}
