export const absence = {
  menu: 'Away',
  title: 'Away',
  description:
    'While you are away, team calendars send you no emails or push notifications. The bell still shows everything, and your own reminders keep coming. Your team sees that you are away and cannot invite you to events in that time.',
  duration: 'How long',
  durations: { day: '1 day', week: '1 week', date: 'Until a date', open: 'Until I turn it off' },
  lastDay: 'Last day away',
  invalidDate: 'Choose a day between today and one year from now.',
  start: 'Set as away',
  end: 'End absence',
  ending: 'Ending …',
  status: (day: string | null) => (day ? `Away until ${day}` : 'Away'),
  ownStatus: (day: string | null) =>
    day ? `You are away until the end of ${day}` : 'You are away until you turn it off',
  banner: (status: string) => `${status}. Team calendars send you no emails or push notifications.`,
}
