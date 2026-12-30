import cycleModule from '@/lib/cycle'
import {
  createSnapshot,
  decodeSnapshot,
  encodeSnapshot,
  PartnerSnapshot,
  toSnapshot,
} from '../snapshot'

const snapshot: PartnerSnapshot = {
  createdOn: '2025-01-15',
  cycleStart: '2025-01-01',
  predictedPeriods: [
    { start: '2025-01-28', end: '2025-01-30' },
    { start: '2025-02-25', end: '2025-02-27' },
    { start: '2025-03-25', end: '2025-03-27' },
  ],
}
const code =
  'drip-partner:1:2025-01-15,2025-01-01,2025-01-28/2025-01-30,2025-02-25/2025-02-27,2025-03-25/2025-03-27'

describe('createSnapshot', () => {
  it('contains only dates from the cycle module', () => {
    const cycleStarts = [
      '2025-01-01',
      '2024-12-04',
      '2024-11-06',
      '2024-10-09',
    ].map((date) => ({ date, note: { value: 'private' } }))
    const { getPredictedMenses } = cycleModule({
      cycleStartsSortedByDate: cycleStarts,
    })

    expect(
      createSnapshot({
        cycleStarts,
        predictedMenses: getPredictedMenses(),
        today: '2025-01-15',
      })
    ).toEqual(snapshot)
  })

  it('ignores cycle starts in the future', () => {
    const result = createSnapshot({
      cycleStarts: [{ date: '2025-01-20' }, { date: '2025-01-01' }],
      predictedMenses: [],
      today: '2025-01-15',
    })

    expect(result?.cycleStart).toBe('2025-01-01')
  })

  it('returns null without a tracked cycle', () => {
    expect(
      createSnapshot({
        cycleStarts: [],
        predictedMenses: [],
        today: '2025-01-15',
      })
    ).toBeNull()
  })
})

describe('encodeSnapshot and decodeSnapshot', () => {
  it('uses a stable format, so that app versions stay compatible', () => {
    expect(encodeSnapshot(snapshot)).toBe(code)
    expect(decodeSnapshot(code)).toEqual(snapshot)
  })

  it('supports a snapshot without predictions', () => {
    const withoutPredictions = { ...snapshot, predictedPeriods: [] }

    expect(decodeSnapshot(encodeSnapshot(withoutPredictions))).toEqual(
      withoutPredictions
    )
  })

  it.each([
    ['an empty code', ''],
    ['another QR code', 'https://dripapp.org'],
    ['an unknown version', code.replace(':1:', ':2:')],
    ['missing dates', 'drip-partner:1:'],
    ['a missing cycle start', 'drip-partner:1:2025-01-15'],
    ['an impossible date', 'drip-partner:1:2025-01-15,2025-02-30'],
    ['a cycle start in the future', 'drip-partner:1:2025-01-15,2025-01-16'],
    ['a window without end', 'drip-partner:1:2025-01-15,2025-01-01,2025-01-28'],
    [
      'a window with too many dates',
      'drip-partner:1:2025-01-15,2025-01-01,2025-01-28/2025-01-30/2025-01-31',
    ],
    [
      'a reversed window',
      'drip-partner:1:2025-01-15,2025-01-01,2025-01-30/2025-01-28',
    ],
    [
      'an implausibly long window',
      'drip-partner:1:2025-01-15,2025-01-01,2025-01-28/2025-02-28',
    ],
    [
      'a window before the cycle start',
      'drip-partner:1:2025-01-15,2025-01-01,2024-12-28/2024-12-30',
    ],
    ['too many windows', `${code},2025-04-22/2025-04-24`],
    ['an oversized code', code + ' '.repeat(300)],
  ])('rejects %s', (_, invalidCode) => {
    expect(decodeSnapshot(invalidCode)).toBeNull()
  })
})

describe('toSnapshot', () => {
  it('drops unknown fields', () => {
    expect(toSnapshot({ ...snapshot, note: 'private' })).toEqual(snapshot)
  })

  it.each([
    ['null', null],
    ['a string', 'drip'],
    ['missing windows', { ...snapshot, predictedPeriods: undefined }],
    ['invalid windows', { ...snapshot, predictedPeriods: [null] }],
    ['non-string dates', { ...snapshot, createdOn: 20250115 }],
  ])('rejects %s', (_, value) => {
    expect(toSnapshot(value)).toBeNull()
  })
})
