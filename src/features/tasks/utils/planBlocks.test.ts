import { describe, expect, it } from 'vitest'
import {
  deadlineFor,
  isAfterDeadline,
  limitPeriod,
  periodFrom,
  placedBlockMinutes,
  remainingMinutes,
} from './planBlocks.ts'

describe('placing task blocks', () => {
  it('counts the effort that is still open', () => {
    expect(remainingMinutes({ estimateMinutes: 180 }, 120)).toBe(60)
    expect(remainingMinutes({ estimateMinutes: 180 }, 240)).toBe(0)
    expect(remainingMinutes({ estimateMinutes: null }, 60)).toBeNull()
    expect(placedBlockMinutes(180)).toBe(180)
    expect(placedBlockMinutes(600)).toBe(240)
    expect(placedBlockMinutes(null)).toBe(60)
  })

  it('shortens a chosen range to the open effort', () => {
    const range = { startDate: '2026-12-01', start: '09:00', endDate: '2026-12-01', end: '13:00' }
    expect(limitPeriod(range, 90)).toEqual({ ...range, end: '10:30' })
    expect(limitPeriod(range, null)).toBe(range)
    expect(limitPeriod(range, 300)).toBe(range)
  })

  it('finds blocks that end after the due date', () => {
    const block = periodFrom('2026-12-01', 22 * 60, 120)
    expect(block).toEqual({ startDate: '2026-12-01', start: '22:00', endDate: '2026-12-02', end: '00:00' })
    expect(isAfterDeadline({ dueDate: '2026-12-01', dueTime: null }, block)).toBe(false)
    expect(isAfterDeadline({ dueDate: '2026-12-01', dueTime: '23:00' }, block)).toBe(true)
    expect(isAfterDeadline({ dueDate: null, dueTime: null }, block)).toBe(false)
    expect(isAfterDeadline({ dueDate: '2026-11-30', dueTime: null }, periodFrom('2026-12-01', 60, 30))).toBe(true)
  })

  it('moves the due date to the end of the block', () => {
    expect(deadlineFor({ dueTime: '12:00' }, periodFrom('2026-12-03', 14 * 60, 90))).toEqual({
      dueDate: '2026-12-03',
      dueTime: '15:30',
    })
    expect(deadlineFor({ dueTime: null }, periodFrom('2026-12-03', 14 * 60, 90))).toEqual({
      dueDate: '2026-12-03',
      dueTime: null,
    })
    expect(deadlineFor({ dueTime: '08:00' }, periodFrom('2026-12-03', 22 * 60, 120))).toEqual({
      dueDate: '2026-12-03',
      dueTime: null,
    })
  })
})
