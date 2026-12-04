import type { Messages } from '../types.ts'

export const absence: Messages['absence'] = {
  menu: 'Ausência',
  title: 'Ausência',
  description:
    'Enquanto você estiver ausente, os calendários de equipe não enviam e-mails nem notificações push. No sino você continua vendo tudo, e seus próprios lembretes continuam chegando. Sua equipe vê que você está ausente e não pode convidar você para eventos nesse período.',
  duration: 'Duração',
  durations: { day: '1 dia', week: '1 semana', date: 'Até uma data', open: 'Até eu desativar' },
  lastDay: 'Último dia de ausência',
  invalidDate: 'Escolha um dia entre hoje e daqui a um ano.',
  start: 'Marcar como ausente',
  end: 'Encerrar ausência',
  ending: 'Encerrando …',
  status: (day) => (day ? `Ausente até ${day}` : 'Ausente'),
  ownStatus: (day) => (day ? `Você está ausente até ${day}, inclusive` : 'Você está ausente até desativar'),
  banner: (status) => `${status}. Os calendários de equipe não enviam e-mails nem notificações push para você.`,
}
