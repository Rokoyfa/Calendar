import type { Locator, Page } from '@playwright/test'
import {
  addDays,
  api,
  centerHour,
  createUser,
  eventInput,
  expect,
  openAs,
  showView,
  test,
  today,
  type TestUser,
} from './helpers.ts'

const HOLD_MS = 1100

const center = async (locator: Locator) => {
  const box = (await locator.boundingBox())!
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

const holdAndDrag = async (page: Page, from: Locator, to: Locator, toOffsetY = 0) => {
  const start = await center(from)
  await page.mouse.move(start.x, start.y)
  await page.mouse.down()
  await page.waitForTimeout(HOLD_MS)
  const end = await center(to)
  await page.mouse.move(end.x, end.y + toOffsetY, { steps: 8 })
  await page.mouse.up()
}

const ownEvents = async (user: TestUser) =>
  (
    await api<{ title: string; startDate: string; start: string; endDate: string; end: string }[]>(
      user,
      'GET',
      `/events?from=${addDays(today(), -14)}&to=${addDays(today(), 60)}&calendarId=personal`,
    )
  ).data.map(({ title, startDate, start, endDate, end }) => ({ title, startDate, start, endDate, end }))

const eventBlock = (page: Page, title: string) =>
  page.locator('.event', { has: page.locator(`.eventOpen[aria-label^="${title},"]`) })

test('moves and resizes an event by holding and dragging it', { tag: '@engines' }, async ({ browser }) => {
  const user = await createUser('Anna')
  await api(user, 'POST', '/events', eventInput('personal', { title: 'Training', start: '10:00', end: '11:00' }))
  const page = await openAs(browser, user)
  await showView(page, 'Tag')
  await centerHour(page, '13:00')

  await holdAndDrag(
    page,
    eventBlock(page, 'Training').locator('.eventName'),
    page.locator('.slot[aria-label$="14:00"]'),
  )
  await expect
    .poll(() => ownEvents(user))
    .toEqual([{ title: 'Training', startDate: today(), start: '14:00', endDate: today(), end: '15:00' }])
  await expect(page.locator('.eventOpen[aria-label^="Training,"]')).toHaveAttribute('aria-label', /14:00/)

  await holdAndDrag(
    page,
    eventBlock(page, 'Training').locator('.eventResizeHandle'),
    page.locator('.slot[aria-label$="16:00"]'),
  )
  await expect.poll(async () => (await ownEvents(user))[0].end).toBe('16:30')
  await expect(page.locator('.eventOpen[aria-label^="Training,"]')).toHaveAttribute('aria-label', /16:30/)

  await page.keyboard.press('ControlOrMeta+z')
  await expect.poll(async () => (await ownEvents(user))[0].end).toBe('15:00')
})

test('does not move an event on a short click', { tag: '@engines' }, async ({ browser }) => {
  const user = await createUser('Anna')
  await api(user, 'POST', '/events', eventInput('personal', { title: 'Training' }))
  const page = await openAs(browser, user)
  await showView(page, 'Tag')
  await centerHour(page, '12:00')
  const start = await center(eventBlock(page, 'Training').locator('.eventName'))
  const target = await center(page.locator('.slot[aria-label$="15:00"]'))
  await page.mouse.move(start.x, start.y)
  await page.mouse.down()
  await page.mouse.move(target.x, target.y, { steps: 4 })
  await page.mouse.up()
  await expect.poll(async () => (await ownEvents(user))[0].start).toBe('10:00')
})

test('moves an event to another day in the month view', { tag: '@engines' }, async ({ browser }) => {
  const user = await createUser('Anna')
  await api(user, 'POST', '/events', eventInput('personal', { title: 'Urlaub', allDay: true }))
  const page = await openAs(browser, user)
  await showView(page, 'Monat')
  const target = addDays(today(), (await page.locator(`[data-date="${addDays(today(), 1)}"]`).count()) > 0 ? 1 : -1)
  await holdAndDrag(
    page,
    page.locator('.eventChip', { hasText: 'Urlaub' }).first(),
    page.locator(`[data-date="${target}"]`).first(),
  )
  await expect.poll(async () => (await ownEvents(user))[0].startDate).toBe(target)
})

test('selects a time range by dragging over empty slots', { tag: '@engines' }, async ({ browser }) => {
  const user = await createUser('Anna')
  const page = await openAs(browser, user)
  await showView(page, 'Tag')
  await centerHour(page, '10:00')
  const from = await center(page.locator('.slot[aria-label$="09:00"]'))
  const to = await center(page.locator('.slot[aria-label$="11:00"]'))
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move(to.x, to.y, { steps: 6 })
  await expect(page.locator('.slotSelection')).toBeVisible()
  await page.mouse.up()
  const quick = page.locator('.quickCreate')
  await expect(quick.locator('.quickCreateWhen')).toContainText('09:00')
  await expect(quick.locator('.quickCreateWhen')).toContainText('12:00')
  await page.keyboard.type('Workshop')
  await page.keyboard.press('Enter')
  await expect
    .poll(() => ownEvents(user))
    .toEqual([{ title: 'Workshop', startDate: today(), start: '09:00', endDate: today(), end: '12:00' }])
})
