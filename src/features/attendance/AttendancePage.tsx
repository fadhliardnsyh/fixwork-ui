import { useMemo, useRef, useState } from 'react'
import { CircleCheck, Clock3, Eye, MapPin, MoreHorizontal, Search, UsersRound } from 'lucide-react'
import { ActionPopover, Button, DialogModal, EmptyState, SegmentedTabs, SelectField, Surface, TextField } from '../../components/ui'
import { CompactBarChart } from '../../components/CompactBarChart'
import { DonutChart, type DonutDatum } from '../../components/DonutChart'
import { DatePicker } from '../../components/DatePicker'
import { SharedDataTable } from '../../components/SharedDataTable'
import { EmployeeNameCell } from '../employees/EmployeeMiniProfile'
import { AttendanceDetailModal } from '../purchase-orders/AttendanceDetailModal'
import { getAttendanceLocation, getAttendanceStatusClass } from '../purchase-orders/attendancePresentation'
import type { IssuedPurchaseOrder, POAttendance, POAttendanceEvidence } from '../purchase-orders/issuedPurchaseOrders'
import type { EmployeeDirectoryRecord } from '../employees/employeeData'
import type { DriverAssessmentSubmission } from '../fit-to-drive/fitToDrive'

export type AttendanceRow = {
  id: string
  employeeId: string
  employeeName: string
  position: string
  contract: string
  area: string
  attendance: POAttendance
  validation: 'Valid' | 'Perlu ditinjau'
  lateMinutes: number
}

type AttendanceDetails = { attendance: POAttendance; position: string; contract: string }

const attendanceStatuses = ['Tepat Waktu', 'Terlambat', 'Cuti', 'Izin', 'Kunjungan', 'Lembur', 'Unpaid leave', 'Absen']
const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const formatDate = (value: string) => new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(`${value}T12:00:00`))
const todayKey = () => dateKey(new Date())

function defaultRange() {
  const end = new Date()
  const start = new Date(end)
  start.setDate(start.getDate() - 29)
  return { start: dateKey(start), end: dateKey(end) }
}

function punchEvidence(locationName: string, geofenceStatus: 'inside' | 'outside'): POAttendanceEvidence {
  return { locationName, geofenceStatus, fullAddress: locationName === 'Di Area Kantor' ? 'Kantor Pusat, Jakarta' : 'Area operasional lapangan' }
}

export function createInternalAttendance(employees: EmployeeDirectoryRecord[]): AttendanceRow[] {
  const activeEmployees = employees.filter((employee) => employee.employmentStatus === 'Aktif')
  const rows: AttendanceRow[] = []
  const firstDay = new Date()
  firstDay.setHours(12, 0, 0, 0)
  firstDay.setDate(firstDay.getDate() - 29)

  for (let dayIndex = 0; dayIndex < 30; dayIndex += 1) {
    const date = new Date(firstDay)
    date.setDate(firstDay.getDate() + dayIndex)
    if (date.getDay() === 0 || date.getDay() === 6) continue
    const dateString = dateKey(date)

    activeEmployees.forEach((employee, employeeIndex) => {
      const status = attendanceStatuses[(employeeIndex * 3 + dayIndex * 5) % attendanceStatuses.length]
      const isAbsentStatus = ['Cuti', 'Izin', 'Unpaid leave', 'Absen'].includes(status)
      const isLate = status === 'Terlambat'
      const isVisit = status === 'Kunjungan'
      const checkIn = isAbsentStatus ? undefined : isLate ? `09:${String(4 + (employeeIndex % 26)).padStart(2, '0')}` : `08:${String(42 + (employeeIndex % 17)).padStart(2, '0')}`
      const checkOut = isAbsentStatus ? undefined : status === 'Lembur' ? '21:42' : `17:${String(4 + (employeeIndex % 49)).padStart(2, '0')}`
      const location = isVisit ? 'Di Luar Area Kantor' : 'Di Area Kantor'
      const evidence = checkIn ? punchEvidence(location, isVisit ? 'outside' : 'inside') : undefined
      const attendance: POAttendance = {
        id: `internal-${employee.id}-${dateString}`,
        fulfillmentId: employee.id,
        employeeName: employee.name,
        date: dateString,
        checkIn,
        checkOut,
        ...(evidence ? { checkInEvidence: evidence, checkOutEvidence: evidence } : {}),
        durationMinutes: isAbsentStatus ? undefined : status === 'Lembur' ? 762 : 480 + (employeeIndex % 31),
        method: checkIn ? employeeIndex % 3 === 0 ? 'Aplikasi' : 'QR Code' : undefined,
        status,
      }
      rows.push({
        id: attendance.id,
        employeeId: employee.id,
        employeeName: employee.name,
        position: employee.position,
        contract: employee.contractType,
        area: employee.area,
        attendance,
        validation: checkIn ? (employeeIndex + dayIndex) % 13 === 0 ? 'Perlu ditinjau' : 'Valid' : 'Perlu ditinjau',
        lateMinutes: isLate && checkIn ? Number(checkIn.slice(3)) : 0,
      })
    })
  }
  return rows
}

