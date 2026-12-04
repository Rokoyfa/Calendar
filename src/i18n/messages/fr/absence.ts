import type { Messages } from '../types.ts'

export const absence: Messages['absence'] = {
  menu: 'Absence',
  title: 'Absence',
  description:
    'Pendant votre absence, les calendriers d’équipe ne vous envoient ni e-mails ni notifications push. La cloche affiche quand même tout, et vos propres rappels continuent d’arriver. Votre équipe voit que vous êtes absent et ne peut pas vous inviter à des événements pendant cette période.',
  duration: 'Durée',
  durations: { day: '1 jour', week: '1 semaine', date: 'Jusqu’à une date', open: 'Jusqu’à ce que je la désactive' },
  lastDay: 'Dernier jour d’absence',
  invalidDate: 'Choisissez un jour entre aujourd’hui et dans un an.',
  start: 'Me déclarer absent',
  end: 'Terminer l’absence',
  ending: 'Fin en cours …',
  status: (day) => (day ? `Absent jusqu’au ${day}` : 'Absent'),
  ownStatus: (day) =>
    day ? `Vous êtes absent jusqu’au ${day} inclus` : 'Vous êtes absent jusqu’à ce que vous désactiviez l’absence',
  banner: (status) => `${status}. Les calendriers d’équipe ne vous envoient ni e-mails ni notifications push.`,
}
