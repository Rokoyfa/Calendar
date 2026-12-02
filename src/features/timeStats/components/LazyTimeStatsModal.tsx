import { Suspense } from 'react'
import type { TimeStatsModalProps } from './TimeStatsModal.tsx'
import { lazyComponent } from '../../../utils/lazyComponent.ts'

const TimeStatsModal = lazyComponent(async () => (await import('./TimeStatsModal.tsx')).TimeStatsModal)

export function LazyTimeStatsModal(props: TimeStatsModalProps) {
  return (
    <Suspense fallback={null}>
      <TimeStatsModal {...props} />
    </Suspense>
  )
}
