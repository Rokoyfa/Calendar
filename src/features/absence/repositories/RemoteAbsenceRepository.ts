import { parseAbsence } from '../../../domain/absence.ts'
import type { ApiClient } from '../../../utils/api.ts'
import { requireValue } from '../../../utils/parse.ts'
import type { AbsenceRepository } from '../types/absence.ts'

const PATH = '/absence'

export class RemoteAbsenceRepository implements AbsenceRepository {
  readonly #api: ApiClient

  constructor(api: ApiClient) {
    this.#api = api
  }

  async get() {
    return parseAbsence(await this.#api.get<unknown>(PATH))
  }

  async set(until: string | null) {
    return requireValue(parseAbsence(await this.#api.put<unknown>(PATH, { until })))
  }

  async end() {
    await this.#api.delete(PATH)
  }
}
