import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, Eye, FileText, Pencil, Plus, Trash2, Upload, UserRound, X } from 'lucide-react'
import { Button, EmptyState, EmploymentContractBadge, FormField, MultiSelectField, ProgressStepper, SegmentedTabs, SelectField, Surface, TextAreaField, TextField, Toast } from '../../components/ui'
import { SharedDataTable } from '../../components/SharedDataTable'
import { DatePicker } from '../../components/DatePicker'
import { AttendanceTable, createInternalAttendance, type AttendanceRow } from '../attendance/AttendancePage'
import { AttendanceDetailModal } from '../purchase-orders/AttendanceDetailModal'
import type { AssessmentCycle } from '../performance-assessments/types'
import type { EmployeeEditDraft } from './EmployeeDirectoryPage'
import type { EmployeeDirectoryRecord, EmployeeEducation, EmployeeProfileChild, EmployeeProfileData, EmployeeProfileUpload, EmployeeWorkExperience } from './employeeData'
import { employeeUpdateDocumentFields, employeeUpdateFields, type EmployeeUpdateRequestDemo } from './employeeUpdateRequests'
import { readPayrollComponents } from '../payroll/PayrollComponentsPage'
import { PayrollAssignmentFields } from '../payroll/PayrollAssignmentFields'
import { hasPayrollAssignmentErrors, readEmployeePayrollAssignments, saveEmployeePayrollAssignments, validatePayrollComponentAssignments } from '../payroll/payrollAssignmentData'
import type { PayrollComponentAssignment } from '../payroll/payrollAssignmentData'
import { readPositionAllowanceAssignments, readPositionAllowanceConfiguration, savePositionAllowanceAssignments, type PositionAllowanceEmployeeAssignment } from '../payroll/positionAllowanceData'

type ProfileTab = 'overview' | 'schedule' | 'attendance' | 'documents' | 'history' | 'payroll' | 'performance' | 'recruitment'
const profileTabs: { value: ProfileTab; label: string }[] = [
  { value: 'overview', label: 'Ringkasan' },
  { value: 'schedule', label: 'Jadwal Kerja' },
  { value: 'attendance', label: 'Absensi' },
  { value: 'documents', label: 'Dokumen' },
  { value: 'history', label: 'Riwayat' },
  { value: 'payroll', label: 'Payroll' },
  { value: 'performance', label: 'Performa' },
  { value: 'recruitment', label: 'Rekrutmen / Penilaian' },
]
const formatDate = (value?: string | null) => value ? new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }).format(new Date(`${value}T12:00:00`)) : 'Belum tercatat'
const formatDateTime = (value: string) => new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(value))
const ageOf = (birthDate: string) => {
  const [year, month, day] = birthDate.split('-').map(Number)
  const today = new Date()
  return today.getFullYear() - year - (today.getMonth() + 1 < month || today.getMonth() + 1 === month && today.getDate() < day ? 1 : 0)
}
const contractStatus = (employee: EmployeeDirectoryRecord) => {
  if (employee.employmentStatus === 'Nonaktif') return 'Nonaktif'
  if (!employee.contractEndDate) return 'Aktif'
  const remaining = Math.ceil((new Date(`${employee.contractEndDate}T12:00:00`).getTime() - new Date().setHours(12, 0, 0, 0)) / 86_400_000)
  return remaining < 0 ? 'Berakhir' : remaining <= 30 ? 'Segera berakhir' : 'Aktif'
}
const badgeTone = (value: string) => value === 'Aktif' ? 'green' : value === 'Segera berakhir' ? 'amber' : 'gray'

function ProfileBadge({ children, tone = 'gray' }: { children: React.ReactNode; tone?: 'green' | 'amber' | 'gray' | 'blue' }) {
  return <span className={`ui-badge ui-badge--${tone} status-badge`}><span className="badge-dot" />{children}</span>
}

