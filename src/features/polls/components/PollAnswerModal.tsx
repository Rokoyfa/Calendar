import { useCallback, useEffect, useState } from 'react'
import { Modal } from '../../../components/Modal.tsx'
import { ErrorMessage } from '../../../components/StatusMessage.tsx'
import { useAsyncResource } from '../../../hooks/useAsyncResource.ts'
import { useI18n } from '../../../i18n/index.ts'
import type { PollRepository } from '../../storage/index.ts'
import type { PollInvitation, PublicPoll } from '../utils/poll.ts'
import { PollAnswerView } from './PollAnswerView.tsx'

export type PollAnswerModalProps = {
  pollId: string
  repository: PollRepository
  onClose: () => void
}

function InvitationView({ invitation, repository }: { invitation: PollInvitation; repository: PollRepository }) {
  const [poll, setPoll] = useState<PublicPoll>(invitation.poll)
  const [loaded, setLoaded] = useState(invitation)
  if (loaded !== invitation) {
    setLoaded(invitation)
    setPoll(invitation.poll)
  }
  return <PollAnswerView poll={poll} token={invitation.token} repository={repository} onSaved={setPoll} />
}

export function PollAnswerModal({ pollId, repository, onClose }: PollAnswerModalProps) {
  const { m } = useI18n()
  const load = useCallback(() => repository.getInvitation(pollId), [repository, pollId])
  const { data, error, isLoading, reload } = useAsyncResource<PollInvitation | null>(load, null)
  useEffect(() => repository.subscribe?.((changed) => changed === pollId && reload()), [repository, pollId, reload])

  return (
    <Modal title={data?.poll.title ?? m.polls.public.title} size="large" onClose={onClose}>
      <div className="formSection">
        {isLoading && !data ? (
          <p className="emptyHint">{m.common.loading}</p>
        ) : data ? (
          <InvitationView invitation={data} repository={repository} />
        ) : (
          <ErrorMessage message={error ?? m.errors.pollNotFound} />
        )}
      </div>
    </Modal>
  )
}
