export type NavigationActions = {
  setDate: (date: string) => void
  setCurrentPage: (page: string) => void
}

export type TemperatureReminder =
  | { enabled: true; time: string }
  | { enabled: false; time?: string }

export type PeriodReminder = {
  enabled: boolean
}

export type PartnerReminder = {
  enabled: boolean
  advanceNoticeDays?: number
}

export type PartnerReminderId = `partner-${0 | 1 | 2}`

export type ReminderId = 'period' | 'temperature' | PartnerReminderId
