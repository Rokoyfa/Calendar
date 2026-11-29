import type { ApiClient } from '../../../utils/api.ts'
import type { DateRange } from '../../../utils/date.ts'
import type { BookingRepository } from '../../storage/index.ts'
import type { BookingPageSettings, BookingRequest } from '../utils/booking.ts'

class LazyBookingRepository implements BookingRepository {
  readonly #api: ApiClient
  #loaded: Promise<BookingRepository> | null = null

  constructor(api: ApiClient) {
    this.#api = api
  }

  #repository() {
    this.#loaded ??= import('./RemoteBookingRepository.ts').then(
      ({ RemoteBookingRepository }) => new RemoteBookingRepository(this.#api),
    )
    return this.#loaded
  }

  async listPages(calendarId: string) {
    return (await this.#repository()).listPages(calendarId)
  }

  async createPage(calendarId: string, settings: BookingPageSettings) {
    return (await this.#repository()).createPage(calendarId, settings)
  }

  async updatePage(id: string, changes: Partial<BookingPageSettings>) {
    return (await this.#repository()).updatePage(id, changes)
  }

  async renewPage(id: string) {
    return (await this.#repository()).renewPage(id)
  }

  async removePage(id: string) {
    return (await this.#repository()).removePage(id)
  }

  async getPublic(token: string) {
    return (await this.#repository()).getPublic(token)
  }

  async listSlots(token: string, range: DateRange) {
    return (await this.#repository()).listSlots(token, range)
  }

  async book(token: string, request: BookingRequest) {
    return (await this.#repository()).book(token, request)
  }

  async confirm(token: string) {
    return (await this.#repository()).confirm(token)
  }

  async lookup(token: string) {
    return (await this.#repository()).lookup(token)
  }

  async cancel(token: string) {
    return (await this.#repository()).cancel(token)
  }
}

export const createLazyBookingRepository = (api: ApiClient): BookingRepository => new LazyBookingRepository(api)
