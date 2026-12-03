import type { Browser } from '@playwright/test'
import { api, createUser, expect, newPageAs, showView, test, type TestUser } from './helpers.ts'

const openOn = async (browser: Browser, user: TestUser, date: string) => {
  const page = await newPageAs(browser, user)
  await page.clock.setFixedTime(new Date(`${date}T10:00:00+01:00`))
  await page.goto('/')
  await expect(page.locator('.headerTitle')).toBeVisible()
  return page
}

const savedRegion = async (user: TestUser) =>
  (await api<{ holidays: string }>(user, 'GET', '/preferences')).data.holidays

test('shows the public holidays of the region in every view', async ({ browser }) => {
  const user = await createUser('Anna')
  const page = await openOn(browser, user, '2027-01-04')
  const epiphany = page.locator('.holidayLabel', { hasText: 'Heilige Drei Könige' })

  await showView(page, 'Monat')
  await expect(page.locator('[data-date="2027-01-01"] .holidayLabel')).toHaveText('Neujahr')
  await expect(page.locator('[data-date="2027-01-01"]').first()).toHaveAttribute('aria-label', /Neujahr/)
  await expect(epiphany).toHaveCount(0)

  await page.goto('/settings?tab=appearance')
  await expect(page.locator('select[name=holidayCountry]')).toHaveValue('auto')
  await page.locator('select[name=holidayCountry]').selectOption('DE')
  await page.locator('select[name=holidayRegion]').selectOption('BY')
  await expect.poll(() => savedRegion(user)).toBe('DE-BY')
  await page.goto('/')
  await showView(page, 'Woche')
  await expect(page.locator('.day.holiday .holidayLabel')).toHaveText('Heilige Drei Könige')
  await showView(page, 'Agenda')
  await expect(epiphany).toBeVisible()

  await page.goto('/settings?tab=appearance')
  await page.locator('select[name=holidayCountry]').selectOption('off')
  await expect.poll(() => savedRegion(user)).toBe('off')
  await page.goto('/')
  await showView(page, 'Monat')
  await expect(page.locator('.holidayLabel')).toHaveCount(0)
})
