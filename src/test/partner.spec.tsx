import React from 'react'
import {
  Alert,
  AlertButton,
  NativeModules,
  PermissionsAndroid,
} from 'react-native'
import { LocalDate } from '@js-joda/core'
import AsyncStorage from '@react-native-async-storage/async-storage'
import notifee, {
  AuthorizationStatus,
  NotificationSettings,
} from 'react-native-notify-kit'
import Partner from '@/components/settings/partner'
import { QrCode } from '@/components/settings/partner/qr-code'
import { decodeSnapshot } from '@/lib/partner/snapshot'
import {
  partnerReminderObservable,
  partnerSnapshotObservable,
  periodPredictionObservable,
} from '@/local-storage'
import { act, fireEvent, render, screen } from './test-utils'

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}))
jest.mock('@ptomasroos/react-native-multi-slider', () => 'MultiSlider')
jest.mock('react-native-simple-toast', () => ({ show: jest.fn() }))

const mockCycleStarts = jest.fn()
const mockPredictedMenses = jest.fn()
jest.mock('@/db', () => ({
  getCycleStartsSortedByDate: () => mockCycleStarts(),
}))
jest.mock('@/lib/cycle', () => () => ({
  getPredictedMenses: () => mockPredictedMenses(),
}))

const CODE = 'drip-partner:1:2025-01-15,2025-01-01,2025-01-28/2025-01-30'
const snapshot = decodeSnapshot(CODE)

const mockToday = (date: string): void => {
  const today = LocalDate.parse(date)
  jest.spyOn(LocalDate, 'now').mockReturnValue(today)
}

const mockCameraPermission = (result: 'granted' | 'denied'): void => {
  jest.spyOn(PermissionsAndroid, 'request').mockResolvedValue(result)
}

const mockScan = jest.fn()
const press = async (label: string): Promise<void> => {
  fireEvent.press(screen.getByText(label))
  await act(() => new Promise<void>((r) => setTimeout(r, 0)))
}

