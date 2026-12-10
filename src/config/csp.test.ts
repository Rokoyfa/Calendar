import { describe, expect, it } from 'vitest'
import { connectOrigins, contentSecurityPolicy } from './csp.ts'

describe('content security policy', () => {
  it('allows the API origins over HTTPS and WebSocket', () => {
    expect(connectOrigins(['/api', 'https://api.calverdo.com/v3', 'https://api.calverdo.com/x', undefined])).toEqual([
      'https://api.calverdo.com',
      'wss://api.calverdo.com',
    ])
    expect(connectOrigins(['http://localhost:3000/api'])).toEqual(['http://localhost:3000', 'ws://localhost:3000'])
    expect(connectOrigins(['javascript:alert(1)', 'ftp://example.com'])).toEqual([])
  })

  it('allows no inline code and no foreign scripts', () => {
    const policy = contentSecurityPolicy(['https://api.calverdo.com'])
    expect(policy).toContain("script-src 'self';")
    expect(policy).toContain("connect-src 'self' https://api.calverdo.com;")
    expect(policy).not.toContain('unsafe')
  })
})
