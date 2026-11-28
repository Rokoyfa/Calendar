import type { Messages } from '../types.ts'

export const templates: Messages['templates'] = {
  label: 'Sjablonen',
  save: 'Opslaan als sjabloon',
  name: 'Naam van het sjabloon',
  saved: (name: string) => `Sjabloon ‘${name}’ opgeslagen.`,
  eventHint:
    'Opgeslagen worden titel, duur, locatie, beschrijving, kleur, zichtbaarheid, herinneringen en categorieën zoals Werk. Datum en deelnemers horen niet bij het sjabloon.',
  taskHint:
    'Opgeslagen worden titel, notities, schatting, prioriteit, checklist, categorieën zoals Werk en de vervaldatum vanaf vandaag gerekend.',
  section: {
    title: 'Sjablonen',
    description:
      'Sjablonen vullen een nieuwe afspraak of taak met één klik in. Maak er een aan in het afspraak- of taakformulier met ‘Opslaan als sjabloon’.',
    events: 'Afspraaksjablonen',
    tasks: 'Taaksjablonen',
    empty: 'Nog geen sjablonen.',
    rename: 'Naam wijzigen',
    nameLabel: 'Naam van het sjabloon',
    remove: (name: string) => `Sjabloon ‘${name}’ verwijderen`,
  },
}
