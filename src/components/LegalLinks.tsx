import { useHost } from '../context/HostContext.ts'
import { useI18n } from '../i18n/index.ts'
import { ExternalLink } from './ExternalLink.tsx'

type Links = { imprintUrl?: string; privacyUrl?: string }

function LinkPair({ links }: { links: Links }) {
  const { m } = useI18n()
  return (
    <>
      {links.imprintUrl && <ExternalLink href={links.imprintUrl}>{m.legal.imprint}</ExternalLink>}
      {links.privacyUrl && <ExternalLink href={links.privacyUrl}>{m.legal.privacy}</ExternalLink>}
    </>
  )
}

const hasLinks = (links: Links | undefined) => Boolean(links?.imprintUrl || links?.privacyUrl)

export function LegalLinks() {
  const { legal } = useHost()
  const { m } = useI18n()
  const provider = legal?.provider
  if (!hasLinks(legal) && !hasLinks(provider)) return null
  return (
    <nav className="legalLinks" aria-label={m.legal.label}>
      {hasLinks(legal) && (
        <span className="legalGroup">
          <LinkPair links={legal ?? {}} />
        </span>
      )}
      {provider && hasLinks(provider) && (
        <span className="legalGroup" role="group" aria-label={m.legal.provider(provider.name)}>
          <span className="legalProvider">{provider.name}:</span>
          <LinkPair links={provider} />
        </span>
      )}
    </nav>
  )
}
