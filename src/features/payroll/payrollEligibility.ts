import type { EmployeeDirectoryRecord } from '../employees/employeeData'

export type PayrollEligibilityAttribute = 'position' | 'department' | 'area' | 'contractType' | 'employmentStatus'
export type PayrollEligibilityMode = 'all-employees' | 'matching-criteria'
export type PayrollEligibilityCriterion = { id: string; attribute: PayrollEligibilityAttribute | ''; value: string }
export type PayrollEligibility = { mode: PayrollEligibilityMode; criteria: PayrollEligibilityCriterion[] }

export const payrollEligibilityAttributes: Array<{ value: PayrollEligibilityAttribute; label: string }> = [
  { value: 'position', label: 'Posisi pekerjaan' },
  { value: 'department', label: 'Departemen' },
  { value: 'area', label: 'Area' },
  { value: 'contractType', label: 'Jenis kontrak' },
  { value: 'employmentStatus', label: 'Status pekerjaan' },
]

export const allEmployeesEligibility = (): PayrollEligibility => ({ mode: 'all-employees', criteria: [] })
export const createEmptyEligibilityCriterion = (): PayrollEligibilityCriterion => ({ id: crypto.randomUUID(), attribute: '', value: '' })

/** Missing eligibility on legacy definitions preserves their previous all-employee scope. */
export function normalizePayrollEligibility(value: unknown, isLegacyMissing = false): PayrollEligibility {
  if (isLegacyMissing) return allEmployeesEligibility()
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>
    if (record.mode === 'all-employees') return allEmployeesEligibility()
    if (record.mode === 'matching-criteria') {
      const supportedAttributes = new Set(payrollEligibilityAttributes.map((attribute) => attribute.value))
      const criteria = Array.isArray(record.criteria) ? record.criteria.map((criterion): PayrollEligibilityCriterion => {
        const item = criterion && typeof criterion === 'object' ? criterion as Record<string, unknown> : {}
        const attribute = typeof item.attribute === 'string' && supportedAttributes.has(item.attribute as PayrollEligibilityAttribute) ? item.attribute as PayrollEligibilityAttribute : ''
        return {
          id: typeof item.id === 'string' && item.id ? item.id : crypto.randomUUID(),
          attribute,
          value: typeof item.value === 'string' ? item.value : '',
        }
      }) : []
      return { mode: 'matching-criteria', criteria }
    }
  }
  // Preserve a fail-closed criteria state for malformed non-legacy configuration.
  return { mode: 'matching-criteria', criteria: [createEmptyEligibilityCriterion()] }
}

export function getEmployeeEligibilityValue(employee: EmployeeDirectoryRecord, attribute: PayrollEligibilityAttribute): string {
  switch (attribute) {
    case 'position': return employee.position
    case 'department': return employee.department
    case 'area': return employee.area
    case 'contractType': return employee.contractType
    case 'employmentStatus': return employee.employmentStatus
  }
}

export function payrollEligibilityValues(employees: EmployeeDirectoryRecord[], attribute: PayrollEligibilityAttribute): string[] {
  return [...new Set(employees.map((employee) => getEmployeeEligibilityValue(employee, attribute)).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'id-ID'))
}

export function isPayrollEligibilityComplete(eligibility: PayrollEligibility): boolean {
  return eligibility.mode === 'all-employees' || (eligibility.criteria.length > 0 && eligibility.criteria.every((criterion) => Boolean(criterion.attribute && criterion.value.trim())))
}

export function matchesPayrollEligibility(employee: EmployeeDirectoryRecord, eligibility: PayrollEligibility): boolean {
  if (eligibility.mode === 'all-employees') return true
  return isPayrollEligibilityComplete(eligibility) && eligibility.criteria.every((criterion) => criterion.attribute && getEmployeeEligibilityValue(employee, criterion.attribute) === criterion.value)
}

export function matchingPayrollEmployees(employees: EmployeeDirectoryRecord[], eligibility: PayrollEligibility): EmployeeDirectoryRecord[] {
  return employees.filter((employee) => matchesPayrollEligibility(employee, eligibility))
}
