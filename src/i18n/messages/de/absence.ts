import type { Messages } from '../types.ts'

export const absence: Messages['absence'] = {
  menu: 'Abwesenheit',
  title: 'Abwesenheit',
  description:
    'Während du abwesend bist, bekommst du aus Team-Kalendern keine E-Mails und Push-Nachrichten. In der Glocke siehst du trotzdem alles, und deine eigenen Erinnerungen kommen weiter. Dein Team sieht, dass du abwesend bist, und kann dich zu Terminen in dieser Zeit nicht einladen.',
  duration: 'Dauer',
  durations: { day: '1 Tag', week: '1 Woche', date: 'Bis Datum', open: 'Bis ich es ausschalte' },
  lastDay: 'Letzter Tag der Abwesenheit',
  invalidDate: 'Wähle einen Tag zwischen heute und in einem Jahr.',
  start: 'Abwesend schalten',
  end: 'Abwesenheit beenden',
  ending: 'Wird beendet …',
  status: (day) => (day ? `Abwesend bis ${day}` : 'Abwesend'),
  ownStatus: (day) => (day ? `Du bist abwesend bis einschließlich ${day}` : 'Du bist abwesend, bis du es ausschaltest'),
  banner: (status) => `${status}. Aus Team-Kalendern bekommst du keine E-Mails und Push-Nachrichten.`,
}
