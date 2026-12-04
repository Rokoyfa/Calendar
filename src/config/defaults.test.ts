import { describe, expect, it } from 'vitest'
import { PUBLIC_API_BASE_URL, resolveApiBaseUrl } from './defaults.ts'

describe('resolveApiBaseUrl', () => {
  it('uses the public backend for a tenant without an own address', () => {
    expect(resolveApiBaseUrl({ tenant: 'acme' })).toBe(PUBLIC_API_BASE_URL)
  })

  it('keeps an own address, also for a tenant', () => {
    expect(resolveApiBaseUrl({ tenant: 'acme', apiBaseUrl: '/api' })).toBe('/api')
  })

  it('falls back to the relative default without a tenant', () => {
    expect(resolveApiBaseUrl({})).toBe('/api')
  })
})
