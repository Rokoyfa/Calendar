import { describe, expect, it } from 'vitest'
import { getZoneHours } from './zoneHours.ts'

describe('zone hours', () => {
  it('shifts each hour row into the second time zone', () => {
    const hours = getZoneHours('2026-12-07', 'Europe/Berlin', 'America/New_York')
    expect(hours).toHaveLength(24)
    expect(hours[0]).toBe(18 * 60)
    expect(hours[15]).toBe(9 * 60)
  })

  it('keeps half hour offsets', () => {
    expect(getZoneHours('2026-12-07', 'Europe/Berlin', 'Asia/Kolkata')[9]).toBe(13 * 60 + 30)
  })

  it('follows daylight saving on the shown date', () => {
    expect(getZoneHours('2026-03-20', 'Europe/Berlin', 'America/New_York')[15]).toBe(10 * 60)
    expect(getZoneHours('2026-04-20', 'Europe/Berlin', 'America/New_York')[15]).toBe(9 * 60)
  })
})
