import React, { useState } from 'react'
import { Alert, StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'

import { AppText } from '@/components/common/app-text'
import Button from '@/components/common/button'
import { Segment } from '@/components/common/segment'
import { showToast } from '@/components/helpers/general'
import alertError from '@/components/settings/common/alert-error'
import { decodeSnapshot, PartnerSnapshot } from '@/lib/partner/snapshot'
import {
  deletePartnerSnapshot,
  partnerSnapshotObservable,
  savePartnerSnapshot,
} from '@/local-storage'
import {
  isQrScannerAvailable,
  MissingCameraPermissionError,
  scanQrCode,
} from '@/native-modules/qr-scanner'
import { Spacing } from '@/styles'
import { PartnerReminder } from './partner-reminder'
import { PartnerStatusText } from './partner-status-text'

export const FollowPartner = () => {
  const { t } = useTranslation(undefined, {
    keyPrefix: 'sideMenu.settings.partner.follow',
  })
  const { t: tShared } = useTranslation(undefined, { keyPrefix: 'shared' })
  const [snapshot, setSnapshot] = useState<PartnerSnapshot | null>(
    partnerSnapshotObservable.value
  )

  const scan = async (): Promise<void> => {
    try {
      const code = await scanQrCode(t('scanPrompt'))
      if (code === null) return

      const scannedSnapshot = decodeSnapshot(code)
      if (!scannedSnapshot) {
        alertError(t('error.invalidCode'))
        return
      }

      await savePartnerSnapshot(scannedSnapshot)
      setSnapshot(scannedSnapshot)
      showToast(t('saved'))
    } catch (error) {
      alertError(
        error instanceof MissingCameraPermissionError
          ? t('error.permission')
          : t('error.scan')
      )
    }
  }

  const deleteSnapshot = async (): Promise<void> => {
    await deletePartnerSnapshot()
    setSnapshot(null)
  }

  const confirmDeletion = (): void => {
    Alert.alert(t('delete'), t('deleteDialog'), [
      { text: tShared('cancel'), style: 'cancel' },
      { text: t('delete'), style: 'destructive', onPress: deleteSnapshot },
    ])
  }

  return (
    <Segment title={t('title')} last>
      {snapshot ? (
        <>
          <PartnerStatusText snapshot={snapshot} />
          <View style={styles.reminder}>
            <PartnerReminder />
          </View>
        </>
      ) : (
        <AppText>{t('text')}</AppText>
      )}
      {isQrScannerAvailable() ? (
        <Button onPress={scan}>{snapshot ? t('rescan') : t('scan')}</Button>
      ) : (
        <AppText style={styles.hint}>{t('unavailable')}</AppText>
      )}
      {snapshot && (
        <Button onPress={confirmDeletion} variant="secondary">
          {t('delete')}
        </Button>
      )}
    </Segment>
  )
}

const styles = StyleSheet.create({
  hint: {
    marginTop: Spacing.base,
  },
  reminder: {
    marginTop: Spacing.base,
  },
})
