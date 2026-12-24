export const leavePermissionTypes = [
  { id: 'wfh', label: 'Work From Home' },
  { id: 'sick', label: 'Izin Sakit' },
  { id: 'early-departure', label: 'Izin Pulang Cepat' },
  { id: 'late-arrival', label: 'Izin Datang Terlambat' },
] as const

export type LeavePermissionTypeId = typeof leavePermissionTypes[number]['id']
export type LeavePermissionFieldId = 'startDate' | 'endDate' | 'startTime' | 'endTime' | 'note' | 'document'
export type LeavePermissionFieldConfig = { active: boolean; required: boolean }
export type LeavePermissionFormConfig = Record<LeavePermissionFieldId, LeavePermissionFieldConfig>
export type LeavePermissionConfigs = Record<LeavePermissionTypeId, LeavePermissionFormConfig>
export type LeavePermissionTypeStates = Record<LeavePermissionTypeId, boolean>

const permissionTypeStateKey = 'fixwork-leave-permission-types-v1'
export function defaultLeavePermissionTypeStates(): LeavePermissionTypeStates {
  return Object.fromEntries(leavePermissionTypes.map(({ id }) => [id, true])) as LeavePermissionTypeStates
}
export function readLeavePermissionTypeStates(): LeavePermissionTypeStates {
  const defaults = defaultLeavePermissionTypeStates()
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(permissionTypeStateKey) ?? 'null')
    if (!saved || typeof saved !== 'object') return defaults
    const source = saved as Record<string, unknown>
    return Object.fromEntries(leavePermissionTypes.map(({ id }) => [id, typeof source[id] === 'boolean' ? source[id] : defaults[id]])) as LeavePermissionTypeStates
  } catch { return defaults }
}
export function saveLeavePermissionTypeStates(value: LeavePermissionTypeStates) {
  try { window.localStorage.setItem(permissionTypeStateKey, JSON.stringify(value)) } catch { /* Keep the current prototype session usable if storage is unavailable. */ }
}

export type LeaveBalance = { remainingDays: number; entitledDays: number }
export type LeaveBalances = Record<string, LeaveBalance>

// Explicit prototype pairs; these values are displayed as stored and are not derived.
const prototypeLeaveBalances: LeaveBalances = {
  'EMP-0101': { remainingDays: 8, entitledDays: 12 },
  'EMP-0102': { remainingDays: 5, entitledDays: 12 },
  'EMP-0103': { remainingDays: 10, entitledDays: 14 },
  'EMP-0201': { remainingDays: 3, entitledDays: 12 },
  'EMP-0202': { remainingDays: 7, entitledDays: 12 },
  'EMP-0301': { remainingDays: 2, entitledDays: 10 },
  'EMP-0304': { remainingDays: 12, entitledDays: 12 },
}
const balanceStorageKey = 'fixwork-leave-balances-v1'

function normalizeBalances(value: unknown): LeaveBalances {
  if (!value || typeof value !== 'object') return {}
  return Object.fromEntries(Object.entries(value as Record<string, unknown>).flatMap(([id, item]) => {
    if (!item || typeof item !== 'object') return []
    const balance = item as Record<string, unknown>
    const remainingDays = balance.remainingDays
    const entitledDays = balance.entitledDays
    if (!Number.isInteger(remainingDays) || (remainingDays as number) < 0 || !Number.isInteger(entitledDays) || (entitledDays as number) < 0) return []
    return [[id, { remainingDays: remainingDays as number, entitledDays: entitledDays as number }]]
  }))
}

export function readLeaveBalances(): LeaveBalances {
  try {
    const saved = normalizeBalances(JSON.parse(window.localStorage.getItem(balanceStorageKey) ?? 'null'))
    return { ...prototypeLeaveBalances, ...saved }
  } catch { return { ...prototypeLeaveBalances } }
}

export function saveLeaveBalances(value: LeaveBalances) {
  window.localStorage.setItem(balanceStorageKey, JSON.stringify(value))
}

const specialLeaveTypesKey = 'fixwork-special-leave-types-v1'
export function readSpecialLeaveTypes(): string[] {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(specialLeaveTypesKey) ?? '[]')
    return Array.isArray(value) ? [...new Set(value.filter((item): item is string => typeof item === 'string').map((item) => item.trim()).filter(Boolean))] : []
  } catch { return [] }
}
export function saveSpecialLeaveTypes(value: string[]) {
  window.localStorage.setItem(specialLeaveTypesKey, JSON.stringify([...new Set(value.map((item) => item.trim()).filter(Boolean))]))
}

