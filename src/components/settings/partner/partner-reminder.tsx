import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'

import AppSwitch from '@/components/common/app-switch'
import AdvanceNoticeDaysSlider from '@/components/settings/customization/advance-notice-days-slider'
import { usePermissionDialog } from '@/components/settings/reminders/use-permission-dialog'
import { ADVANCE_PERIOD_NOTICE_DAYS_INIT_VALUE } from '@/config'
import { partnerReminderObservable, savePartnerReminder } from '@/local-storage'
import { PartnerReminder as Reminder } from '@/notifications/types'

export const PartnerReminder = () => {
  const { t } = useTranslation(undefined, {
    keyPrefix: 'sideMenu.settings.partner.reminder',
  })
  const requestPermission = usePermissionDialog()
  const [reminder, setReminder] = useState<Reminder>(
    partnerReminderObservable.value
  )
  const { enabled, advanceNoticeDays = ADVANCE_PERIOD_NOTICE_DAYS_INIT_VALUE } =
    reminder

  const updateReminder = async (changes: Partial<Reminder>): Promise<void> => {
    const newReminder = { ...reminder, ...changes }
    setReminder(newReminder)
    await savePartnerReminder(newReminder)
  }

  const onToggle = async (isEnabled: boolean): Promise<void> => {
    if (isEnabled && !(await requestPermission())) return
    await updateReminder({ enabled: isEnabled })
  }

  return (
    <>
      <AppSwitch
        onToggle={onToggle}
        text={enabled ? t('on', { count: advanceNoticeDays }) : t('off')}
        value={enabled}
        disabled={false}
      />
      {enabled && (
        <AdvanceNoticeDaysSlider
          disabled={false}
          advanceNoticeDays={advanceNoticeDays}
          onAdvanceNoticeDaysChange={([days]: number[]) =>
            updateReminder({ advanceNoticeDays: days })
          }
        />
      )}
    </>
  )
}
