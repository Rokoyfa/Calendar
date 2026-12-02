import type { AttendeeStatus, EventInput } from '../../../domain/event.ts'
import type { CaldavEventSource, CaldavRepository, EventQuery } from '../../storage/index.ts'
import type { CaldavCalendar } from '../utils/caldav.ts'
import type { CaldavEventRepository } from './CaldavEventRepository.ts'
import type { CaldavEventOperations } from './withCaldavEvents.ts'

export class LazyCaldavEventRepository implements CaldavEventSource, CaldavEventOperations {
  readonly #api: CaldavRepository
  #email: string | null = null
  #calendars: readonly CaldavCalendar[] = []
  #loaded: CaldavEventRepository | null = null
  #pending: Promise<CaldavEventRepository> | null = null

  constructor(api: CaldavRepository) {
    this.#api = api
  }

  #load() {
    return (this.#pending ??= import('./CaldavEventRepository.ts').then(
      ({ CaldavEventRepository }) => {
        const repository = new CaldavEventRepository(this.#api)
        repository.setEmail(this.#email)
        repository.setCalendars(this.#calendars)
        this.#loaded = repository
        return repository
      },
      (error: unknown) => {
        this.#pending = null
        throw error
      },
    ))
  }

  setEmail(email: string | null) {
    this.#email = email
    this.#loaded?.setEmail(email)
  }

  setCalendars(calendars: readonly CaldavCalendar[]) {
    this.#calendars = calendars
    this.#loaded?.setCalendars(calendars)
  }

  forget(calendarIds?: readonly string[]) {
    this.#loaded?.forget(calendarIds)
  }

  async list(query: EventQuery) {
    return (await this.#load()).list(query)
  }

  async listSeries(seriesId: string) {
    return (await this.#load()).listSeries(seriesId)
  }

  async create(calendarId: string, input: EventInput) {
    return (await this.#load()).create(calendarId, input)
  }

  async update(id: string, input: EventInput) {
    return (await this.#load()).update(id, input)
  }

  async remove(id: string) {
    return (await this.#load()).remove(id)
  }

  async setReminders(id: string, reminders: number[]) {
    return (await this.#load()).setReminders(id, reminders)
  }

  async respond(id: string, status: AttendeeStatus) {
    return (await this.#load()).respond(id, status)
  }
}
