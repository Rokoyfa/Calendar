import { lazy, Suspense } from 'react'
import type { TimeStatsModalProps } from './TimeStatsModal.tsx'

const TimeStatsModal = lazy(async () => ({ default: (await import('./TimeStatsModal.tsx')).TimeStatsModal }))

export function LazyTimeStatsModal(props: TimeStatsModalProps) {
  return (
    <Suspense fallback={null}>
      <TimeStatsModal {...props} />
    </Suspense>
  )
}
