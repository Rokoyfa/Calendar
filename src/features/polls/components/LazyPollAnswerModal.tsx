import { Suspense } from 'react'
import type { PollAnswerModalProps } from './PollAnswerModal.tsx'
import { lazyComponent } from '../../../utils/lazyComponent.ts'

const PollAnswerModal = lazyComponent(async () => (await import('./PollAnswerModal.tsx')).PollAnswerModal)

export function LazyPollAnswerModal(props: PollAnswerModalProps) {
  return (
    <Suspense fallback={null}>
      <PollAnswerModal {...props} />
    </Suspense>
  )
}
