import { useState, type SubmitEventHandler } from 'react'
import { Button } from '../../../components/Button.tsx'
import { Input } from '../../../components/Input.tsx'
import { ItemList } from '../../../components/ItemList.tsx'
import { PageSection } from '../../../components/PageSection.tsx'
import { RemoveButton } from '../../../components/RemoveButton.tsx'
import { ErrorMessage } from '../../../components/StatusMessage.tsx'
import { useAsyncAction } from '../../../hooks/useAsyncAction.ts'
import { useI18n } from '../../../i18n/index.ts'
import { useTemplates } from '../context/TemplatesContext.ts'
import { TEMPLATE_KINDS, type Template } from '../types/template.ts'
import { normalizeTemplateName, TEMPLATE_NAME_MAX_LENGTH } from '../utils/template.ts'

export function TemplateSettings() {
  const { m } = useI18n()
  const text = m.templates.section
  const { isAvailable, templates, error: loadError, rename, remove } = useTemplates()
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null)
  const renaming = useAsyncAction(async () => {
    if (!editing) return
    await rename(editing.id, normalizeTemplateName(editing.name))
    setEditing(null)
  })
  const removing = useAsyncAction(remove)

  if (!isAvailable) return null

  const submitRename: SubmitEventHandler<HTMLFormElement> = (event) => {
    event.preventDefault()
    if (editing && normalizeTemplateName(editing.name)) void renaming.run()
  }

  const row = (template: Template) => (
    <li key={template.id} className="itemRow">
      {editing?.id === template.id ? (
        <form className="inlineForm" onSubmit={submitRename}>
          <Input
            name="templateName"
            aria-label={text.nameLabel}
            maxLength={TEMPLATE_NAME_MAX_LENGTH}
            value={editing.name}
            onChange={(event) => setEditing({ id: template.id, name: event.target.value })}
            autoFocus
          />
          <Button type="submit" isPending={renaming.isPending}>
            {m.common.save}
          </Button>
          <Button variant="secondary" onClick={() => setEditing(null)}>
            {m.common.cancel}
          </Button>
        </form>
      ) : (
        <>
          <span className="itemRowMain">{template.name}</span>
          <Button variant="outline" onClick={() => setEditing({ id: template.id, name: template.name })}>
            {text.rename}
          </Button>
          <RemoveButton
            label={text.remove(template.name)}
            disabled={removing.isPending}
            onClick={() => void removing.run(template.id)}
          />
        </>
      )}
    </li>
  )

  return (
    <PageSection title={text.title} description={text.description}>
      {TEMPLATE_KINDS.map((kind) => (
        <div key={kind} className="templateGroup">
          <h3 className="formSubtitle">{kind === 'event' ? text.events : text.tasks}</h3>
          <ItemList items={templates.filter((template) => template.kind === kind)} empty={text.empty}>
            {row}
          </ItemList>
        </div>
      ))}
      <ErrorMessage message={loadError ?? renaming.error ?? removing.error} />
    </PageSection>
  )
}
