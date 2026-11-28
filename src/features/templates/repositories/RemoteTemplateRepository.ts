import { encodePathSegment, type ApiClient } from '../../../utils/api.ts'
import { requireValue } from '../../../utils/parse.ts'
import type { TemplateInput, TemplateRepository } from '../types/template.ts'
import { parseTemplate, parseTemplates } from '../utils/template.ts'

const TEMPLATES_PATH = '/templates'

const toTemplate = (value: unknown) => requireValue(parseTemplate(value))

export class RemoteTemplateRepository implements TemplateRepository {
  readonly #api: ApiClient

  constructor(api: ApiClient) {
    this.#api = api
  }

  async list() {
    return parseTemplates(await this.#api.get<unknown>(TEMPLATES_PATH))
  }

  async create(input: TemplateInput) {
    return toTemplate(await this.#api.post<unknown>(TEMPLATES_PATH, input))
  }

  async rename(id: string, name: string) {
    return toTemplate(await this.#api.put<unknown>(`${TEMPLATES_PATH}/${encodePathSegment(id)}`, { name }))
  }

  remove(id: string) {
    return this.#api.delete(`${TEMPLATES_PATH}/${encodePathSegment(id)}`)
  }
}
