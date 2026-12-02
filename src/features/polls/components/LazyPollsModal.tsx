import { Suspense } from 'react'
import type { PollsModalProps } from './PollsModal.tsx'
import { lazyComponent } from '../../../utils/lazyComponent.ts'

const PollsModal = lazyComponent(async () => (await import('./PollsModal.tsx')).PollsModal)

export function LazyPollsModal(props: PollsModalProps) {
  return (
    <Suspense fallback={null}>
      <PollsModal {...props} />
    </Suspense>
  )
}
