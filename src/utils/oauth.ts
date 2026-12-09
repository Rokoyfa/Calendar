import { asRecord, textOrNull } from './parse.ts'

export const OAUTH_PROVIDERS = ['google', 'microsoft'] as const
export const OAUTH_RESULT_PARAM = 'caldavOAuth'
export const OAUTH_CONNECTED = 'connected'
export const SIGN_IN_RESULT_PARAM = 'signIn'

export type OAuthProvider = (typeof OAUTH_PROVIDERS)[number]

export const isOAuthProvider = (value: unknown): value is OAuthProvider =>
  OAUTH_PROVIDERS.includes(value as OAuthProvider)

export const parseOAuthProviders = (value: unknown): OAuthProvider[] =>
  Array.isArray(value) ? OAUTH_PROVIDERS.filter((provider) => value.includes(provider)) : []

export const parseAuthorizationUrl = (value: unknown) => {
  const url = textOrNull(asRecord(value).url)
  if (!url || !URL.canParse(url)) return null
  const { protocol } = new URL(url)
  return protocol === 'https:' || protocol === 'http:' ? url : null
}
