import type { Messages } from '../types.ts'

export const hostEvents: Messages['hostEvents'] = {
  title: 'Événements',
  description:
    'Événements que le fournisseur de ce calendrier annonce pour tous, par exemple des diffusions en direct ou des lancements. Ils apparaissent dans votre calendrier personnel. Pour recevoir un rappel, ajoutez l’événement à votre calendrier.',
  show: 'Afficher les événements',
  source: 'Événements',
  eventNotice: 'Annoncé par le fournisseur de ce calendrier. Ajoutez-le à votre calendrier pour recevoir un rappel.',
}
