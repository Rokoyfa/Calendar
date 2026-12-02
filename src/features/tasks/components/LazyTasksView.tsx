import { Suspense } from 'react'
import { lazyComponent } from '../../../utils/lazyComponent.ts'

const TasksView = lazyComponent(async () => (await import('./TasksView.tsx')).TasksView)

export function LazyTasksView() {
  return (
    <Suspense fallback={null}>
      <TasksView />
    </Suspense>
  )
}
