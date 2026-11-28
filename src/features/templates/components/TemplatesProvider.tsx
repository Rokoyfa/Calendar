import type { ReactNode } from 'react'
import { TemplatesContext } from '../context/TemplatesContext.ts'
import { useTemplateState } from '../hooks/useTemplateState.ts'

export function TemplatesProvider({ children }: { children: ReactNode }) {
  return <TemplatesContext value={useTemplateState()}>{children}</TemplatesContext>
}
