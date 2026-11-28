export { TemplatesProvider } from './components/TemplatesProvider.tsx'
export { TemplateChips } from './components/TemplateChips.tsx'
export { SaveTemplateButton } from './components/SaveTemplateButton.tsx'
export { TemplateSettings } from './components/TemplateSettings.tsx'
export { useTemplates } from './context/TemplatesContext.ts'
export { LocalTemplateRepository } from './repositories/LocalTemplateRepository.ts'
export { RemoteTemplateRepository } from './repositories/RemoteTemplateRepository.ts'
export type {
  EventTemplate,
  EventTemplateContent,
  TaskTemplate,
  TaskTemplateContent,
  Template,
  TemplateInput,
  TemplateKind,
  TemplateRepository,
} from './types/template.ts'
export {
  applyEventTemplate,
  applyTaskTemplate,
  toEventTemplateContent,
  toTaskTemplateContent,
} from './utils/template.ts'
