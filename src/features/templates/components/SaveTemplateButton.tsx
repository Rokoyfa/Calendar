import { useState, type SubmitEventHandler } from 'react'
import { Button } from '../../../components/Button.tsx'
import { Form } from '../../../components/Form.tsx'
import { Modal } from '../../../components/Modal.tsx'
import { ErrorMessage } from '../../../components/StatusMessage.tsx'
import { TextField } from '../../../components/TextField.tsx'
import { useAsyncAction } from '../../../hooks/useAsyncAction.ts'
import { useI18n } from '../../../i18n/index.ts'
import { useTemplates } from '../context/TemplatesContext.ts'
import type { TemplateInput } from '../types/template.ts'
import { normalizeTemplateName, TEMPLATE_NAME_MAX_LENGTH } from '../utils/template.ts'

type SaveTemplateButtonProps = {
  defaultName: string
  disabled?: boolean
  toTemplate: (name: string) => TemplateInput
  onSaved: (name: string) => void
}

export function SaveTemplateButton({ defaultName, disabled, toTemplate, onSaved }: SaveTemplateButtonProps) {
  const { m } = useI18n()
  const { isAvailable } = useTemplates()
  const [name, setName] = useState<string | null>(null)
  if (!isAvailable) return null

  return (
    <>
      <Button
        variant="outline"
        disabled={disabled}
        onClick={() => setName(defaultName.slice(0, TEMPLATE_NAME_MAX_LENGTH))}
      >
        {m.templates.save}
      </Button>
      {name !== null && (
        <SaveTemplateModal
          initialName={name}
          toTemplate={toTemplate}
          onSaved={(saved) => {
            setName(null)
            onSaved(saved)
          }}
          onClose={() => setName(null)}
        />
      )}
    </>
  )
}

type SaveTemplateModalProps = {
  initialName: string
  toTemplate: (name: string) => TemplateInput
  onSaved: (name: string) => void
  onClose: () => void
}

function SaveTemplateModal({ initialName, toTemplate, onSaved, onClose }: SaveTemplateModalProps) {
  const { m } = useI18n()
  const { create } = useTemplates()
  const [name, setName] = useState(initialName)
  const hint = toTemplate('').kind === 'event' ? m.templates.eventHint : m.templates.taskHint
  const { run, isPending, error } = useAsyncAction(async () => {
    const created = await create(toTemplate(normalizeTemplateName(name)))
    onSaved(created.name)
  })

  const submit: SubmitEventHandler<HTMLFormElement> = (event) => {
    event.preventDefault()
    event.stopPropagation()
    if (normalizeTemplateName(name)) void run()
  }

  return (
    <Modal title={m.templates.save} onClose={onClose}>
      <Form onSubmit={submit}>
        <TextField
          label={m.templates.name}
          name="templateName"
          value={name}
          maxLength={TEMPLATE_NAME_MAX_LENGTH}
          required
          data-autofocus
          autoComplete="off"
          onChange={setName}
        />
        <p className="formHint">{hint}</p>
        <ErrorMessage message={error} />
        <div className="modalActions">
          <Button type="submit" isPending={isPending} pendingLabel={m.common.saving}>
            {m.common.save}
          </Button>
          <Button variant="secondary" onClick={onClose}>
            {m.common.cancel}
          </Button>
        </div>
      </Form>
    </Modal>
  )
}
