import { Suspense } from 'react'
import { lazyComponent } from '../../../utils/lazyComponent.ts'

const LocalImportPrompt = lazyComponent(async () => (await import('./LocalImportPrompt.tsx')).LocalImportPrompt)

export function LazyLocalImportPrompt({ userId }: { userId: string }) {
  return (
    <Suspense fallback={null}>
      <LocalImportPrompt userId={userId} />
    </Suspense>
  )
}
