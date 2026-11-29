import { useCallback, useState } from 'react'
import { useParams } from 'react-router'
import { PageLayout } from '../components/PageLayout.tsx'
import { ErrorMessage } from '../components/StatusMessage.tsx'
import { useHost } from '../context/HostContext.ts'
import { PollAnswerView, readStoredAnswer, type PublicPoll } from '../features/polls/index.ts'
import { useStorage, type PollRepository } from '../features/storage/index.ts'
import { useAsyncResource } from '../hooks/useAsyncResource.ts'
import { useI18n } from '../i18n/index.ts'

function PollView({ initial, token, repository }: { initial: PublicPoll; token: string; repository: PollRepository }) {
  const [poll, setPoll] = useState(initial)
  return (
    <PageLayout title={poll.title} back={false}>
      <PollAnswerView poll={poll} token={token} repository={repository} onSaved={setPoll} />
    </PageLayout>
  )
}

export function PollPage() {
  const { token = '' } = useParams()
  const { polls } = useStorage()
  const { m } = useI18n()
  const { polls: isEnabled } = useHost().features
  const repository = isEnabled ? (polls ?? null) : null
  const load = useCallback(
    async () => (repository ? repository.getPublic(token, readStoredAnswer(token)) : null),
    [repository, token],
  )
  const { data: poll, error, isLoading } = useAsyncResource<PublicPoll | null>(load, null)

  if (isLoading) return <p className="appLoading">{m.common.loading}</p>
  if (!repository || !poll)
    return (
      <PageLayout title={m.polls.public.title} back={false}>
        <ErrorMessage message={error && repository ? error : m.errors.pollNotFound} />
      </PageLayout>
    )
  return <PollView key={token} initial={poll} token={token} repository={repository} />
}
