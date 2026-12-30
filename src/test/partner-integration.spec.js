import React from 'react'
import { Alert } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'

import Home from '../components/home'
import DeleteData from '../components/settings/data-management/delete-data'
import { pages } from '../components/pages'
import { clearDb, isDbEmpty } from '../db'
import {
  fertilityTrackingObservable,
  hasEncryptionObservable,
  partnerSnapshotObservable,
  periodPredictionObservable,
} from '../local-storage'
import { act, fireEvent, render, screen } from './test-utils'

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}))
jest.mock('@dr.pogodin/react-native-fs', () => ({
  DocumentDirectoryPath: '/documents',
  exists: jest.fn().mockResolvedValue(false),
  unlink: jest.fn(),
}))
jest.mock('react-native-simple-toast', () => ({ show: jest.fn() }))
jest.mock('../db', () => ({ clearDb: jest.fn(), isDbEmpty: jest.fn() }))
jest.mock('../lib/cycle', () => () => ({
  getCycleDayNumber: () => null,
  getPredictedMenses: () => [],
}))
jest.mock('../lib/sympto-adapter', () => ({}))
jest.mock('../components/settings', () => ({ Partner: () => null }))

const PARTNER_TITLE = "My partner's cycle"
const snapshot = {
  createdOn: '2025-01-15',
  cycleStart: '2025-01-01',
  predictedPeriods: [],
}

describe('Partner data in the rest of the app', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    jest.spyOn(Alert, 'alert').mockImplementation()
    fertilityTrackingObservable.set(false)
    periodPredictionObservable.set(true)
    hasEncryptionObservable.set(false)
    partnerSnapshotObservable.set(null)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('returns to the settings from the partner page', () => {
    expect(pages.find((page) => page.component === 'Partner').parent).toBe(
      'SettingsMenu'
    )
  })

  describe('Home', () => {
    it('does not change without a scanned code', () => {
      render(<Home navigate={jest.fn()} setDate={jest.fn()} />)

      expect(screen.queryByText(PARTNER_TITLE)).toBeNull()
    })

    it('shows the scanned data and opens the partner page', () => {
      const navigate = jest.fn()
      partnerSnapshotObservable.set(snapshot)
      render(<Home navigate={navigate} setDate={jest.fn()} />)

      fireEvent.press(screen.getByText(PARTNER_TITLE))

      expect(navigate).toHaveBeenCalledWith('Partner')
    })
  })

  describe('DeleteData', () => {
    const pressDelete = async () => {
      render(
        <DeleteData
          isPasswordConfirmationOpen={false}
          openPasswordConfirmation={jest.fn()}
          closePasswordConfirmation={jest.fn()}
          setIsLoading={jest.fn()}
        />
      )
      await act(async () => {
        fireEvent.press(screen.getByRole('button'))
      })
    }

    it('deletes partner data even if the db is empty', async () => {
      isDbEmpty.mockReturnValue(true)
      partnerSnapshotObservable.set(snapshot)

      await pressDelete()
      const [, , [confirm]] = Alert.alert.mock.calls[0]
      await act(async () => confirm.onPress())

      expect(clearDb).not.toHaveBeenCalled()
      expect(AsyncStorage.removeItem).toHaveBeenCalledWith('partnerSnapshot')
      expect(partnerSnapshotObservable.value).toBeNull()
    })

    it('still reports when there is nothing to delete', async () => {
      isDbEmpty.mockReturnValue(true)

      await pressDelete()

      expect(Alert.alert).toHaveBeenCalledWith(
        'Error',
        'There is no data to delete'
      )
    })
  })
})
