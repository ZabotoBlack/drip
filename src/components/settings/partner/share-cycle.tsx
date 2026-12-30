import React, { useState } from 'react'
import { StyleSheet } from 'react-native'
import { LocalDate } from '@js-joda/core'
import { useTranslation } from 'react-i18next'

import { AppText } from '@/components/common/app-text'
import Button from '@/components/common/button'
import { Segment } from '@/components/common/segment'
import { getCycleStartsSortedByDate } from '@/db'
import cycleModule from '@/lib/cycle'
import {
  createSnapshot,
  encodeSnapshot,
  PartnerSnapshot,
} from '@/lib/partner/snapshot'
import { periodPredictionObservable } from '@/local-storage'
import { Spacing } from '@/styles'
import { QrCode } from './qr-code'

const getOwnSnapshot = (): PartnerSnapshot | null =>
  createSnapshot({
    cycleStarts: getCycleStartsSortedByDate(),
    predictedMenses: periodPredictionObservable.value
      ? cycleModule().getPredictedMenses()
      : [],
    today: LocalDate.now().toString(),
  })

export const ShareCycle = () => {
  const { t } = useTranslation(undefined, {
    keyPrefix: 'sideMenu.settings.partner.share',
  })
  const [isCodeVisible, setIsCodeVisible] = useState(false)
  const snapshot = isCodeVisible ? getOwnSnapshot() : null

  return (
    <Segment title={t('title')}>
      <AppText>{t('text')}</AppText>
      {snapshot && (
        <QrCode
          accessibilityLabel={t('codeLabel')}
          value={encodeSnapshot(snapshot)}
        />
      )}
      {isCodeVisible && !snapshot && (
        <AppText style={styles.hint}>{t('noCycle')}</AppText>
      )}
      {snapshot?.predictedPeriods.length === 0 && (
        <AppText style={styles.hint}>{t('noPrediction')}</AppText>
      )}
      <Button onPress={() => setIsCodeVisible(!isCodeVisible)}>
        {isCodeVisible ? t('hide') : t('show')}
      </Button>
    </Segment>
  )
}

const styles = StyleSheet.create({
  hint: {
    marginTop: Spacing.base,
  },
})
