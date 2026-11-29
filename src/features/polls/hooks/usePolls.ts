import { useCallback, useEffect } from 'react'
import { useAsyncResource } from '../../../hooks/useAsyncResource.ts'
import type { PollRepository } from '../../storage/index.ts'
import { chunk, MAX_POLL_INVITES, type Poll, type PollSettings } from '../utils/poll.ts'

const EMPTY: Poll[] = []

export function usePolls(repository: PollRepository, calendarId: string) {
  const load = useCallback(
    async () => (await repository.list()).filter((poll) => poll.calendarId === calendarId),
    [repository, calendarId],
  )
  const { data: polls, error, isLoading, update, reload } = useAsyncResource(load, EMPTY)

  useEffect(() => repository.subscribe?.(() => reload()), [repository, reload])

  const replace = useCallback(
    (poll: Poll) => {
      update((current) => current.map((entry) => (entry.id === poll.id ? poll : entry)))
      return poll
    },
    [update],
  )

  const create = useCallback(
    async (settings: PollSettings) => {
      const poll = await repository.create(calendarId, settings)
      update((current) => [poll, ...current])
      return poll
    },
    [repository, calendarId, update],
  )

  const change = useCallback(
    async (id: string, changes: Partial<PollSettings>) => replace(await repository.update(id, changes)),
    [repository, replace],
  )

  const renew = useCallback(async (id: string) => replace(await repository.renew(id)), [repository, replace])

  const invite = useCallback(
    async (id: string, emails: readonly string[]) => {
      let poll: Poll | null = null
      for (const part of chunk(emails, MAX_POLL_INVITES)) poll = replace(await repository.invite(id, part))
      return poll
    },
    [repository, replace],
  )

  const close = useCallback(
    async (id: string, optionId: string) => replace(await repository.close(id, optionId)),
    [repository, replace],
  )

  const removeResponse = useCallback(
    async (id: string, responseId: string) => replace(await repository.removeResponse(id, responseId)),
    [repository, replace],
  )

  const remove = useCallback(
    async (id: string) => {
      await repository.remove(id)
      update((current) => current.filter((entry) => entry.id !== id))
    },
    [repository, update],
  )

  return { polls, error, isLoading, reload, create, change, renew, invite, close, removeResponse, remove }
}

export type PollsState = ReturnType<typeof usePolls>
