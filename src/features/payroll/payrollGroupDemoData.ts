/** Read-only Payroll Group fixtures currently used by the payroll run prototype. */
export type PayrollGroupDemo = { id: string; name: string; level: string; processor: string; employees: string[]; active: boolean }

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

export const payrollProcessorDemoData = ['Nadia Putri', 'Rizky Maulana', 'Sari Amelia']

export const payrollGroupDemoData: PayrollGroupDemo[] = [
  { id: 'staff', name: 'Staff', level: 'Staff', processor: payrollProcessorDemoData[0], employees: ['e1', 'e2', 'e3', 'e10', 'e12'], active: true },
  { id: 'supervisor', name: 'Supervisor', level: 'Supervisor', processor: payrollProcessorDemoData[1], employees: ['e4', 'e5', 'e6', 'e11'], active: true },
  { id: 'manager', name: 'Manager', level: 'Manager', processor: payrollProcessorDemoData[2], employees: ['e7', 'e8', 'e9'], active: true },
]
