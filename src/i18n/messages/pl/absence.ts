import type { Messages } from '../types.ts'

export const absence: Messages['absence'] = {
  menu: 'Nieobecność',
  title: 'Nieobecność',
  description:
    'Gdy jesteś nieobecny, kalendarze zespołów nie wysyłają ci e-maili ani powiadomień push. W dzwonku nadal widzisz wszystko, a twoje własne przypomnienia nadal przychodzą. Twój zespół widzi, że jesteś nieobecny, i nie może zaprosić cię na wydarzenia w tym czasie.',
  duration: 'Czas trwania',
  durations: { day: '1 dzień', week: '1 tydzień', date: 'Do daty', open: 'Dopóki nie wyłączę' },
  lastDay: 'Ostatni dzień nieobecności',
  invalidDate: 'Wybierz dzień od dziś do roku naprzód.',
  start: 'Ustaw nieobecność',
  end: 'Zakończ nieobecność',
  ending: 'Kończenie …',
  status: (day) => (day ? `Nieobecny do ${day}` : 'Nieobecny'),
  ownStatus: (day) => (day ? `Jesteś nieobecny do ${day} włącznie` : 'Jesteś nieobecny, dopóki tego nie wyłączysz'),
  banner: (status) => `${status}. Kalendarze zespołów nie wysyłają ci e-maili ani powiadomień push.`,
}
