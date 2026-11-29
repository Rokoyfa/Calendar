import { describe, expect, it } from 'vitest'
import {
  computeTaskStats,
  computeTimeStats,
  minutesByDay,
  periodRange,
  shiftAnchor,
  sortedEntries,
} from './timeStats.ts'

const event = (overrides: Partial<Parameters<typeof minutesByDay>[0]> = {}) => ({
  id: 'e1',
  calendarId: 'c1',
  startDate: '2026-12-01',
  start: '09:00',
  endDate: '2026-12-01',
  end: '10:30',
  allDay: false,
  categoryIds: [],
  builtinCategories: [],
  ...overrides,
})

describe('time statistics', () => {
  it('works out periods', () => {
    expect(periodRange('week', '2026-12-03', 1)).toEqual({ from: '2026-11-30', to: '2026-12-06' })
    expect(periodRange('week', '2026-12-03', 0)).toEqual({ from: '2026-11-29', to: '2026-12-05' })
    expect(periodRange('month', '2026-02-10', 1)).toEqual({ from: '2026-02-01', to: '2026-02-28' })
    expect(periodRange('year', '2026-07-10', 1)).toEqual({ from: '2026-01-01', to: '2026-12-31' })
    expect(shiftAnchor('month', '2026-01-31', 1)).toBe('2026-02-01')
    expect(shiftAnchor('year', '2026-07-10', -1)).toBe('2025-01-01')
  })

  it('splits events over midnight and clips them to the period', () => {
    const night = event({ startDate: '2026-11-30', start: '22:00', endDate: '2026-12-01', end: '02:00' })
    expect(minutesByDay(night, { from: '2026-12-01', to: '2026-12-31' })).toEqual(new Map([['2026-12-01', 120]]))
    expect(minutesByDay(event({ allDay: true }), { from: '2026-12-01', to: '2026-12-01' }).size).toBe(0)
  })

  it('sums up by calendar, category and day', () => {
    const stats = computeTimeStats(
      [
        event({ builtinCategories: ['work'] }),
        event({ id: 'e2', calendarId: 'c2', startDate: '2026-12-02', endDate: '2026-12-02', categoryIds: ['k1'] }),
        event({ id: 'e3', allDay: true }),
      ],
      'week',
      { from: '2026-11-30', to: '2026-12-06' },
    )
    expect(stats.totalMinutes).toBe(180)
    expect(stats.eventCount).toBe(2)
    expect(stats.allDayCount).toBe(1)
    expect(stats.activeDays).toBe(2)
    expect(sortedEntries(stats.byCalendar)).toEqual([
      ['c1', 90],
      ['c2', 90],
    ])
    expect(stats.byCategory.get('builtin:work')).toBe(90)
    expect(stats.byCategory.get('custom:k1')).toBe(90)
    expect(stats.buckets).toHaveLength(7)
    expect(stats.buckets[1]).toEqual({ key: '2026-12-01', minutes: 90 })
  })

  it('groups a year by month', () => {
    const stats = computeTimeStats([event()], 'year', { from: '2026-01-01', to: '2026-12-31' })
    expect(stats.buckets).toHaveLength(12)
    expect(stats.buckets[11]).toEqual({ key: '2026-12', minutes: 90 })
  })

  it('counts done tasks and planned blocks', () => {
    const stats = computeTaskStats(
      [
        { completedAt: '2026-12-02T10:00:00.000Z', estimateMinutes: 60 },
        { completedAt: '2026-11-02T10:00:00.000Z', estimateMinutes: 30 },
        { completedAt: null, estimateMinutes: 120 },
      ],
      [event()],
      { from: '2026-11-30', to: '2026-12-06' },
      (instant) => instant.slice(0, 10),
    )
    expect(stats).toEqual({ completed: 1, estimatedMinutes: 60, plannedMinutes: 90 })
  })
})
