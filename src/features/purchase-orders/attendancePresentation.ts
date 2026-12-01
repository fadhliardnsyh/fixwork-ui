import type { POAttendanceEvidence } from './issuedPurchaseOrders'

const attendanceStatusClasses: Record<string, string> = {
  'tepat waktu': 'is-on-time',
  terlambat: 'is-late',
  'unpaid leave': 'is-unpaid-leave',
  cuti: 'is-leave',
  izin: 'is-permission',
  kunjungan: 'is-visit',
  lembur: 'is-overtime',
}

export function getAttendanceStatusClass(status: string) {
  return attendanceStatusClasses[status.trim().toLocaleLowerCase('id-ID')] ?? 'is-unknown'
}

export function getAttendanceLocation(evidence?: POAttendanceEvidence) {
  const location = evidence?.locationName?.trim().toLocaleLowerCase('id-ID')
  const geofenceStatus = evidence?.geofenceStatus
    ?? (location === 'di area kantor' || location === 'dalam area kantor' ? 'inside'
      : location === 'di luar area kantor' || location === 'luar area kantor' ? 'outside'
        : undefined)

  if (geofenceStatus === 'inside') return { label: 'Di Area Kantor', className: 'is-inside' }
  if (geofenceStatus === 'outside') return { label: 'Di Luar Area Kantor', className: 'is-outside' }
  return { label: evidence?.locationName ? 'Status area tidak tersedia' : 'Lokasi tidak tersedia', className: 'is-unknown' }
}
