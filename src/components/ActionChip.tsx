import type { ButtonHTMLAttributes } from 'react'
import { classNames } from '../utils/classNames.ts'

type ActionChipProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> & { active?: boolean }

export function ActionChip({ className, active = false, ...buttonProps }: ActionChipProps) {
  return <button {...buttonProps} type="button" className={classNames('categoryChip', active && 'active', className)} />
}
