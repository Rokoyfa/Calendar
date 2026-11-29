import type { ApiClient } from '../../../utils/api.ts'
import type { LiveSocket } from '../../../utils/liveSocket.ts'
import type { PollRepository } from '../../storage/index.ts'
import type { PollAnswerInput, PollSettings, StoredPollAnswer } from '../utils/poll.ts'

class LazyPollRepository implements PollRepository {
  readonly #api: ApiClient
  readonly #socket: LiveSocket | undefined
  #loaded: Promise<PollRepository> | null = null

  constructor(api: ApiClient, socket?: LiveSocket) {
    this.#api = api
    this.#socket = socket
  }

  #repository() {
    this.#loaded ??= import('./RemotePollRepository.ts').then(
      ({ RemotePollRepository }) => new RemotePollRepository(this.#api),
    )
    return this.#loaded
  }

  subscribe(listener: (pollId: string) => void) {
    if (!this.#socket) return () => undefined
    return this.#socket.subscribe((message) => {
      if (message.type === 'poll.changed' && typeof message.pollId === 'string') listener(message.pollId)
    })
  }

  async list() {
    return (await this.#repository()).list()
  }

  async create(calendarId: string, settings: PollSettings) {
    return (await this.#repository()).create(calendarId, settings)
  }

  async update(id: string, changes: Partial<PollSettings>) {
    return (await this.#repository()).update(id, changes)
  }

  async remove(id: string) {
    return (await this.#repository()).remove(id)
  }

  async renew(id: string) {
    return (await this.#repository()).renew(id)
  }

  async invite(id: string, emails: readonly string[]) {
    return (await this.#repository()).invite(id, emails)
  }

  async close(id: string, optionId: string) {
    return (await this.#repository()).close(id, optionId)
  }

  async removeResponse(id: string, responseId: string) {
    return (await this.#repository()).removeResponse(id, responseId)
  }

  async getPublic(token: string, stored: StoredPollAnswer | null) {
    return (await this.#repository()).getPublic(token, stored)
  }

  async getInvitation(id: string) {
    return (await this.#repository()).getInvitation(id)
  }

  async answer(token: string, input: PollAnswerInput) {
    return (await this.#repository()).answer(token, input)
  }

  async changeAnswer(token: string, stored: StoredPollAnswer | null, responseId: string, input: PollAnswerInput) {
    return (await this.#repository()).changeAnswer(token, stored, responseId, input)
  }
}

export const createLazyPollRepository = (api: ApiClient, socket?: LiveSocket): PollRepository =>
  new LazyPollRepository(api, socket)
