import {
  api,
  createTeamCalendar,
  createUser,
  eventInput,
  expect,
  openAs,
  openEvent,
  showCalendar,
  showView,
  test,
} from './helpers.ts'

test(
  'chats about a team event live, marks unread messages and edits own messages',
  { tag: '@engines' },
  async ({ browser }) => {
    const anna = await createUser('Anna')
    const ben = await createUser('Ben')
    const calendarId = await createTeamCalendar(anna, 'Verein', [ben])
    await api(anna, 'POST', '/events', eventInput(calendarId, { title: 'Training' }))

    const annaPage = await openAs(browser, anna)
    await showCalendar(annaPage, 'Verein')
    await showView(annaPage, 'Woche')
    const benPage = await openAs(browser, ben)
    await showCalendar(benPage, 'Verein')
    await showView(benPage, 'Woche')

    const annaDialog = await openEvent(annaPage, 'Training')
    await annaDialog.getByRole('tab', { name: 'Chat' }).click()
    await expect(annaDialog.locator('.chatEmpty')).toBeVisible()
    await annaDialog.getByRole('textbox', { name: 'Nachricht schreiben …' }).fill('Wer bringt die Bälle mit?')
    await annaPage.keyboard.press('Enter')
    await expect(annaDialog.locator('.chatMessage--own .chatText')).toHaveText('Wer bringt die Bälle mit?')

    const benEvent = benPage.locator('.event', { has: benPage.locator('.eventOpen[aria-label^="Training,"]') })
    await expect(benEvent.locator('.unreadBadge')).toHaveAttribute('aria-label', '1 ungelesene Nachrichten')

    const benDialog = await openEvent(benPage, 'Training')
    await benDialog.getByRole('tab', { name: 'Chat (1)' }).click()
    const annaMessage = benDialog.locator('.chatMessage').filter({ hasText: 'Wer bringt die Bälle mit?' })
    await expect(annaMessage.locator('.chatAuthor')).toHaveText('Anna')
    await expect(annaMessage.getByRole('button', { name: 'Bearbeiten' })).toHaveCount(0)
    await benDialog.getByRole('textbox', { name: 'Nachricht schreiben …' }).fill('Ich')
    await benPage.keyboard.press('Enter')
    await expect(annaDialog.locator('.chatMessage').filter({ hasText: 'Ich' }).locator('.chatAuthor')).toHaveText('Ben')

    await benPage.keyboard.press('Escape')
    await expect(benEvent.locator('.unreadBadge')).toHaveCount(0)

    const own = annaDialog.locator('.chatMessage--own').filter({ hasText: 'Wer bringt' })
    await own.getByRole('button', { name: 'Bearbeiten' }).click()
    await own.getByRole('textbox', { name: 'Bearbeiten' }).fill('Wer bringt die Netze mit?')
    await own.getByRole('button', { name: 'Speichern' }).click()
    await expect(own.locator('.chatText')).toHaveText('Wer bringt die Netze mit?')
    await expect(own.locator('.chatEdited')).toHaveText('bearbeitet')

    await own.getByRole('button', { name: 'Löschen' }).click()
    await own.getByRole('button', { name: 'Wirklich löschen' }).click()
    await expect(annaDialog.locator('.chatMessage--own')).toHaveCount(0)
    await expect(annaDialog.locator('.chatMessage')).toHaveCount(1)
  },
)

test('offers no chat for events in the personal calendar', async ({ browser }) => {
  const anna = await createUser('Anna')
  await api(anna, 'POST', '/events', eventInput('personal', { title: 'Zahnarzt' }))
  const page = await openAs(browser, anna)
  await showView(page, 'Woche')
  const dialog = await openEvent(page, 'Zahnarzt')
  await expect(dialog.getByRole('tab', { name: 'Allgemein' })).toBeVisible()
  await expect(dialog.getByRole('tab', { name: /^Chat/ })).toHaveCount(0)
})
