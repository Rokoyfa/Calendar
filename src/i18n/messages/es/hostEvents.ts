import type { Messages } from '../types.ts'

export const hostEvents: Messages['hostEvents'] = {
  title: 'Eventos',
  description:
    'Eventos que el proveedor de este calendario anuncia para todos, por ejemplo directos o lanzamientos. Aparecen en tu calendario personal. Si quieres un recordatorio, añade el evento a tu calendario.',
  show: 'Mostrar eventos',
  source: 'Eventos',
  eventNotice: 'Anunciado por el proveedor de este calendario. Añádelo a tu calendario para recibir un recordatorio.',
}
