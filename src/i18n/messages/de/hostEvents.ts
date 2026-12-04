import type { Messages } from '../types.ts'

export const hostEvents: Messages['hostEvents'] = {
  title: 'Events',
  description:
    'Termine, die der Anbieter dieses Kalenders für alle ankündigt, zum Beispiel Livestreams oder Verkaufsstarts. Sie erscheinen in deinem persönlichen Kalender. Wenn du erinnert werden möchtest, übernimm einen Termin in deinen Kalender.',
  show: 'Events anzeigen',
  source: 'Events',
  eventNotice:
    'Vom Anbieter dieses Kalenders angekündigt. Übernimm den Termin in deinen Kalender, um erinnert zu werden.',
}