function vendorAttendance(orders: IssuedPurchaseOrder[]): AttendanceRow[] {
  return orders.flatMap((order) => (order.attendance ?? []).map((attendance) => {
    const fulfillment = order.fulfillments?.find((item) => item.id === attendance.fulfillmentId)
    const checkInMinutes = attendance.checkIn ? Number(attendance.checkIn.slice(0, 2)) * 60 + Number(attendance.checkIn.slice(3)) : 0
    const confirmation = attendance.confirmationStatus
    return {
      id: attendance.id,
      employeeId: fulfillment?.vendorNip ?? attendance.fulfillmentId,
      employeeName: attendance.employeeName,
      position: fulfillment?.position ?? 'Posisi belum tersedia',
      contract: fulfillment?.contract ?? 'Kontrak vendor',
      area: order.area,
      attendance,
      validation: confirmation === 'Terkonfirmasi' ? 'Valid' : 'Perlu ditinjau',
      lateMinutes: attendance.status === 'Terlambat' ? Math.max(0, checkInMinutes - 9 * 60) : 0,
    }
  }))
}

function AttendancePunch({ attendance, event, validation }: { attendance: POAttendance; event: 'checkIn' | 'checkOut'; validation: AttendanceRow['validation'] }) {
  const evidence = event === 'checkIn' ? attendance.checkInEvidence : attendance.checkOutEvidence
  const time = event === 'checkIn' ? attendance.checkIn : attendance.checkOut
  return <div className="attendance-record-punch">
    <span className="attendance-evidence-photo" aria-label={evidence?.photoUrl ? 'Foto bukti absensi tersedia' : 'Foto bukti absensi tidak tersedia'}>{evidence?.photoUrl ? <img src={evidence.photoUrl} alt="" /> : <span>Foto tidak tersedia</span>}</span>
    <span className="attendance-evidence-copy"><strong>{time ?? '—'}</strong>{time && <small className={`attendance-validation${validation === 'Perlu ditinjau' ? ' is-review' : ''}`}>{validation === 'Valid' ? <CircleCheck size={12} aria-hidden="true" /> : <Clock3 size={12} aria-hidden="true" />}{validation}</small>}</span>
  </div>
}

function AttendanceLocation({ evidence }: { evidence?: POAttendanceEvidence }) {
  const areaStatus = getAttendanceLocation(evidence)
  const fullLocation = evidence?.fullAddress ?? evidence?.locationName ?? 'Lokasi tidak tersedia'
  return <div className="attendance-record-location">
    <span className="attendance-record-location-name" title={fullLocation}>{evidence?.locationName ?? 'Lokasi tidak tersedia'}</span>
    <small className={`attendance-location ${areaStatus.className}`} title={fullLocation}><MapPin size={12} aria-hidden="true" />{areaStatus.label}</small>
  </div>
}

function formatDuration(minutes?: number) {
  if (minutes === undefined || minutes <= 0) return '—'
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return `${hours}j${rest ? ` ${rest}m` : ''}`
}

function AttendanceAction({ row, onView }: { row: AttendanceRow; onView: (row: AttendanceRow) => void }) {
  const [open, setOpen] = useState(false)
  const anchorRef = useRef<HTMLDivElement>(null)
  return <div className="attendance-action-control" ref={anchorRef}>
    <Button variant="icon" className="po-action" aria-label={`Aksi absensi ${row.employeeName}`} aria-expanded={open} aria-haspopup="menu" onClick={() => setOpen((current) => !current)}><MoreHorizontal size={21} /></Button>
    <ActionPopover open={open} anchorRef={anchorRef} label={`Aksi absensi ${row.employeeName}`} onClose={() => setOpen(false)} actions={[{ label: 'Lihat detail absensi', icon: <Eye size={16} />, onSelect: () => onView(row) }]} />
  </div>
}

