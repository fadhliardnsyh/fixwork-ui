export type ScheduleKind = 'Office Hours' | 'Shift' | 'Jadwal Fleksibel'
export type WeekdaySchedule = { day: number; workStart: string; workEnd: string; breakStart: string; breakEnd: string; lateTolerance: string }
export type ScheduleTemplate = { id: string; kind: ScheduleKind; name: string; color: string; effectiveDate: string; workdays: number[]; status: 'Aktif' | 'Nonaktif'; employeeIds: string[]; minimumRest: string; eligibleDepartments?: string[]; startTime?: string; endTime?: string; description?: string; ignoreNationalHolidays?: boolean; ignoreCollectiveLeave?: boolean; weekdaySchedules?: WeekdaySchedule[] }
export type FlexibleScheduleAssignment = { id: string; templateId: string; employeeIds: string[]; startDate: string; endDate: string; workDates: string[] }

export const scheduleTemplateSeed: ScheduleTemplate[] = [
  { id: 'office-default', kind: 'Office Hours', name: 'Office Hour', color: '#1553b7', effectiveDate: '2026-11-09', workdays: [1,2,3,4,5,6,0], status: 'Aktif', employeeIds: ['EMP-0101'], minimumRest: '' },
  { id: 'shift-ops', kind: 'Shift', name: 'Shift Operasional', color: '#16a16a', effectiveDate: '2026-10-01', workdays: [1,2,3,4,5,6], status: 'Aktif', employeeIds: ['EMP-0201','EMP-0202'], minimumRest: '' },
  { id: 'flex-demo', kind: 'Jadwal Fleksibel', name: 'Fleksibel Tim Produk', color: '#7257c8', effectiveDate: '2026-11-16', workdays: [], status: 'Nonaktif', employeeIds: [], minimumRest: '', eligibleDepartments: [] },
]

const assignmentRangesOverlap = (left: FlexibleScheduleAssignment, right: FlexibleScheduleAssignment) => (!left.endDate || right.startDate <= left.endDate) && (!right.endDate || left.startDate <= right.endDate)

export function validateFlexibleScheduleAssignment(input: FlexibleScheduleAssignment, templates: ScheduleTemplate[], assignments: FlexibleScheduleAssignment[], employees: Array<{ id: string; department: string; employmentStatus?: 'Aktif' | 'Nonaktif' }>, editingAssignmentId?: string): string[] {
  const template = templates.find((item) => item.id === input.templateId)
  const errors: string[] = []
  if (!template || template.kind !== 'Jadwal Fleksibel') errors.push('Pilih template Jadwal Fleksibel yang tersedia.')
  else {
    const minimumRest = Number(template.minimumRest)
    if (template.status !== 'Aktif') errors.push('Template harus berstatus Aktif.')
    if (!template.minimumRest.trim() || !Number.isFinite(minimumRest) || minimumRest < 0) errors.push('Template belum memiliki interval istirahat minimum yang valid.')
    if (!template.eligibleDepartments?.length) errors.push('Template belum terhubung ke departemen/struktur organisasi.')
    if (input.startDate && input.startDate < template.effectiveDate) errors.push('Tanggal mulai penugasan tidak boleh sebelum tanggal efektif template.')
  }
  if (!input.employeeIds.length) errors.push('Pilih setidaknya satu karyawan.')
  if (!input.startDate) errors.push('Tanggal mulai wajib diisi.')
  if (input.endDate && input.startDate && input.endDate < input.startDate) errors.push('Tanggal selesai harus sama dengan atau setelah tanggal mulai.')
  if (!input.workDates.length) errors.push('Pilih setidaknya satu tanggal kerja.')
  if (input.workDates.some((date) => !date || date < input.startDate || (input.endDate && date > input.endDate))) errors.push('Semua tanggal kerja harus berada di dalam rentang penugasan.')
  if (new Set(input.workDates).size !== input.workDates.length) errors.push('Tanggal kerja tidak boleh duplikat.')

  const selectedEmployees = input.employeeIds.map((id) => employees.find((employee) => employee.id === id))
  if (selectedEmployees.some((employee) => !employee || employee.department.trim() === '')) errors.push('Departemen karyawan belum tersedia untuk memeriksa kelayakan template.')
  if (selectedEmployees.some((employee) => employee?.employmentStatus === 'Nonaktif')) errors.push('Jadwal hanya dapat ditugaskan kepada karyawan berstatus aktif.')
  if (template && selectedEmployees.some((employee) => employee && !template.eligibleDepartments?.includes(employee.department))) errors.push('Template tidak tersedia untuk departemen salah satu karyawan yang dipilih.')

  const existingFlexible = assignments.filter((assignment) => assignment.id !== editingAssignmentId && assignment.employeeIds.some((id) => input.employeeIds.includes(id)) && templates.some((item) => item.id === assignment.templateId && item.kind === 'Jadwal Fleksibel' && item.status === 'Aktif') && assignmentRangesOverlap(input, assignment))
  const existingScheduleTemplates = templates.filter((item) => item.id !== template?.id && item.kind !== 'Jadwal Fleksibel' && item.status === 'Aktif' && item.employeeIds.some((id) => input.employeeIds.includes(id)) && (!input.endDate || input.endDate >= item.effectiveDate))
  if (existingFlexible.length || existingScheduleTemplates.length) errors.push('Karyawan yang dipilih sudah memiliki kategori jadwal aktif pada rentang tersebut. Akhiri atau ubah jadwal lama sebelum melanjutkan.')
  return [...new Set(errors)]
}
