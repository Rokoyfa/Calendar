import { createContext, use } from 'react'
import type { useTemplateState } from '../hooks/useTemplateState.ts'

export type TemplatesContextValue = ReturnType<typeof useTemplateState>

const unavailable = async () => {
  throw new Error('Templates are not available.')
}

const DISABLED: TemplatesContextValue = {
  isAvailable: false,
  templates: [],
  error: null,
  create: unavailable,
  rename: unavailable,
  remove: unavailable,
}

export const TemplatesContext = createContext<TemplatesContextValue>(DISABLED)

export const useTemplates = () => use(TemplatesContext)
