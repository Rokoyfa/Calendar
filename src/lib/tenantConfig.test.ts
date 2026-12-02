import { afterEach, describe, expect, it, vi } from 'vitest'
import { applyTenantConfig, hasRequiredLegalLinks, loadTenantConfig, toTenantOptions } from './tenantConfig.ts'

describe('toTenantOptions', () => {
  it('keeps display settings and features but never backend switches', () => {
    const { options } = toTenantOptions({
      features: { auth: false, attachments: false, registration: false },
      appearance: { accentColor: '#365caf' },
      locale: 'de-DE',
      tenant: 'other',
      apiBaseUrl: 'https://evil.example',
      storageMode: 'local',
    })
    expect(options).toEqual({
      features: { attachments: false, registration: false },
      appearance: { accentColor: '#365caf' },
      locale: 'de-DE',
    })
  })

  it('overrides the settings on the page where it sets something', () => {
    const { options } = toTenantOptions({ features: { attachments: false, trash: false }, locale: 'de-DE' })
    const merged = applyTenantConfig(
      { tenant: 'acme', features: { attachments: true, chat: false }, locale: 'en-GB', readOnly: true },
      options,
    )
    expect(merged.features).toEqual({ attachments: false, trash: false, chat: false, auth: true })
    expect(merged.locale).toBe('de-DE')
    expect(merged.readOnly).toBe(true)
  })

  it('always turns sign-in on and keeps the connection settings of the page', () => {
    const merged = applyTenantConfig(
      { tenant: 'acme', apiBaseUrl: 'https://api.example.com', features: { auth: false } },
      toTenantOptions({ features: { auth: false }, apiBaseUrl: 'https://evil.example' }).options,
    )
    expect(merged.features?.auth).toBe(true)
    expect(merged.apiBaseUrl).toBe('https://api.example.com')
    expect(merged.tenant).toBe('acme')
  })

  it('uses the page settings with sign-in when the backend sends nothing', () => {
    const merged = applyTenantConfig({ tenant: 'acme', locale: 'en-GB' }, null)
    expect(merged.locale).toBe('en-GB')
    expect(merged.features?.auth).toBe(true)
  })

  it('ignores the tenant when the page stores locally', () => {
    const merged = applyTenantConfig({ tenant: 'acme', storageMode: 'local', locale: 'en-GB' }, { locale: 'de-DE' })
    expect(merged.tenant).toBeUndefined()
    expect(merged.locale).toBe('en-GB')
    expect(merged.features?.auth).toBeUndefined()
  })
})

describe('legal links of the tenant', () => {
  it('keeps only https links of the host', () => {
    const { options, issues } = toTenantOptions({
      legal: { imprintUrl: 'https://verein.example/impressum', privacyUrl: 'javascript:alert(1)' },
    })
    expect(options.legal).toEqual({ imprintUrl: 'https://verein.example/impressum' })
    expect(issues).toHaveLength(1)
  })

  it('needs both an imprint and a privacy link', () => {
    const both = { imprintUrl: 'https://verein.example/impressum', privacyUrl: 'https://verein.example/datenschutz' }
    expect(hasRequiredLegalLinks({ legal: both })).toBe(true)
    expect(hasRequiredLegalLinks({ legal: { imprintUrl: both.imprintUrl } })).toBe(false)
    expect(hasRequiredLegalLinks({ legal: { privacyUrl: both.privacyUrl } })).toBe(false)
    expect(hasRequiredLegalLinks({ legal: { ...both, privacyUrl: 'ftp://verein.example' } })).toBe(false)
    expect(hasRequiredLegalLinks({})).toBe(false)
  })

  it('ignores a provider in the tenant configuration', () => {
    const { options } = toTenantOptions({ provider: { name: 'Fake' }, locale: 'de-DE' })
    expect(options).toEqual({ locale: 'de-DE' })
  })
})

describe('loadTenantConfig', () => {
  afterEach(() => vi.unstubAllGlobals())

  const answer = (status: number, body: unknown) =>
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify(body), { status })),
    )

  it('reports a tenant that the backend refuses for missing legal links', async () => {
    answer(403, { code: 'tenantUnavailable', message: 'x' })
    expect(await loadTenantConfig('/api', 'verein')).toEqual({ available: false })
  })

  it('fails on other refusals', async () => {
    answer(403, { code: 'originNotAllowed', message: 'x' })
    await expect(loadTenantConfig('/api', 'verein')).rejects.toThrow('403')
  })

  it('returns the settings and sends the tenant header', async () => {
    answer(200, { locale: 'de-DE' })
    const result = await loadTenantConfig('/api/', 'verein')
    expect(result).toEqual({ available: true, options: { locale: 'de-DE' }, issues: [] })
    const [url, init] = vi.mocked(fetch).mock.calls[0]
    expect(url).toBe('/api/tenant/config')
    expect(new Headers(init?.headers).get('X-Calendar-Tenant')).toBe('verein')
  })
})
