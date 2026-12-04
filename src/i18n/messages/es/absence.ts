import type { Messages } from '../types.ts'

export const absence: Messages['absence'] = {
  menu: 'Ausencia',
  title: 'Ausencia',
  description:
    'Mientras estás ausente, los calendarios de equipo no te envían correos ni notificaciones push. En la campana sigues viéndolo todo y tus propios recordatorios siguen llegando. Tu equipo ve que estás ausente y no puede invitarte a eventos en ese tiempo.',
  duration: 'Duración',
  durations: { day: '1 día', week: '1 semana', date: 'Hasta una fecha', open: 'Hasta que lo desactive' },
  lastDay: 'Último día de ausencia',
  invalidDate: 'Elige un día entre hoy y dentro de un año.',
  start: 'Marcar como ausente',
  end: 'Terminar ausencia',
  ending: 'Terminando …',
  status: (day) => (day ? `Ausente hasta el ${day}` : 'Ausente'),
  ownStatus: (day) => (day ? `Estás ausente hasta el ${day} incluido` : 'Estás ausente hasta que lo desactives'),
  banner: (status) => `${status}. Los calendarios de equipo no te envían correos ni notificaciones push.`,
}
