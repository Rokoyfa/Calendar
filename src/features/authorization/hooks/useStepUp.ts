import { useI18n } from '../../../i18n/index.ts'
import type { ReauthInput } from '../types/auth.ts'
import { useAuth } from './useAuth.ts'

export function useStepUp() {
  const { m } = useI18n()
  const { user } = useAuth()
  const needsPassword = user?.hasPassword !== false
  return {
    needsPassword,
    validate: (password: string) => (needsPassword && !password ? m.auth.validation.passwordRequired : undefined),
    input: (password: string): ReauthInput => (needsPassword ? { password } : {}),
  }
}
