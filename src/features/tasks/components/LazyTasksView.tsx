import { lazy, Suspense } from 'react'

const TasksView = lazy(async () => ({ default: (await import('./TasksView.tsx')).TasksView }))

export function LazyTasksView() {
  return (
    <Suspense fallback={null}>
      <TasksView />
    </Suspense>
  )
}
