import { useCallback, useMemo } from 'react'
import { useFeatures } from '../../../context/HostContext.ts'
import { useAsyncResource } from '../../../hooks/useAsyncResource.ts'
import { useI18n } from '../../../i18n/index.ts'
import { AppError } from '../../../utils/appError.ts'
import { removeById, replaceById } from '../../../utils/list.ts'
import { useStorage } from '../../storage/index.ts'
import type { Template, TemplateInput } from '../types/template.ts'
import { sortTemplates } from '../utils/template.ts'

const NO_TEMPLATES: Template[] = []

export function useTemplateState() {
  const { templates: repository, version } = useStorage()
  const { templates: enabled } = useFeatures()
  const { locale } = useI18n()
  const active = enabled ? (repository ?? null) : null

  const load = useCallback(async () => (active ? active.list() : NO_TEMPLATES), [active])
  const { data, error, update } = useAsyncResource(load, NO_TEMPLATES, version)
  const templates = useMemo(() => sortTemplates(data, locale), [data, locale])

  const create = useCallback(
    async (input: TemplateInput) => {
      if (!active) throw new AppError('featureDisabled')
      const created = await active.create(input)
      update((current) => [...current, created])
      return created
    },
    [active, update],
  )

  const rename = useCallback(
    async (id: string, name: string) => {
      if (!active) return
      const renamed = await active.rename(id, name)
      update((current) => replaceById(current, renamed))
    },
    [active, update],
  )

  const remove = useCallback(
    async (id: string) => {
      if (!active) return
      await active.remove(id)
      update((current) => removeById(current, id))
    },
    [active, update],
  )

  return { isAvailable: active !== null, templates, error, create, rename, remove }
}