export type LeavePolicyUnit = 'bulan' | 'tahun'
export type LeavePolicyGrantPattern = 'tenure' | 'year_start'
export type LeavePolicy = {
  policyName: string
  active: boolean
  grantPattern: LeavePolicyGrantPattern
  minimumServiceValue: number | null
  minimumServiceUnit: LeavePolicyUnit
  yearGrantDay: number | null
  entitlementDays: number | null
  validityValue: number | null
  validityUnit: LeavePolicyUnit
}
export type LeavePolicies = Record<string, LeavePolicy>
const leavePoliciesKey = 'fixwork-leave-policies-v1'
export function readLeavePolicies(): LeavePolicies {
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(leavePoliciesKey) ?? '{}')
    if (!raw || typeof raw !== 'object') return {}
    const policies = raw as Record<string, unknown>
    return Object.fromEntries(Object.entries(policies).flatMap(([id, value]) => {
      if (!value || typeof value !== 'object') return []
      const item = value as Record<string, unknown>
      const normalizeNumber = (number: unknown): number | null | undefined => number === null ? null : typeof number === 'number' && Number.isInteger(number) && number >= 0 ? number : undefined
      const minimumServiceValue = normalizeNumber(item.minimumServiceValue)
      const yearGrantDay = normalizeNumber(item.yearGrantDay)
      const entitlementDays = normalizeNumber(item.entitlementDays)
      const validityValue = normalizeNumber(item.validityValue)
      if (typeof item.policyName !== 'string' || typeof item.active !== 'boolean' || minimumServiceValue === undefined || entitlementDays === undefined || validityValue === undefined) return []
      return [[id, {
        policyName: item.policyName,
        active: item.active,
        grantPattern: item.grantPattern === 'year_start' ? 'year_start' : 'tenure',
        minimumServiceValue,
        minimumServiceUnit: item.minimumServiceUnit === 'tahun' ? 'tahun' : 'bulan',
        yearGrantDay: yearGrantDay !== undefined && (yearGrantDay === null || (yearGrantDay >= 1 && yearGrantDay <= 31)) ? yearGrantDay : null,
        entitlementDays,
        validityValue,
        validityUnit: item.validityUnit === 'tahun' ? 'tahun' : 'bulan',
      } satisfies LeavePolicy]]
    }))
  } catch { return {} }
}
export function saveLeavePolicies(value: LeavePolicies) {
  window.localStorage.setItem(leavePoliciesKey, JSON.stringify(value))
}

export const leavePermissionFields: Array<{ id: LeavePermissionFieldId; label: string; kind: 'date' | 'time' | 'note' | 'document' }> = [
  { id: 'startDate', label: 'Tanggal mulai', kind: 'date' },
  { id: 'endDate', label: 'Tanggal selesai', kind: 'date' },
  { id: 'startTime', label: 'Jam mulai', kind: 'time' },
  { id: 'endTime', label: 'Jam selesai', kind: 'time' },
  { id: 'note', label: 'Catatan tambahan', kind: 'note' },
  { id: 'document', label: 'Dokumen', kind: 'document' },
]

const storageKey = 'fixwork-leave-permission-forms-v1'
const defaultForm = (): LeavePermissionFormConfig => Object.fromEntries(leavePermissionFields.map(({ id }) => [id, { active: true, required: false }])) as LeavePermissionFormConfig
export const defaultLeavePermissionConfigs = (): LeavePermissionConfigs => Object.fromEntries(leavePermissionTypes.map(({ id }) => [id, defaultForm()])) as LeavePermissionConfigs

function normalizeForm(value: unknown): LeavePermissionFormConfig {
  const defaults = defaultForm()
  if (!value || typeof value !== 'object') return defaults
  const source = value as Record<string, unknown>
  return Object.fromEntries(leavePermissionFields.map(({ id }) => {
    const field = source[id] && typeof source[id] === 'object' ? source[id] as Record<string, unknown> : {}
    return [id, { active: typeof field.active === 'boolean' ? field.active : defaults[id].active, required: typeof field.required === 'boolean' ? field.required : defaults[id].required }]
  })) as LeavePermissionFormConfig
}

export function readLeavePermissionConfigs(): LeavePermissionConfigs {
  const defaults = defaultLeavePermissionConfigs()
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(storageKey) ?? 'null')
    if (!value || typeof value !== 'object') return defaults
    const saved = value as Record<string, unknown>
    return Object.fromEntries(leavePermissionTypes.map(({ id }) => [id, normalizeForm(saved[id])])) as LeavePermissionConfigs
  } catch { return defaults }
}

export function saveLeavePermissionConfigs(value: LeavePermissionConfigs) {
  window.localStorage.setItem(storageKey, JSON.stringify(value))
}
