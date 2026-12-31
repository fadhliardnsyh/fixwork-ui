export type SIMReminderConfiguration = {
  enabled: boolean
  leadDays: number
  cadenceDays: number | null
  postExpiryDays: number | null
  timezone: string
  enabledFrom?: string
}

export type SIMReminderOccurrence = { date: string; kind: 'before-expiry' | 'expiry-day' | 'after-expiry' }

export const getSystemTimezone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'

const isISODate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value
const addDays = (value: string, days: number) => {
  const date = new Date(`${value}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

/** Builds calendar-day occurrences; the scheduler can use each date as an idempotency-key input. */
export function buildSIMReminderSchedule(input: {
  expiryDate: string
  configuration: SIMReminderConfiguration
  effectiveFrom?: string
}): SIMReminderOccurrence[] {
  const { expiryDate, configuration } = input
  const effectiveFrom = input.effectiveFrom ?? configuration.enabledFrom
  const { leadDays, cadenceDays, postExpiryDays } = configuration
  if (!configuration.enabled || !isISODate(expiryDate) || !Number.isInteger(leadDays) || leadDays < 1 || cadenceDays === null || !Number.isInteger(cadenceDays) || cadenceDays < 1) return []
  if (postExpiryDays !== null && postExpiryDays !== 0 && (!Number.isInteger(postExpiryDays) || postExpiryDays < 1)) return []
  if (effectiveFrom && !isISODate(effectiveFrom)) return []

  const firstDate = addDays(expiryDate, -leadDays)
  const latestDate = postExpiryDays ? addDays(expiryDate, postExpiryDays) : expiryDate
  const occurrences = new Map<string, SIMReminderOccurrence>()
  let date = firstDate
  while (date <= latestDate) {
    if (date <= expiryDate && (!effectiveFrom || date >= effectiveFrom)) occurrences.set(date, { date, kind: 'before-expiry' })
    if (date > expiryDate && postExpiryDays && (!effectiveFrom || date >= effectiveFrom)) occurrences.set(date, { date, kind: 'after-expiry' })
    date = addDays(date, cadenceDays)
  }
  if ((!effectiveFrom || expiryDate >= effectiveFrom) && expiryDate >= firstDate) occurrences.set(expiryDate, { date: expiryDate, kind: 'expiry-day' })
  return [...occurrences.values()].sort((left, right) => left.date.localeCompare(right.date))
}

export const simReminderOccurrenceKey = (employeeId: string, expiryDate: string, occurrenceDate: string) => `sim-expiry:${employeeId}:${expiryDate}:${occurrenceDate}`

export function getDueSIMReminderOccurrences(input: {
  employeeId: string
  expiryDate: string
  today: string
  configuration: SIMReminderConfiguration
}) {
  return buildSIMReminderSchedule(input).filter(({ date }) => date === input.today).map((occurrence) => ({
    ...occurrence,
    idempotencyKey: simReminderOccurrenceKey(input.employeeId, input.expiryDate, occurrence.date),
  }))
}
