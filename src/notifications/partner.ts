import { AndroidImportance } from 'react-native-notify-kit'
import { ChronoUnit, LocalDate } from '@js-joda/core'
import moment from 'moment'
import i18n from '@/i18n/i18n'
import { ADVANCE_PERIOD_NOTICE_DAYS_INIT_VALUE } from '@/config'
import {
  partnerReminderObservable,
  partnerSnapshotObservable,
} from '@/local-storage'
import { PartnerSnapshot, PeriodWindow } from '@/lib/partner/snapshot'
import {
  cancelReminder,
  ReminderContent,
  scheduleReminder,
} from '@/notifications/notifications'
import { PartnerReminder, PartnerReminderId } from '@/notifications/types'

const REMINDER_HOUR = 6
const CHANNEL_ID = 'partner'

// one per predicted period, so that reminders continue without a new scan
const REMINDER_IDS: readonly PartnerReminderId[] = [
  'partner-0',
  'partner-1',
  'partner-2',
]

const getContent = (
  { start, end }: PeriodWindow,
  advanceNoticeDays: number
): ReminderContent => ({
  title: i18n.t('notifications.partner.title'),
  body: i18n.t('notifications.partner.body', {
    start: advanceNoticeDays,
    end:
      advanceNoticeDays +
      LocalDate.parse(start).until(LocalDate.parse(end), ChronoUnit.DAYS),
  }),
  channelId: CHANNEL_ID,
  channelName: i18n.t('notifications.partner.channelName'),
  importance: AndroidImportance.DEFAULT,
})

export const updatePartnerReminders = async (): Promise<void> => {
  await Promise.all(REMINDER_IDS.map(cancelReminder))

  const snapshot: PartnerSnapshot | null = partnerSnapshotObservable.value
  const reminder: PartnerReminder | undefined = partnerReminderObservable.value
  if (!snapshot || !reminder?.enabled) return

  const advanceNoticeDays =
    reminder.advanceNoticeDays ?? ADVANCE_PERIOD_NOTICE_DAYS_INIT_VALUE

  await Promise.all(
    REMINDER_IDS.map(async (id, i) => {
      const period = snapshot.predictedPeriods[i]
      if (!period) return

      const reminderDate = moment(period.start, 'YYYY-MM-DD')
        .subtract(advanceNoticeDays, 'days')
        .hours(REMINDER_HOUR)
      if (!reminderDate.isAfter()) return

      await scheduleReminder(
        id,
        getContent(period, advanceNoticeDays),
        reminderDate.valueOf()
      )
    })
  )
}
