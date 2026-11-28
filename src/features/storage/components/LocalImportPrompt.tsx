import { useCallback, useMemo, useState } from 'react'
import { useI18n } from '../../../i18n/index.ts'
import { Button } from '../../../components/Button.tsx'
import { ErrorMessage } from '../../../components/StatusMessage.tsx'
import { Modal } from '../../../components/Modal.tsx'
import { useAsyncAction } from '../../../hooks/useAsyncAction.ts'
import { useAsyncResource } from '../../../hooks/useAsyncResource.ts'
import { LocalStorageList } from '../../../utils/localStorageList.ts'
import { LocalStorageValue } from '../../../utils/localStorageValue.ts'
import { compact } from '../../../utils/list.ts'
import { LocalCategoryRepository } from '../../categories/index.ts'
import { LocalEventRepository } from '../../events/index.ts'
import { LocalColorRepository } from '../../preferences/index.ts'
import { LocalTaskRepository } from '../../tasks/index.ts'
import { LocalTemplateRepository } from '../../templates/index.ts'
import { useStorage } from '../hooks/useStorage.ts'
import {
  countImportable,
  importableData,
  importLocalData,
  parseProgress,
  type ImportProgress,
  type LocalData,
} from '../utils/importLocalData.ts'

const declinedUsers = new LocalStorageList<string>(
  'calendar.localImportDeclined.v1',
  (value) => (typeof value === 'string' ? value : null),
  'saveDecisionFailed',
)

const progressStore = new LocalStorageValue<unknown>('calendar.localImportProgress.v1', (value) => value, 'unknown')

const NO_DATA: LocalData = { events: [], tasks: [], categories: [], templates: [], colors: [] }

type LocalImportPromptProps = {
  userId: string
}

export function LocalImportPrompt({ userId }: LocalImportPromptProps) {
  const { m, format } = useI18n()
  const storage = useStorage()
  const { mode, invalidate } = storage
  const local = useMemo(
    () => ({
      events: new LocalEventRepository(),
      tasks: new LocalTaskRepository(),
      categories: new LocalCategoryRepository(),
      templates: new LocalTemplateRepository(),
      colors: new LocalColorRepository(),
    }),
    [],
  )
  const target = useMemo(
    () => ({
      events: storage.events,
      colors: storage.colors,
      tasks: storage.tasks,
      categories: storage.categories,
      templates: storage.templates,
    }),
    [storage.events, storage.colors, storage.tasks, storage.categories, storage.templates],
  )
  const load = useCallback(
    async (): Promise<LocalData> =>
      importableData(
        {
          events: await local.events.listAll(),
          tasks: await local.tasks.listAll(),
          categories: await local.categories.listAll(),
          templates: await local.templates.list(),
          colors: await local.colors.list(),
        },
        target,
      ),
    [local, target],
  )
  const { data: pending, isLoading } = useAsyncResource(load, NO_DATA)
  const [isDismissed, setIsDismissed] = useState(() => declinedUsers.read().includes(userId))

  const {
    run: importAll,
    isPending,
    error,
  } = useAsyncAction(async () => {
    const progress = parseProgress(progressStore.read(), userId)
    await importLocalData(pending, target, progress, (next: ImportProgress) => progressStore.write(next))
    await local.events.clear()
    if (target.tasks) await local.tasks.clear()
    if (target.categories) await local.categories.clear()
    if (target.templates) await local.templates.clear()
    await local.colors.clear()
    progressStore.write(null)
    invalidate()
    setIsDismissed(true)
  })

  const keepLocal = () => {
    declinedUsers.update((users) => [...new Set([...users, userId])])
    setIsDismissed(true)
  }

  const counts = countImportable(pending)
  const total = counts.events + counts.tasks + counts.templates
  if (mode !== 'remote' || isLoading || isDismissed || total === 0) return null

  const summary = format.list(
    compact([
      counts.events > 0 && m.storage.counts.events(counts.events),
      counts.tasks > 0 && m.storage.counts.tasks(counts.tasks),
      counts.templates > 0 && m.storage.counts.templates(counts.templates),
    ]),
  )

  return (
    <Modal title={m.storage.importTitle} onClose={keepLocal}>
      <p className="modalMessage">{m.storage.importMessage(summary)}</p>
      <ErrorMessage message={error} />
      <div className="modalActions modalActions--stacked">
        <Button
          block
          isPending={isPending}
          pendingLabel={m.storage.importing}
          onClick={() => void importAll()}
          data-autofocus
        >
          {m.storage.importConfirm}
        </Button>
        <Button variant="secondary" block disabled={isPending} onClick={keepLocal}>
          {m.storage.keepLocal}
        </Button>
      </div>
    </Modal>
  )
}
