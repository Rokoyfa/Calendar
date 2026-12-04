import type { Messages } from '../types.ts'

export const absence: Messages['absence'] = {
  menu: 'Assenza',
  title: 'Assenza',
  description:
    'Mentre sei assente, i calendari del team non ti inviano email né notifiche push. Nella campanella vedi comunque tutto e i tuoi promemoria continuano ad arrivare. Il tuo team vede che sei assente e non può invitarti a eventi in quel periodo.',
  duration: 'Durata',
  durations: { day: '1 giorno', week: '1 settimana', date: 'Fino a una data', open: 'Finché non la disattivo' },
  lastDay: 'Ultimo giorno di assenza',
  invalidDate: 'Scegli un giorno tra oggi e tra un anno.',
  start: 'Segna come assente',
  end: 'Termina assenza',
  ending: 'Chiusura …',
  status: (day) => (day ? `Assente fino al ${day}` : 'Assente'),
  ownStatus: (day) => (day ? `Sei assente fino al ${day} incluso` : 'Sei assente finché non la disattivi'),
  banner: (status) => `${status}. I calendari del team non ti inviano email né notifiche push.`,
}
