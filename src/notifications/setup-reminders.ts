import { getBleedingDaysSortedByDate } from '@/db'
import nothingChanged from '@/db/db-unchanged'
import i18n from '@/i18n/i18n'
import {
  advanceNoticeDaysObservable,
  partnerReminderObservable,
  partnerSnapshotObservable,
  periodReminderObservable,
  tempReminderObservable,
} from '@/local-storage'

import { updateTemperatureReminder } from '@/notifications/temperature'
import { TemperatureReminder } from '@/notifications/types'
import { updatePeriodReminder } from '@/notifications/period'
import { updatePartnerReminders } from '@/notifications/partner'

const logError = (error: unknown): void =>
  console.error('Error updating reminder:', error)

const onPeriodInputChange = (): void => {
  updatePeriodReminder().catch(logError)
}

const onTemperatureReminderChange = (reminder: TemperatureReminder): void => {
  updateTemperatureReminder(reminder).catch(logError)
}

const onPartnerInputChange = (): void => {
  updatePartnerReminders().catch(logError)
}

const onBleedingDaysChange = (_: unknown, changes: unknown): void => {
  // realm also fires on registration and without actual changes
  if (!nothingChanged(changes)) onPeriodInputChange()
}

export const refreshReminders = (): void => {
  onPeriodInputChange()
  onTemperatureReminderChange(tempReminderObservable.value)
  onPartnerInputChange()
}

export const setupReminders = (): (() => void) => {
  const bleedingDays = getBleedingDaysSortedByDate()
  bleedingDays.addListener(onBleedingDaysChange)
  i18n.on('languageChanged', refreshReminders)

  const unsubscribers: (() => void)[] = [
    periodReminderObservable(onPeriodInputChange, false),
    advanceNoticeDaysObservable(onPeriodInputChange, false),
    tempReminderObservable(onTemperatureReminderChange, false),
    partnerSnapshotObservable(onPartnerInputChange, false),
    partnerReminderObservable(onPartnerInputChange, false),
  ]

  return () => {
    bleedingDays.removeListener(onBleedingDaysChange)
    i18n.off('languageChanged', refreshReminders)
    unsubscribers.forEach((unsubscribe) => unsubscribe())
  }
}
