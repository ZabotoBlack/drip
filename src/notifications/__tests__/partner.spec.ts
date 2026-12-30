import notifee, {
  AuthorizationStatus,
  NotificationSettings,
} from 'react-native-notify-kit'
import {
  partnerReminderObservable,
  partnerSnapshotObservable,
} from '@/local-storage'
import { updatePartnerReminders } from '@/notifications/partner'

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}))

const mockedNotifee = notifee as jest.Mocked<typeof notifee>
const scheduledCalls = () => mockedNotifee.createTriggerNotification.mock.calls

const snapshot = {
  createdOn: '2025-01-01',
  cycleStart: '2024-12-15',
  predictedPeriods: [
    { start: '2025-01-10', end: '2025-01-12' },
    { start: '2025-02-10', end: '2025-02-12' },
  ],
}

describe('updatePartnerReminders', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    // 2025-01-01 09:00 Europe/Berlin
    jest
      .spyOn(Date, 'now')
      .mockReturnValue(new Date('2025-01-01T08:00:00.000Z').getTime())
    mockedNotifee.getNotificationSettings.mockResolvedValue({
      authorizationStatus: AuthorizationStatus.AUTHORIZED,
    } as NotificationSettings)
    partnerSnapshotObservable.set(snapshot)
    partnerReminderObservable.set({ enabled: true, advanceNoticeDays: 3 })
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('schedules one reminder per predicted period at 6 am', async () => {
    // Act
    await updatePartnerReminders()

    // Assert
    expect(
      scheduledCalls().map(([{ id }, trigger]) => [id, trigger])
    ).toMatchObject([
      ['partner-0', { timestamp: 1736226000000 }], // 2025-01-07 06:00 Europe/Berlin
      ['partner-1', { timestamp: 1738904400000 }], // 2025-02-07 06:00 Europe/Berlin
    ])
  })

  it('uses its own channel and text', async () => {
    // Act
    await updatePartnerReminders()

    // Assert
    const [notification] = scheduledCalls()[0]
    expect(notification.body).toBe(
      "Your partner's next period is likely to start in 3 to 5 days."
    )
    expect(notification.android?.channelId).toBe('partner')
    expect(notifee.createChannel).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'partner', name: 'Partner reminder' })
    )
  })

  it('replaces old reminders without touching the own reminders', async () => {
    // Act
    await updatePartnerReminders()

    // Assert
    expect(
      mockedNotifee.cancelNotification.mock.calls.map(([id]) => id)
    ).toEqual(['partner-0', 'partner-1', 'partner-2'])
    expect(
      mockedNotifee.cancelNotification.mock.invocationCallOrder[2]
    ).toBeLessThan(
      mockedNotifee.createTriggerNotification.mock.invocationCallOrder[0]
    )
  })

  it('skips reminders in the past', async () => {
    // Arrange
    partnerReminderObservable.set({ enabled: true, advanceNoticeDays: 10 })

    // Act
    await updatePartnerReminders()

    // Assert
    expect(scheduledCalls().map(([{ id }]) => id)).toEqual(['partner-1'])
  })

  it('uses the default advance notice', async () => {
    // Arrange
    partnerReminderObservable.set({ enabled: true })

    // Act
    await updatePartnerReminders()

    // Assert
    expect(scheduledCalls()[0][1]).toMatchObject({ timestamp: 1736226000000 })
  })

  it.each([
    ['the reminder is off', snapshot, { enabled: false }],
    ['no code was scanned', null, { enabled: true }],
    ['the settings are not loaded yet', undefined, undefined],
  ])('only cancels when %s', async (_, partnerSnapshot, reminder) => {
    // Arrange
    partnerSnapshotObservable.set(partnerSnapshot)
    partnerReminderObservable.set(reminder)

    // Act
    await updatePartnerReminders()

    // Assert
    expect(notifee.cancelNotification).toHaveBeenCalledTimes(3)
    expect(notifee.createTriggerNotification).not.toHaveBeenCalled()
  })
})
