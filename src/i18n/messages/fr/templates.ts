import type { Messages } from '../types.ts'

export const templates: Messages['templates'] = {
  label: 'Modèles',
  save: 'Enregistrer comme modèle',
  name: 'Nom du modèle',
  saved: (name: string) => `Modèle «\u00a0${name}\u00a0» enregistré.`,
  eventHint:
    'Sont enregistrés le titre, la durée, le lieu, la description, la couleur, la visibilité, les rappels et les catégories comme Travail. La date et les participants ne font pas partie du modèle.',
  taskHint:
    'Sont enregistrés le titre, les notes, l’estimation, la priorité, la checklist, les catégories comme Travail et l’échéance comptée à partir d’aujourd’hui.',
  section: {
    title: 'Modèles',
    description:
      'Les modèles remplissent un nouvel événement ou une nouvelle tâche en un clic. Créez-en un dans le formulaire de l’événement ou de la tâche avec «\u00a0Enregistrer comme modèle\u00a0».',
    events: 'Modèles d’événements',
    tasks: 'Modèles de tâches',
    empty: 'Aucun modèle pour l’instant.',
    rename: 'Renommer',
    nameLabel: 'Nom du modèle',
    remove: (name: string) => `Supprimer le modèle «\u00a0${name}\u00a0»`,
  },
}