const fitResultClass = (result: DriverAssessmentSubmission['systemResult']) => result === 'Layak Mengemudi' ? 'is-fit-ready' : result === 'Layak dengan Catatan' ? 'is-fit-note' : 'is-fit-unready'

function AttendanceAssessmentAttachment({ submission, onView }: { submission?: DriverAssessmentSubmission; onView: (submission: DriverAssessmentSubmission) => void }) {
  if (!submission) return <span className="attendance-assessment-empty">—</span>
  return <div className="attendance-assessment-attachment"><span className={`attendance-assessment-badge ${fitResultClass(submission.systemResult)}`}>{submission.systemResult}</span><Button variant="link" onClick={() => onView(submission)}>Lihat Assessment</Button></div>
}

function AttendanceAssessmentDetail({ submission, onClose }: { submission: DriverAssessmentSubmission | null; onClose: () => void }) {
  if (!submission) return null
  return <DialogModal title="Detail Assessment" onClose={onClose} className="attendance-assessment-detail"><div className="attendance-assessment-detail-body"><dl><div><dt>Driver</dt><dd>{submission.driverName} · {submission.employeeId}</dd></div><div><dt>Clock-in</dt><dd>{submission.clockedInAt}</dd></div><div><dt>Assessment dikirim</dt><dd>{submission.submittedAt}</dd></div><div><dt>Versi konfigurasi</dt><dd>{submission.configurationVersion}</dd></div></dl><div className="attendance-assessment-outcome"><strong className={`attendance-assessment-badge ${fitResultClass(submission.systemResult)}`}>{submission.systemResult}</strong><p>{submission.explanation}</p></div><h3>Jawaban</h3>{submission.answers.map((answer) => <article className="attendance-assessment-answer" key={answer.questionId}><div><strong>{answer.prompt}</strong><p>{answer.answer}{answer.unit ? ` ${answer.unit}` : ''}</p>{answer.category && <small>{answer.category} · {answer.scoringRule}</small>}</div></article>)}<p className="attendance-clock-in-retained">Clock-in tetap tercatat pada data kehadiran.</p></div></DialogModal>
}

