import { useMemo, useState } from 'react'
import { Button } from '../../../components/Button.tsx'
import { PlusIcon } from '../../../components/Icons.tsx'
import { Modal } from '../../../components/Modal.tsx'
import { ErrorMessage } from '../../../components/StatusMessage.tsx'
import { TextButton } from '../../../components/TextButton.tsx'
import { useViewerTimeZone } from '../../../context/TimeZoneContext.ts'
import { useI18n } from '../../../i18n/index.ts'
import { addDaysToISODate } from '../../../utils/date.ts'
import { fromInstant } from '../../../utils/timeZone.ts'
import type { PollRepository } from '../../storage/index.ts'
import { usePolls } from '../hooks/usePolls.ts'
import { toPollSettings, type PollMember, type PollSettings } from '../utils/poll.ts'
import { PollDetails, type PollTab } from './PollDetails.tsx'
import { PollForm } from './PollForm.tsx'

export type PollsModalProps = {
  calendarId: string
  repository: PollRepository
  loadMembers?: () => Promise<PollMember[]>
  currentUserEmail: string | null
  onClose: () => void
}

type View =
  { kind: 'list' } | { kind: 'new' } | { kind: 'edit'; id: string } | { kind: 'details'; id: string; tab: PollTab }

const DEFAULT_START = '10:00'
const DEFAULT_DURATION = 60

const newPollSettings = (timeZone: string): PollSettings => {
  const today = fromInstant(Date.now(), timeZone).date
  return {
    title: '',
    description: '',
    location: '',
    durationMinutes: DEFAULT_DURATION,
    timeZone,
    showResults: true,
    options: [1, 2].map((days) => ({ date: addDaysToISODate(today, days), start: DEFAULT_START })),
  }
}

export function PollsModal({ calendarId, repository, loadMembers, currentUserEmail, onClose }: PollsModalProps) {
  const { m } = useI18n()
  const text = m.polls
  const timeZone = useViewerTimeZone()
  const polls = usePolls(repository, calendarId)
  const [view, setView] = useState<View>({ kind: 'list' })
  const newSettings = useMemo(() => newPollSettings(timeZone), [timeZone])
  const current = view.kind === 'edit' || view.kind === 'details' ? polls.polls.find(({ id }) => id === view.id) : null
  const showList = () => {
    polls.reload()
    setView({ kind: 'list' })
  }

  const title =
    view.kind === 'new'
      ? text.form.newTitle
      : view.kind === 'edit'
        ? text.form.editTitle
        : view.kind === 'details' && current
          ? current.title
          : text.title

  return (
    <Modal title={title} size="large" onClose={onClose}>
      <div className="formSection pollsModal">
        {view.kind !== 'list' && (
          <TextButton
            onClick={view.kind === 'edit' ? () => setView({ kind: 'details', id: view.id, tab: 'results' }) : showList}
          >
            {view.kind === 'edit' && current ? current.title : text.back}
          </TextButton>
        )}
        {view.kind === 'new' && (
          <PollForm
            initialValues={newSettings}
            isEditing={false}
            onSubmit={async (settings) => {
              const created = await polls.create(settings)
              setView({ kind: 'details', id: created.id, tab: 'invite' })
            }}
            onCancel={showList}
          />
        )}
        {view.kind === 'edit' && current && (
          <PollForm
            initialValues={toPollSettings(current)}
            isEditing
            onSubmit={async (settings) => {
              await polls.change(current.id, settings)
              setView({ kind: 'details', id: current.id, tab: 'results' })
            }}
            onCancel={() => setView({ kind: 'details', id: current.id, tab: 'results' })}
          />
        )}
        {view.kind === 'details' && current && (
          <PollDetails
            key={current.id}
            poll={current}
            polls={polls}
            initialTab={view.tab}
            loadMembers={loadMembers}
            currentUserEmail={currentUserEmail}
            onEdit={() => setView({ kind: 'edit', id: current.id })}
            onRemoved={showList}
          />
        )}
        {view.kind === 'list' && (
          <>
            <p className="formHint">{text.intro}</p>
            <ErrorMessage message={polls.error} />
            <div className="buttonRow">
              <Button onClick={() => setView({ kind: 'new' })}>
                <PlusIcon size={16} />
                {text.create}
              </Button>
            </div>
            {polls.isLoading && polls.polls.length === 0 ? (
              <p className="emptyHint">{m.common.loading}</p>
            ) : polls.polls.length === 0 ? (
              !polls.error && <p className="emptyHint">{text.empty}</p>
            ) : (
              <ul className="itemList">
                {polls.polls.map((poll) => (
                  <li key={poll.id}>
                    <button
                      type="button"
                      className="itemRow itemRow--button"
                      onClick={() => setView({ kind: 'details', id: poll.id, tab: 'results' })}
                    >
                      <span className="itemRowMain">
                        <span className="itemRowTitle">{poll.title}</span>
                        <span className="itemRowMeta">
                          {[text.times(poll.options.length), text.responses(poll.responses.length)].join(' · ')}
                        </span>
                      </span>
                      <span className={poll.status === 'open' ? 'badge badge--success' : 'badge'}>
                        {text.status[poll.status]}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </Modal>
  )
}
