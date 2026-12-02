import { Suspense, type ComponentProps } from 'react'
import { lazyComponent } from '../../../utils/lazyComponent.ts'

const CategoryFilterModal = lazyComponent(async () => (await import('./CategoryFilterModal.tsx')).CategoryFilterModal)

export function LazyCategoryFilterModal(props: ComponentProps<typeof CategoryFilterModal>) {
  return (
    <Suspense fallback={null}>
      <CategoryFilterModal {...props} />
    </Suspense>
  )
}
