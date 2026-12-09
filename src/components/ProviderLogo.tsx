import google from '../assets/brands/google.png'
import microsoft from '../assets/brands/microsoft.svg'
import type { OAuthProvider } from '../utils/oauth.ts'

const LOGOS: Record<OAuthProvider, string> = { google, microsoft }

export function ProviderLogo({ provider }: { provider: OAuthProvider }) {
  return <img className="providerLogo" src={LOGOS[provider]} alt="" width={18} height={18} aria-hidden="true" />
}
