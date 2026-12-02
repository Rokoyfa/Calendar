import { rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Page } from '@playwright/test'
import { API_URL } from './env.ts'
import { expect, test } from './helpers.ts'

const harness = (params: Record<string, string>) =>
  `/e2e/harness/features.html?${new URLSearchParams({ features: 'auth,registration', path: '/login', ...params })}`

const legalNav = (page: Page) => page.getByRole('navigation', { name: 'Rechtliches' })
const providerGroup = (page: Page) => legalNav(page).getByRole('group', { name: 'Dienstanbieter: Calverdo' })

const tenantFile = () => join(process.env.E2E_DATA_DIR!, 'tenant-config.json')

const withTenantConfig = async (config: unknown, run: () => Promise<void>) => {
  writeFileSync(tenantFile(), JSON.stringify(config))
  try {
    await run()
  } finally {
    rmSync(tenantFile(), { force: true })
  }
}

const HOST_LEGAL = { imprintUrl: 'https://verein.example/impressum', privacyUrl: 'https://verein.example/datenschutz' }

test.describe.configure({ mode: 'serial' })

test('shows the links of the page and of the operator of the backend', async ({ page }) => {
  await page.goto(harness({ imprint: 'https://host.example/impressum', privacy: 'https://host.example/datenschutz' }))
  const nav = legalNav(page)
  const own = nav.getByRole('link', { name: 'Impressum' }).first()
  await expect(own).toHaveAttribute('href', 'https://host.example/impressum')
  await expect(nav.getByRole('link', { name: 'Datenschutz' }).first()).toHaveAttribute(
    'href',
    'https://host.example/datenschutz',
  )
  await expect(own).toHaveAttribute('target', '_blank')
  await expect(own).toHaveAttribute('rel', 'noopener noreferrer')
  await expect(providerGroup(page).getByRole('link', { name: 'Impressum' })).toHaveAttribute(
    'href',
    'https://calverdo.example/imprint',
  )

  await page.getByRole('link', { name: 'Jetzt registrieren' }).click()
  await expect(providerGroup(page).getByRole('link', { name: 'Datenschutz' })).toBeVisible()
})

test('ignores legal links that are not https addresses', async ({ page }) => {
  await page.goto(harness({ imprint: 'javascript:alert(1)', privacy: 'http://host.example/datenschutz' }))
  await expect(page.getByRole('heading', { name: 'Anmelden' })).toBeVisible()
  await expect(providerGroup(page)).toBeVisible()
  await expect(legalNav(page).getByRole('link')).toHaveCount(2)
})

test('asks no backend for an operator in local mode', async ({ page }) => {
  const asked: string[] = []
  page.on('request', (request) => {
    if (request.url().endsWith('/provider')) asked.push(request.url())
  })
  await page.goto(
    harness({ features: 'tasks', storage: 'local', path: '/', imprint: 'https://host.example/impressum' }),
  )
  await expect(page.getByRole('button', { name: 'Heute' }).first()).toBeVisible()
  expect(asked).toEqual([])
})

test('shows the links of the tenant and of the operator in tenant mode', async ({ page }) => {
  await withTenantConfig({ legal: HOST_LEGAL, provider: { name: 'Fake' } }, async () => {
    await page.goto(harness({ tenant: 'verein', imprint: 'https://page.example/impressum' }))
    await expect(page.getByRole('heading', { name: 'Anmelden' })).toBeVisible()
    const nav = legalNav(page)
    await expect(nav.getByRole('link', { name: 'Impressum' }).first()).toHaveAttribute('href', HOST_LEGAL.imprintUrl)
    await expect(providerGroup(page)).toContainText('Calverdo')
    await expect(page.getByText('Fake')).toHaveCount(0)
  })
})

test('does not start a tenant without both legal links', async ({ page }) => {
  await withTenantConfig({ legal: { imprintUrl: HOST_LEGAL.imprintUrl } }, async () => {
    const config = await fetch(`${API_URL}/tenant/config`, { headers: { 'X-Calendar-Tenant': 'verein' } })
    expect(config.status).toBe(403)
    expect(((await config.json()) as { code: string }).code).toBe('tenantUnavailable')
    const sessionCheck = await fetch(`${API_URL}/auth/me`, { headers: { 'X-Calendar-Tenant': 'verein' } })
    expect(sessionCheck.status).toBe(403)
    expect((await fetch(`${API_URL}/provider`, { headers: { 'X-Calendar-Tenant': 'verein' } })).status).toBe(200)

    await page.goto(
      harness({ tenant: 'verein', imprint: 'https://page.example/impressum', privacy: 'https://page.example/privacy' }),
    )
    await expect(page.getByRole('alert')).toHaveText(
      'Dieser Kalender ist zurzeit nicht verfügbar. Bitte wende dich an den Betreiber dieser Seite.',
    )
    await expect(page.getByRole('heading', { name: 'Anmelden' })).toHaveCount(0)
  })
})

test('lists the legal links at the bottom of the menu in the calendar', async ({ page }) => {
  await page.goto(
    harness({
      features: 'tasks',
      storage: 'local',
      path: '/',
      imprint: 'https://host.example/impressum',
      privacy: 'https://host.example/datenschutz',
    }),
  )
  await page.getByRole('button', { name: 'Menü öffnen' }).click()
  const menu = page.getByRole('dialog', { name: 'Menü' })
  const legal = menu.getByRole('navigation', { name: 'Rechtliches' })
  await expect(legal.getByRole('link', { name: 'Impressum' })).toHaveAttribute('href', 'https://host.example/impressum')
  await expect(legal.getByRole('link', { name: 'Datenschutz' })).toHaveAttribute(
    'href',
    'https://host.example/datenschutz',
  )
  await expect(legal.getByRole('group')).toHaveCount(0)
})

test('shows the links only once when the tenant uses the pages of the operator', async ({ page }) => {
  await withTenantConfig(
    { legal: { imprintUrl: 'https://calverdo.example/imprint', privacyUrl: 'https://calverdo.example/privacy/' } },
    async () => {
      await page.goto(harness({ tenant: 'calverdo' }))
      await expect(page.getByRole('heading', { name: 'Anmelden' })).toBeVisible()
      const nav = legalNav(page)
      await expect(nav.getByRole('link', { name: 'Impressum' })).toHaveAttribute(
        'href',
        'https://calverdo.example/imprint',
      )
      await expect(nav.getByRole('link')).toHaveCount(2)
      await expect(nav.getByRole('group')).toHaveCount(0)
    },
  )
})

test('points to the privacy policies right above the registration button', async ({ page }) => {
  await page.goto(harness({ path: '/register', privacy: 'https://host.example/datenschutz' }))
  const notice = page.locator('.privacyNotice')
  await expect(notice).toContainText('Wie deine Angaben verarbeitet werden, erfährst du hier:')
  await expect(notice.getByRole('link', { name: 'Datenschutzerklärung', exact: true })).toHaveAttribute(
    'href',
    'https://host.example/datenschutz',
  )
  await expect(notice.getByRole('link', { name: 'Datenschutzerklärung von Calverdo' })).toHaveAttribute(
    'href',
    'https://calverdo.example/privacy',
  )
  await expect(page.locator('.privacyNotice ~ button[type=submit]')).toHaveText('Konto erstellen')
})
