import { useHost } from '../context/HostContext.ts'
import { useI18n } from '../i18n/index.ts'
import { ExternalLink } from './ExternalLink.tsx'

export function PrivacyNotice() {
  const { legal } = useHost()
  const { m } = useI18n()
  const own = legal?.privacyUrl
  const provider = legal?.provider
  const providerUrl = provider?.privacyUrl
  if (!own && !providerUrl) return null
  return (
    <p className="formHint privacyNotice">
      {m.legal.notice} {own && <ExternalLink href={own}>{m.legal.privacyPolicy}</ExternalLink>}
      {own && providerUrl && ' · '}
      {provider && providerUrl && (
        <ExternalLink href={providerUrl}>{m.legal.providerPrivacy(provider.name)}</ExternalLink>
      )}
    </p>
  )
}
