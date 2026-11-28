import type { ComponentProps } from 'react'
import { classNames } from '../utils/classNames.ts'
import { ActionChip } from './ActionChip.tsx'

export function AddChip({ className, ...chipProps }: Omit<ComponentProps<typeof ActionChip>, 'active'>) {
  return <ActionChip {...chipProps} className={classNames('addChip', className)} />
}
