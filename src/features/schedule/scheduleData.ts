export type ScheduleKind = 'Office Hours' | 'Shift' | 'Jadwal Fleksibel'
export type WeekdaySchedule = { day: number; workStart: string; workEnd: string; breakStart: string; breakEnd: string; lateTolerance: string }
export type ScheduleTemplate = { id: string; kind: ScheduleKind; name: string; color: string; effectiveDate: string; workdays: number[]; status: 'Aktif' | 'Nonaktif'; employeeIds: string[]; minimumRest: string; startTime?: string; endTime?: string; description?: string; ignoreNationalHolidays?: boolean; ignoreCollectiveLeave?: boolean; weekdaySchedules?: WeekdaySchedule[] }

export const scheduleTemplateSeed: ScheduleTemplate[] = [
  { id: 'office-default', kind: 'Office Hours', name: 'Office Hour', color: '#1553b7', effectiveDate: '2026-11-09', workdays: [1,2,3,4,5,6,0], status: 'Aktif', employeeIds: ['EMP-0101'], minimumRest: '' },
  { id: 'shift-ops', kind: 'Shift', name: 'Shift Operasional', color: '#16a16a', effectiveDate: '2026-10-01', workdays: [1,2,3,4,5,6], status: 'Aktif', employeeIds: ['EMP-0201','EMP-0202'], minimumRest: '' },
  { id: 'flex-demo', kind: 'Jadwal Fleksibel', name: 'Fleksibel Tim Produk', color: '#7257c8', effectiveDate: '2026-11-16', workdays: [1,2,3,4,5], status: 'Aktif', employeeIds: ['EMP-0301','EMP-0303','EMP-0103'], minimumRest: '' },
]
