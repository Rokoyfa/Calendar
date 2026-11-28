import type { Messages } from '../types.ts'

export const templates: Messages['templates'] = {
  label: 'Szablony',
  save: 'Zapisz jako szablon',
  name: 'Nazwa szablonu',
  saved: (name: string) => `Zapisano szablon „${name}”.`,
  eventHint:
    'Zapisywane są tytuł, czas trwania, miejsce, opis, kolor, widoczność, przypomnienia i kategorie takie jak Praca. Data i uczestnicy nie są częścią szablonu.',
  taskHint:
    'Zapisywane są tytuł, notatki, szacowany czas, priorytet, lista kontrolna, kategorie takie jak Praca i termin liczony od dziś.',
  section: {
    title: 'Szablony',
    description:
      'Szablony wypełniają nowe wydarzenie lub zadanie jednym kliknięciem. Utwórz szablon w formularzu wydarzenia lub zadania przyciskiem „Zapisz jako szablon”.',
    events: 'Szablony wydarzeń',
    tasks: 'Szablony zadań',
    empty: 'Nie ma jeszcze szablonów.',
    rename: 'Zmień nazwę',
    nameLabel: 'Nazwa szablonu',
    remove: (name: string) => `Usuń szablon „${name}”`,
  },
}
