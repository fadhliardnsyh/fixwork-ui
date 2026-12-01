export type PositionAllowanceCalculation = 'fixed' | 'percentage'
export type PositionAllowancePartialMonth = 'full-month' | 'prorate' | ''
export type PositionAllowanceRule = {
  id: string
  eligibilityType: 'grade' | 'position'
  eligibilityValue: string
  amount: number | ''
}
export type PositionAllowanceConfiguration = {
  active: boolean
  calculation: PositionAllowanceCalculation
  partialMonth: PositionAllowancePartialMonth
  rules: PositionAllowanceRule[]
}
export type PositionAllowanceEmployeeAssignment = {
  startDate: string
  endDate: string
  adjustment: number | ''
}

const configurationKey = 'fixwork-position-allowance-config-v1'
const assignmentsKey = 'fixwork-position-allowance-employee-assignments-v1'
export const emptyPositionAllowanceConfiguration = (): PositionAllowanceConfiguration => ({ active: false, calculation: 'fixed', partialMonth: '', rules: [] })
export const createPositionAllowanceRule = (): PositionAllowanceRule => ({ id: crypto.randomUUID(), eligibilityType: 'grade', eligibilityValue: '', amount: '' })

export function readPositionAllowanceConfiguration(): PositionAllowanceConfiguration {
  try {
    const saved = window.localStorage.getItem(configurationKey)
    if (!saved) return emptyPositionAllowanceConfiguration()
    const value: unknown = JSON.parse(saved)
    if (!value || typeof value !== 'object') return emptyPositionAllowanceConfiguration()
    const row = value as Record<string, unknown>
    const rules: PositionAllowanceRule[] = Array.isArray(row.rules) ? row.rules.filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object')).map((item): PositionAllowanceRule => ({
      id: typeof item.id === 'string' ? item.id : crypto.randomUUID(),
      eligibilityType: item.eligibilityType === 'position' ? 'position' as const : 'grade' as const,
      eligibilityValue: typeof item.eligibilityValue === 'string' ? item.eligibilityValue : '',
      amount: typeof item.amount === 'number' && Number.isFinite(item.amount) ? item.amount : '',
    })) : []
    return {
      active: row.active === true,
      calculation: row.calculation === 'percentage' ? 'percentage' : 'fixed',
      partialMonth: row.partialMonth === 'full-month' || row.partialMonth === 'prorate' ? row.partialMonth : '',
      rules,
    }
  } catch { return emptyPositionAllowanceConfiguration() }
}
export function savePositionAllowanceConfiguration(value: PositionAllowanceConfiguration) {
  window.localStorage.setItem(configurationKey, JSON.stringify(value))
}
export function readPositionAllowanceAssignments(): Record<string, PositionAllowanceEmployeeAssignment> {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(assignmentsKey) ?? '{}')
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
    return Object.fromEntries(Object.entries(value).map(([employeeId, raw]) => {
      const assignment = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {}
      return [employeeId, {
        startDate: typeof assignment.startDate === 'string' ? assignment.startDate : '',
        endDate: typeof assignment.endDate === 'string' ? assignment.endDate : '',
        adjustment: typeof assignment.adjustment === 'number' && Number.isFinite(assignment.adjustment) ? assignment.adjustment : '',
      }]
    }))
  } catch { return {} }
}
export function savePositionAllowanceAssignments(value: Record<string, PositionAllowanceEmployeeAssignment>) {
  window.localStorage.setItem(assignmentsKey, JSON.stringify(value))
}
