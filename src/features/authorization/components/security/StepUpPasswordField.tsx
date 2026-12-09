import type { ComponentProps } from 'react'
import { useStepUp } from '../../hooks/useStepUp.ts'
import { CurrentPasswordField } from '../AuthFields.tsx'

export function StepUpPasswordField(props: ComponentProps<typeof CurrentPasswordField>) {
  const { needsPassword } = useStepUp()
  return needsPassword ? <CurrentPasswordField {...props} /> : null
}
