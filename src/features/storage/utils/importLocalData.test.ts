import { describe, expect, it } from 'vitest'
import type { Category } from '../../../domain/category.ts'
import { createEventInput, newEventMeta, type CalendarEvent, type EventInput } from '../../../domain/event.ts'
import { AppError } from '../../../utils/appError.ts'
import type { Task, TaskInput } from '../../tasks/index.ts'
import type { Template, TemplateInput } from '../../templates/index.ts'
import { emptyProgress, importLocalData, parseProgress, type ImportTarget, type LocalData } from './importLocalData.ts'

const event = (id: string, fields: Partial<CalendarEvent> = {}): CalendarEvent => ({
  ...createEventInput('2026-12-01', 9, 'Europe/Berlin'),
  ...newEventMeta(),
  id,
  calendarId: 'personal',
  title: id,
  ...fields,
})

const task = (id: string, fields: Partial<Task> = {}): Task => ({
  id,
  calendarId: 'personal',
  title: id,
  notes: '',
  dueDate: null,
  dueTime: null,
  estimateMinutes: null,
  status: 'open',
  priority: 'normal',
  categoryIds: [],
  builtinCategories: [],
  checklist: [],
  assignee: null,
  completedAt: null,
  completedBy: null,
  createdBy: null,
  createdAt: '',
  updatedAt: '',
  version: 1,
  recurrence: null,
  seriesDate: null,
  seriesTime: null,
  ...fields,
})

const template = (id: string, name: string): Template => ({
  id,
  kind: 'task',
  name,
  createdAt: '',
  updatedAt: '',
  content: {
    title: name,
    notes: '',
    estimateMinutes: null,
    priority: 'normal',
    builtinCategories: [],
    checklist: [],
    dueInDays: null,
  },
})

const createTarget = (existing: { categories?: Category[]; templateNames?: string[] } = {}) => {
  const created = {
    events: [] as EventInput[],
    tasks: [] as TaskInput[],
    categories: [] as string[],
    templates: [] as TemplateInput[],
    colors: [] as string[],
  }
  let failEventsAfter = Number.POSITIVE_INFINITY
  const names = new Set(existing.templateNames ?? [])
  const target: ImportTarget = {
    events: {
      list: async () => [],
      listSeries: async () => [],
      create: async (_calendarId, input) => {
        if (created.events.length >= failEventsAfter) throw new AppError('serverError')
        created.events.push(input)
        return event(`remote-event-${created.events.length}`)
      },
      update: async () => event('x'),
      remove: async () => {},
    },
    colors: {
      list: async () => [],
      add: async (color) => {
        created.colors.push(color)
        return []
      },
      remove: async () => [],
    },
    tasks: {
      list: async () => [],
      create: async (_calendarId, input) => {
        created.tasks.push(input)
        return task(`remote-task-${created.tasks.length}`)
      },
      update: async () => task('x'),
      setStatus: async () => task('x'),
      setChecklistItem: async () => task('x'),
      move: async () => task('x'),
      remove: async () => {},
    },
    categories: {
      list: async () => existing.categories ?? [],
      create: async (calendarId, name) => {
        created.categories.push(name)
        return { id: `remote-category-${created.categories.length}`, calendarId, name }
      },
      rename: async (id, name) => ({ id, calendarId: 'personal', name }),
      remove: async () => {},
    },
    templates: {
      list: async () => [],
      create: async (input) => {
        if (names.has(input.name)) throw new AppError('templateExists')
        names.add(input.name)
        created.templates.push(input)
        return { ...template('t', input.name), ...input } as Template
      },
      rename: async () => template('t', 'x'),
      remove: async () => {},
    },
  }
  return { target, created, failAfter: (count: number) => (failEventsAfter = count) }
}

const data: LocalData = {
  categories: [
    { id: 'c1', calendarId: 'personal', name: 'Sport' },
    { id: 'c2', calendarId: 'personal', name: 'Haushalt' },
  ],
  tasks: [
    task('t1', { categoryIds: ['c2'], checklist: [{ id: 'i1', title: 'Punkt', done: true }] }),
    task('t2', {
      status: 'done',
      completedAt: '2026-11-01T10:00:00.000Z',
      dueDate: '2026-11-01',
      recurrence: {
        frequency: 'weekly',
        interval: 1,
        weekdays: [6],
        monthlyMode: 'dayOfMonth',
        until: null,
        count: null,
        rule: null,
        dates: [],
      },
    }),
  ],
  events: [
    event('detached', { seriesId: 'series', originalDate: '2026-12-08' }),
    event('series', { categoryIds: ['c1', 'unknown'] }),
    event('block', { taskId: 't1' }),
    event('orphan', { taskId: 'gone' }),
  ],
  templates: [template('p1', 'Monat'), template('p2', 'Woche')],
  colors: ['#123456'],
}

describe('importLocalData', () => {
  it('moves categories, tasks, events, templates and colors with their links', async () => {
    const { target, created } = createTarget({
      categories: [{ id: 'remote-sport', calendarId: 'personal', name: 'sport' }],
      templateNames: ['Monat'],
    })
    const saved: unknown[] = []
    await importLocalData(data, target, emptyProgress('u1'), (progress) => saved.push(structuredClone(progress)))

    expect(created.categories).toEqual(['Haushalt'])
    expect(created.tasks.map(({ categoryIds, assigneeId }) => ({ categoryIds, assigneeId }))).toEqual([
      { categoryIds: ['remote-category-1'], assigneeId: null },
      { categoryIds: [], assigneeId: null },
    ])
    expect(created.tasks[0].checklist).toEqual([{ title: 'Punkt', done: true }])
    expect(created.tasks[1]).toMatchObject({ status: 'done', recurrence: null })
    expect(
      created.events.map(({ title, categoryIds, taskId, seriesId }) => [title, categoryIds, taskId, seriesId]),
    ).toEqual([
      ['series', ['remote-sport'], null, null],
      ['block', [], 'remote-task-1', null],
      ['orphan', [], null, null],
      ['detached', [], null, 'remote-event-1'],
    ])
    expect(created.templates.map(({ name }) => name)).toEqual(['Monat (2)', 'Woche'])
    expect(created.colors).toEqual(['#123456'])
    expect(saved.at(-1)).toMatchObject({ userId: 'u1', templates: ['p1', 'p2'], colors: ['#123456'] })
  })

  it('continues after a failure without copying anything twice', async () => {
    const first = createTarget()
    first.failAfter(2)
    let progress = emptyProgress('u1')
    await expect(
      importLocalData(data, first.target, progress, (next) => (progress = structuredClone(next))),
    ).rejects.toThrow()
    expect(first.created.events).toHaveLength(2)

    const second = createTarget()
    await importLocalData(data, second.target, parseProgress(structuredClone(progress), 'u1'), () => {})
    expect(second.created.categories).toEqual([])
    expect(second.created.tasks).toEqual([])
    expect(second.created.events.map(({ title, seriesId }) => [title, seriesId])).toEqual([
      ['orphan', null],
      ['detached', 'remote-event-1'],
    ])
  })

  it('starts over for another user or broken progress', () => {
    const progress = { ...emptyProgress('u1'), events: { a: 'b' } }
    expect(parseProgress(progress, 'u2')).toEqual(emptyProgress('u2'))
    expect(parseProgress({ ...progress, tasks: 'x' }, 'u1')).toEqual(emptyProgress('u1'))
    expect(parseProgress(progress, 'u1').events).toEqual({ a: 'b' })
  })
})
