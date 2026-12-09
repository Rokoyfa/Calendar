import { isOAuthProvider } from '../../../utils/oauth.ts'
import { asRecord, parseList, textOrNull } from '../../../utils/parse.ts'
import type { SignInIdentity } from '../types/auth.ts'

const parseIdentity = (value: unknown): SignInIdentity | null => {
  const record = asRecord(value)
  const id = textOrNull(record.id)
  const createdAt = textOrNull(record.createdAt)
  if (!id || !createdAt || !isOAuthProvider(record.provider)) return null
  return {
    id,
    provider: record.provider,
    email: textOrNull(record.email) ?? '',
    createdAt,
    lastUsedAt: textOrNull(record.lastUsedAt),
  }
}

export const parseIdentities = (value: unknown) => parseList(value, parseIdentity)
