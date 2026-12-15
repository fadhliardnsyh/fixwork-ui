export type ScheduleKind = 'Office Hours' | 'Shift' | 'Jadwal Fleksibel'
export type WeekdaySchedule = { day: number; workStart: string; workEnd: string; breakStart: string; breakEnd: string; lateTolerance: string }
export type ScheduleTemplate = { id: string; kind: ScheduleKind; name: string; color: string; effectiveDate: string; workdays: number[]; status: 'Aktif' | 'Nonaktif'; employeeIds: string[]; minimumRest: string; startTime?: string; endTime?: string; breakStart?: string; breakEnd?: string; description?: string; ignoreNationalHolidays?: boolean; ignoreCollectiveLeave?: boolean; weekdaySchedules?: WeekdaySchedule[] }
export type FlexibleScheduleAssignment = { id: string; templateId: string; employeeIds: string[]; startDate: string; endDate: string; workDates: string[]; dateBreakTimes?: Record<string, { start: string; end: string }>; isDemoPreview?: boolean }

export const scheduleTemplateSeed: ScheduleTemplate[] = [
  { id: 'office-default', kind: 'Office Hours', name: 'Office Hour', color: '#1553b7', effectiveDate: '2026-11-09', workdays: [1,2,3,4,5,6,0], status: 'Aktif', employeeIds: ['EMP-0101'], minimumRest: '' },
  { id: 'shift-ops', kind: 'Shift', name: 'Shift Operasional', color: '#16a16a', effectiveDate: '2026-10-01', workdays: [1,2,3,4,5,6], status: 'Aktif', employeeIds: ['EMP-0201','EMP-0202'], minimumRest: '' },
  { id: 'flex-demo', kind: 'Jadwal Fleksibel', name: 'Fleksibel Tim Produk', color: '#7257c8', effectiveDate: '2026-11-16', workdays: [], status: 'Nonaktif', employeeIds: [], minimumRest: '' },
]

export const scheduleCategorySeed: Record<string, ScheduleKind> = {
  ...Object.fromEntries(scheduleTemplateSeed.filter((template) => template.kind !== 'Jadwal Fleksibel').flatMap((template) => template.employeeIds.map((employeeId) => [employeeId, template.kind]))),
  // Demo-only preview data for the existing Raka Pratama seed employee.
  'EMP-0102': 'Jadwal Fleksibel',
}

const jakartaDateKey = (date: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date)
const demoScheduleDate = jakartaDateKey(new Date())

// Demo-only visual example. It does not make the incomplete template assignable or change validation.
export const flexibleScheduleAssignmentSeed: FlexibleScheduleAssignment[] = [{
  id: 'flex-preview-raka', templateId: 'flex-demo', employeeIds: ['EMP-0102'],
  startDate: demoScheduleDate, endDate: demoScheduleDate, workDates: [demoScheduleDate], isDemoPreview: true,
}]

const assignedDateOverlaps = (left: FlexibleScheduleAssignment, right: FlexibleScheduleAssignment) => left.workDates.some((date) => right.workDates.includes(date) && date >= right.startDate && (!right.endDate || date <= right.endDate))

export function validateFlexibleScheduleAssignment(input: FlexibleScheduleAssignment, templates: ScheduleTemplate[], assignments: FlexibleScheduleAssignment[], employees: Array<{ id: string; employmentStatus?: 'Aktif' | 'Nonaktif' }>, eligibleEmployeeIds: string[], editingAssignmentId?: string): string[] {
  const template = templates.find((item) => item.id === input.templateId)
  const errors: string[] = []
  if (!template || template.kind !== 'Jadwal Fleksibel') errors.push('Pilih template Jadwal Fleksibel yang tersedia.')
  else {
    const minimumRest = Number(template.minimumRest)
    if (template.status !== 'Aktif') errors.push('Template harus berstatus Aktif.')
    if (!template.minimumRest.trim() || !Number.isFinite(minimumRest) || minimumRest < 0) errors.push('Template belum memiliki interval istirahat minimum yang valid.')
    if (input.startDate && input.startDate < template.effectiveDate) errors.push('Tanggal mulai penugasan tidak boleh sebelum tanggal efektif template.')
  }
  if (!input.employeeIds.length) errors.push('Pilih setidaknya satu karyawan.')
  if (!input.startDate) errors.push('Tanggal mulai wajib diisi.')
  if (input.endDate && input.startDate && input.endDate < input.startDate) errors.push('Tanggal selesai harus sama dengan atau setelah tanggal mulai.')
  if (!input.workDates.length) errors.push('Pilih setidaknya satu tanggal kerja.')
  if (input.workDates.some((date) => !date || date < input.startDate || (input.endDate && date > input.endDate))) errors.push('Semua tanggal kerja harus berada di dalam rentang penugasan.')
  if (new Set(input.workDates).size !== input.workDates.length) errors.push('Tanggal kerja tidak boleh duplikat.')

  const selectedEmployees = input.employeeIds.map((id) => employees.find((employee) => employee.id === id))
  if (selectedEmployees.some((employee) => !employee)) errors.push('Data karyawan yang dipilih tidak ditemukan.')
  if (selectedEmployees.some((employee) => employee?.employmentStatus === 'Nonaktif')) errors.push('Jadwal hanya dapat ditugaskan kepada karyawan berstatus aktif.')
  if (selectedEmployees.some((employee) => employee && !eligibleEmployeeIds.includes(employee.id))) errors.push('Template belum dipilih pada kualifikasi Jadwal Jam Kerja karyawan yang dipilih.')

  const existingFlexible = assignments.filter((assignment) => !assignment.isDemoPreview && assignment.id !== editingAssignmentId && assignment.employeeIds.some((id) => input.employeeIds.includes(id)) && templates.some((item) => item.id === assignment.templateId && item.kind === 'Jadwal Fleksibel' && item.status === 'Aktif') && assignedDateOverlaps(input, assignment))
  const existingScheduleTemplates = templates.filter((item) => item.id !== template?.id && item.kind !== 'Jadwal Fleksibel' && item.status === 'Aktif' && item.employeeIds.some((id) => input.employeeIds.includes(id)) && input.workDates.some((date) => date >= item.effectiveDate && item.workdays.includes(new Date(`${date}T00:00:00.000Z`).getUTCDay())))
  if (existingFlexible.length || existingScheduleTemplates.length) errors.push('Karyawan yang dipilih sudah memiliki kategori jadwal aktif pada rentang tersebut. Akhiri atau ubah jadwal lama sebelum melanjutkan.')
  return [...new Set(errors)]
}
