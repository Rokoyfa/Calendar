import { lazy, Suspense } from 'react'
import type { PollAnswerModalProps } from './PollAnswerModal.tsx'

const PollAnswerModal = lazy(async () => ({ default: (await import('./PollAnswerModal.tsx')).PollAnswerModal }))

export function LazyPollAnswerModal(props: PollAnswerModalProps) {
  return (
    <Suspense fallback={null}>
      <PollAnswerModal {...props} />
    </Suspense>
  )
}
