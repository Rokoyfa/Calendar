import { lazy, Suspense } from 'react'
import type { PollsModalProps } from './PollsModal.tsx'

const PollsModal = lazy(async () => ({ default: (await import('./PollsModal.tsx')).PollsModal }))

export function LazyPollsModal(props: PollsModalProps) {
  return (
    <Suspense fallback={null}>
      <PollsModal {...props} />
    </Suspense>
  )
}
