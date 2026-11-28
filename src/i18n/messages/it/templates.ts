import type { Messages } from '../types.ts'

export const templates: Messages['templates'] = {
  label: 'Modelli',
  save: 'Salva come modello',
  name: 'Nome del modello',
  saved: (name: string) => `Modello «${name}» salvato.`,
  eventHint:
    'Vengono salvati titolo, durata, luogo, descrizione, colore, visibilità, promemoria e categorie come Lavoro. Data e partecipanti non fanno parte del modello.',
  taskHint:
    'Vengono salvati titolo, note, stima, priorità, checklist, categorie come Lavoro e la scadenza calcolata da oggi.',
  section: {
    title: 'Modelli',
    description:
      'I modelli compilano un nuovo evento o una nuova attività con un clic. Creane uno nel modulo dell’evento o dell’attività con «Salva come modello».',
    events: 'Modelli di eventi',
    tasks: 'Modelli di attività',
    empty: 'Ancora nessun modello.',
    rename: 'Rinomina',
    nameLabel: 'Nome del modello',
    remove: (name: string) => `Elimina il modello «${name}»`,
  },
}
