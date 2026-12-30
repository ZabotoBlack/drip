import { ChronoUnit, LocalDate } from '@js-joda/core'
import { PartnerSnapshot, PeriodWindow } from './snapshot'

const MAX_CYCLE_LENGTH = 99

export interface PartnerStatus {
  /** null as soon as the cycle day can no longer be derived reliably */
  cycleDay: number | null
  nextPeriod: PeriodWindow | null
  /** a new cycle has probably started since the code was scanned */
  isOutdated: boolean
}

export const getPartnerStatus = (
  { cycleStart, predictedPeriods }: PartnerSnapshot,
  today: string
): PartnerStatus => {
  const cycleDay =
    LocalDate.parse(cycleStart).until(LocalDate.parse(today), ChronoUnit.DAYS) +
    1
  const hasFirstPeriodPassed =
    predictedPeriods.length > 0 && predictedPeriods[0].end < today
  const isOutdated = hasFirstPeriodPassed || cycleDay > MAX_CYCLE_LENGTH
  const isCycleDayKnown = !isOutdated && cycleDay >= 1

  return {
    cycleDay: isCycleDayKnown ? cycleDay : null,
    nextPeriod: predictedPeriods.find(({ end }) => end >= today) ?? null,
    isOutdated,
  }
}