export function AttendanceTable({ rows, onView, assessmentSubmissions = [], emptyTitle = 'Tidak ada data absensi', emptyText = 'Tidak ada data absensi pada rentang tanggal ini.', caption = 'Daftar absensi', resetKey }: {
  rows: AttendanceRow[]
  onView: (row: AttendanceRow) => void
  assessmentSubmissions?: DriverAssessmentSubmission[]
  emptyTitle?: string
  emptyText?: string
  caption?: string
  resetKey?: string
}) {
  const [assessmentDetail, setAssessmentDetail] = useState<DriverAssessmentSubmission | null>(null)
  const submissionsByClockIn = new Map(assessmentSubmissions.map((submission) => [submission.clockInId, submission]))
  return <div className="attendance-table-wrap">
    <SharedDataTable wrapperClassName="attendance-shared-table" dataCount={rows.length} resetKey={resetKey ?? rows.map((row) => row.id).join('|')} caption={caption} pageSizeOptions={[10, 20, 50]}>
      <table className="attendance-table"><caption className="sr-only">{caption}</caption><thead><tr><th>Karyawan</th><th>Tanggal</th><th>Absen Masuk</th><th>Lokasi Absen Masuk</th><th>Absen Keluar</th><th>Lokasi Absen Keluar</th><th>Status Absensi</th><th>Durasi Terlambat</th><th>Durasi Kerja</th><th>Aksi</th><th>Lampiran Kehadiran</th></tr></thead><tbody>
        {rows.length ? rows.map((row) => {
          const statusClass = getAttendanceStatusClass(row.attendance.status)
          return <tr key={row.id}>
            <td><div className="attendance-employee-cell"><span className="avatar avatar-slate" aria-hidden="true">{row.employeeName.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</span><span><strong title={row.employeeName}><EmployeeNameCell employeeId={row.employeeId} name={row.employeeName} /></strong><small title={`${row.employeeId} · ${row.position}`}>{row.employeeId} · {row.position}</small></span></div></td>
            <td className="attendance-date-cell">{formatDate(row.attendance.date)}</td>
            <td><AttendancePunch attendance={row.attendance} event="checkIn" validation={row.validation} /></td>
            <td><AttendanceLocation evidence={row.attendance.checkInEvidence} /></td>
            <td><AttendancePunch attendance={row.attendance} event="checkOut" validation={row.validation} /></td>
            <td><AttendanceLocation evidence={row.attendance.checkOutEvidence} /></td>
            <td><span className={`po-attendance-status ${statusClass}`}><i aria-hidden="true" />{row.attendance.status}</span></td>
            <td>{row.lateMinutes ? `${row.lateMinutes} menit` : '—'}</td>
            <td>{formatDuration(row.attendance.durationMinutes)}</td>
            <td><AttendanceAction row={row} onView={onView} /></td>
            <td><AttendanceAssessmentAttachment submission={submissionsByClockIn.get(row.id)} onView={setAssessmentDetail} /></td>
          </tr>
        }) : <EmptyState asTableRow colSpan={11} className="empty-state--table" title={emptyTitle} text={emptyText} />}
      </tbody></table>
    </SharedDataTable>
    <AttendanceAssessmentDetail submission={assessmentDetail} onClose={() => setAssessmentDetail(null)} />
  </div>
}

export function AttendancePage({ employees, orders, employeeId, assessmentSubmissions = [] }: { employees: EmployeeDirectoryRecord[]; orders: IssuedPurchaseOrder[]; employeeId?: string; assessmentSubmissions?: DriverAssessmentSubmission[] }) {
  const initialRange = useMemo(defaultRange, [])
  const [employeeType, setEmployeeType] = useState<'internal' | 'vendor'>('internal')
  const [search, setSearch] = useState(employeeId ?? '')
  const [statusFilter, setStatusFilter] = useState('')
  const [startDate, setStartDate] = useState(initialRange.start)
  const [endDate, setEndDate] = useState(initialRange.end)
  const [detail, setDetail] = useState<AttendanceDetails | null>(null)
  const internalRows = useMemo(() => createInternalAttendance(employees), [employees])
  const vendorRows = useMemo(() => vendorAttendance(orders), [orders])
  const typeRows = employeeType === 'internal' ? internalRows : vendorRows
  const periodRows = useMemo(() => typeRows.filter(({ attendance }) => attendance.date >= startDate && attendance.date <= endDate), [endDate, startDate, typeRows])
  const searchValue = search.trim().toLocaleLowerCase('id-ID')
  const visibleRows = useMemo(() => periodRows.filter((row) => {
    const haystack = `${row.employeeName} ${row.employeeId} ${row.position} ${row.area}`.toLocaleLowerCase('id-ID')
    return haystack.includes(searchValue) && (!statusFilter || row.attendance.status.toLocaleLowerCase('id-ID') === statusFilter.toLocaleLowerCase('id-ID'))
  }), [periodRows, searchValue, statusFilter])
  const employeeCount = new Set(periodRows.map((row) => row.employeeId)).size
  const statusCount = (status: string) => periodRows.filter((row) => row.attendance.status.toLocaleLowerCase('id-ID') === status.toLocaleLowerCase('id-ID')).length
  const absentCount = periodRows.filter((row) => ['absen', 'tidak hadir', 'absen / tidak hadir'].includes(row.attendance.status.toLocaleLowerCase('id-ID'))).length
  const statusSummary: DonutDatum[] = [
    { label: 'Tepat Waktu', value: statusCount('Tepat Waktu'), color: 'var(--attendance-status-on-time)' },
    { label: 'Terlambat', value: statusCount('Terlambat'), color: 'var(--attendance-status-late)' },
    { label: 'Cuti', value: statusCount('Cuti'), color: 'var(--attendance-status-leave)' },
    { label: 'Izin', value: statusCount('Izin'), color: 'var(--attendance-status-permission)' },
    { label: 'Kunjungan', value: statusCount('Kunjungan'), color: 'var(--attendance-status-visit)' },
    { label: 'Lembur', value: statusCount('Lembur'), color: 'var(--attendance-status-overtime)' },
    { label: 'Unpaid Leave', value: statusCount('Unpaid leave'), color: 'var(--attendance-status-unpaid-leave)' },
    { label: 'Absen / Tidak Hadir', value: absentCount, color: 'var(--attendance-status-unknown)' },
  ]
  const classifiedAttendanceCount = statusSummary.reduce((sum, item) => sum + item.value, 0)
  const canUseAttendanceDonut = classifiedAttendanceCount === periodRows.length
  const fallbackStatusSummary = canUseAttendanceDonut ? statusSummary : [...statusSummary, { label: 'Status lainnya', value: Math.max(0, periodRows.length - classifiedAttendanceCount), color: '#8490a2' }]
  const detailsFor = (row: AttendanceRow) => setDetail({ attendance: row.attendance, position: row.position, contract: row.contract })

  return <main className="content attendance-page">
    <header className="page-heading attendance-heading">
      <div><div className="eyebrow">HR CORE</div><h1>Absensi</h1><p>Pantau kehadiran karyawan internal dan tenaga kerja vendor.</p></div>
      <SegmentedTabs value={employeeType} onChange={setEmployeeType} ariaLabel="Jenis karyawan" className="attendance-type-tabs" options={[{ value: 'internal', label: 'Internal' }, { value: 'vendor', label: 'Vendor' }]} />
    </header>

    <section className="attendance-summary-region" aria-labelledby="attendance-summary-title">
      <Surface className="attendance-summary-card">
        <header className="attendance-summary-header"><div><h2 id="attendance-summary-title">Ringkasan Kehadiran</h2><p>Status absensi pada rentang tanggal terpilih</p></div><div className="attendance-summary-total"><span className="overview-icon overview-total" aria-hidden="true"><UsersRound size={18} /></span><span className="attendance-summary-total-label">Total Karyawan</span><strong>{employeeCount.toLocaleString('id-ID')}</strong></div></header>
        <div className="attendance-summary-breakdown">{canUseAttendanceDonut ? <DonutChart data={statusSummary} totalLabel="Catatan absensi" itemName="catatan absensi" className="attendance-donut-layout" showZeroTotal /> : <><p className="attendance-summary-note">Beberapa catatan memiliki status di luar kategori ringkasan. Status ditampilkan sebagai perbandingan jumlah.</p><CompactBarChart data={fallbackStatusSummary} unit="catatan absensi" showColorKey /></>}</div>
      </Surface>
    </section>

    <Surface className="attendance-list-card">
      <div className="attendance-toolbar">
        <div className="attendance-toolbar-filters">
          <TextField className="attendance-search" leading={<Search size={17} aria-hidden="true" />} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari karyawan, ID, posisi, atau area" aria-label="Cari absensi berdasarkan karyawan, ID, posisi, atau area" />
          <SelectField className="attendance-status-filter" value={statusFilter} onValueChange={setStatusFilter} ariaLabel="Filter status absensi" options={[{ value: '', label: 'Semua status' }, ...attendanceStatuses.map((status) => ({ value: status, label: status }))]} />
          <div className="attendance-date-range" aria-label="Rentang tanggal absensi"><DatePicker value={startDate} onChange={setStartDate} max={endDate} ariaLabel="Tanggal awal" /><span aria-hidden="true">–</span><DatePicker value={endDate} onChange={setEndDate} min={startDate} max={todayKey()} ariaLabel="Tanggal akhir" /></div>
        </div>
      </div>
      <AttendanceTable rows={visibleRows} assessmentSubmissions={assessmentSubmissions} onView={detailsFor} emptyText={search || statusFilter ? 'Ubah kata kunci atau filter untuk melihat data.' : 'Tidak ada data absensi pada rentang tanggal ini.'} resetKey={`${employeeType}-${search}-${statusFilter}-${startDate}-${endDate}`} caption={`Daftar absensi karyawan ${employeeType === 'internal' ? 'internal' : 'vendor'} pada rentang ${formatDate(startDate)} sampai ${formatDate(endDate)}`} />
    </Surface>
    <AttendanceDetailModal attendance={detail?.attendance ?? null} candidate={undefined} position={detail?.position ?? 'Posisi belum tersedia'} contract={detail?.contract ?? 'Kontrak belum tersedia'} initialEvent={detail?.attendance.checkIn ? 'checkIn' : 'checkOut'} onClose={() => setDetail(null)} />
  </main>
}
