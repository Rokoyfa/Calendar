import { lazy, Suspense } from 'react'

const LocalImportPrompt = lazy(async () => ({ default: (await import('./LocalImportPrompt.tsx')).LocalImportPrompt }))

export function LazyLocalImportPrompt({ userId }: { userId: string }) {
  return (
    <Suspense fallback={null}>
      <LocalImportPrompt userId={userId} />
    </Suspense>
  )
}
