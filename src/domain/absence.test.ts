import { describe, expect, it } from 'vitest'
import { getAbsenceLastDay, getAbsenceUntil, isAbsentAt, parseAbsence } from './absence.ts'

const ZONE = 'Europe/Berlin'

describe('absence', () => {
  it('ends after the last absent day in the user time zone', () => {
    expect(getAbsenceUntil('day', '2026-12-04', '', ZONE)).toBe('2026-12-04T23:00:00.000Z')
    expect(getAbsenceUntil('week', '2026-12-04', '', ZONE)).toBe('2026-12-10T23:00:00.000Z')
    expect(getAbsenceUntil('date', '2026-12-04', '2026-12-24', ZONE)).toBe('2026-12-24T23:00:00.000Z')
    expect(getAbsenceUntil('open', '2026-12-04', '', ZONE)).toBeNull()
  })

  it('names the last absent day', () => {
    expect(getAbsenceLastDay({ until: '2026-12-10T23:00:00.000Z' }, ZONE)).toBe('2026-12-10')
    expect(getAbsenceLastDay({ until: null }, ZONE)).toBeNull()
  })

  it('checks whether an absence covers a time', () => {
    const absence = { until: '2026-12-10T23:00:00.000Z' }
    expect(isAbsentAt(absence, Date.parse('2026-12-10T22:00:00Z'))).toBe(true)
    expect(isAbsentAt(absence, Date.parse('2026-12-11T08:00:00Z'))).toBe(false)
    expect(isAbsentAt({ until: null }, Date.parse('2030-01-01T00:00:00Z'))).toBe(true)
    expect(isAbsentAt(null, 0)).toBe(false)
  })

  it('reads only valid absences', () => {
    expect(parseAbsence({ until: null })).toEqual({ until: null })
    expect(parseAbsence({ until: '2026-12-10T23:00:00.000Z' })).toEqual({ until: '2026-12-10T23:00:00.000Z' })
    expect(parseAbsence({ until: 'soon' })).toBeNull()
    expect(parseAbsence(null)).toBeNull()
  })
})
