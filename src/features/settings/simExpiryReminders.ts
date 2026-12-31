export type SIMReminderConfiguration = {
  enabled: boolean
  leadDays: number
  postExpiryDays: number | null
  timezone: string
  enabledFrom?: string
  channels: {
    email: { enabled: boolean; recipientEmployeeIds: string[] }
    whatsapp: { enabled: boolean; recipientEmployeeIds: string[] }
    push: { enabled: boolean }
  }
}

export type SIMReminderOccurrence = { date: string; kind: 'before-expiry' | 'expiry-day' | 'after-expiry' }

export const getSystemTimezone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'

const isISODate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value
const addDays = (value: string, days: number) => {
  const date = new Date(`${value}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

/** Daily calendar dates; an HRMS scheduler can use these to send only today's occurrences. */
export function buildSIMReminderSchedule(input: {
  expiryDate: string
  configuration: SIMReminderConfiguration
  effectiveFrom?: string
}): SIMReminderOccurrence[] {
  const { expiryDate, configuration } = input
  const effectiveFrom = input.effectiveFrom ?? configuration.enabledFrom
  const { leadDays, postExpiryDays } = configuration
  if (!configuration.enabled || !isISODate(expiryDate) || !Number.isInteger(leadDays) || leadDays < 1) return []
  if (postExpiryDays !== null && postExpiryDays !== 0 && (!Number.isInteger(postExpiryDays) || postExpiryDays < 1)) return []
  if (effectiveFrom && !isISODate(effectiveFrom)) return []

  const firstDate = addDays(expiryDate, -leadDays)
  const latestDate = postExpiryDays ? addDays(expiryDate, postExpiryDays) : expiryDate
  const startDate = effectiveFrom && effectiveFrom > firstDate ? effectiveFrom : firstDate
  if (startDate > latestDate) return []
  const occurrences: SIMReminderOccurrence[] = []
  for (let date = startDate; date <= latestDate; date = addDays(date, 1)) {
    occurrences.push({ date, kind: date < expiryDate ? 'before-expiry' : date === expiryDate ? 'expiry-day' : 'after-expiry' })
  }
  return occurrences
}

export const simReminderDeliveryKey = (employeeId: string, expiryDate: string, occurrenceDate: string, channel: 'email' | 'whatsapp' | 'push', recipient: string) => `sim-expiry:${employeeId}:${expiryDate}:${occurrenceDate}:${channel}:${recipient}`

export function getDueSIMReminderDeliveries(input: {
  employeeId: string
  expiryDate: string
  today: string
  configuration: SIMReminderConfiguration
  employees?: Array<{ id: string; profileData?: { user?: { employmentEmail?: string; personalEmail?: string; whatsappNumber?: string } } }>
  pushRecipients?: string[]
}) {
  const occurrence = buildSIMReminderSchedule(input).find(({ date }) => date === input.today)
  if (!occurrence) return []
  const deliveries: Array<SIMReminderOccurrence & { channel: 'email' | 'whatsapp' | 'push'; recipient: string; idempotencyKey: string }> = []
  const employeeById = new Map((input.employees ?? []).map((employee) => [employee.id, employee]))
  const emailRecipients = input.configuration.channels.email.recipientEmployeeIds.flatMap((id) => {
    const employee = employeeById.get(id)
    const email = employee?.profileData?.user?.employmentEmail?.trim() || employee?.profileData?.user?.personalEmail?.trim()
    return email ? [['email', email] as const] : []
  })
  const whatsappRecipients = input.configuration.channels.whatsapp.recipientEmployeeIds.flatMap((id) => {
    const number = employeeById.get(id)?.profileData?.user?.whatsappNumber?.trim()
    return number ? [['whatsapp', number] as const] : []
  })
  const recipients = [
    ...(input.configuration.channels.email.enabled ? emailRecipients : []),
    ...(input.configuration.channels.whatsapp.enabled ? whatsappRecipients : []),
    ...(input.configuration.channels.push.enabled ? (input.pushRecipients ?? []).map((recipient) => ['push', recipient] as const) : []),
  ]
  for (const [channel, recipient] of recipients) {
    deliveries.push({ ...occurrence, channel, recipient, idempotencyKey: simReminderDeliveryKey(input.employeeId, input.expiryDate, occurrence.date, channel, recipient) })
  }
  return deliveries
}
