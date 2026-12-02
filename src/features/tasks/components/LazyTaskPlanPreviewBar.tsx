import { Suspense, type ComponentProps } from 'react'
import { lazyComponent } from '../../../utils/lazyComponent.ts'

const TaskPlanPreviewBar = lazyComponent(async () => (await import('./TaskPlanPreviewBar.tsx')).TaskPlanPreviewBar)

export function LazyTaskPlanPreviewBar(props: ComponentProps<typeof TaskPlanPreviewBar>) {
  return (
    <Suspense fallback={null}>
      <TaskPlanPreviewBar {...props} />
    </Suspense>
  )
}
