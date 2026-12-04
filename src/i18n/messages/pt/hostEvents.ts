import type { Messages } from '../types.ts'

export const hostEvents: Messages['hostEvents'] = {
  title: 'Eventos',
  description:
    'Eventos que o provedor deste calendário anuncia para todos, por exemplo transmissões ao vivo ou lançamentos. Eles aparecem no seu calendário pessoal. Para receber um lembrete, adicione o evento ao seu calendário.',
  show: 'Mostrar eventos',
  source: 'Eventos',
  eventNotice: 'Anunciado pelo provedor deste calendário. Adicione-o ao seu calendário para receber um lembrete.',
}
