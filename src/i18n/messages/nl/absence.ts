import type { Messages } from '../types.ts'

export const absence: Messages['absence'] = {
  menu: 'Afwezig',
  title: 'Afwezigheid',
  description:
    'Zolang je afwezig bent, sturen teamagenda’s je geen e-mails of pushmeldingen. In de bel zie je toch alles en je eigen herinneringen blijven komen. Je team ziet dat je afwezig bent en kan je in die tijd niet uitnodigen voor afspraken.',
  duration: 'Duur',
  durations: { day: '1 dag', week: '1 week', date: 'Tot een datum', open: 'Tot ik het uitzet' },
  lastDay: 'Laatste dag afwezig',
  invalidDate: 'Kies een dag tussen vandaag en over een jaar.',
  start: 'Afwezig zetten',
  end: 'Afwezigheid beëindigen',
  ending: 'Beëindigen …',
  status: (day) => (day ? `Afwezig tot en met ${day}` : 'Afwezig'),
  ownStatus: (day) => (day ? `Je bent afwezig tot en met ${day}` : 'Je bent afwezig tot je het uitzet'),
  banner: (status) => `${status}. Teamagenda’s sturen je geen e-mails of pushmeldingen.`,
}
