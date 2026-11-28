import { useState } from 'react'
import { ActionChip } from '../../../components/ActionChip.tsx'
import { useI18n } from '../../../i18n/index.ts'
import { useTemplates } from '../context/TemplatesContext.ts'
import type { EventTemplate, TaskTemplate, Template } from '../types/template.ts'

type TemplateChipsProps<T extends Template> = {
  kind: T['kind']
  onApply: (template: T) => void
}

const isOfKind = <T extends Template>(template: Template, kind: T['kind']): template is T => template.kind === kind

export function TemplateChips<T extends EventTemplate | TaskTemplate>({ kind, onApply }: TemplateChipsProps<T>) {
  const { m } = useI18n()
  const { templates } = useTemplates()
  const [appliedId, setAppliedId] = useState<string | null>(null)
  const matching = templates.filter((template): template is T => isOfKind<T>(template, kind))
  if (matching.length === 0) return null

  return (
    <div className="templateChips" role="group" aria-label={m.templates.label}>
      <span className="templateChipsLabel" aria-hidden="true">
        {m.templates.label}
      </span>
      {matching.map((template) => (
        <ActionChip
          key={template.id}
          className="templateChip"
          active={template.id === appliedId}
          aria-pressed={template.id === appliedId}
          onClick={() => {
            setAppliedId(template.id)
            onApply(template)
          }}
        >
          {template.name}
        </ActionChip>
      ))}
    </div>
  )
}
