import AsyncStorage from '@react-native-async-storage/async-storage'

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
}))

const mockStorage = (read: (key: string) => Promise<string | null>): void => {
  jest
    .mocked(AsyncStorage.getItem)
    .mockImplementation((key) =>
      key.startsWith('partner') ? read(key) : Promise.resolve(null)
    )
}

const loadPartnerValues = async () => {
  let storage!: typeof import('@/local-storage')
  jest.isolateModules(() => {
    jest.doMock('@react-native-async-storage/async-storage', () => AsyncStorage)
    storage = require('@/local-storage')
  })
  await new Promise<void>((resolve) => setTimeout(resolve, 0))

  return {
    snapshot: storage.partnerSnapshotObservable.value,
    reminder: storage.partnerReminderObservable.value,
  }
}

describe('stored partner data', () => {
  it('is loaded when the app starts', async () => {
    mockStorage(async (key) =>
      key === 'partnerReminder' ? '{"enabled":true}' : null
    )

    expect(await loadPartnerValues()).toEqual({
      snapshot: null,
      reminder: { enabled: true },
    })
  })

  it.each([
    ['is damaged', async () => '{"enabled":'],
    ['cannot be read', () => Promise.reject(new Error('disk error'))],
  ])('falls back to the defaults when it %s', async (_, read) => {
    mockStorage(read)

    expect(await loadPartnerValues()).toEqual({
      snapshot: null,
      reminder: { enabled: false },
    })
  })
})
