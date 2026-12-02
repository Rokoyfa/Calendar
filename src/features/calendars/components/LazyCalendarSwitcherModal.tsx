import { Suspense, type ComponentProps } from 'react'
import { lazyComponent } from '../../../utils/lazyComponent.ts'

const CalendarSwitcherModal = lazyComponent(
  async () => (await import('./CalendarSwitcherModal.tsx')).CalendarSwitcherModal,
)

export function LazyCalendarSwitcherModal(props: ComponentProps<typeof CalendarSwitcherModal>) {
  return (
    <Suspense fallback={null}>
      <CalendarSwitcherModal {...props} />
    </Suspense>
  )
}
