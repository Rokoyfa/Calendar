import { useMemo, useState } from 'react'
import { ExternalLink } from '../../../components/ExternalLink.tsx'
import { Form } from '../../../components/Form.tsx'
import { FormActions } from '../../../components/FormActions.tsx'
import { PrivacyNotice } from '../../../components/PrivacyNotice.tsx'
import { SegmentedControl } from '../../../components/SegmentedControl.tsx'
import { ActionFeedback, ErrorMessage } from '../../../components/StatusMessage.tsx'
import { EmailTextField, TextField } from '../../../components/TextField.tsx'
import { useViewerTimeZone } from '../../../context/TimeZoneContext.ts'
import { useAsyncAction } from '../../../hooks/useAsyncAction.ts'
import { useLocationUrl } from '../../../hooks/useLocationUrl.ts'
import { useI18n } from '../../../i18n/index.ts'
import { formatTimeZoneLabel } from '../../../utils/timeZone.ts'
import { normalizeEmail, validateEmail } from '../../../utils/validation.ts'
import { useAuth } from '../../authorization/index.ts'
import type { PollRepository } from '../../storage/index.ts'
import {
  bestOptionIds,
  POLL_ANSWERS,
  POLL_NAME_MAX_LENGTH,
  readStoredAnswer,
  storeAnswer,
  tallyVotes,
  type PollAnswer,
  type PollVotes,
  type PublicPoll,
} from '../utils/poll.ts'
import { useOptionLabel } from './useOptionLabel.ts'

type Answerer = { name: string; email: string }

function PollHeader({ poll }: { poll: PublicPoll }) {
  const i18n = useI18n()
  const getLocationUrl = useLocationUrl()
  return (
    <div className="respondEvent">
      {poll.hostName && <p>{i18n.m.polls.public.by(poll.hostName)}</p>}
      <p>{i18n.format.duration(poll.durationMinutes)}</p>
      {poll.location && (
        <p>
          <ExternalLink href={getLocationUrl(poll.location) ?? undefined}>{poll.location}</ExternalLink>
        </p>
      )}
      {poll.description && <p className="bookingDescription">{poll.description}</p>}
    </div>
  )
}

function PollAnswerForm({
  poll,
  token,
  repository,
  onSaved,
}: {
  poll: PublicPoll
  token: string
  repository: PollRepository
  onSaved: (poll: PublicPoll) => void
}) {
  const { m } = useI18n()
  const text = m.polls.public
  const { user } = useAuth()
  const viewerTimeZone = useViewerTimeZone()
  const labelOf = useOptionLabel(poll.durationMinutes, poll.timeZone)
  const [votes, setVotes] = useState<PollVotes>(poll.mine?.votes ?? {})
  const [answerer, setAnswerer] = useState<Answerer>({ name: poll.mine?.name ?? '', email: poll.mine?.email ?? '' })
  const [problems, setProblems] = useState<{ name?: string; email?: string; votes?: string }>({})
  const [isSaved, setIsSaved] = useState(false)
  const tallies = useMemo(() => tallyVotes(poll.options, poll.responses), [poll.options, poll.responses])
  const best = useMemo(() => bestOptionIds(tallies), [tallies])
  const answerLabels = POLL_ANSWERS.map((answer) => ({ value: answer, label: m.polls.answers[answer] }))

  const action = useAsyncAction(async () => {
    const input = user
      ? { votes }
      : { name: answerer.name.trim(), email: normalizeEmail(answerer.email) || null, votes }
    const stored = readStoredAnswer(token)
    const mine = poll.mine
    if (mine) {
      onSaved(await repository.changeAnswer(token, stored, mine.id, input))
    } else {
      const saved = await repository.answer(token, input)
      if (saved.mine) storeAnswer(token, { id: saved.mine.id, editToken: saved.editToken })
      onSaved(saved)
    }
    setIsSaved(true)
  })

  const submit = () => {
    const name = answerer.name.trim()
    const email = normalizeEmail(answerer.email)
    const next = {
      name: user || name ? undefined : text.nameRequired,
      email: user || !email ? undefined : validateEmail(email, m),
      votes: Object.keys(votes).length > 0 ? undefined : text.noVotes,
    }
    setProblems(next)
    setIsSaved(false)
    if (!next.name && !next.email && !next.votes) void action.run()
  }

  return (
    <Form
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
    >
      <p>{text.intro}</p>
      <p className="formHint">{text.timeZoneHint(formatTimeZoneLabel(viewerTimeZone))}</p>
      <ul className="pollVotes">
        {poll.options.map((option) => {
          const label = labelOf(option)
          const tally = tallies.get(option.id)
          return (
            <li key={option.id} className="pollVote" data-best={best.has(option.id) || undefined}>
              <span className="itemRowMain">
                <span className="itemRowTitle">{label}</span>
                {poll.showResults && tally && (
                  <span className="itemRowMeta">{text.counts(tally.yes, tally.maybe)}</span>
                )}
              </span>
              <SegmentedControl<PollAnswer | ''>
                label={text.answerFor(label)}
                value={votes[option.id] ?? ''}
                options={answerLabels}
                onChange={(answer) => {
                  if (!answer) return
                  setVotes((current) => ({ ...current, [option.id]: answer }))
                  setProblems((current) => ({ ...current, votes: undefined }))
                }}
              />
            </li>
          )
        })}
      </ul>
      <ErrorMessage message={problems.votes} />
      {user ? (
        <p className="formHint">{text.signedInAs(user.name)}</p>
      ) : (
        <>
          <TextField
            label={text.name}
            name="name"
            autoComplete="name"
            maxLength={POLL_NAME_MAX_LENGTH}
            value={answerer.name}
            error={problems.name}
            onChange={(name) => {
              setAnswerer((current) => ({ ...current, name }))
              setProblems((current) => ({ ...current, name: undefined }))
            }}
          />
          <EmailTextField
            label={text.email}
            name="email"
            autoComplete="email"
            value={answerer.email}
            error={problems.email}
            onChange={(email) => {
              setAnswerer((current) => ({ ...current, email }))
              setProblems((current) => ({ ...current, email: undefined }))
            }}
          />
          <p className="formHint">{text.emailHint}</p>
          <PrivacyNotice />
        </>
      )}
      <ActionFeedback error={action.error} success={isSaved && !action.isPending && text.saved} />
      <FormActions
        isPending={action.isPending}
        submitLabel={poll.mine ? text.update : text.submit}
        pendingLabel={text.submitting}
      />
    </Form>
  )
}

export function PollAnswerView({
  poll,
  token,
  repository,
  onSaved,
}: {
  poll: PublicPoll
  token: string
  repository: PollRepository
  onSaved: (poll: PublicPoll) => void
}) {
  const { m } = useI18n()
  const text = m.polls.public
  const labelOf = useOptionLabel(poll.durationMinutes, poll.timeZone)
  const chosen = poll.options.find((option) => option.id === poll.chosenOptionId) ?? null

  return (
    <>
      <PollHeader poll={poll} />
      {poll.status === 'closed' ? (
        <div className="bookingSent" role="status">
          <h2 className="respondTitle">{text.closedTitle}</h2>
          {chosen && <p>{text.closed(labelOf(chosen))}</p>}
        </div>
      ) : (
        <>
          {!poll.showResults && poll.responseCount > 0 && (
            <p className="formHint">{text.responseCount(poll.responseCount)}</p>
          )}
          <PollAnswerForm poll={poll} token={token} repository={repository} onSaved={onSaved} />
        </>
      )}
    </>
  )
}
