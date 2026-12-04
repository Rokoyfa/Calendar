import type { ApiClient } from '../../../utils/api.ts'
import type { LiveSocket } from '../../../utils/liveSocket.ts'
import type { HostEventRepository } from '../types/hostEvents.ts'
import { HOST_EVENTS_CHANGED, parseHostEvents } from '../utils/hostEvents.ts'

export class RemoteHostEventRepository implements HostEventRepository {
  readonly #api: ApiClient
  readonly #socket: LiveSocket | undefined

  constructor(api: ApiClient, socket?: LiveSocket) {
    this.#api = api
    this.#socket = socket
  }

  async list() {
    return parseHostEvents(await this.#api.get<unknown>('/host-events'))
  }

  subscribe(listener: () => void) {
    if (!this.#socket) return () => undefined
    return this.#socket.subscribe((message) => {
      if (message.type === HOST_EVENTS_CHANGED) listener()
    })
  }
}
