import type { Messages } from '../types.ts'
import { plural } from './grammar.ts'

export const timeStats: Messages['timeStats'] = {
  menu: 'Statystyki czasu',
  title: 'Statystyki czasu',
  period: 'Okres',
  periods: { week: 'Tydzień', month: 'Miesiąc', year: 'Rok' },
  previous: 'Poprzedni okres',
  next: 'Następny okres',
  today: 'Dziś',
  range: (from: string, to: string) => `${from} – ${to}`,
  total: 'Zaplanowany czas',
  events: 'Wydarzenia z godziną',
  allDay: 'Wydarzenia całodniowe',
  perDay: 'Na zajęty dzień',
  byCalendar: 'Według kalendarza',
  byCategory: 'Według kategorii',
  byDay: 'Według dnia',
  byMonth: 'Według miesiąca',
  uncategorized: 'Bez kategorii',
  empty: 'W tym okresie nie ma wydarzeń z godziną.',
  hint: 'Liczone są wydarzenia z godziną w pokazanych kalendarzach. Nakładające się wydarzenia liczą się osobno, a wydarzenie z kilkoma kategoriami liczy się w każdej z nich.',
  tasks: 'Zadania',
  tasksDone: (count: number) => `Ukończono ${count} ${plural(count, 'zadanie', 'zadania', 'zadań')}`,
  tasksEstimate: (duration: string) => `Szacowany nakład pracy: ${duration}`,
  tasksPlanned: (duration: string) => `Zaplanowano w blokach zadań: ${duration}`,
  share: (percent: string) => `${percent} czasu`,
}
