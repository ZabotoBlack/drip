import React from 'react'
import { useTranslation } from 'react-i18next'

import AppPage from '@/components/common/app-page'
import { FollowPartner } from './follow-partner'
import { ShareCycle } from './share-cycle'

const Partner = () => {
  const { t } = useTranslation(undefined, {
    keyPrefix: 'sideMenu.settings.partner',
  })

  return (
    <AppPage title={t('title')}>
      <ShareCycle />
      <FollowPartner />
    </AppPage>
  )
}

export default Partner
