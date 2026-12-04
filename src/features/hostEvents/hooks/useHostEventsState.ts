import { useCallback, useEffect } from 'react'
import { useFeatures } from '../../../context/HostContext.ts'
import type { CalendarEvent } from '../../../domain/event.ts'
import { useAsyncResource } from '../../../hooks/useAsyncResource.ts'
import { useStorage } from '../../storage/index.ts'

const REFRESH_MS = 15 * 60_000
const NO_EVENTS: CalendarEvent[] = []

const noEvents = async () => NO_EVENTS

export function useHostEventsState() {
  const { hostEvents: repository, version } = useStorage()
  const { hostEvents: enabled } = useFeatures()
  const active = enabled ? (repository ?? null) : null
  const load = useCallback(() => (active ? active.list() : noEvents()), [active])
  const { data: events, error, isLoading, reload } = useAsyncResource(load, NO_EVENTS, version)

  useEffect(() => active?.subscribe(reload), [active, reload])

  useEffect(() => {
    if (!active) return
    const timer = setInterval(reload, REFRESH_MS)
    return () => clearInterval(timer)
  }, [active, reload])

  return { isAvailable: active !== null && !isLoading && error === null, events: error ? NO_EVENTS : events }
}
