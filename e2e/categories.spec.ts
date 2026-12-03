import type { Locator } from '@playwright/test'
import { api, createUser, eventInput, expect, openAs, openEvent, showView, test, type TestUser } from './helpers.ts'

type ListedEvent = { title: string; categoryIds: string[]; builtinCategories?: string[] }

const eventsOf = async (user: TestUser) =>
  (await api<ListedEvent[]>(user, 'GET', '/events?from=2000-01-01&to=2100-01-01&calendarId=personal')).data

const chip = (dialog: Locator, name: string) =>
  dialog.locator('.categoryChip:not(.categoryChip--builtin)', { hasText: name })

const personalSettings = async (user: TestUser) => {
  const { data } = await api<{ id: string; kind: string }[]>(user, 'GET', '/calendars')
  return `/calendars/${data.find(({ kind }) => kind === 'personal')!.id}/settings?tab=general`
}

test('manages categories, assigns them to events and filters the calendar by them', async ({ browser }) => {
  const anna = await createUser('Anna')
  await api(anna, 'POST', '/events', eventInput('personal', { title: 'Training', start: '09:00', end: '10:00' }))
  await api(anna, 'POST', '/events', eventInput('personal', { title: 'Konzert', start: '18:00', end: '19:00' }))
  await api(anna, 'POST', '/events', eventInput('personal', { title: 'Einkauf', start: '12:00', end: '13:00' }))
  const page = await openAs(browser, anna)

  await page.goto(await personalSettings(anna))
  const section = page.locator('section', { has: page.getByRole('heading', { name: 'Kategorien' }) })
  await section.getByRole('textbox', { name: 'Neue Kategorie' }).fill('Verein')
  await section.getByRole('button', { name: 'Hinzufügen' }).click()
  await expect(section.locator('.itemRow .itemRowMain')).toHaveText(['Verein'])
  await section.getByRole('textbox', { name: 'Neue Kategorie' }).fill('Musik')
  await section.getByRole('button', { name: 'Hinzufügen' }).click()
  await section.locator('.itemRow', { hasText: 'Verein' }).getByRole('button', { name: 'Umbenennen' }).click()
  await section.getByRole('textbox', { name: 'Name der Kategorie' }).fill('Sportverein')
  await section.getByRole('button', { name: 'Speichern' }).click()
  await expect(section.locator('.itemRow .itemRowMain')).toHaveText(['Musik', 'Sportverein'])

  await page.goto('/')
  await showView(page, 'Woche')
  let dialog = await openEvent(page, 'Training')
  await dialog.getByRole('tab', { name: 'Darstellung' }).click()
  await chip(dialog, 'Sportverein').click()
  await dialog.locator('.categoryChip--builtin', { hasText: 'Sport' }).click()
  await expect(dialog.getByRole('checkbox', { name: 'Sport', exact: true })).toBeChecked()
  await dialog.getByRole('button', { name: 'Speichern', exact: true }).click()
  dialog = await openEvent(page, 'Konzert')
  await dialog.getByRole('tab', { name: 'Darstellung' }).click()
  await chip(dialog, 'Musik').click()
  await expect(dialog.getByRole('checkbox', { name: 'Musik' })).toBeChecked()
  await dialog.getByRole('button', { name: 'Speichern', exact: true }).click()
  await expect
    .poll(async () => (await eventsOf(anna)).find(({ title }) => title === 'Training')?.builtinCategories)
    .toEqual(['sport'])

  const visible = page.locator('.eventOpen')
  await expect(visible).toHaveCount(3)
  await page.getByRole('button', { name: 'Menü öffnen' }).click()
  await page.getByRole('button', { name: 'Nach Kategorie filtern' }).click()
  const filter = page.getByRole('dialog', { name: 'Nach Kategorie filtern' })
  await filter.locator('label', { hasText: 'Musik' }).getByRole('checkbox').uncheck()
  await filter.locator('label', { hasText: 'Ohne Kategorie' }).getByRole('checkbox').uncheck()
  await filter.locator('.modalActions').getByRole('button', { name: 'Schließen' }).click()
  await expect(visible).toHaveCount(1)
  await expect(page.locator('.eventOpen[aria-label^="Training,"]')).toHaveCount(1)
  await page.getByRole('button', { name: 'Menü öffnen (Filter aktiv)' }).click()
  const filterItem = page.locator('.drawerMenuItem', { hasText: 'Nach Kategorie filtern' })
  await expect(filterItem.locator('.badge')).toHaveText('aktiv')
  await filterItem.click()
  await filter.getByRole('button', { name: 'Alle anzeigen' }).click()
  await filter.locator('.modalActions').getByRole('button', { name: 'Schließen' }).click()
  await expect(visible).toHaveCount(3)

  await page.goto(await personalSettings(anna))
  await section.getByRole('button', { name: 'Kategorie Musik entfernen' }).click()
  await expect(section.locator('.itemRow .itemRowMain')).toHaveText(['Sportverein'])
  await expect
    .poll(async () => (await eventsOf(anna)).find(({ title }) => title === 'Konzert')?.categoryIds)
    .toEqual([])
})
