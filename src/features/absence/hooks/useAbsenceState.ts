import { useCallback, useEffect } from 'react'
import { useFeatures } from '../../../context/HostContext.ts'
import type { Absence } from '../../../domain/absence.ts'
import { useAsyncResource } from '../../../hooks/useAsyncResource.ts'
import { useStorage } from '../../storage/index.ts'

const MAX_TIMEOUT_MS = 2 ** 31 - 1

const noAbsence = async (): Promise<Absence | null> => null

export function useAbsenceState() {
  const { absence: repository, version } = useStorage()
  const { absence: enabled } = useFeatures()
  const active = enabled ? (repository ?? null) : null
  const load = useCallback(() => (active ? active.get() : noAbsence()), [active])
  const { data: absence, error, update } = useAsyncResource(load, null, version)

  useEffect(() => {
    if (!absence?.until) return
    const remaining = Date.parse(absence.until) - Date.now()
    if (remaining > MAX_TIMEOUT_MS) return
    const timer = setTimeout(() => update(() => null), Math.max(0, remaining))
    return () => clearTimeout(timer)
  }, [absence, update])

  const set = useCallback(
    async (until: string | null) => {
      if (!active) return
      const saved = await active.set(until)
      update(() => saved)
    },
    [active, update],
  )

  const end = useCallback(async () => {
    if (!active) return
    await active.end()
    update(() => null)
  }, [active, update])

  return { isAvailable: active !== null && error === null, absence, error, set, end }
}
