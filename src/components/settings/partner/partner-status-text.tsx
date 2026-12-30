import React from 'react'
import { StyleProp, TextStyle } from 'react-native'
import { LocalDate } from '@js-joda/core'
import { useTranslation } from 'react-i18next'

import { AppText } from '@/components/common/app-text'
import {
  formatDateForShortText,
  humanizeDate,
} from '@/components/helpers/format-date'
import { PartnerSnapshot, PeriodWindow } from '@/lib/partner/snapshot'
import { getPartnerStatus } from '@/lib/partner/status'

interface PartnerStatusTextProps {
  snapshot: PartnerSnapshot
  style?: StyleProp<TextStyle>
}

export const PartnerStatusText = ({
  snapshot,
  style,
}: PartnerStatusTextProps) => {
  const { t } = useTranslation(undefined, {
    keyPrefix: 'sideMenu.settings.partner.status',
  })
  const today = LocalDate.now().toString()
  const { cycleDay, nextPeriod, isOutdated } = getPartnerStatus(snapshot, today)

  const getPeriodText = ({ start, end }: PeriodWindow): string => {
    const dates = {
      start: formatDateForShortText(LocalDate.parse(start)),
      end: formatDateForShortText(LocalDate.parse(end)),
    }
    return start > today ? t('future', dates) : t('current', dates)
  }

  return (
    <>
      {cycleDay !== null && (
        <AppText style={style}>{t('cycleDay', { day: cycleDay })}</AppText>
      )}
      <AppText style={style}>
        {nextPeriod ? getPeriodText(nextPeriod) : t('noPrediction')}
      </AppText>
      {isOutdated && <AppText style={style}>{t('outdated')}</AppText>}
      <AppText style={style}>
        {t('updated', { date: humanizeDate(snapshot.createdOn) })}
      </AppText>
    </>
  )
}
