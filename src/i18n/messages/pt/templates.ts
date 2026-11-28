import type { Messages } from '../types.ts'

export const templates: Messages['templates'] = {
  label: 'Modelos',
  save: 'Salvar como modelo',
  name: 'Nome do modelo',
  saved: (name: string) => `Modelo “${name}” salvo.`,
  eventHint:
    'São salvos título, duração, local, descrição, cor, visibilidade, lembretes e categorias como Trabalho. Data e participantes não fazem parte do modelo.',
  taskHint:
    'São salvos título, notas, estimativa, prioridade, checklist, categorias como Trabalho e o prazo contado a partir de hoje.',
  section: {
    title: 'Modelos',
    description:
      'Modelos preenchem um novo evento ou tarefa com um clique. Crie um no formulário do evento ou da tarefa com “Salvar como modelo”.',
    events: 'Modelos de eventos',
    tasks: 'Modelos de tarefas',
    empty: 'Ainda não há modelos.',
    rename: 'Renomear',
    nameLabel: 'Nome do modelo',
    remove: (name: string) => `Excluir o modelo “${name}”`,
  },
}
