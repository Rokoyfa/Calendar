import { useEffect } from 'react'
import { getBrowserTimeZone, isTimeZone } from '../../../utils/timeZone.ts'
import { useStorage } from '../../storage/index.ts'
import { usePreferences } from '../hooks/usePreferences.ts'

export function TimeZoneSync() {
  const { preferences, updatePreferences } = usePreferences()
  const { mode } = useStorage()
  const stored = preferences.detectedTimeZone
  const detected = getBrowserTimeZone()

  useEffect(() => {
    if (mode !== 'remote' || stored === detected || !isTimeZone(detected)) return
    updatePreferences({ detectedTimeZone: detected }).catch(() => undefined)
  }, [mode, stored, detected, updatePreferences])

  return null
}
