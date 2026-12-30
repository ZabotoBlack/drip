import { PartnerSnapshot } from '../snapshot'
import { getPartnerStatus } from '../status'

const [first, second] = [
  { start: '2025-01-28', end: '2025-01-30' },
  { start: '2025-02-25', end: '2025-02-27' },
]
const snapshot: PartnerSnapshot = {
  createdOn: '2025-01-15',
  cycleStart: '2025-01-01',
  predictedPeriods: [first, second],
}

describe('getPartnerStatus', () => {
  it.each([
    ['on the first day', '2025-01-01', 1, first, false],
    ['during the cycle', '2025-01-15', 15, first, false],
    ['on the last predicted day', '2025-01-30', 30, first, false],
    ['after the first predicted period', '2025-01-31', null, second, true],
    ['after all predictions', '2025-02-28', null, null, true],
    ['with a clock before the cycle start', '2024-12-31', null, first, false],
  ])('%s', (_, today, cycleDay, nextPeriod, isOutdated) => {
    expect(getPartnerStatus(snapshot, today)).toEqual({
      cycleDay,
      nextPeriod,
      isOutdated,
    })
  })

  it.each([
    ['2025-04-09', 99, false],
    ['2025-04-10', null, true],
  ])(
    'counts up to 99 days without predictions (%s)',
    (today, cycleDay, isOutdated) => {
      expect(
        getPartnerStatus({ ...snapshot, predictedPeriods: [] }, today)
      ).toEqual({ cycleDay, nextPeriod: null, isOutdated })
    }
  )
})
