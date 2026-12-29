/** Payroll Group fixtures and local configuration storage used by the UI prototype. */
export type PayrollGroupScopeMode = 'position' | 'employees'
export type PayrollGroupDemo = { id: string; name: string; grade: string; level: string; processor: string; employees: string[]; positions?: string[]; scopeMode?: PayrollGroupScopeMode; active: boolean }

export const payrollPeopleDemoData = [
  { id: 'e1', name: 'Alya Pratama', code: 'FW-1024', level: 'Staff', title: 'People Operations' },
  { id: 'e2', name: 'Bagas Santoso', code: 'FW-1088', level: 'Staff', title: 'Finance Associate' },
  { id: 'e3', name: 'Citra Lestari', code: 'FW-1102', level: 'Staff', title: 'Customer Support' },
  { id: 'e4', name: 'Dimas Saputra', code: 'FW-0891', level: 'Supervisor', title: 'Warehouse Supervisor' },
  { id: 'e5', name: 'Eka Wulandari', code: 'FW-0914', level: 'Supervisor', title: 'Operations Supervisor' },
  { id: 'e6', name: 'Farhan Hakim', code: 'FW-0940', level: 'Supervisor', title: 'Service Supervisor' },
  { id: 'e7', name: 'Gita Maharani', code: 'FW-0712', level: 'Manager', title: 'Finance Manager' },
  { id: 'e8', name: 'Hendra Wijaya', code: 'FW-0748', level: 'Manager', title: 'People Manager' },
  { id: 'e9', name: 'Intan Permata', code: 'FW-0780', level: 'Manager', title: 'Operations Manager' },
  { id: 'e10', name: 'Joko Firmansyah', code: 'FW-1150', level: 'Staff', title: 'Logistics Associate' },
  { id: 'e11', name: 'Kartika Dewi', code: 'FW-0972', level: 'Supervisor', title: 'Quality Supervisor' },
  { id: 'e12', name: 'Laras Puspita', code: 'FW-1196', level: 'Staff', title: 'Office Administrator' },
]

/** Grade choices are derived from the existing payroll employee roster values. */
export const payrollGradeMasterData = [...new Set(payrollPeopleDemoData.map((person) => person.level.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'id-ID'))

export const payrollProcessorDemoData = ['Nadia Putri', 'Rizky Maulana', 'Sari Amelia']

export const payrollGroupDemoData: PayrollGroupDemo[] = [
  { id: 'staff', name: 'Staff', grade: 'Staff', level: 'Staff', processor: payrollProcessorDemoData[0], employees: ['e1', 'e2', 'e3', 'e10', 'e12'], active: true },
  { id: 'supervisor', name: 'Supervisor', grade: 'Supervisor', level: 'Supervisor', processor: payrollProcessorDemoData[1], employees: ['e4', 'e5', 'e6', 'e11'], active: true },
  { id: 'manager', name: 'Manager', grade: 'Manager', level: 'Manager', processor: payrollProcessorDemoData[2], employees: ['e7', 'e8', 'e9'], active: true },
]

const payrollGroupsStorageKey = 'fixwork-payroll-groups-v1'

export function readPayrollGroups(): PayrollGroupDemo[] {
  try {
    const saved = window.localStorage.getItem(payrollGroupsStorageKey)
    if (!saved) return []
    const parsed: unknown = JSON.parse(saved)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object' && typeof item.id === 'string' && typeof item.processor === 'string' && (typeof item.grade === 'string' || typeof item.level === 'string'))).map((item) => {
      const grade = typeof item.grade === 'string' ? item.grade : item.level as string
      return { id: item.id as string, name: grade, grade, level: grade, processor: item.processor as string, employees: [], active: typeof item.active === 'boolean' ? item.active : true }
    })
  } catch { return [] }
}

export function savePayrollGroups(groups: PayrollGroupDemo[]) {
  window.localStorage.setItem(payrollGroupsStorageKey, JSON.stringify(groups))
}

export function resolvePayrollGroupEmployeeIds(group: PayrollGroupDemo, employees: Array<{ id: string; grade?: string; level?: string; position?: string }>): string[] {
  const grade = group.grade || group.level
  return employees.filter((employee) => (employee.grade ?? employee.level) === grade).map((employee) => employee.id)
}

export function payrollGroupMembershipConflicts(groups: PayrollGroupDemo[], employees: Array<{ id: string; grade?: string; level?: string; position?: string }>) {
  const active = groups.filter((group) => group.active)
  const memberships = new Map<string, PayrollGroupDemo[]>()
  for (const group of active) for (const employeeId of resolvePayrollGroupEmployeeIds(group, employees)) memberships.set(employeeId, [...(memberships.get(employeeId) ?? []), group])
  return [...memberships.entries()].filter(([, assignedGroups]) => assignedGroups.length > 1).map(([employeeId, assignedGroups]) => ({ employeeId, groups: assignedGroups }))
}
