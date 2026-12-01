import { getIssuedPOId, type IssuedPurchaseOrder, type POAttendance, type POGoodsReceipt } from './issuedPurchaseOrders'

export type EligibleGoodsReceiptAttendance = {
  attendance: POAttendance
  position: string
  contract: string
}

export type GoodsReceiptDateEligibility = {
  date: string
  eligible: boolean
  attendanceCount: number
  reason?: string
}

const monthNumbers: Record<string, string> = { jan: '01', feb: '02', mar: '03', apr: '04', mei: '05', jun: '06', jul: '07', agu: '08', sep: '09', okt: '10', nov: '11', des: '12' }

export function formatGoodsReceiptDate(date: string, month: 'short' | 'long' = 'short') {
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month, year: 'numeric', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`))
}

export function goodsReceiptCoversDate(receipt: POGoodsReceipt, date: string) {
  if (receipt.attendanceIds?.length) return false
  const match = receipt.period.match(/(\d{1,2})\s*[–—-]\s*(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/i)
  if (!match) return false
  const [, startDay, endDay, monthName, year] = match
  const month = monthNumbers[monthName.slice(0, 3).toLocaleLowerCase('id-ID')]
  if (!month) return false
  const start = `${year}-${month}-${startDay.padStart(2, '0')}`
  const end = `${year}-${month}-${endDay.padStart(2, '0')}`
  return date >= start && date <= end
}

export function getGoodsReceiptEligibility(order: IssuedPurchaseOrder) {
  const poId = getIssuedPOId(order)
  const attendance = (order.attendance ?? []).filter((item) => !item.poId || item.poId === poId)
  const receipts = (order.goodsReceipts ?? []).filter((receipt) => !receipt.poId || receipt.poId === poId)
  const includedIds = new Set(receipts.flatMap((receipt) => receipt.attendanceIds ?? []))
  const groups = new Map<string, POAttendance[]>()
  attendance.forEach((record) => groups.set(record.date, [...(groups.get(record.date) ?? []), record]))
  const dateEligibility: GoodsReceiptDateEligibility[] = [...groups.entries()].sort(([left], [right]) => left.localeCompare(right)).map(([date, records]) => {
    if (!records.every((record) => record.confirmationStatus === 'Terkonfirmasi')) {
      const correctionPending = records.some((record) => record.confirmationStatus === 'Perlu Koreksi')
      return { date, eligible: false, attendanceCount: 0, reason: correctionPending ? 'Terdapat absensi yang masih memerlukan koreksi.' : 'Menunggu konfirmasi Klien untuk semua data absensi pada tanggal ini.' }
    }
    if (receipts.some((receipt) => goodsReceiptCoversDate(receipt, date))) {
      return { date, eligible: false, attendanceCount: 0, reason: 'Data absensi pada tanggal ini sudah tercakup dalam GR yang ada.' }
    }
    const availableCount = records.filter((record) => !includedIds.has(record.id)).length
    if (!availableCount) return { date, eligible: false, attendanceCount: 0, reason: 'Semua data absensi pada tanggal ini sudah masuk ke GR.' }
    return { date, eligible: true, attendanceCount: availableCount }
  })
  const eligibleDates = new Set(dateEligibility.filter((item) => item.eligible).map((item) => item.date))
  const eligibleAttendance: EligibleGoodsReceiptAttendance[] = attendance
    .filter((record) => eligibleDates.has(record.date) && !includedIds.has(record.id))
    .map((record) => {
      const fulfillment = order.fulfillments?.find((item) => item.id === record.fulfillmentId && (!item.poId || item.poId === poId))
      return { attendance: record, position: fulfillment?.position ?? 'Posisi belum tersedia', contract: fulfillment?.contract ?? 'Kontrak belum tersedia' }
    })
  const allDates = attendance.map((item) => item.date).sort()
  const minDate = allDates[0] ?? ''
  const maxDate = allDates[allDates.length - 1] ?? ''
  const eligibleDateSet = new Set(eligibleDates)
  const disabledDates: string[] = []
  if (minDate && maxDate) {
    const cursor = new Date(`${minDate}T00:00:00Z`)
    const last = new Date(`${maxDate}T00:00:00Z`)
    while (cursor <= last) {
      const iso = cursor.toISOString().slice(0, 10)
      if (!eligibleDateSet.has(iso)) disabledDates.push(iso)
      cursor.setUTCDate(cursor.getUTCDate() + 1)
    }
  }
  return { poId, attendance, receipts, includedIds, dateEligibility, eligibleAttendance, eligibleDates: [...eligibleDates].sort(), disabledDates, minDate, maxDate }
}

export function validateGoodsReceiptRange(fromDate: string, toDate: string, eligibility: ReturnType<typeof getGoodsReceiptEligibility>) {
  if (!fromDate || !toDate) return { valid: false, message: 'Pilih tanggal awal dan tanggal akhir periode absensi.', attendance: [] as POAttendance[] }
  if (fromDate > toDate) return { valid: false, message: 'Tanggal awal tidak boleh melewati tanggal akhir.', attendance: [] as POAttendance[] }
  const dateMap = new Map(eligibility.dateEligibility.map((item) => [item.date, item]))
  const cursor = new Date(`${fromDate}T00:00:00Z`)
  const last = new Date(`${toDate}T00:00:00Z`)
  while (cursor <= last) {
    const date = cursor.toISOString().slice(0, 10)
    const dateState = dateMap.get(date)
    if (!dateState?.eligible) {
      const reason = dateState?.reason ?? 'Tidak ada data layanan harian yang memenuhi syarat.'
      return { valid: false, message: `Tanggal ${formatGoodsReceiptDate(date, 'long')} belum memenuhi syarat. ${reason}`, attendance: [] as POAttendance[] }
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1)
  }
  const attendance = eligibility.eligibleAttendance.map((item) => item.attendance).filter((item) => item.date >= fromDate && item.date <= toDate)
  if (!attendance.length) return { valid: false, message: 'Tidak ada data absensi baru yang dapat dimasukkan pada periode ini.', attendance }
  return { valid: true, message: '', attendance }
}

export function formatGoodsReceiptPeriod(fromDate: string, toDate: string) {
  const start = new Date(`${fromDate}T00:00:00Z`)
  const end = new Date(`${toDate}T00:00:00Z`)
  const startMonth = new Intl.DateTimeFormat('id-ID', { month: 'short', timeZone: 'UTC' }).format(start)
  const endMonth = new Intl.DateTimeFormat('id-ID', { month: 'short', timeZone: 'UTC' }).format(end)
  if (fromDate === toDate) return formatGoodsReceiptDate(fromDate)
  if (start.getUTCMonth() === end.getUTCMonth() && start.getUTCFullYear() === end.getUTCFullYear()) return `${start.getUTCDate()}–${end.getUTCDate()} ${endMonth} ${end.getUTCFullYear()}`
  return `${formatGoodsReceiptDate(fromDate)} – ${formatGoodsReceiptDate(toDate)}`
}