function SummaryItem({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="employee-profile-summary-item"><span>{label}</span><strong>{children}</strong></div>
}

function InfoSection({ title, rows, emptyText }: { title: string; rows: Array<[string, React.ReactNode]>; emptyText?: string }) {
  return <section className="employee-profile-info-section"><header><h2>{title}</h2></header>{rows.length ? <dl className="employee-profile-info-list">{rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl> : <p className="employee-profile-unavailable">{emptyText}</p>}</section>
}

function AttendanceHistory({ rows, onViewAll, onView }: { rows: AttendanceRow[]; onViewAll: () => void; onView: (row: AttendanceRow) => void }) {
  return <Surface className="employee-profile-attendance-card">
    <header className="employee-profile-section-heading"><div><h2>Riwayat Kehadiran</h2><p>Catatan absensi karyawan pada periode yang tersedia.</p></div><Button variant="link" onClick={onViewAll}>Lihat semua absensi <ArrowUpRight size={15} aria-hidden="true" /></Button></header>
    <AttendanceTable rows={rows} onView={onView} emptyTitle="Belum ada riwayat kehadiran" emptyText="Tidak ada catatan absensi untuk karyawan ini pada periode yang tersedia." caption="Riwayat kehadiran karyawan" resetKey={rows.map((row) => row.id).join('|')} />
  </Surface>
}

function AssessmentHistory({ assessments, employeeId, onNavigate }: { assessments: AssessmentCycle[]; employeeId: string; onNavigate: (route: string) => void }) {
  const employeeAssessments = assessments.filter((assessment) => assessment.scope === 'Individu' && assessment.targetIds.includes(employeeId)).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  return <Surface className="employee-profile-data-panel"><header className="employee-profile-section-heading"><div><h2>Penilaian Kinerja</h2><p>Siklus penilaian yang mencantumkan karyawan ini sebagai target.</p></div></header>
    {employeeAssessments.length ? <div className="employee-profile-assessment-list">{employeeAssessments.map((assessment) => <article key={assessment.id}><div><strong>{assessment.name}</strong><span>{assessment.period}{assessment.periodYear ? ` ${assessment.periodYear}` : ''} · {assessment.purpose ?? 'Penilaian kinerja'}</span></div><ProfileBadge tone={assessment.status === 'Selesai' ? 'green' : assessment.status === 'Aktif' ? 'blue' : 'gray'}>{assessment.status}</ProfileBadge><Button variant="outline" onClick={() => onNavigate(`/performa/penilaian/${encodeURIComponent(assessment.id)}`)}>Buka penilaian <ArrowUpRight size={15} aria-hidden="true" /></Button></article>)}</div>
      : <EmptyState title="Belum ada penilaian kinerja" text="Siklus penilaian yang terkait dengan karyawan ini akan tampil di sini." />}
  </Surface>
}

function ScheduleCalendar({ employeeName }: { employeeName: string }) {
  const [month, setMonth] = useState(() => { const today = new Date(); return new Date(today.getFullYear(), today.getMonth(), 1) })
  const todayKey = (() => { const today = new Date(); return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}` })()
  const monthLabel = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(month)
  const calendarDates = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1)
    const firstVisible = new Date(first.getFullYear(), first.getMonth(), 1 - first.getDay())
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(firstVisible.getFullYear(), firstVisible.getMonth(), firstVisible.getDate() + index)
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
      return { date, key, inMonth: date.getMonth() === month.getMonth(), isToday: key === todayKey }
    })
  }, [month, todayKey])
  const moveMonth = (offset: number) => setMonth((current) => new Date(current.getFullYear(), current.getMonth() + offset, 1))

  return <Surface className="employee-profile-schedule-card">
    <div className="employee-profile-calendar-toolbar">
      <div className="employee-profile-calendar-controls">
        <Button variant="outline" onClick={() => moveMonth(-1)}><ChevronLeft size={16} aria-hidden="true" />Sebelumnya</Button>
        <Button variant="outline" onClick={() => moveMonth(1)}>Selanjutnya<ChevronRight size={16} aria-hidden="true" /></Button>
      </div>
      <h2 aria-live="polite">{monthLabel}</h2>
      <span className="employee-profile-calendar-view">Bulan</span>
    </div>
    <div className="employee-profile-calendar-empty" role="status"><CalendarDays size={16} aria-hidden="true" /><span>Belum ada jadwal kerja yang tercatat untuk {employeeName} pada bulan {monthLabel}.</span></div>
    <div className="employee-profile-calendar-grid" role="grid" aria-label={`Kalender jadwal kerja ${employeeName}, ${monthLabel}`}>
      <div className="employee-profile-calendar-week employee-profile-calendar-week--heading" role="row">{['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'].map((day) => <div className="employee-profile-calendar-weekday" role="columnheader" key={day}>{day}</div>)}</div>
      {Array.from({ length: 6 }, (_, week) => <div className="employee-profile-calendar-week" role="row" key={`week-${week}`}>
        {calendarDates.slice(week * 7, week * 7 + 7).map(({ date, key, inMonth, isToday }) => <div className={`employee-profile-calendar-day${inMonth ? '' : ' is-outside-month'}${isToday ? ' is-today' : ''}`} role="gridcell" aria-label={new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).format(date)} key={key}>
          <time dateTime={key}>{String(date.getDate()).padStart(2, '0')}</time>
          <div className="employee-profile-calendar-entries" />
        </div>)}
      </div>)}
    </div>
  </Surface>
}

type EmployeeDocumentCategory = 'personal' | 'certificates' | 'employment'
const employeeDocumentCategories: { value: EmployeeDocumentCategory; label: string; title: string }[] = [
  { value: 'personal', label: 'Personal', title: 'Dokumen Personal' },
  { value: 'certificates', label: 'Sertifikat', title: 'Sertifikat' },
  { value: 'employment', label: 'Kepegawaian', title: 'Dokumen Kepegawaian' },
]

function EmployeeDocuments({ employee }: { employee: EmployeeDirectoryRecord }) {
  const [category, setCategory] = useState<EmployeeDocumentCategory>('personal')
  const [ktpDocument, setKtpDocument] = useState<{ file: File; url: string } | null>(null)
  const [recommendationLetter, setRecommendationLetter] = useState<{ file: File; url: string } | null>(null)
  const [documentError, setDocumentError] = useState('')
  const selectedCategory = employeeDocumentCategories.find((item) => item.value === category)!
  useEffect(() => () => {
    if (ktpDocument) URL.revokeObjectURL(ktpDocument.url)
    if (recommendationLetter) URL.revokeObjectURL(recommendationLetter.url)
  }, [ktpDocument, recommendationLetter])
  const uploadDocument = (file: File | undefined, documentType: 'ktp' | 'recommendation') => {
    if (!file) return
    if (file.type !== 'application/pdf') { setDocumentError('Pilih berkas PDF.'); return }
    if (file.size > 10 * 1024 * 1024) { setDocumentError('Ukuran berkas maksimal 10 MB.'); return }
    const currentDocument = documentType === 'ktp' ? ktpDocument : recommendationLetter
    if (currentDocument) URL.revokeObjectURL(currentDocument.url)
    const nextDocument = { file, url: URL.createObjectURL(file) }
    if (documentType === 'ktp') setKtpDocument(nextDocument)
    else setRecommendationLetter(nextDocument)
    setDocumentError('')
  }
  return <Surface className="employee-profile-documents-card">
    <SegmentedTabs value={category} onChange={(value) => { setCategory(value); setDocumentError('') }} ariaLabel="Kategori dokumen karyawan" className="employee-profile-document-tabs" options={employeeDocumentCategories.map(({ value, label }) => ({ value, label }))} />
    <section className="employee-profile-document-panel" aria-labelledby="employee-profile-document-heading">
      <header><div><h2 id="employee-profile-document-heading">{selectedCategory.title}</h2><p>{employee.name} · {employee.id}</p></div></header>
      {category === 'personal' ? <article className="employee-profile-recommendation-document">
        <div className="employee-profile-recommendation-document-copy"><span className="employee-profile-recommendation-document-icon"><FileText size={19} aria-hidden="true" /></span><div><h3>KTP</h3><p>{ktpDocument ? ktpDocument.file.name : 'Belum ada berkas KTP.'}</p><small>Dokumen identitas karyawan, terpisah dari field Nomor KTP.</small></div></div>
        <div className="employee-profile-recommendation-document-actions">
          {ktpDocument && <a className="ui-button ui-button--outline" href={ktpDocument.url} target="_blank" rel="noreferrer"><Eye size={15} aria-hidden="true" />Pratinjau</a>}
          <label className="ui-button ui-button--outline employee-profile-document-upload"><Upload size={15} aria-hidden="true" />{ktpDocument ? 'Ganti berkas' : 'Unggah berkas'}<input type="file" accept="application/pdf" aria-label="Unggah dokumen KTP PDF" onChange={(event) => { uploadDocument(event.currentTarget.files?.[0], 'ktp'); event.currentTarget.value = '' }} /></label>
        </div>
        <small>PDF, maksimal 10 MB</small>
        {documentError && <p className="employee-profile-document-error" role="alert">{documentError}</p>}
      </article> : category === 'employment' ? <article className="employee-profile-recommendation-document">
        <div className="employee-profile-recommendation-document-copy"><span className="employee-profile-recommendation-document-icon"><FileText size={19} aria-hidden="true" /></span><div><h3>Surat rekomendasi kerja</h3><p>{recommendationLetter ? recommendationLetter.file.name : 'Belum ada berkas untuk dokumen ini.'}</p></div></div>
        <div className="employee-profile-recommendation-document-actions">
          {recommendationLetter && <a className="ui-button ui-button--outline" href={recommendationLetter.url} target="_blank" rel="noreferrer"><Eye size={15} aria-hidden="true" />Pratinjau</a>}
          <label className="ui-button ui-button--outline employee-profile-document-upload"><Upload size={15} aria-hidden="true" />{recommendationLetter ? 'Ganti berkas' : 'Unggah berkas'}<input type="file" accept="application/pdf" aria-label="Unggah surat rekomendasi kerja PDF" onChange={(event) => { uploadDocument(event.currentTarget.files?.[0], 'recommendation'); event.currentTarget.value = '' }} /></label>
        </div>
        <small>PDF, maksimal 10 MB</small>
        {documentError && <p className="employee-profile-document-error" role="alert">{documentError}</p>}
      </article> : <div className="employee-profile-document-empty"><EmptyState icon={<FileText size={26} />} title="Belum ada dokumen" text={`${selectedCategory.title} belum tersedia pada data profil karyawan ini.`} /></div>}
    </section>
  </Surface>
}

type EmployeeHistoryCategory = 'contract' | 'salary' | 'bpjs' | 'deductions' | 'position' | 'subGrade' | 'grade' | 'area' | 'development' | 'leave' | 'dataUpdates'
const employeeHistoryCategories: { value: EmployeeHistoryCategory; label: string }[] = [
  { value: 'contract', label: 'Kontrak' },
  { value: 'salary', label: 'Gaji' },
  { value: 'bpjs', label: 'BPJS' },
  { value: 'deductions', label: 'Komponen Potongan' },
  { value: 'position', label: 'Posisi Pekerjaan' },
  { value: 'subGrade', label: 'Sub Grade' },
  { value: 'grade', label: 'Grade' },
  { value: 'area', label: 'Area' },
  { value: 'development', label: 'Development' },
  { value: 'leave', label: 'Cuti/Izin' },
  { value: 'dataUpdates', label: 'Pemutakhiran Data' },
]

function EmployeeHistory({ employee, requests }: { employee: EmployeeDirectoryRecord; requests: EmployeeUpdateRequestDemo[] }) {
  const [category, setCategory] = useState<EmployeeHistoryCategory>('contract')
  const activeCategory = employeeHistoryCategories.find((item) => item.value === category)!
  const resetKey = `${employee.id}-${category}`
  const isDataUpdateHistory = category === 'dataUpdates'
  const columns = isDataUpdateHistory ? ['ID permintaan', 'Tanggal dibuat', 'Batas waktu', 'Data yang diminta', 'Status'] : [`Riwayat ${activeCategory.label}`]
  return <Surface className="employee-profile-history-card">
    <SegmentedTabs value={category} onChange={setCategory} ariaLabel="Kategori riwayat karyawan" className="employee-profile-history-tabs" options={employeeHistoryCategories} />
    <SharedDataTable wrapperClassName="employee-profile-history-table-shell" dataCount={isDataUpdateHistory ? requests.length : 0} resetKey={resetKey} caption={`Riwayat ${activeCategory.label} ${employee.name}`} pageSizeOptions={[10, 20, 50]}>
      <table className={`employee-profile-history-table${isDataUpdateHistory ? ' employee-profile-history-table--requests' : ''}`}><caption className="sr-only">Riwayat {activeCategory.label} karyawan {employee.name} ({employee.id})</caption><thead><tr>{columns.map((column) => <th scope="col" key={column}>{column}</th>)}</tr></thead><tbody>
        {isDataUpdateHistory ? requests.length ? requests.map((request) => <tr key={request.id}>
          <td>{request.id}</td>
          <td>{formatDateTime(request.createdAt)}</td>
          <td>{formatDate(request.deadline)}</td>
          <td><div className="employee-profile-request-fields">{request.fieldIds.map((fieldId) => <span key={fieldId}>{employeeUpdateFields.find((field) => field.id === fieldId)?.label ?? fieldId}</span>)}</div></td>
          <td><ProfileBadge tone={request.status === 'Selesai' ? 'green' : request.status === 'Dibatalkan' ? 'gray' : 'amber'}>{request.status}</ProfileBadge></td>
        </tr>) : <EmptyState asTableRow colSpan={columns.length} className="empty-state--table" title="Belum ada riwayat pemutakhiran" text="Permintaan pemutakhiran data untuk karyawan ini akan tampil di sini." />
          : <EmptyState asTableRow colSpan={columns.length} className="empty-state--table" title={`Belum ada riwayat ${activeCategory.label.toLocaleLowerCase('id-ID')}`} text={`Tidak ada catatan historis ${activeCategory.label.toLocaleLowerCase('id-ID')} untuk karyawan ini.`} />}
      </tbody></table>
    </SharedDataTable>
  </Surface>
}

function EmptyProfileSection({ title, message, icon }: { title: string; message: string; icon: React.ReactNode }) {
  return <Surface className="employee-profile-empty-panel"><EmptyState title={title} text={message} icon={icon} /></Surface>
}

function EmployeePayrollAssignments({ employee }: { employee: EmployeeDirectoryRecord }) {
  const components = useMemo(() => readPayrollComponents(), [])
  const [assignmentMap, setAssignmentMap] = useState(() => readEmployeePayrollAssignments())
  const [draft, setDraft] = useState<PayrollComponentAssignment[] | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [showErrors, setShowErrors] = useState(false)
  const allowanceConfiguration = readPositionAllowanceConfiguration()
  const [allowanceAssignments, setAllowanceAssignments] = useState(readPositionAllowanceAssignments)
  const [allowanceDraft, setAllowanceDraft] = useState<PositionAllowanceEmployeeAssignment | null>(null)
  const [allowanceError, setAllowanceError] = useState('')
  const positionAllowanceRule = allowanceConfiguration.rules.find((rule) => rule.eligibilityType === 'position' && rule.eligibilityValue.trim().toLocaleLowerCase('id-ID') === employee.position.trim().toLocaleLowerCase('id-ID'))
  useEffect(() => { setAssignmentMap(readEmployeePayrollAssignments()); setDraft(null); setEditingId(null); setShowErrors(false); setAllowanceDraft(null); setAllowanceError('') }, [employee.id])
  const assignments = assignmentMap[employee.id] ?? []
  const save = () => {
    if (!draft) return
    const errors = validatePayrollComponentAssignments(draft)
    setShowErrors(true)
    if (hasPayrollAssignmentErrors(errors)) return
    const updatedRows = editingId ? assignments.map((assignment) => assignment.id === editingId ? draft[0] : assignment) : [...assignments, ...draft]
    const next = { ...assignmentMap, [employee.id]: updatedRows }
    saveEmployeePayrollAssignments(next)
    setAssignmentMap(next)
    setDraft(null)
    setEditingId(null)
    setShowErrors(false)
  }
  const remove = (assignmentId: string) => {
    const next = { ...assignmentMap, [employee.id]: assignments.filter((assignment) => assignment.id !== assignmentId) }
    saveEmployeePayrollAssignments(next)
    setAssignmentMap(next)
  }
  const startEdit = (assignment: PayrollComponentAssignment) => { setEditingId(assignment.id); setDraft([{ ...assignment }]); setShowErrors(false) }
  const saveAllowance = () => {
    if (!allowanceDraft?.startDate) { setAllowanceError('Tanggal mulai wajib diisi.'); return }
    if (allowanceDraft.endDate && allowanceDraft.endDate < allowanceDraft.startDate) { setAllowanceError('Tanggal selesai harus pada atau setelah tanggal mulai.'); return }
    const next = { ...allowanceAssignments, [employee.id]: allowanceDraft }
    savePositionAllowanceAssignments(next)
    setAllowanceAssignments(next)
    setAllowanceDraft(null)
    setAllowanceError('')
  }

  return <Surface className="employee-profile-payroll-card">
    <header className="employee-profile-section-heading"><div><h2>Komponen payroll</h2><p>Atur komponen dan periode penugasannya untuk {employee.name}.</p></div><Button variant="outline" onClick={() => { setEditingId(null); setDraft([{ id: crypto.randomUUID(), componentId: '', durationPolicy: '', startDate: '', endDate: '' }]); setShowErrors(false) }} disabled={components.length === 0}><Plus size={15} />Tugaskan komponen</Button></header>
    {assignments.length ? <div className="employee-payroll-assignment-list">{assignments.map((assignment) => {
      const component = components.find((item) => item.id === assignment.componentId)
      const policyLabel = assignment.durationPolicy === 'fixed-period' ? 'Berlaku untuk periode tertentu' : assignment.durationPolicy === 'until-stopped' ? 'Berlaku terus sampai dihentikan' : 'Durasi belum dipilih'
      return <article className="employee-payroll-assignment" key={assignment.id}><div className="employee-payroll-assignment-copy"><strong>{component?.name ?? 'Komponen tidak ditemukan'}</strong><span>{component?.code || 'Tanpa kode'} · {policyLabel}</span><small>{assignment.startDate ? formatDate(assignment.startDate) : 'Tanggal mulai belum diisi'} — {assignment.endDate ? formatDate(assignment.endDate) : 'Sampai dihentikan'}</small></div><div className="employee-payroll-assignment-actions"><Button variant="outline" onClick={() => startEdit(assignment)}>Ubah</Button><Button variant="icon" aria-label={`Hapus penugasan ${component?.name ?? ''}`} onClick={() => remove(assignment.id)}><Trash2 size={15} /></Button></div></article>
    })}</div> : <EmptyState title="Belum ada komponen payroll" text="Komponen yang ditugaskan ke karyawan ini akan tampil di sini." />}
    {draft && <div className="employee-payroll-assignment-form"><h3>{editingId ? 'Ubah penugasan komponen' : 'Penugasan komponen baru'}</h3><PayrollAssignmentFields components={components} assignments={draft} onChange={setDraft} showErrors={showErrors} idPrefix={`employee-${employee.id}`} floatingSelects avoidTopSelector=".app-topbar" avoidBottomSelector=".employee-profile-edit-page-footer" /><div className="employee-payroll-assignment-form-actions"><Button variant="outline" onClick={() => { setDraft(null); setEditingId(null); setShowErrors(false) }}>Batal</Button><Button variant="primary" onClick={save}>Simpan penugasan</Button></div></div>}
    <section className="employee-position-allowance"><header><div><h3>Tunjangan Jabatan</h3><p>Penugasan khusus karyawan dengan tanggal efektif sendiri.</p></div>{allowanceAssignments[employee.id] && !allowanceDraft && <Button variant="outline" onClick={() => { setAllowanceDraft({ ...allowanceAssignments[employee.id] }); setAllowanceError('') }}>Ubah tanggal</Button>}</header>
      {allowanceConfiguration.rules.length > 0 && <p className="employee-position-allowance-rule">{positionAllowanceRule ? <>Aturan default untuk posisi <strong>{employee.position}</strong>: {allowanceConfiguration.calculation === 'fixed' ? `Rp ${new Intl.NumberFormat('id-ID').format(Number(positionAllowanceRule.amount) || 0)} per bulan` : `${positionAllowanceRule.amount}% dari gaji pokok`}.</> : 'Periksa aturan grade atau posisi sebelum membuat penugasan. Grade karyawan belum tersedia di profil demo.'}</p>}
      {!allowanceConfiguration.active ? <p className="employee-position-allowance-empty">Tunjangan Jabatan belum diaktifkan pada konfigurasi payroll.</p> : allowanceAssignments[employee.id] && !allowanceDraft ? <div className="employee-position-allowance-dates"><span>Mulai <strong>{formatDate(allowanceAssignments[employee.id].startDate)}</strong></span><span>Selesai <strong>{allowanceAssignments[employee.id].endDate ? formatDate(allowanceAssignments[employee.id].endDate) : 'Sampai penugasan berakhir atau berubah'}</strong></span></div> : !allowanceDraft ? <div className="employee-position-allowance-empty"><p>Belum ada penugasan Tunjangan Jabatan untuk karyawan ini.</p><Button variant="outline" onClick={() => { setAllowanceDraft({ startDate: '', endDate: '', adjustment: '' }); setAllowanceError('') }}><Plus size={15} />Tugaskan Tunjangan Jabatan</Button></div> : <div className="employee-position-allowance-form"><p>Atur tanggal efektif. Akhiri atau perbarui penugasan saat posisi atau kelayakan karyawan berubah.</p><div className="payroll-assignment-date-grid"><FormField label="Tanggal mulai *"><DatePicker value={allowanceDraft.startDate} onChange={(value) => setAllowanceDraft({ ...allowanceDraft, startDate: value })} ariaLabel="Tanggal mulai Tunjangan Jabatan" /></FormField><FormField label="Tanggal selesai"><DatePicker value={allowanceDraft.endDate} onChange={(value) => setAllowanceDraft({ ...allowanceDraft, endDate: value })} ariaLabel="Tanggal selesai Tunjangan Jabatan" /></FormField></div>{allowanceError && <small className="payroll-assignment-field-error" role="alert">{allowanceError}</small>}<div className="employee-payroll-assignment-form-actions"><Button variant="outline" onClick={() => { setAllowanceDraft(null); setAllowanceError('') }}>Batal</Button><Button variant="primary" onClick={saveAllowance}>Simpan penugasan</Button></div></div>}
    </section>
  </Surface>
}

const createEmptyWorkExperience = (): EmployeeWorkExperience => ({ id: crypto.randomUUID(), position: '', company: '', startDate: '', endDate: '', contactName: '', contactNumber: '', jobDescription: '' })
const createEmptyEducation = (): EmployeeEducation => ({ id: crypto.randomUUID(), level: '', institution: '', graduationDate: '', gpa: '', major: '' })
const createEmptyChild = (): EmployeeProfileChild => ({ id: crypto.randomUUID(), name: '', gender: '', birthDate: '' })
const createEmptyAllowance = () => ({ id: crypto.randomUUID(), name: '', amount: '' })
const createEmptyEmployeeDocument = () => ({ id: crypto.randomUUID(), name: '', file: null as EmployeeProfileUpload | null })

function createEmployeeProfileEditData(employee: EmployeeDirectoryRecord): EmployeeProfileData {
  const current = employee.profileData
  return {
    user: { employmentEmail: '', personalEmail: '', phoneNumber: '', whatsappNumber: '', profilePicture: employee.photoUrl ? { id: 'current-profile-picture', name: 'Foto profil saat ini', size: 0, type: 'image', url: employee.photoUrl } : null, company: '', homeBasedArea: '', workingAreas: [employee.area], ...current?.user },
    personal: {
      identityCardNumber: '', familyCardNumber: '', ktpDocument: null, familyCardDocument: null, birthPlace: '', gender: '', maritalStatus: '', bloodType: '', religion: '', fullAddress: '', domicileAddress: '',
      socialMedia: { facebook: '', instagram: '', twitter: '', linkedin: '', ...current?.personal.socialMedia },
      emergencyContact: { name: '', number: '', relation: '', address: '', ...current?.personal.emergencyContact },
      spouse: { name: '', gender: '', birthDate: '', ...current?.personal.spouse }, children: [],
      employeeDocuments: current?.personal.employeeDocuments ?? [{ id: 'cv-document', name: 'CV', file: null }, { id: 'recommendation-document', name: 'Surat rekomendasi kerja', file: null }],
      certificates: [], otherPhotos: [], ...current?.personal,
    },
    employment: { alternatePosition: '', grade: '', directorate: '', department: employee.department, unit: '', division: '', testingLevel: '', employeeNumber: '', otherEmployeeNumber: '', startDate: '', actualStartDate: '', bpjsEmploymentNumber: '', bpjsHealthNumber: '', npwp: '', taxStatus: '', medicalInsurance: '', ...current?.employment },
    payroll: { subGrade: '', salary: '', salaryType: '', salaryDate: '', allowances: [], bpjsPrograms: [], deductionComponentIds: [], bank: '', accountNumber: '', accountName: '', ...current?.payroll },
  }
}

function EmployeeEditUpload({ label, value, onChange, accept, allowedTypes, maxBytes, helperText }: { label: string; value: EmployeeProfileUpload | null; onChange: (value: EmployeeProfileUpload | null) => void; accept: string; allowedTypes: string[]; maxBytes: number; helperText: string }) {
  const [error, setError] = useState('')
  const upload = (file?: File) => {
    if (!file) return
    if (!allowedTypes.includes(file.type)) { setError(`Pilih berkas dengan format ${helperText.split(' · ')[0]}.`); return }
    if (file.size > maxBytes) { setError(`Ukuran berkas maksimal ${Math.round(maxBytes / 1024 / 1024)} MB.`); return }
    if (value?.url.startsWith('blob:')) URL.revokeObjectURL(value.url)
    onChange({ id: crypto.randomUUID(), name: file.name, size: file.size, type: file.type, url: URL.createObjectURL(file) })
    setError('')
  }
  return <FormField label={label} className="employee-profile-edit-upload-field">
    <div className="employee-profile-edit-upload-control">
      {value ? <div className="employee-profile-edit-upload-file"><FileText size={16} aria-hidden="true" /><span><strong>{value.name}</strong>{value.size > 0 && <small>{(value.size / (1024 * 1024)).toFixed(2)} MB</small>}</span><a href={value.url} target="_blank" rel="noreferrer" aria-label={`Pratinjau ${value.name}`}>Pratinjau</a><Button variant="icon" aria-label={`Hapus ${label}`} onClick={() => { if (value.url.startsWith('blob:')) URL.revokeObjectURL(value.url); onChange(null); setError('') }}><Trash2 size={15} aria-hidden="true" /></Button></div> : <div className="employee-profile-edit-upload-empty"><Upload size={17} aria-hidden="true" /><span>Belum ada berkas</span></div>}
      <label className="ui-button ui-button--outline employee-profile-edit-upload-button"><Upload size={15} aria-hidden="true" />{value ? 'Ganti berkas' : 'Unggah berkas'}<input type="file" accept={accept} aria-label={label} onChange={(event) => { upload(event.currentTarget.files?.[0]); event.currentTarget.value = '' }} /></label>
    </div>
    <small className="employee-profile-edit-upload-help">{helperText}</small>{error && <small className="employee-profile-edit-validation" role="alert">{error}</small>}
  </FormField>
}

function EmployeeEditOtherPhotos({ files, onChange }: { files: EmployeeProfileUpload[]; onChange: (files: EmployeeProfileUpload[]) => void }) {
  const [error, setError] = useState('')
  return <FormField label="Foto Lainnya" className="employee-profile-edit-upload-field">
    <div className="employee-profile-edit-photo-list">{files.map((file) => <div className="employee-profile-edit-upload-file" key={file.id}><FileText size={16} aria-hidden="true" /><span><strong>{file.name}</strong><small>{(file.size / (1024 * 1024)).toFixed(2)} MB</small></span><a href={file.url} target="_blank" rel="noreferrer">Pratinjau</a><Button variant="icon" aria-label={`Hapus ${file.name}`} onClick={() => { if (file.url.startsWith('blob:')) URL.revokeObjectURL(file.url); onChange(files.filter((item) => item.id !== file.id)); setError('') }}><Trash2 size={15} aria-hidden="true" /></Button></div>)}</div>
    <label className="ui-button ui-button--outline employee-profile-edit-upload-button"><Upload size={15} aria-hidden="true" />Tambah foto<input type="file" accept="image/jpeg,image/png" multiple aria-label="Unggah foto lainnya" onChange={(event) => {
      const selected = Array.from(event.currentTarget.files ?? [])
      if (files.length + selected.length > 3) setError('Maksimal 3 foto.')
      else if (selected.some((file) => !['image/jpeg', 'image/png'].includes(file.type))) setError('Pilih berkas JPG, JPEG, atau PNG.')
      else if (selected.some((file) => file.size > 5 * 1024 * 1024)) setError('Ukuran setiap foto maksimal 5 MB.')
      else { onChange([...files, ...selected.map((file) => ({ id: crypto.randomUUID(), name: file.name, size: file.size, type: file.type, url: URL.createObjectURL(file) }))]); setError('') }
      event.currentTarget.value = ''
    }} /></label>
    <small className="employee-profile-edit-upload-help">JPEG, JPG, atau PNG (maks. 5 MB, hingga 3 berkas)</small>{error && <small className="employee-profile-edit-validation" role="alert">{error}</small>}
  </FormField>
}

const employeeEditSteps = [
  { id: 'user', label: 'Data User' },
  { id: 'personal', label: 'Data Personal' },
  { id: 'experience-education', label: 'Pengalaman & Pendidikan' },
  { id: 'employment', label: 'Data Pekerjaan' },
  { id: 'payroll', label: 'Payroll' },
] as const

export function EmployeeProfileEditWizard({ employee, employees, areas, roles, onBack, onSave }: {
  employee: EmployeeDirectoryRecord
  employees: EmployeeDirectoryRecord[]
  areas: string[]
  roles: string[]
  onBack: () => void
  onSave: (draft: EmployeeEditDraft) => void
}) {
  const [step, setStep] = useState(1)
  const [showEducationErrors, setShowEducationErrors] = useState(false)
  const [simError, setSimError] = useState('')
  const [draft, setDraft] = useState<EmployeeEditDraft>(() => ({
    name: employee.name,
    birthDate: employee.birthDate,
    position: employee.position,
    area: employee.area,
    contractType: employee.contractType,
    joinDate: employee.joinDate,
    contractEndDate: employee.contractEndDate,
    accountRole: employee.accountRole,
    employmentStatus: employee.employmentStatus,
    retirementTargetDate: employee.retirementTargetDate,
    profileData: createEmployeeProfileEditData(employee),
    workExperienceHistory: (employee.workExperienceHistory ?? []).map((entry) => ({ ...entry })),
    educationHistory: employee.educationHistory?.length ? employee.educationHistory.map((entry) => ({ ...entry })) : [createEmptyEducation()],
  }))
  const workExperiences = draft.workExperienceHistory ?? []
  const educationHistory = draft.educationHistory ?? []
  const profileData = draft.profileData ?? createEmployeeProfileEditData(employee)
  const updateDraft = <K extends keyof EmployeeEditDraft>(key: K, value: EmployeeEditDraft[K]) => setDraft((current) => ({ ...current, [key]: value }))
  const updateProfileData = <K extends keyof EmployeeProfileData>(key: K, value: EmployeeProfileData[K]) => updateDraft('profileData', { ...profileData, [key]: value })
  const updateUser = (patch: Partial<EmployeeProfileData['user']>) => updateProfileData('user', { ...profileData.user, ...patch })
  const updatePersonal = (patch: Partial<EmployeeProfileData['personal']>) => updateProfileData('personal', { ...profileData.personal, ...patch })
  const updateEmployment = (patch: Partial<EmployeeProfileData['employment']>) => updateProfileData('employment', { ...profileData.employment, ...patch })
  const updatePayroll = (patch: Partial<EmployeeProfileData['payroll']>) => updateProfileData('payroll', { ...profileData.payroll, ...patch })
  const updateExperience = (id: string, patch: Partial<EmployeeWorkExperience>) => updateDraft('workExperienceHistory', workExperiences.map((entry) => entry.id === id ? { ...entry, ...patch } : entry))
  const updateEducation = (id: string, patch: Partial<EmployeeEducation>) => updateDraft('educationHistory', educationHistory.map((entry) => entry.id === id ? { ...entry, ...patch } : entry))
  const educationErrors = educationHistory.map((entry) => {
    const hasValues = Boolean(entry.level.trim() || entry.institution.trim() || entry.graduationDate || entry.gpa.trim() || entry.major.trim())
    return hasValues ? { level: !entry.level.trim(), institution: !entry.institution.trim(), graduationDate: !entry.graduationDate } : { level: false, institution: false, graduationDate: false }
  })
  const educationValid = educationErrors.every((error) => !error.level && !error.institution && !error.graduationDate)
  const canContinue = step === 1 ? Boolean(draft.name?.trim() && draft.accountRole) : step === 2 ? Boolean(draft.birthDate) : step === 3 ? educationValid : step === 4 ? Boolean(draft.position.trim() && draft.joinDate) : true
  const save = () => {
    const simNumber = profileData.personal.simNumber?.trim() ?? ''
    const duplicate = simNumber && employees.some((other) => other.id !== employee.id && other.profileData?.personal.simNumber?.trim().toLocaleUpperCase('id-ID') === simNumber.toLocaleUpperCase('id-ID'))
    if (duplicate) { setStep(2); setSimError('Nomor SIM sudah digunakan karyawan lain.'); return }
    setSimError('')
    onSave({
    ...draft,
    profileData: { ...profileData, personal: { ...profileData.personal, simNumber } },
    photoUrl: profileData.user.profilePicture?.url,
    department: profileData.employment.department,
    workExperienceHistory: workExperiences.filter((entry) => Object.entries(entry).some(([key, value]) => key !== 'id' && String(value).trim())),
    educationHistory: educationHistory.filter((entry) => Boolean(entry.level.trim() || entry.institution.trim() || entry.graduationDate || entry.gpa.trim() || entry.major.trim())),
    })
  }
  const areaOptions = areas.map((area) => ({ value: area, label: area }))
  const roleOptions = roles.map((role) => ({ value: role, label: role }))
  const contractOptions = (['PKWT', 'PKWTT', 'Freelance', 'Magang'] as const).map((value) => ({ value, label: value }))
  const statusOptions = ['Aktif', 'Nonaktif'].map((value) => ({ value, label: value }))
  const documentOptions = employeeUpdateDocumentFields.map(({ id, label }) => ({ value: id, label }))
  const deductionOptions = readPayrollComponents().filter((component) => component.category === 'deduction').map((component) => ({ value: component.id, label: component.name }))
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [step])
  return <main className="content employee-profile-edit-page">
    <div className="page-heading employee-profile-edit-page-heading">
      <div><div className="eyebrow">ADMINISTRASI KARYAWAN · {employee.id}</div><h1>Ubah Data Karyawan</h1><p>{employee.name}</p></div>
      <Button variant="outline" onClick={onBack}><ArrowLeft size={16} aria-hidden="true" />Kembali</Button>
    </div>
    <section className="surface-card employee-profile-edit-card" aria-label={`Form ubah data ${employee.name}`}>
      <ProgressStepper steps={employeeEditSteps} currentStep={step} ariaLabel={`Langkah ${step} dari 5`} />
      <div className="employee-profile-edit-wizard-body">
      {step === 1 && <section className="employee-profile-edit-step"><header><h2>Data User</h2><p>Isi informasi akun dan akses karyawan.</p></header><div className="employee-profile-edit-grid">
        <FormField label="Nama Lengkap *"><TextField value={draft.name ?? ''} onChange={(event) => updateDraft('name', event.target.value)} aria-label="Nama lengkap" required /></FormField>
        <FormField label="Email Kekaryawanan"><TextField type="email" value={profileData.user.employmentEmail} onChange={(event) => updateUser({ employmentEmail: event.target.value })} aria-label="Email kekaryawanan" /></FormField>
        <FormField label="Email Pribadi *"><TextField type="email" value={profileData.user.personalEmail} onChange={(event) => updateUser({ personalEmail: event.target.value })} aria-label="Email pribadi" /></FormField>
        <FormField label="Nomor Telepon *"><TextField type="tel" value={profileData.user.phoneNumber} onChange={(event) => updateUser({ phoneNumber: event.target.value })} aria-label="Nomor telepon" /></FormField>
        <FormField label="Nomor Telepon (WhatsApp OTP) *"><TextField type="tel" value={profileData.user.whatsappNumber} onChange={(event) => updateUser({ whatsappNumber: event.target.value })} aria-label="Nomor telepon WhatsApp OTP" /></FormField>
        <EmployeeEditUpload label="Profile Picture" value={profileData.user.profilePicture} onChange={(value) => updateUser({ profilePicture: value })} accept="image/jpeg,image/png" allowedTypes={['image/jpeg', 'image/png']} maxBytes={3 * 1024 * 1024} helperText="JPG, JPEG, atau PNG · maks. 3 MB" />
        <FormField label="Origin Company *"><TextField value={profileData.user.company} onChange={(event) => updateUser({ company: event.target.value })} aria-label="Origin company" /></FormField>
        <FormField label="Role *"><SelectField value={draft.accountRole} options={roleOptions} onValueChange={(value) => updateDraft('accountRole', value)} ariaLabel="Role" floating avoidTopSelector=".app-topbar" avoidBottomSelector=".employee-profile-edit-page-footer" /></FormField>
        <FormField label="Home Based Area *"><SelectField value={profileData.user.homeBasedArea} options={areas.map((area) => ({ value: area, label: area }))} onValueChange={(value) => updateUser({ homeBasedArea: value })} ariaLabel="Home based area" searchable floating avoidTopSelector=".app-topbar" avoidBottomSelector=".employee-profile-edit-page-footer" /></FormField>
        <FormField label="Working Area *"><MultiSelectField value={profileData.user.workingAreas} options={areas.map((area) => ({ value: area, label: area }))} onValueChange={(value) => { updateUser({ workingAreas: value }); updateDraft('area', value[0] ?? '') }} ariaLabel="Working area" selectionLabel="area" searchPlaceholder="Cari area kerja" avoidTopSelector=".app-topbar" avoidBottomSelector=".employee-profile-edit-page-footer" /></FormField>
      </div></section>}
      {step === 2 && <section className="employee-profile-edit-step"><header><h2>Data Personal</h2><p>Isi data personal, kontak, dan dokumen karyawan.</p></header>
        <section className="employee-profile-edit-history-section"><header><div><h3>Data Kartu Identitas</h3><p>Informasi identitas karyawan.</p></div></header><div className="employee-profile-edit-grid">
          <EmployeeEditUpload label="Kartu Tanda Penduduk (KTP)" value={profileData.personal.ktpDocument} onChange={(value) => updatePersonal({ ktpDocument: value })} accept="application/pdf" allowedTypes={['application/pdf']} maxBytes={10 * 1024 * 1024} helperText="PDF · maks. 10 MB" />
          <EmployeeEditUpload label="Kartu Keluarga (KK)" value={profileData.personal.familyCardDocument} onChange={(value) => updatePersonal({ familyCardDocument: value })} accept="application/pdf" allowedTypes={['application/pdf']} maxBytes={10 * 1024 * 1024} helperText="PDF · maks. 10 MB" />
          <FormField label="Nomor KTP *"><TextField value={profileData.personal.identityCardNumber} onChange={(event) => updatePersonal({ identityCardNumber: event.target.value })} aria-label="Nomor KTP" /></FormField>
          <FormField label="Nomor KK *"><TextField value={profileData.personal.familyCardNumber} onChange={(event) => updatePersonal({ familyCardNumber: event.target.value })} aria-label="Nomor KK" /></FormField>
          <FormField label="Nomor SIM"><TextField value={profileData.personal.simNumber ?? ''} onChange={(event) => { updatePersonal({ simNumber: event.target.value }); setSimError('') }} aria-label="Nomor SIM" /></FormField>
          <FormField label="Masa Berlaku SIM"><DatePicker value={profileData.personal.simExpiryDate ?? ''} onChange={(value) => updatePersonal({ simExpiryDate: value })} ariaLabel="Masa berlaku SIM" /></FormField>
          {simError && <p className="employee-profile-edit-validation" role="alert">{simError}</p>}
          <FormField label="Tempat Lahir *"><TextField value={profileData.personal.birthPlace} onChange={(event) => updatePersonal({ birthPlace: event.target.value })} aria-label="Tempat lahir" /></FormField>
          <FormField label="Tanggal Lahir *"><DatePicker value={draft.birthDate ?? ''} onChange={(value) => updateDraft('birthDate', value)} ariaLabel="Tanggal lahir" required /></FormField>
          <FormField label="Jenis Kelamin *"><TextField value={profileData.personal.gender} onChange={(event) => updatePersonal({ gender: event.target.value })} aria-label="Jenis kelamin" /></FormField>
          <FormField label="Status Kawin *"><TextField value={profileData.personal.maritalStatus} onChange={(event) => updatePersonal({ maritalStatus: event.target.value })} aria-label="Status kawin" /></FormField>
          <FormField label="Golongan Darah *"><TextField value={profileData.personal.bloodType} onChange={(event) => updatePersonal({ bloodType: event.target.value })} aria-label="Golongan darah" /></FormField>
          <FormField label="Agama *"><TextField value={profileData.personal.religion} onChange={(event) => updatePersonal({ religion: event.target.value })} aria-label="Agama" /></FormField>
          <FormField label="Alamat Lengkap *" className="employee-profile-edit-full-width"><TextAreaField value={profileData.personal.fullAddress} onChange={(event) => updatePersonal({ fullAddress: event.target.value })} aria-label="Alamat lengkap" rows={2} /></FormField>
          <FormField label="Alamat Domisili (Berdasarkan KTP) *" className="employee-profile-edit-full-width"><TextAreaField value={profileData.personal.domicileAddress} onChange={(event) => updatePersonal({ domicileAddress: event.target.value })} aria-label="Alamat domisili berdasarkan KTP" rows={2} /></FormField>
        </div></section>
        <section className="employee-profile-edit-history-section"><header><div><h3>Sosial Media</h3><p>Pengisian data sosial media.</p></div></header><div className="employee-profile-edit-grid">
          {(['facebook', 'instagram', 'twitter', 'linkedin'] as const).map((key) => <FormField label={key[0].toLocaleUpperCase('id-ID') + key.slice(1)} key={key}><TextField value={profileData.personal.socialMedia[key]} onChange={(event) => updatePersonal({ socialMedia: { ...profileData.personal.socialMedia, [key]: event.target.value } })} aria-label={key} /></FormField>)}
        </div></section>
        <section className="employee-profile-edit-history-section"><header><div><h3>Kontak Darurat</h3><p>Pengisian data untuk kontak darurat.</p></div></header><div className="employee-profile-edit-grid">
          <FormField label="Nama Kontak Darurat"><TextField value={profileData.personal.emergencyContact.name} onChange={(event) => updatePersonal({ emergencyContact: { ...profileData.personal.emergencyContact, name: event.target.value } })} aria-label="Nama kontak darurat" /></FormField>
          <FormField label="Nomor Kontak Darurat"><TextField type="tel" value={profileData.personal.emergencyContact.number} onChange={(event) => updatePersonal({ emergencyContact: { ...profileData.personal.emergencyContact, number: event.target.value } })} aria-label="Nomor kontak darurat" /></FormField>
          <FormField label="Relasi Kontak Darurat"><TextField value={profileData.personal.emergencyContact.relation} onChange={(event) => updatePersonal({ emergencyContact: { ...profileData.personal.emergencyContact, relation: event.target.value } })} aria-label="Relasi kontak darurat" /></FormField>
          <FormField label="Alamat Kontak Darurat" className="employee-profile-edit-full-width"><TextAreaField value={profileData.personal.emergencyContact.address} onChange={(event) => updatePersonal({ emergencyContact: { ...profileData.personal.emergencyContact, address: event.target.value } })} aria-label="Alamat kontak darurat" rows={2} /></FormField>
        </div></section>
        <section className="employee-profile-edit-history-section"><header><div><h3>Data Pasangan</h3><p>Pengisian data untuk pasangan.</p></div></header><div className="employee-profile-edit-grid">
          <FormField label="Spouse Name"><TextField value={profileData.personal.spouse.name} onChange={(event) => updatePersonal({ spouse: { ...profileData.personal.spouse, name: event.target.value } })} aria-label="Nama pasangan" /></FormField>
          <FormField label="Spouse Gender"><TextField value={profileData.personal.spouse.gender} onChange={(event) => updatePersonal({ spouse: { ...profileData.personal.spouse, gender: event.target.value } })} aria-label="Jenis kelamin pasangan" /></FormField>
          <FormField label="Spouse Birth Date"><DatePicker value={profileData.personal.spouse.birthDate} onChange={(value) => updatePersonal({ spouse: { ...profileData.personal.spouse, birthDate: value } })} ariaLabel="Tanggal lahir pasangan" /></FormField>
        </div></section>
        <section className="employee-profile-edit-history-section"><header><div><h3>Data Anak</h3><p>Pengisian data untuk anak-anak.</p></div><Button variant="outline" onClick={() => updatePersonal({ children: [...profileData.personal.children, createEmptyChild()] })}><Plus size={15} aria-hidden="true" />Tambah Data Anak</Button></header>
          {profileData.personal.children.map((child, index) => <article className="employee-profile-edit-entry" key={child.id}><header><h4>Anak {index + 1}</h4><Button variant="icon" aria-label={`Hapus data anak ${index + 1}`} onClick={() => updatePersonal({ children: profileData.personal.children.filter((item) => item.id !== child.id) })}><X size={17} aria-hidden="true" /></Button></header><div className="employee-profile-edit-grid">
            <FormField label="Nama"><TextField value={child.name} onChange={(event) => updatePersonal({ children: profileData.personal.children.map((item) => item.id === child.id ? { ...item, name: event.target.value } : item) })} aria-label={`Nama anak ${index + 1}`} /></FormField>
            <FormField label="Jenis Kelamin"><TextField value={child.gender} onChange={(event) => updatePersonal({ children: profileData.personal.children.map((item) => item.id === child.id ? { ...item, gender: event.target.value } : item) })} aria-label={`Jenis kelamin anak ${index + 1}`} /></FormField>
            <FormField label="Tanggal Lahir"><DatePicker value={child.birthDate} onChange={(value) => updatePersonal({ children: profileData.personal.children.map((item) => item.id === child.id ? { ...item, birthDate: value } : item) })} ariaLabel={`Tanggal lahir anak ${index + 1}`} /></FormField>
          </div></article>)}
        </section>
        <section className="employee-profile-edit-history-section"><header><div><h3>Berkas Karyawan</h3><p>Pengisian data karyawan untuk keperluan administrasi dan verifikasi.</p></div><Button variant="outline" onClick={() => updatePersonal({ employeeDocuments: [...profileData.personal.employeeDocuments, createEmptyEmployeeDocument()] })}><Plus size={15} aria-hidden="true" />Tambah Berkas</Button></header>
          {profileData.personal.employeeDocuments.map((document, index) => <article className="employee-profile-edit-document-entry" key={document.id}><div className="employee-profile-edit-grid"><FormField label="Jenis Berkas"><SelectField value={document.name ? employeeUpdateDocumentFields.find((field) => field.label === document.name)?.id ?? '' : ''} options={[{ value: '', label: 'Pilih jenis berkas' }, ...documentOptions]} onValueChange={(value) => updatePersonal({ employeeDocuments: profileData.personal.employeeDocuments.map((item) => item.id === document.id ? { ...item, name: employeeUpdateDocumentFields.find((field) => field.id === value)?.label ?? '' } : item) })} ariaLabel={`Jenis berkas ${index + 1}`} floating avoidTopSelector=".app-topbar" avoidBottomSelector=".employee-profile-edit-page-footer" /></FormField>
            <EmployeeEditUpload label={`Berkas karyawan ${index + 1}`} value={document.file} onChange={(file) => updatePersonal({ employeeDocuments: profileData.personal.employeeDocuments.map((item) => item.id === document.id ? { ...item, file } : item) })} accept="application/pdf" allowedTypes={['application/pdf']} maxBytes={10 * 1024 * 1024} helperText="PDF · maks. 10 MB" />
            <Button variant="icon" aria-label={`Hapus berkas ${index + 1}`} onClick={() => updatePersonal({ employeeDocuments: profileData.personal.employeeDocuments.filter((item) => item.id !== document.id) })}><Trash2 size={15} aria-hidden="true" /></Button>
          </div></article>)}
        </section>
        <section className="employee-profile-edit-history-section"><header><div><h3>Sertifikat</h3><p>Pengisian data karyawan untuk keperluan administrasi dan verifikasi.</p></div><Button variant="outline" onClick={() => updatePersonal({ certificates: [...profileData.personal.certificates, { id: crypto.randomUUID(), name: '', file: null }] })}><Plus size={15} aria-hidden="true" />Tambah Sertifikat</Button></header>
          {profileData.personal.certificates.length ? profileData.personal.certificates.map((certificate, index) => <article className="employee-profile-edit-entry" key={certificate.id}><header><h4>Sertifikat {index + 1}</h4><Button variant="icon" aria-label={`Hapus sertifikat ${index + 1}`} onClick={() => updatePersonal({ certificates: profileData.personal.certificates.filter((item) => item.id !== certificate.id) })}><Trash2 size={15} aria-hidden="true" /></Button></header><div className="employee-profile-edit-grid"><FormField label="Nama Sertifikat"><TextField value={certificate.name} onChange={(event) => updatePersonal({ certificates: profileData.personal.certificates.map((item) => item.id === certificate.id ? { ...item, name: event.target.value } : item) })} aria-label={`Nama sertifikat ${index + 1}`} /></FormField><EmployeeEditUpload label={`Berkas sertifikat ${index + 1}`} value={certificate.file ?? null} onChange={(file) => updatePersonal({ certificates: profileData.personal.certificates.map((item) => item.id === certificate.id ? { ...item, file } : item) })} accept="application/pdf" allowedTypes={['application/pdf']} maxBytes={10 * 1024 * 1024} helperText="PDF · maks. 10 MB" /></div></article>) : <p className="employee-profile-edit-empty">Belum ada sertifikat.</p>}
        </section>
        <section className="employee-profile-edit-history-section"><header><div><h3>Foto Lainnya</h3></div></header><EmployeeEditOtherPhotos files={profileData.personal.otherPhotos} onChange={(otherPhotos) => updatePersonal({ otherPhotos })} /></section>
      </section>}
      {step === 3 && <section className="employee-profile-edit-step employee-profile-edit-history-step">
        <header><h2>Pengalaman &amp; Pendidikan</h2><p>Kelola riwayat pengalaman kerja dan pendidikan karyawan.</p></header>
        <section className="employee-profile-edit-history-section" aria-labelledby="employee-edit-experience-heading">
          <header><div><h3 id="employee-edit-experience-heading">Riwayat Pengalaman Kerja</h3><p>Tambahkan pengalaman kerja karyawan.</p></div><Button variant="outline" onClick={() => updateDraft('workExperienceHistory', [...workExperiences, createEmptyWorkExperience()])}><Plus size={15} aria-hidden="true" />Tambah Pengalaman Kerja</Button></header>
          {workExperiences.length ? <div className="employee-profile-edit-entry-list">{workExperiences.map((entry, index) => <article className="employee-profile-edit-entry" key={entry.id}>
            <header><h4>Pengalaman Kerja {index + 1}</h4><Button variant="icon" aria-label={`Hapus pengalaman kerja ${index + 1}`} onClick={() => updateDraft('workExperienceHistory', workExperiences.filter((item) => item.id !== entry.id))}><X size={17} aria-hidden="true" /></Button></header>
            <div className="employee-profile-edit-grid">
              <FormField label="Posisi Pekerjaan"><TextField value={entry.position} onChange={(event) => updateExperience(entry.id, { position: event.target.value })} aria-label={`Posisi pekerjaan pengalaman ${index + 1}`} /></FormField>
              <FormField label="Nama Perusahaan"><TextField value={entry.company} onChange={(event) => updateExperience(entry.id, { company: event.target.value })} aria-label={`Nama perusahaan pengalaman ${index + 1}`} /></FormField>
              <FormField label="Tanggal Masuk"><DatePicker value={entry.startDate} onChange={(value) => updateExperience(entry.id, { startDate: value })} ariaLabel={`Tanggal masuk pengalaman ${index + 1}`} /></FormField>
              <FormField label="Tanggal Selesai"><DatePicker value={entry.endDate} onChange={(value) => updateExperience(entry.id, { endDate: value })} ariaLabel={`Tanggal selesai pengalaman ${index + 1}`} /></FormField>
              <FormField label="Nama Kontak yang Dapat Dihubungi"><TextField value={entry.contactName} onChange={(event) => updateExperience(entry.id, { contactName: event.target.value })} aria-label={`Nama kontak pengalaman ${index + 1}`} /></FormField>
              <FormField label="Nomor Kontak yang Dapat Dihubungi"><TextField value={entry.contactNumber} onChange={(event) => updateExperience(entry.id, { contactNumber: event.target.value })} aria-label={`Nomor kontak pengalaman ${index + 1}`} /></FormField>
              <FormField label="Deskripsi Pekerjaan" className="employee-profile-edit-full-width"><TextAreaField value={entry.jobDescription} onChange={(event) => updateExperience(entry.id, { jobDescription: event.target.value })} aria-label={`Deskripsi pekerjaan pengalaman ${index + 1}`} rows={3} /></FormField>
            </div>
          </article>)}</div> : <p className="employee-profile-edit-empty">Belum ada riwayat pengalaman kerja.</p>}
        </section>
        <section className="employee-profile-edit-history-section" aria-labelledby="employee-edit-education-heading">
          <header><div><h3 id="employee-edit-education-heading">Riwayat Pendidikan</h3><p>Tambahkan riwayat pendidikan karyawan.</p></div><Button variant="outline" onClick={() => updateDraft('educationHistory', [...educationHistory, createEmptyEducation()])}><Plus size={15} aria-hidden="true" />Tambah Pendidikan</Button></header>
          <div className="employee-profile-edit-entry-list">{educationHistory.map((entry, index) => <article className="employee-profile-edit-entry" key={entry.id}>
            <header><h4>Riwayat Pendidikan {index + 1}</h4><Button variant="icon" aria-label={`Hapus riwayat pendidikan ${index + 1}`} onClick={() => updateDraft('educationHistory', educationHistory.filter((item) => item.id !== entry.id))}><X size={17} aria-hidden="true" /></Button></header>
            <div className="employee-profile-edit-grid">
              <FormField label="Level Pendidikan *"><TextField value={entry.level} onChange={(event) => updateEducation(entry.id, { level: event.target.value })} aria-label={`Level pendidikan ${index + 1}`} aria-invalid={showEducationErrors && educationErrors[index]?.level} /></FormField>
              <FormField label="Nama Sekolah/Institusi *"><TextField value={entry.institution} onChange={(event) => updateEducation(entry.id, { institution: event.target.value })} aria-label={`Nama sekolah atau institusi ${index + 1}`} aria-invalid={showEducationErrors && educationErrors[index]?.institution} /></FormField>
              <FormField label="Tahun Lulus *"><DatePicker value={entry.graduationDate} onChange={(value) => updateEducation(entry.id, { graduationDate: value })} ariaLabel={`Tahun lulus ${index + 1}`} required invalid={showEducationErrors && Boolean(educationErrors[index]?.graduationDate)} /></FormField>
              <FormField label="GPA"><TextField value={entry.gpa} onChange={(event) => updateEducation(entry.id, { gpa: event.target.value })} aria-label={`GPA ${index + 1}`} /></FormField>
              <FormField label="Major"><TextField value={entry.major} onChange={(event) => updateEducation(entry.id, { major: event.target.value })} aria-label={`Major ${index + 1}`} /></FormField>
              {showEducationErrors && (educationErrors[index]?.level || educationErrors[index]?.institution || educationErrors[index]?.graduationDate) && <p className="employee-profile-edit-validation" role="alert">Isi Level Pendidikan, Nama Sekolah/Institusi, dan Tahun Lulus untuk riwayat ini.</p>}
            </div>
          </article>)}</div>
        </section>
      </section>}
      {step === 4 && <section className="employee-profile-edit-step"><header><h2>Data Pekerjaan</h2><p>Isi data terkait informasi pekerjaan.</p></header>
        <div className="employee-profile-edit-grid">
          <FormField label="Posisi Pekerjaan *"><TextField value={draft.position} onChange={(event) => updateDraft('position', event.target.value)} aria-label="Posisi pekerjaan" required /></FormField>
          <FormField label="Posisi Pekerjaan Lainnya"><TextField value={profileData.employment.alternatePosition} onChange={(event) => updateEmployment({ alternatePosition: event.target.value })} aria-label="Posisi pekerjaan lainnya" /></FormField>
          <FormField label="Grade *"><TextField value={profileData.employment.grade} onChange={(event) => updateEmployment({ grade: event.target.value })} aria-label="Grade" /></FormField>
          <FormField label="Directorat"><TextField value={profileData.employment.directorate} onChange={(event) => updateEmployment({ directorate: event.target.value })} aria-label="Directorat" /></FormField>
          <FormField label="Department"><TextField value={profileData.employment.department} onChange={(event) => updateEmployment({ department: event.target.value })} aria-label="Department" /></FormField>
          <FormField label="Unit"><TextField value={profileData.employment.unit} onChange={(event) => updateEmployment({ unit: event.target.value })} aria-label="Unit" /></FormField>
          <FormField label="Divisi"><TextField value={profileData.employment.division} onChange={(event) => updateEmployment({ division: event.target.value })} aria-label="Divisi" /></FormField>
          <FormField label="Testing level"><TextField value={profileData.employment.testingLevel} onChange={(event) => updateEmployment({ testingLevel: event.target.value })} aria-label="Testing level" /></FormField>
        </div>
        <section className="employee-profile-edit-history-section"><header><div><h3>Status Pekerjaan</h3></div></header><div className="employee-profile-edit-grid">
          <FormField label="Status Kontrak *"><SelectField value={draft.contractType} options={contractOptions} onValueChange={(value) => updateDraft('contractType', value as EmployeeDirectoryRecord['contractType'])} ariaLabel="Status kontrak" floating avoidTopSelector=".app-topbar" avoidBottomSelector=".employee-profile-edit-page-footer" /></FormField>
          <FormField label="Status Pekerjaan"><SelectField value={draft.employmentStatus ?? employee.employmentStatus} options={statusOptions} onValueChange={(value) => updateDraft('employmentStatus', value as EmployeeDirectoryRecord['employmentStatus'])} ariaLabel="Status pekerjaan" floating avoidTopSelector=".app-topbar" avoidBottomSelector=".employee-profile-edit-page-footer" /></FormField>
          <FormField label="Nomor Induk Pegawai (NIP) *"><TextField value={profileData.employment.employeeNumber} onChange={(event) => updateEmployment({ employeeNumber: event.target.value })} aria-label="Nomor induk pegawai" /></FormField>
          <FormField label="Nomor Induk Pegawai (NIP) Lainnya"><TextField value={profileData.employment.otherEmployeeNumber} onChange={(event) => updateEmployment({ otherEmployeeNumber: event.target.value })} aria-label="Nomor induk pegawai lainnya" /></FormField>
          <FormField label="Tanggal Bergabung *"><DatePicker value={draft.joinDate} onChange={(value) => updateDraft('joinDate', value)} ariaLabel="Tanggal bergabung" required /></FormField>
          <FormField label="Tanggal Mulai *"><DatePicker value={profileData.employment.startDate} onChange={(value) => updateEmployment({ startDate: value })} ariaLabel="Tanggal mulai" required /></FormField>
          <FormField label="Tanggal Selesai *"><DatePicker value={draft.contractEndDate ?? ''} onChange={(value) => updateDraft('contractEndDate', value || null)} ariaLabel="Tanggal selesai" required /></FormField>
          <FormField label="Tanggal Mulai Aktual"><DatePicker value={profileData.employment.actualStartDate} onChange={(value) => updateEmployment({ actualStartDate: value })} ariaLabel="Tanggal mulai aktual" /></FormField>
          <FormField label="Tanggal Pensiun *"><DatePicker value={draft.retirementTargetDate ?? ''} onChange={(value) => updateDraft('retirementTargetDate', value || null)} ariaLabel="Tanggal pensiun" required /></FormField>
          <FormField label="No. BPJS Tenaga Kerja"><TextField value={profileData.employment.bpjsEmploymentNumber} onChange={(event) => updateEmployment({ bpjsEmploymentNumber: event.target.value })} aria-label="Nomor BPJS tenaga kerja" /></FormField>
          <FormField label="No. BPJS Kesehatan"><TextField value={profileData.employment.bpjsHealthNumber} onChange={(event) => updateEmployment({ bpjsHealthNumber: event.target.value })} aria-label="Nomor BPJS kesehatan" /></FormField>
          <FormField label="NPWP"><TextField value={profileData.employment.npwp} onChange={(event) => updateEmployment({ npwp: event.target.value })} aria-label="NPWP" /></FormField>
          <FormField label="Status Pajak *"><TextField value={profileData.employment.taxStatus} onChange={(event) => updateEmployment({ taxStatus: event.target.value })} aria-label="Status pajak" /></FormField>
          <FormField label="Medical Insurance"><TextField value={profileData.employment.medicalInsurance} onChange={(event) => updateEmployment({ medicalInsurance: event.target.value })} aria-label="Medical insurance" /></FormField>
        </div></section>
      </section>}
      {step === 5 && <section className="employee-profile-edit-step"><header><h2>Payroll</h2><p>Isi informasi gaji, tunjangan, program BPJS, potongan, dan bank karyawan.</p></header>
        <section className="employee-profile-edit-history-section"><header><div><h3>Informasi Gaji</h3></div></header><div className="employee-profile-edit-grid">
          <FormField label="Sub-Grade"><TextField value={profileData.payroll.subGrade} onChange={(event) => updatePayroll({ subGrade: event.target.value })} aria-label="Sub-grade" /></FormField>
          <FormField label="Gaji"><TextField inputMode="decimal" value={profileData.payroll.salary} onChange={(event) => updatePayroll({ salary: event.target.value })} aria-label="Gaji" /></FormField>
          <FormField label="Tipe"><TextField value={profileData.payroll.salaryType} onChange={(event) => updatePayroll({ salaryType: event.target.value })} aria-label="Tipe gaji" /></FormField>
          <FormField label="Tanggal"><DatePicker value={profileData.payroll.salaryDate} onChange={(value) => updatePayroll({ salaryDate: value })} ariaLabel="Tanggal gaji" /></FormField>
        </div><div className="employee-profile-edit-repeatable-heading"><h4>Informasi Tunjangan</h4><Button variant="outline" onClick={() => updatePayroll({ allowances: [...profileData.payroll.allowances, createEmptyAllowance()] })}><Plus size={15} aria-hidden="true" />Tambah Tunjangan</Button></div>
          {profileData.payroll.allowances.map((allowance, index) => <div className="employee-profile-edit-allowance-row" key={allowance.id}><FormField label={`Nama Tunjangan ${index + 1}`}><TextField value={allowance.name} onChange={(event) => updatePayroll({ allowances: profileData.payroll.allowances.map((item) => item.id === allowance.id ? { ...item, name: event.target.value } : item) })} aria-label={`Nama tunjangan ${index + 1}`} /></FormField><FormField label="Jumlah"><TextField inputMode="decimal" value={allowance.amount} onChange={(event) => updatePayroll({ allowances: profileData.payroll.allowances.map((item) => item.id === allowance.id ? { ...item, amount: event.target.value } : item) })} aria-label={`Jumlah tunjangan ${index + 1}`} /></FormField><Button variant="icon" aria-label={`Hapus tunjangan ${index + 1}`} onClick={() => updatePayroll({ allowances: profileData.payroll.allowances.filter((item) => item.id !== allowance.id) })}><Trash2 size={15} aria-hidden="true" /></Button></div>)}
        </section>
        <section className="employee-profile-edit-history-section"><header><div><h3>BPJS</h3></div></header><div className="employee-profile-edit-repeatable-heading"><h4>Program BPJS</h4><Button variant="outline" onClick={() => updatePayroll({ bpjsPrograms: [...profileData.payroll.bpjsPrograms, ''] })}><Plus size={15} aria-hidden="true" />Tambah Program BPJS</Button></div>{profileData.payroll.bpjsPrograms.map((program, index) => <div className="employee-profile-edit-inline-row" key={`${index}-${program}`}><FormField label={`Program BPJS ${index + 1}`}><TextField value={program} onChange={(event) => updatePayroll({ bpjsPrograms: profileData.payroll.bpjsPrograms.map((item, itemIndex) => itemIndex === index ? event.target.value : item) })} aria-label={`Program BPJS ${index + 1}`} /></FormField><Button variant="icon" aria-label={`Hapus program BPJS ${index + 1}`} onClick={() => updatePayroll({ bpjsPrograms: profileData.payroll.bpjsPrograms.filter((_, itemIndex) => itemIndex !== index) })}><Trash2 size={15} aria-hidden="true" /></Button></div>)}</section>
        <section className="employee-profile-edit-history-section"><header><div><h3>Komponen Potongan</h3><p>Tanpa deduction. Konfigurasi kosong diperbolehkan.</p></div></header><FormField label="Aturan Pengurangan"><MultiSelectField value={profileData.payroll.deductionComponentIds} options={deductionOptions} onValueChange={(deductionComponentIds) => updatePayroll({ deductionComponentIds })} ariaLabel="Komponen potongan" selectionLabel="komponen" searchPlaceholder="Pilih kategori" avoidTopSelector=".app-topbar" avoidBottomSelector=".employee-profile-edit-page-footer" /></FormField></section>
        <section className="employee-profile-edit-history-section"><header><div><h3>Data Bank</h3></div></header><div className="employee-profile-edit-grid">
          <FormField label="Bank *" className="employee-profile-edit-full-width"><TextField value={profileData.payroll.bank} onChange={(event) => updatePayroll({ bank: event.target.value })} aria-label="Bank" /></FormField>
          <FormField label="Nomor Rekening *"><TextField value={profileData.payroll.accountNumber} onChange={(event) => updatePayroll({ accountNumber: event.target.value })} aria-label="Nomor rekening" /></FormField>
          <FormField label="Nama Rekening *"><TextField value={profileData.payroll.accountName} onChange={(event) => updatePayroll({ accountName: event.target.value })} aria-label="Nama rekening" /></FormField>
        </div></section>
        <EmployeePayrollAssignments employee={employee} />
      </section>}
      </div>
      <footer className="form-action-bar employee-profile-edit-page-footer">
        <Button variant="outline" onClick={onBack}>Batal</Button>
        <div>{step > 1 && <Button variant="outline" onClick={() => setStep((current) => current - 1)}><ArrowLeft size={16} aria-hidden="true" />Kembali</Button>}{step < 5 ? <Button variant="primary" disabled={!canContinue} onClick={() => { if (step === 3) setShowEducationErrors(true); if (canContinue) setStep((current) => current + 1) }}>Lanjutkan<ArrowRight size={16} aria-hidden="true" /></Button> : <Button variant="primary" onClick={save}>Simpan perubahan</Button>}</div>
      </footer>
    </section>
  </main>
}

export function EmployeeProfilePage({ employee, employees, requests, assessments, activeTab, onNavigate }: {
  employee: EmployeeDirectoryRecord
  employees: EmployeeDirectoryRecord[]
  requests: EmployeeUpdateRequestDemo[]
  assessments: AssessmentCycle[]
  activeTab?: string | null
  onNavigate: (route: string, replace?: boolean) => void
}) {
  const [attendanceDetail, setAttendanceDetail] = useState<AttendanceRow | null>(null)
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null)
  const tab = profileTabs.find((item) => item.value === activeTab)?.value ?? 'overview'
  const employeeRequests = useMemo(() => requests.filter((request) => request.employeeId === employee.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [employee.id, requests])
  const attendanceRows = useMemo(() => createInternalAttendance(employees).filter((row) => row.employeeId === employee.id).sort((a, b) => b.attendance.date.localeCompare(a.attendance.date)), [employee.id, employees])
  const contract = contractStatus(employee)
  const profilePath = `/manajemen-manpower/daftar-karyawan/${encodeURIComponent(employee.id)}`
  const navigateTab = (value: ProfileTab) => onNavigate(`${profilePath}?tab=${value}`, true)
  const openAttendance = () => onNavigate(`/hr-core/absensi?employeeId=${encodeURIComponent(employee.id)}`)
  const Overview = <>
    <div className="employee-profile-overview-grid">
      <Surface className="employee-profile-info-card"><div className="employee-profile-info-sections">
        <InfoSection title="Kontak" rows={[]} emptyText="Informasi kontak belum tersedia di profil karyawan ini." />
        <InfoSection title="Pekerjaan" rows={[
          ['Posisi pekerjaan', employee.position], ['Departemen', employee.department], ['Area kerja', employee.area], ['Jenis kontrak', <EmploymentContractBadge type={employee.contractType} />], ['Tanggal bergabung', formatDate(employee.joinDate)], ['Tanggal selesai kontrak', formatDate(employee.contractEndDate)], ['Role akun', employee.accountRole], ['Status pekerjaan', <ProfileBadge tone={badgeTone(employee.employmentStatus)}>{employee.employmentStatus}</ProfileBadge>], ['Status akun', <ProfileBadge tone={badgeTone(employee.accountStatus)}>{employee.accountStatus}</ProfileBadge>], ['Target pensiun', formatDate(employee.retirementTargetDate)],
        ]} />
        <InfoSection title="Pribadi" rows={[
          ['Tanggal lahir', formatDate(employee.birthDate)], ['Usia', `${ageOf(employee.birthDate)} tahun`],
        ]} />
      </div></Surface>
      <Surface className="employee-profile-activity-card"><header className="employee-profile-section-heading"><div><h2>Aktivitas Terakhir</h2><p>Aktivitas yang tercatat untuk karyawan ini.</p></div></header>
        {employeeRequests.length ? <ol className="employee-profile-activity-list">{employeeRequests.slice(0, 5).map((request) => <li key={request.id}><span className="employee-profile-activity-icon"><FileText size={15} aria-hidden="true" /></span><div><strong>Permintaan pemutakhiran data dibuat</strong><small>{formatDateTime(request.createdAt)}</small><span>{request.fieldIds.length} data · {request.status}</span></div></li>)}</ol>
          : <EmptyState title="Tidak ada aktivitas terakhir" text="Belum ada aktivitas yang tercatat untuk karyawan ini." />}
      </Surface>
    </div>
      <AttendanceHistory rows={attendanceRows} onViewAll={openAttendance} onView={setAttendanceDetail} />
  </>

  let content: React.ReactNode
  if (tab === 'overview') content = Overview
  else if (tab === 'attendance') content = <AttendanceHistory rows={attendanceRows} onViewAll={openAttendance} onView={setAttendanceDetail} />
  else if (tab === 'history') content = <EmployeeHistory employee={employee} requests={employeeRequests} />
  else if (tab === 'payroll') content = <EmployeePayrollAssignments employee={employee} />
  else if (tab === 'performance') content = <AssessmentHistory assessments={assessments} employeeId={employee.id} onNavigate={onNavigate} />
  else if (tab === 'schedule') content = <ScheduleCalendar employeeName={employee.name} />
  else if (tab === 'documents') content = <EmployeeDocuments employee={employee} />
  else content = <EmptyProfileSection title="Riwayat rekrutmen tidak tersedia" message="Data rekrutmen belum terhubung dengan profil karyawan ini." icon={<UserRound size={26} />} />

  return <main className="content employee-profile-page">
    <section className="employee-profile-cover-shell" aria-label="Profil karyawan">
      <header className="employee-profile-hero">
        <div className="employee-profile-identity"><span className={`avatar avatar-${employee.avatarTone} avatar-large employee-profile-avatar`} aria-hidden="true">{employee.photoUrl ? <img src={employee.photoUrl} alt="" /> : employee.initials}</span><div className="employee-profile-identity-copy"><div className="eyebrow">PROFIL KARYAWAN</div><h1>{employee.name}</h1><p><span>{employee.id}</span><span aria-hidden="true">·</span><span>{employee.position}</span></p></div></div>
        <Button variant="outline" className="employee-profile-edit-button" onClick={() => onNavigate(`${profilePath}/edit?from=profile&tab=${encodeURIComponent(tab)}`)}><Pencil size={16} aria-hidden="true" />Ubah data karyawan</Button>
      </header>

      <Surface className="employee-profile-summary" aria-label="Ringkasan status karyawan">
        <SummaryItem label="Status akun"><ProfileBadge tone={badgeTone(employee.accountStatus)}>{employee.accountStatus}</ProfileBadge></SummaryItem>
        <SummaryItem label="Status kontrak"><ProfileBadge tone={badgeTone(contract)}>{contract}</ProfileBadge></SummaryItem>
        <SummaryItem label="Jenis kontrak"><EmploymentContractBadge type={employee.contractType} /></SummaryItem>
        <SummaryItem label="Area">{employee.area}</SummaryItem>
        <SummaryItem label="Bergabung">{formatDate(employee.joinDate)}</SummaryItem>
        <SummaryItem label="Berakhir">{formatDate(employee.contractEndDate)}</SummaryItem>
      </Surface>
    </section>

    <nav className="employee-profile-tabs" role="tablist" aria-label="Bagian profil karyawan">{profileTabs.map((item, index) => <button type="button" role="tab" key={item.value} aria-selected={tab === item.value} className={tab === item.value ? 'is-active' : ''} onClick={() => navigateTab(item.value)} onKeyDown={(event) => {
      const direction = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : event.key === 'Home' ? -index : event.key === 'End' ? profileTabs.length - 1 - index : 0
      if (!direction) return
      event.preventDefault()
      const nextIndex = (index + direction + profileTabs.length) % profileTabs.length
      const nextTab = profileTabs[nextIndex]
      event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[nextIndex]?.focus()
      navigateTab(nextTab.value)
    }}>{item.label}</button>)}</nav>
    <section className="employee-profile-tab-content" role="tabpanel" aria-label={profileTabs.find((item) => item.value === tab)?.label}>{content}</section>
    <Toast message={toast} onClose={() => setToast(null)} />
    <AttendanceDetailModal attendance={attendanceDetail?.attendance ?? null} candidate={undefined} position={attendanceDetail?.position ?? 'Posisi belum tersedia'} contract={employee.contractType} initialEvent={attendanceDetail?.attendance.checkIn ? 'checkIn' : 'checkOut'} onClose={() => setAttendanceDetail(null)} />
  </main>
}
