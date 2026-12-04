import type { CalendarEvent } from '../../../domain/event.ts'

export interface HostEventRepository {
  list(): Promise<CalendarEvent[]>
  subscribe(listener: () => void): () => void
}
