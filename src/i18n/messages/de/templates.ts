import type { Messages } from '../types.ts'

export const templates: Messages['templates'] = {
  label: 'Vorlagen',
  save: 'Als Vorlage speichern',
  name: 'Name der Vorlage',
  saved: (name: string) => `Vorlage „${name}“ gespeichert.`,
  eventHint:
    'Gespeichert werden Titel, Dauer, Ort, Beschreibung, Farbe, Sichtbarkeit, Erinnerungen und Kategorien wie Arbeit. Datum und Teilnehmende gehören nicht zur Vorlage.',
  taskHint:
    'Gespeichert werden Titel, Notizen, Schätzung, Priorität, Checkliste, Kategorien wie Arbeit und die Fälligkeit ab heute gerechnet.',
  section: {
    title: 'Vorlagen',
    description:
      'Vorlagen füllen einen neuen Termin oder eine neue Aufgabe mit einem Klick aus. Lege eine im Termin- oder Aufgabenformular mit „Als Vorlage speichern“ an.',
    events: 'Terminvorlagen',
    tasks: 'Aufgabenvorlagen',
    empty: 'Noch keine Vorlagen.',
    rename: 'Umbenennen',
    nameLabel: 'Name der Vorlage',
    remove: (name: string) => `Vorlage „${name}“ löschen`,
  },
}
