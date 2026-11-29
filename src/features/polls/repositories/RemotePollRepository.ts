import { encodePathSegment, type ApiClient } from '../../../utils/api.ts'
import { AppError } from '../../../utils/appError.ts'
import { requireValue } from '../../../utils/parse.ts'
import type { PollRepository } from '../../storage/index.ts'
import {
  parsePoll,
  parsePolls,
  parsePollInvitation,
  parsePublicPoll,
  parseSavedPollAnswer,
  type PollAnswerInput,
  type PollSettings,
  type StoredPollAnswer,
} from '../utils/poll.ts'

const POLLS_PATH = '/polls'
const PUBLIC_PATH = '/poll'

const pollPath = (id: string) => `${POLLS_PATH}/${encodePathSegment(id)}`

const publicPath = (token: string) => `${PUBLIC_PATH}/${encodePathSegment(token)}`

const pollOf = (value: unknown) => requireValue(parsePoll(value))

const publicPollOf = (value: unknown) => {
  const poll = parsePublicPoll(value)
  if (!poll) throw new AppError('pollNotFound')
  return poll
}

export class RemotePollRepository implements PollRepository {
  readonly #api: ApiClient

  constructor(api: ApiClient) {
    this.#api = api
  }

  async list() {
    return parsePolls(await this.#api.get<unknown>(POLLS_PATH))
  }

  async create(calendarId: string, settings: PollSettings) {
    return pollOf(await this.#api.post<unknown>(POLLS_PATH, { calendarId, ...settings }))
  }

  async update(id: string, changes: Partial<PollSettings>) {
    return pollOf(await this.#api.patch<unknown>(pollPath(id), changes))
  }

  remove(id: string) {
    return this.#api.delete(pollPath(id))
  }

  async renew(id: string) {
    return pollOf(await this.#api.post<unknown>(`${pollPath(id)}/renew`))
  }

  async invite(id: string, emails: readonly string[]) {
    return pollOf(await this.#api.post<unknown>(`${pollPath(id)}/invite`, { emails }))
  }

  async close(id: string, optionId: string) {
    return pollOf(await this.#api.post<unknown>(`${pollPath(id)}/close`, { optionId }))
  }

  async removeResponse(id: string, responseId: string) {
    return pollOf(await this.#api.delete<unknown>(`${pollPath(id)}/responses/${encodePathSegment(responseId)}`))
  }

  async getPublic(token: string, stored: StoredPollAnswer | null) {
    return publicPollOf(
      stored
        ? await this.#api.post<unknown>(`${publicPath(token)}/lookup`, stored)
        : await this.#api.get<unknown>(publicPath(token)),
    )
  }

  async getInvitation(id: string) {
    const invitation = parsePollInvitation(await this.#api.get<unknown>(`${pollPath(id)}/invitation`))
    if (!invitation) throw new AppError('pollNotFound')
    return invitation
  }

  async answer(token: string, input: PollAnswerInput) {
    return requireValue(parseSavedPollAnswer(await this.#api.post<unknown>(`${publicPath(token)}/responses`, input)))
  }

  async changeAnswer(token: string, stored: StoredPollAnswer | null, responseId: string, input: PollAnswerInput) {
    return publicPollOf(
      await this.#api.put<unknown>(`${publicPath(token)}/responses/${encodePathSegment(responseId)}`, {
        ...input,
        ...(stored ? { editToken: stored.editToken } : {}),
      }),
    )
  }
}
