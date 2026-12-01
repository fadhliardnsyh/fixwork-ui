export type PayrollAssignmentDurationPolicy = 'until-stopped' | 'fixed-period' | ''
export type PayrollComponentAssignment = { id: string; componentId: string; durationPolicy: PayrollAssignmentDurationPolicy; startDate: string; endDate: string }
export type PayrollAssignmentFieldErrors = { component?: string; durationPolicy?: string; startDate?: string; endDate?: string }

const employeeAssignmentsKey = 'fixwork-payroll-employee-assignments-v1'
const candidateOfferAssignmentsKey = 'fixwork-payroll-candidate-offer-assignments-v1'

const readAssignmentMap = (key: string): Record<string, PayrollComponentAssignment[]> => {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(key) ?? '{}')
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    return Object.fromEntries(Object.entries(parsed).map(([recordId, rows]) => [recordId, Array.isArray(rows) ? rows
      .filter((row): row is Record<string, unknown> => Boolean(row && typeof row === 'object' && typeof row.id === 'string' && typeof row.componentId === 'string' && typeof row.startDate === 'string' && typeof row.endDate === 'string'))
      .map((row) => ({
        id: row.id as string,
        componentId: row.componentId as string,
        startDate: row.startDate as string,
        endDate: row.endDate as string,
        // Older prototype records may not have an explicit assignment duration.
        // Keep them editable and require HR to choose one without inferring it from the component.
        durationPolicy: row.durationPolicy === 'until-stopped' || row.durationPolicy === 'fixed-period' ? row.durationPolicy : '',
      })) : []]))
  } catch { return {} }
}

export const readEmployeePayrollAssignments = () => readAssignmentMap(employeeAssignmentsKey)
export const readCandidateOfferPayrollAssignments = () => readAssignmentMap(candidateOfferAssignmentsKey)
export const saveEmployeePayrollAssignments = (assignments: Record<string, PayrollComponentAssignment[]>) => window.localStorage.setItem(employeeAssignmentsKey, JSON.stringify(assignments))
export const saveCandidateOfferPayrollAssignments = (assignments: Record<string, PayrollComponentAssignment[]>) => window.localStorage.setItem(candidateOfferAssignmentsKey, JSON.stringify(assignments))

export function validatePayrollComponentAssignments(assignments: PayrollComponentAssignment[]): PayrollAssignmentFieldErrors[] {
  return assignments.map((assignment) => {
    const errors: PayrollAssignmentFieldErrors = {}
    if (!assignment.componentId) errors.component = 'Pilih komponen payroll.'
    if (!assignment.durationPolicy) errors.durationPolicy = 'Pilih durasi penugasan.'
    if (!assignment.startDate) errors.startDate = 'Tanggal mulai wajib diisi.'
    if (assignment.durationPolicy === 'fixed-period' && !assignment.endDate) errors.endDate = 'Tanggal selesai wajib diisi untuk periode tertentu.'
    else if (assignment.endDate && assignment.startDate && assignment.endDate < assignment.startDate) errors.endDate = 'Tanggal selesai harus pada atau setelah tanggal mulai.'
    else if (assignment.endDate && !assignment.startDate) errors.endDate = 'Isi tanggal mulai sebelum tanggal selesai.'
    return errors
  })
}

export const hasPayrollAssignmentErrors = (errors: PayrollAssignmentFieldErrors[]) => errors.some((error) => Boolean(error.component || error.durationPolicy || error.startDate || error.endDate))
