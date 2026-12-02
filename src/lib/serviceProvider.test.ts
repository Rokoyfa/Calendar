import { afterEach, describe, expect, it, vi } from 'vitest'
import { loadServiceProvider, toProvider } from './serviceProvider.ts'

describe('toProvider', () => {
  it('keeps the name and only https links', () => {
    const issues: string[] = []
    const provider = toProvider(
      { name: ' Calverdo ', imprintUrl: 'https://calverdo.example/imprint', privacyUrl: 'http://x.example' },
      issues,
    )
    expect(provider).toEqual({ name: 'Calverdo', imprintUrl: 'https://calverdo.example/imprint' })
    expect(issues).toHaveLength(1)
  })

  it('ignores a provider without a name', () => {
    expect(toProvider({ imprintUrl: 'https://calverdo.example/imprint' }, [])).toBeNull()
    expect(toProvider({ name: 'x'.repeat(101) }, [])).toBeNull()
  })
})

describe('loadServiceProvider', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('loads the provider without credentials', async () => {
    const fetchMock = vi.fn(
      async () => new Response(JSON.stringify({ name: 'Calverdo', privacyUrl: 'https://calverdo.example/privacy' })),
    )
    vi.stubGlobal('fetch', fetchMock)
    const { provider } = await loadServiceProvider('https://api.example.com/v2/')
    expect(provider).toEqual({ name: 'Calverdo', privacyUrl: 'https://calverdo.example/privacy' })
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.example.com/v2/provider',
      expect.objectContaining({ credentials: 'omit' }),
    )
  })

  it('has no provider when the backend does not know one', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('{}', { status: 404 })),
    )
    expect((await loadServiceProvider('/api')).provider).toBeNull()
  })
})
