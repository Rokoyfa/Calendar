import { describe, expect, it } from 'vitest'
import { createAllDayEventInput, createEventInputForSlots } from '../../../domain/event.ts'
import type { TaskInput } from '../../tasks/index.ts'
import {
  applyEventTemplate,
  applyTaskTemplate,
  isTemplateNameTaken,
  parseTemplate,
  toEventTemplateContent,
  toTaskTemplateContent,
} from './template.ts'

const timed = (fields = {}) => ({
  ...createEventInputForSlots({ date: '2026-11-30', hour: 14 }, { date: '2026-11-30', hour: 14 }, 'Europe/Berlin'),
  ...fields,
})

const task = (fields: Partial<TaskInput> = {}): TaskInput => ({
  title: '',
  notes: '',
  dueDate: null,
  dueTime: null,
  estimateMinutes: null,
  status: 'open',
  priority: 'normal',
  categoryIds: [],
  builtinCategories: [],
  checklist: [],
  assigneeId: null,
  recurrence: null,
  seriesDate: null,
  seriesTime: null,
  ...fields,
})

describe('event templates', () => {
  it('stores duration and details but no date', () => {
    const content = toEventTemplateContent(
      timed({ title: ' Jour fixe ', end: '15:30', location: 'Raum 2', reminders: [15, 15, 5], color: 'red' }),
    )
    expect(content).toEqual({
      title: 'Jour fixe',
      durationMinutes: 90,
      allDay: false,
      location: 'Raum 2',
      description: '',
      color: 'red',
      visibility: 'private',
      builtinCategories: [],
      reminders: [5, 15],
    })
  })

  it('measures durations across midnight and clamps them', () => {
    expect(toEventTemplateContent(timed({ start: '23:00', endDate: '2026-12-01', end: '01:00' })).durationMinutes).toBe(
      120,
    )
    expect(toEventTemplateContent(timed({ endDate: '2026-12-03' })).durationMinutes).toBe(1440)
    expect(toEventTemplateContent(createAllDayEventInput('2026-11-30')).durationMinutes).toBeNull()
  })

  it('keeps the start and applies the duration', () => {
    const content = toEventTemplateContent(timed({ title: 'Sport', start: '18:00', end: '19:15', color: 'green' }))
    const applied = applyEventTemplate(timed({ start: '23:30', end: '00:30', endDate: '2026-12-01' }), content)
    expect(applied).toMatchObject({
      title: 'Sport',
      startDate: '2026-11-30',
      start: '23:30',
      endDate: '2026-12-01',
      end: '00:45',
      allDay: false,
      color: 'green',
      timeZone: 'Europe/Berlin',
    })
  })

  it('turns all-day drafts into timed events and back', () => {
    const timedContent = toEventTemplateContent(timed({ end: '14:30' }))
    expect(applyEventTemplate(createAllDayEventInput('2026-11-30'), timedContent)).toMatchObject({
      allDay: false,
      start: '09:00',
      end: '09:30',
      endDate: '2026-11-30',
    })
    const allDayContent = toEventTemplateContent(createAllDayEventInput('2026-11-01', '2026-11-03'))
    expect(applyEventTemplate(timed(), allDayContent)).toMatchObject({
      allDay: true,
      start: '00:00',
      end: '00:00',
      endDate: '2026-11-30',
      timeZone: null,
    })
  })

  it('keeps typed text when the template leaves it empty', () => {
    const content = toEventTemplateContent(timed())
    expect(applyEventTemplate(timed({ title: 'Eigener Titel', location: 'Hier' }), content)).toMatchObject({
      title: 'Eigener Titel',
      location: 'Hier',
    })
  })
})

describe('task templates', () => {
  it('stores the due date relative to today', () => {
    const content = toTaskTemplateContent(
      task({
        title: 'Monatsabschluss',
        dueDate: '2026-12-05',
        estimateMinutes: 90,
        priority: 'high',
        checklist: [
          { id: 'a', title: 'Belege', done: true },
          { title: ' ', done: false },
        ],
      }),
      '2026-11-30',
    )
    expect(content).toEqual({
      title: 'Monatsabschluss',
      notes: '',
      estimateMinutes: 90,
      priority: 'high',
      builtinCategories: [],
      checklist: ['Belege'],
      dueInDays: 5,
    })
    expect(toTaskTemplateContent(task({ dueDate: '2026-11-01' }), '2026-11-30').dueInDays).toBe(0)
  })

  it('applies a fresh checklist and the due date', () => {
    const applied = applyTaskTemplate(
      task({ title: 'Alt' }),
      {
        title: 'Neu',
        notes: 'Notiz',
        estimateMinutes: null,
        priority: 'urgent',
        builtinCategories: ['work'],
        checklist: ['Eins', 'Zwei'],
        dueInDays: 3,
      },
      '2026-12-30',
    )
    expect(applied).toMatchObject({
      title: 'Neu',
      notes: 'Notiz',
      priority: 'urgent',
      builtinCategories: ['work'],
      checklist: [
        { title: 'Eins', done: false },
        { title: 'Zwei', done: false },
      ],
      dueDate: '2027-01-02',
    })
  })
})

describe('parseTemplate', () => {
  it('drops broken templates and repairs content', () => {
    expect(parseTemplate({ id: 't', kind: 'note', name: 'X', content: {} })).toBeNull()
    expect(parseTemplate({ id: 't', kind: 'event', name: '  ', content: {} })).toBeNull()
    expect(
      parseTemplate({
        id: 't',
        kind: 'event',
        name: 'X',
        content: { durationMinutes: 2, color: 'pink', reminders: 'x' },
      }),
    ).toMatchObject({ content: { durationMinutes: 60, color: null, reminders: [] } })
    expect(
      parseTemplate({ id: 't', kind: 'task', name: 'Y', content: { priority: 'x', dueInDays: 400 } }),
    ).toMatchObject({ content: { priority: 'normal', dueInDays: null } })
  })

  it('compares names per kind without case and accents', () => {
    const templates = [parseTemplate({ id: 'a', kind: 'event', name: 'Meeting', content: {} })!]
    expect(isTemplateNameTaken(templates, 'event', ' meeting ')).toBe(true)
    expect(isTemplateNameTaken(templates, 'task', 'Meeting')).toBe(false)
    expect(isTemplateNameTaken(templates, 'event', 'Meeting', 'a')).toBe(false)
    expect(isTemplateNameTaken(templates, 'event', 'Méeting')).toBe(true)
  })
})
