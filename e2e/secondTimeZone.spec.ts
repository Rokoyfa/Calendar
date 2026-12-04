import { api, createUser, expect, openAs, test } from './helpers.ts'

test('shows a second time column chosen in the settings', { tag: '@engines' }, async ({ browser }) => {
  const user = await createUser('Anna')
  await api(user, 'PATCH', '/preferences', { timeZone: 'Europe/Berlin' })
  const page = await openAs(browser, user)
  await page.goto('/settings?tab=appearance')

  const toggle = page.getByRole('switch', { name: 'Zweite Zeitzone anzeigen' })
  await toggle.focus()
  await page.keyboard.press('Space')
  await expect(toggle).toBeChecked()
  await page.locator('select[name=secondTimeZone]').selectOption('America/New_York')
  await expect
    .poll(async () => (await api(user, 'GET', '/preferences')).data)
    .toMatchObject({ showSecondTimeZone: true, secondTimeZone: 'America/New_York' })

  await page.goto('/?date=2026-12-07&view=day')
  const column = page.locator('.dayTime--secondary')
  await expect(column.locator('.timeZoneCity')).toHaveText('New York')
  await expect(column.locator('.timeZoneOffset')).toHaveText('UTC−5')
  await expect(column.locator('.time').nth(15)).toContainText('09:00')
  await expect(page.locator('.dayTime:not(.dayTime--secondary) .timeZoneCity')).toHaveText('Berlin')

  await page.goto('/?date=2026-07-07&view=week')
  await expect(column.locator('.time').nth(15)).toContainText('09:00')
  await expect(column.locator('.timeZoneOffset')).toHaveText('UTC−4')

  await api(user, 'PATCH', '/preferences', { showSecondTimeZone: false })
  await page.reload()
  await expect(page.locator('.headerTitle')).toBeVisible()
  await expect(column).toHaveCount(0)
})
