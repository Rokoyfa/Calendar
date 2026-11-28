import type { Messages } from '../types.ts'

export const templates: Messages['templates'] = {
  label: 'Plantillas',
  save: 'Guardar como plantilla',
  name: 'Nombre de la plantilla',
  saved: (name: string) => `Plantilla «${name}» guardada.`,
  eventHint:
    'Se guardan el título, la duración, el lugar, la descripción, el color, la visibilidad, los recordatorios y categorías como Trabajo. La fecha y los participantes no forman parte de la plantilla.',
  taskHint:
    'Se guardan el título, las notas, la estimación, la prioridad, la lista de control, categorías como Trabajo y el vencimiento contado desde hoy.',
  section: {
    title: 'Plantillas',
    description:
      'Las plantillas rellenan un nuevo evento o tarea con un clic. Crea una en el formulario del evento o de la tarea con «Guardar como plantilla».',
    events: 'Plantillas de eventos',
    tasks: 'Plantillas de tareas',
    empty: 'Todavía no hay plantillas.',
    rename: 'Cambiar nombre',
    nameLabel: 'Nombre de la plantilla',
    remove: (name: string) => `Eliminar la plantilla «${name}»`,
  },
}
