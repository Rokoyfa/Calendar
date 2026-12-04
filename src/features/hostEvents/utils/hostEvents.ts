import { parseCalendarEvent, type CalendarEvent } from '../../../domain/event.ts'
import { parseList } from '../../../utils/parse.ts'
import { externalCalendarId } from '../../external/index.ts'

export const HOST_EVENTS_CALENDAR_ID = externalCalendarId('host')

export const HOST_EVENTS_CHANGED = 'hostEvents.changed'

export const HOST_EVENTS_COLOR = '#8b5cf6'

const prefixed = (id: string) => `${HOST_EVENTS_CALENDAR_ID}:${id}`

const toHostEvent = (event: CalendarEvent): CalendarEvent => ({
  ...event,
  id: prefixed(event.id),
  calendarId: HOST_EVENTS_CALENDAR_ID,
  seriesId: event.seriesId === null ? null : prefixed(event.seriesId),
  categoryIds: [],
  builtinCategories: [],
  reminders: [],
  attendees: [],
  taskId: null,
  request: null,
  createdBy: null,
  attachmentCount: 0,
})

export const parseHostEvents = (value: unknown): CalendarEvent[] =>
  parseList(value, (entry) => {
    const event = parseCalendarEvent(entry)
    return event ? toHostEvent(event) : null
  })
