import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, FileCheck2 } from 'lucide-react'
import { Avatar, Button, EmptyState, SelectField, Surface } from '../../components/ui'
import { issuedPOCandidateData } from '../candidates/data'
import { getIssuedPODetailOrder, type IssuedPurchaseOrder, type POGoodsReceipt, type POAttendance } from './issuedPurchaseOrders'
import { getAttendanceStatusClass } from './attendancePresentation'
import { SharedDataTable } from '../../components/SharedDataTable'

const monthNumbers: Record<string, number> = { jan: 0, feb: 1, mar: 2, apr: 3, mei: 4, jun: 5, jul: 6, agu: 7, sep: 8, okt: 9, nov: 10, des: 11 }
const getPeriodRange = (receipt: POGoodsReceipt): [string, string] | null => {
  if (receipt.startDate && receipt.endDate) return [receipt.startDate, receipt.endDate]
  const range = receipt.period.match(/(\d{1,2})\s*[-–—]+\s*(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/i)
  const single = receipt.period.match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/i)
  const match = range ? { start: range[1], end: range[2], month: range[3], year: range[4] } : single ? { start: single[1], end: single[1], month: single[2], year: single[3] } : null
  if (!match) return null
  const month = monthNumbers[match.month.slice(0, 3).toLocaleLowerCase('id-ID')]
  if (month === undefined) return null
  const iso = (day: string) => `${match.year}-${String(month + 1).padStart(2, '0')}-${day.padStart(2, '0')}`
  return [iso(match.start), iso(match.end)]
}
const formatDate = (date: string) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`))
const dayList = ([start, end]: [string, string]) => {
  const dates: string[] = []
  const cursor = new Date(`${start}T00:00:00Z`)
  const last = new Date(`${end}T00:00:00Z`)
  while (cursor <= last && dates.length < 100) { dates.push(cursor.toISOString().slice(0, 10)); cursor.setUTCDate(cursor.getUTCDate() + 1) }
  return dates
}
const countStatus = (rows: POAttendance[], status: string) => rows.filter((item) => item.status.toLocaleLowerCase('id-ID') === status.toLocaleLowerCase('id-ID')).length

export function GoodsReceiptDetailPage({ order: selectedOrder, receipt }: { order: IssuedPurchaseOrder; receipt: POGoodsReceipt }) {
  const order = getIssuedPODetailOrder(selectedOrder)
  const range = getPeriodRange(receipt)
  const days = range ? dayList(range) : []
  const periodKey = range?.join('|') ?? ''
  const [selectedDate, setSelectedDate] = useState('')
  useEffect(() => {
    setSelectedDate(days[0] ?? '')
  }, [receipt.id, periodKey])

  const activeDate = days.includes(selectedDate) ? selectedDate : days[0] ?? ''
  const hasLinkedRecords = Array.isArray(receipt.attendanceIds)
  const includedIds = new Set(receipt.attendanceIds ?? [])
  const includedAttendance = (order.attendance ?? []).filter((item) => includedIds.has(item.id) && (!item.poId || item.poId === order.id || item.poId === order.number) && days.includes(item.date))
  const dateAttendance = hasLinkedRecords ? includedAttendance.filter((item) => item.date === activeDate) : []
  const label = receipt.status.toLocaleLowerCase('id-ID') === 'draft' || receipt.status.toLocaleLowerCase('id-ID') === 'draf' ? 'Draf' : receipt.status.toLocaleLowerCase('id-ID') === 'pending client confirmation' ? 'Menunggu Konfirmasi Klien' : receipt.status
  const statusClass = label === 'GR Terbit' ? 'po-status--done' : label === 'Draf' ? 'po-status--draft' : 'po-status--pending'
  const candidates = new Map((order.fulfillments ?? []).map((item) => [item.id, issuedPOCandidateData.find((candidate) => candidate.id === item.candidateId)]))
  const dateOptions = days.map((date) => ({ value: date, label: formatDate(date) }))

  return <main className="content po-detail-content gr-detail-page">
    <div className="po-detail-heading gr-detail-heading"><div className="po-detail-heading-copy"><span className="po-eyebrow">REALISASI JASA &amp; GR</span><h1>{receipt.number}</h1><div className="po-detail-meta"><span className="po-detail-meta-chip">PO: {order.number}</span><span className="po-detail-meta-chip">Vendor: {order.vendor}</span><span className="po-detail-meta-chip">Area: {order.area}</span><span className={`po-status ${statusClass}`}><i aria-hidden="true" />{label}</span></div></div></div>
    <Surface className="po-detail-section gr-detail-period"><div><span>Periode Absensi</span><strong>{receipt.period}</strong></div><div><span>Jumlah Data Absen</span><strong>{receipt.attendanceCount} catatan</strong></div><div><span>Status GR</span><strong><span className={`po-status ${statusClass}`}><i aria-hidden="true" />{label}</span></strong></div></Surface>
    <Surface className="po-detail-section"><div className="po-detail-section-heading"><div><h2>Rincian Absensi per Tanggal</h2><p>Jumlah dihitung hanya dari catatan absensi yang tersimpan pada GR ini. Lembur ditampilkan sebagai metrik terpisah.</p></div></div>
      {range ? <div className="po-detail-table-wrap"><SharedDataTable dataCount={days.length} caption="Realisasi absensi per hari"><table className="po-detail-table gr-detail-table"><caption className="sr-only">Realisasi absensi per hari untuk {receipt.number}</caption><thead><tr><th>Tanggal</th><th>Jumlah Karyawan</th><th>Tepat Waktu</th><th>Terlambat</th><th>Cuti</th><th>Unpaid Leave</th><th>Izin</th><th>Lembur</th></tr></thead><tbody>{days.map((date) => {
        const rows = includedAttendance.filter((item) => item.date === date)
        const count = (status: string) => hasLinkedRecords ? countStatus(rows, status) : '—'
        const employees = hasLinkedRecords ? new Set(rows.map((item) => item.fulfillmentId)).size : '—'
        const overtime = hasLinkedRecords ? rows.filter((item) => item.status === 'Lembur' || Boolean((item as POAttendance & { overtimeMinutes?: number }).overtimeMinutes)).length : '—'
        return <tr key={date}><td>{formatDate(date)}</td><td>{employees}</td><td>{count('Tepat Waktu')}</td><td>{count('Terlambat')}</td><td>{count('Cuti')}</td><td>{count('Unpaid Leave')}</td><td>{count('Izin')}</td><td>{overtime}</td></tr>
      })}</tbody></table></SharedDataTable></div> : <EmptyState title="Periode GR tidak tersedia" text="Rentang tanggal untuk GR ini belum tercatat sehingga rincian per hari tidak dapat ditampilkan." />}
      {!hasLinkedRecords && range && <p className="gr-detail-note"><FileCheck2 size={15} />GR ini belum menyimpan tautan ke catatan absensi per karyawan. Nilai per tanggal ditandai sebagai belum tersedia.</p>}
    </Surface>
    <Surface className="po-detail-section gr-detail-records">
      <div className="po-detail-section-heading gr-detail-records-heading">
        <div><h2>Catatan Absensi yang Disertakan</h2><p>{includedAttendance.length} catatan absensi tersimpan dalam GR ini{activeDate ? ` · ${formatDate(activeDate)}` : ''}.</p></div>
        <div className="gr-detail-date-filter"><span>Tanggal</span><SelectField value={activeDate} options={dateOptions} onValueChange={(value) => { setSelectedDate(value) }} ariaLabel="Pilih tanggal catatan absensi GR" disabled={!days.length} /></div>
      </div>
      <div className="po-attendance-table-wrap gr-detail-records-table-wrap">
        <SharedDataTable key={activeDate} dataCount={dateAttendance.length} caption="Catatan absensi yang disertakan"><table className="po-detail-table po-gr-attendance-table">
          <caption className="sr-only">Catatan absensi yang disertakan dalam {receipt.number}{activeDate ? ` pada ${formatDate(activeDate)}` : ''}</caption>
          <thead><tr><th>Tanggal</th><th>Karyawan</th><th>Status Kehadiran</th><th>Absen Masuk</th><th>Absen Keluar</th></tr></thead>
          <tbody>{dateAttendance.length ? dateAttendance.map((item) => {
            const candidate = candidates.get(item.fulfillmentId)
            const initials = item.employeeName.split(/\s+/).map((part) => part[0]).join('').slice(0, 2)
            return <tr key={item.id}><td>{formatDate(item.date)}</td><td><span className="gr-detail-employee">{candidate ? <Avatar candidate={candidate} /> : <span className="avatar avatar-slate" aria-hidden="true">{initials}</span>}<span>{item.employeeName}</span></span></td><td><span className={`po-attendance-status ${getAttendanceStatusClass(item.status)}`}><i aria-hidden="true" />{item.status}</span></td><td>{item.checkIn ?? '—'}</td><td>{item.checkOut ?? '—'}</td></tr>
          }) : <EmptyState asTableRow colSpan={5} className="empty-state--table" title={!range ? 'Periode GR tidak tersedia' : !hasLinkedRecords ? 'Catatan absensi belum tertaut' : 'Tidak ada catatan pada tanggal ini'} text={!range ? 'Rentang tanggal GR belum tercatat.' : !hasLinkedRecords ? 'GR ini belum menyimpan tautan ke catatan absensi per karyawan.' : 'Tidak ada catatan absensi yang disertakan untuk tanggal yang dipilih.'} />}</tbody>
        </table></SharedDataTable>
      </div>
    </Surface>
  </main>
}