describe('Partner', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockToday('2025-01-15')
    jest.spyOn(Alert, 'alert').mockImplementation()
    NativeModules.QrScanner = { scan: mockScan }
    mockCameraPermission('granted')
    mockCycleStarts.mockReturnValue([{ date: '2025-01-01' }])
    mockPredictedMenses.mockReturnValue([
      ['2025-01-28', '2025-01-29', '2025-01-30'],
    ])
    periodPredictionObservable.set(true)
    partnerSnapshotObservable.set(null)
    partnerReminderObservable.set({ enabled: false })
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  describe('sharing', () => {
    it('shows the code only on request', async () => {
      render(<Partner />)
      expect(screen.UNSAFE_queryByType(QrCode)).toBeNull()

      await press('Show QR code')
      expect(screen.UNSAFE_getByType(QrCode).props.value).toBe(CODE)

      await press('Hide QR code')
      expect(screen.UNSAFE_queryByType(QrCode)).toBeNull()
    })

    it('does not share predictions that are turned off', async () => {
      periodPredictionObservable.set(false)
      render(<Partner />)

      await press('Show QR code')

      expect(screen.UNSAFE_getByType(QrCode).props.value).toBe(
        'drip-partner:1:2025-01-15,2025-01-01'
      )
      expect(screen.getByText(/contains no predicted periods/)).toBeTruthy()
    })

    it('explains that there is nothing to share without a cycle', async () => {
      mockCycleStarts.mockReturnValue([])
      render(<Partner />)

      await press('Show QR code')

      expect(screen.UNSAFE_queryByType(QrCode)).toBeNull()
      expect(screen.getByText(/nothing to share yet/)).toBeTruthy()
    })
  })

  describe('following', () => {
    it('stores a scanned code and shows the cycle', async () => {
      mockScan.mockResolvedValue(CODE)
      render(<Partner />)

      await press('Scan QR code')

      expect(AsyncStorage.setItem).toHaveBeenCalledWith(
        'partnerSnapshot',
        JSON.stringify(snapshot)
      )
      expect(screen.getByText('Cycle day 15')).toBeTruthy()
      expect(
        screen.getByText(
          'The next period is likely to start between Tuesday, January 28 and Thursday, January 30.'
        )
      ).toBeTruthy()
    })

    it('replaces the dates with a new scan', async () => {
      partnerSnapshotObservable.set(snapshot)
      mockScan.mockResolvedValue('drip-partner:1:2025-01-15,2025-01-10')
      render(<Partner />)

      await press('Scan again to update')

      expect(screen.getByText('Cycle day 6')).toBeTruthy()
      expect(screen.getByText('There is no predicted period.')).toBeTruthy()
    })

    it.each([
      ['an invalid code', () => Promise.resolve('hello'), /not a valid/],
      [
        'a scanner error',
        () => Promise.reject(new Error('failed')),
        /did not work/,
      ],
    ])('keeps the old data after %s', async (_, result, message) => {
      partnerSnapshotObservable.set(snapshot)
      mockScan.mockImplementation(result)
      render(<Partner />)

      await press('Scan again to update')

      expect(Alert.alert).toHaveBeenCalledWith(
        'Error',
        expect.stringMatching(message)
      )
      expect(partnerSnapshotObservable.value).toEqual(snapshot)
      expect(AsyncStorage.setItem).not.toHaveBeenCalled()
    })

    it('does not open the scanner without the camera permission', async () => {
      mockCameraPermission('denied')
      render(<Partner />)

      await press('Scan QR code')

      expect(mockScan).not.toHaveBeenCalled()
      expect(Alert.alert).toHaveBeenCalledWith(
        'Error',
        expect.stringMatching(/allow drip to use the camera/)
      )
    })

    it('does nothing when the scan is cancelled', async () => {
      mockScan.mockResolvedValue(null)
      render(<Partner />)

      await press('Scan QR code')

      expect(Alert.alert).not.toHaveBeenCalled()
      expect(partnerSnapshotObservable.value).toBeNull()
    })

    it('hides the scan button without a native scanner', () => {
      NativeModules.QrScanner = undefined
      render(<Partner />)

      expect(screen.queryByText('Scan QR code')).toBeNull()
      expect(screen.getByText(/only available on Android/)).toBeTruthy()
    })

    it.each([
      ['2025-01-29', /likely to start by Thursday, January 30/],
      ['2025-02-01', /A new cycle has probably started/],
    ])('shows the state on %s', (today, text) => {
      mockToday(today)
      partnerSnapshotObservable.set(snapshot)
      render(<Partner />)

      expect(screen.getByText(text)).toBeTruthy()
    })

    it('deletes the data after confirmation', async () => {
      partnerSnapshotObservable.set(snapshot)
      render(<Partner />)

      await press('Delete partner data')
      const buttons = jest.mocked(Alert.alert).mock.calls[0][2] as AlertButton[]
      expect(partnerSnapshotObservable.value).toEqual(snapshot)
      await act(async () => buttons[1].onPress?.())

      expect(AsyncStorage.removeItem).toHaveBeenCalledWith('partnerSnapshot')
      expect(partnerSnapshotObservable.value).toBeNull()
      expect(screen.getByText('Scan QR code')).toBeTruthy()
    })
  })

  describe('reminder', () => {
    const toggle = async (): Promise<void> => {
      partnerSnapshotObservable.set(snapshot)
      render(<Partner />)
      await act(async () => {
        fireEvent(screen.getByRole('switch'), 'valueChange', true)
      })
    }
    const withAuthorization = (status: AuthorizationStatus): void => {
      const settings = { authorizationStatus: status } as NotificationSettings
      jest.mocked(notifee.getNotificationSettings).mockResolvedValue(settings)
      jest.mocked(notifee.requestPermission).mockResolvedValue(settings)
    }

    it('is saved when notifications are allowed', async () => {
      withAuthorization(AuthorizationStatus.AUTHORIZED)

      await toggle()

      expect(partnerReminderObservable.value).toEqual({ enabled: true })
      expect(screen.getByText(/Reminder set for 3 days/)).toBeTruthy()

      await act(async () => {
        fireEvent(
          screen.UNSAFE_getByType('MultiSlider' as never),
          'valuesChange',
          [5]
        )
      })
      expect(partnerReminderObservable.value).toEqual({
        enabled: true,
        advanceNoticeDays: 5,
      })
    })

    it('stays off when notifications are denied', async () => {
      withAuthorization(AuthorizationStatus.DENIED)

      await toggle()

      expect(partnerReminderObservable.value).toEqual({ enabled: false })
    })
  })
})
