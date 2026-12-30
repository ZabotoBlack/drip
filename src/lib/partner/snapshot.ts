import { ChronoUnit, LocalDate } from '@js-joda/core'

export interface PeriodWindow {
  /** first day on which the period is likely to start (YYYY-MM-DD) */
  start: string
  /** last day on which the period is likely to start (YYYY-MM-DD) */
  end: string
}

/** Everything that is shared with a partner. Never add symptoms or notes. */
export interface PartnerSnapshot {
  createdOn: string
  cycleStart: string
  predictedPeriods: PeriodWindow[]
}

const PREFIX = 'drip-partner:1:'
const MAX_CODE_LENGTH = 300
const MAX_PREDICTED_PERIODS = 3
const MAX_WINDOW_DAYS = 14
const DATE_FORMAT = /^\d{4}-\d{2}-\d{2}$/

interface SnapshotSource {
  /** sorted from newest to oldest, as returned by the db */
  cycleStarts: Iterable<{ date: string }>
  /** sorted days per predicted period, as returned by the cycle module */
  predictedMenses: string[][]
  today: string
}

export const createSnapshot = ({
  cycleStarts,
  predictedMenses,
  today,
}: SnapshotSource): PartnerSnapshot | null => {
  const cycleStart = Array.from(cycleStarts, ({ date }) => date).find(
    (date) => date <= today
  )
  if (!cycleStart) return null

  return {
    createdOn: today,
    cycleStart,
    predictedPeriods: predictedMenses.map((days) => ({
      start: days[0],
      end: days[days.length - 1],
    })),
  }
}

export const encodeSnapshot = ({
  createdOn,
  cycleStart,
  predictedPeriods,
}: PartnerSnapshot): string =>
  PREFIX +
  [
    createdOn,
    cycleStart,
    ...predictedPeriods.map(({ start, end }) => `${start}/${end}`),
  ].join(',')

/** Returns null for everything that is not a valid code created by drip. */
export const decodeSnapshot = (code: string): PartnerSnapshot | null => {
  if (code.length > MAX_CODE_LENGTH || !code.startsWith(PREFIX)) return null

  const [createdOn, cycleStart, ...windows] = code
    .slice(PREFIX.length)
    .split(',')

  return toSnapshot({
    createdOn,
    cycleStart,
    predictedPeriods: windows.map((window) => {
      const [start, end, ...rest] = window.split('/')
      return rest.length ? null : { start, end }
    }),
  })
}

/** Validates untrusted data, e.g. a scanned code or the local storage. */
export const toSnapshot = (value: unknown): PartnerSnapshot | null => {
  if (!isRecord(value)) return null

  const { createdOn, cycleStart, predictedPeriods } = value
  if (!isDate(createdOn) || !isDate(cycleStart)) return null
  if (cycleStart > createdOn) return null
  if (!Array.isArray(predictedPeriods)) return null
  if (predictedPeriods.length > MAX_PREDICTED_PERIODS) return null
  if (!predictedPeriods.every(isPeriodWindow)) return null
  if (!isChronological(cycleStart, predictedPeriods)) return null

  return {
    createdOn,
    cycleStart,
    predictedPeriods: predictedPeriods.map(({ start, end }) => ({
      start,
      end,
    })),
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const isDate = (value: unknown): value is string => {
  if (typeof value !== 'string' || !DATE_FORMAT.test(value)) return false
  try {
    LocalDate.parse(value)
    return true
  } catch {
    return false
  }
}

const isPeriodWindow = (value: unknown): value is PeriodWindow => {
  if (!isRecord(value) || !isDate(value.start) || !isDate(value.end)) {
    return false
  }
  const days = LocalDate.parse(value.start).until(
    LocalDate.parse(value.end),
    ChronoUnit.DAYS
  )
  return days >= 0 && days < MAX_WINDOW_DAYS
}

const isChronological = (
  cycleStart: string,
  windows: PeriodWindow[]
): boolean =>
  windows.every(({ start }, i) => {
    const previousDate = i === 0 ? cycleStart : windows[i - 1].end
    return start > previousDate
  })
