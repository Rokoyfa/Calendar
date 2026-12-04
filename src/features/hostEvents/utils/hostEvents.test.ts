import { describe, expect, it } from 'vitest'
import { HOST_EVENTS_CALENDAR_ID, parseHostEvents } from './hostEvents.ts'

const base = {
  calendarId: 'host',
  title: 'Stream',
  startDate: '2026-12-04',
  start: '20:00',
  endDate: '2026-12-04',
  end: '22:00',
  description: '',
  color: '#8b5cf6',
}

describe('parseHostEvents', () => {
  it('places host events in their own read-only source and keeps series links', () => {
    const [master, detached] = parseHostEvents([
      {
        ...base,
        id: 'a',
        recurrence: {
          frequency: 'weekly',
          interval: 1,
          weekdays: [4],
          monthlyMode: 'dayOfMonth',
          until: null,
          count: null,
        },
        excludedDates: ['2026-12-18'],
        reminders: [30],
        attendees: [{ email: 'x@example.com', name: '', status: 'accepted' }],
      },
      {
        ...base,
        id: 'a:2026-12-18',
        startDate: '2026-12-18',
        endDate: '2026-12-18',
        seriesId: 'a',
        originalDate: '2026-12-18',
      },
    ])
    expect(master).toMatchObject({
      id: `${HOST_EVENTS_CALENDAR_ID}:a`,
      calendarId: HOST_EVENTS_CALENDAR_ID,
      reminders: [],
      attendees: [],
    })
    expect(detached).toMatchObject({ seriesId: `${HOST_EVENTS_CALENDAR_ID}:a`, originalDate: '2026-12-18' })
  })

  it('skips invalid entries', () => {
    expect(parseHostEvents([{ id: 'x' }, 'nope'])).toEqual([])
    expect(parseHostEvents(null)).toEqual([])
  })
})
