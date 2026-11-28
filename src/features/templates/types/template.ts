import type { BuiltinCategory } from '../../../domain/category.ts'
import type { EventColor, EventVisibility } from '../../../domain/event.ts'
import type { TaskPriority } from '../../tasks/index.ts'

export const TEMPLATE_KINDS = ['event', 'task'] as const

export type TemplateKind = (typeof TEMPLATE_KINDS)[number]

export type EventTemplateContent = {
  title: string
  durationMinutes: number | null
  allDay: boolean
  location: string
  description: string
  color: EventColor | null
  visibility: EventVisibility
  builtinCategories: BuiltinCategory[]
  reminders: number[]
}

export type TaskTemplateContent = {
  title: string
  notes: string
  estimateMinutes: number | null
  priority: TaskPriority
  builtinCategories: BuiltinCategory[]
  checklist: string[]
  dueInDays: number | null
}

export type TemplateInput =
  | { kind: 'event'; name: string; content: EventTemplateContent }
  | { kind: 'task'; name: string; content: TaskTemplateContent }

export type Template = TemplateInput & { id: string; createdAt: string; updatedAt: string }

export type EventTemplate = Extract<Template, { kind: 'event' }>

export type TaskTemplate = Extract<Template, { kind: 'task' }>

export interface TemplateRepository {
  list(): Promise<Template[]>
  create(input: TemplateInput): Promise<Template>
  rename(id: string, name: string): Promise<Template>
  remove(id: string): Promise<void>
}
