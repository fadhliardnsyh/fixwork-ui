import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AlertTriangle, ArrowDownUp, CalendarClock, CalendarDays, CheckCircle2, Eye, FilePenLine, MoreHorizontal, Pencil, Search, UserRoundCheck, UserRoundPlus, UserRoundX, UsersRound, X } from 'lucide-react'
import { ActionPopover, Button, Checkbox, ConfirmationDialog, EmptyState, EmploymentContractBadge, FormField, PresenceGate, ProgressStepper, SegmentedTabs, SelectField, Surface, TextField, Toast, useBodyScrollLock } from '../../components/ui'
import type { ActionPopoverItem, ToastMessage } from '../../components/ui'
import { DatePicker } from '../../components/DatePicker'
import { SharedDataTable } from '../../components/SharedDataTable'
import { EmployeeNameCell } from './EmployeeMiniProfile'
import type { EmployeeAccountStatus, EmployeeDirectoryRecord, EmployeeEmploymentStatus, EmployeeProfileData } from './employeeData'
import { employeeUpdateFieldGroups, employeeUpdateFields, type EmployeeUpdateFieldId, type EmployeeUpdateRequestDemo } from './employeeUpdateRequests'

export type EmployeeEditDraft = Pick<EmployeeDirectoryRecord, 'position' | 'area' | 'contractType' | 'joinDate' | 'contractEndDate' | 'accountRole'> & Partial<Pick<EmployeeDirectoryRecord, 'name' | 'birthDate' | 'photoUrl' | 'department' | 'employmentStatus' | 'retirementTargetDate' | 'workExperienceHistory' | 'educationHistory'>> & { profileData?: EmployeeProfileData }
type PendingStatusChange = { employeeId: string; employeeName: string; statusType: 'employment' | 'account'; nextStatus: EmployeeEmploymentStatus | EmployeeAccountStatus }
type BadgeTone = 'green' | 'amber' | 'blue' | 'gray' | 'pink' | 'purple'
const employeeUpdateProgressSteps = [{ label: 'Pilih data' }, { label: 'Tinjau permintaan' }] as const

const employeeVendorById: Record<string, string> = {
  'EMP-0104': 'PT. Cahaya Mitra Abadi',
  'EMP-0204': 'PT. Sumber Daya Indah',
  'EMP-0302': 'PT. Bangun Negara Bersama',
  'EMP-0403': 'PT. Cahaya Mitra Abadi',
}
export const isEmployeeVendor = (employeeId: string) => Boolean(employeeVendorById[employeeId])

const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const dateFromKey = (value: string) => {
  const [year, month, day] = value.split('-').map(Number)
  return Date.UTC(year, month - 1, day)
}
const daysBetween = (from: string, to: string) => Math.round((dateFromKey(to) - dateFromKey(from)) / 86_400_000)
const formatDate = (value: string | null) => value ? new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(`${value}T12:00:00`)) : 'Tidak ada tanggal selesai'

export function EmployeeBadge({ label, tone }: { label: string; tone: BadgeTone }) {
  return <span className={`ui-badge ui-badge--${tone} status-badge`}><span className="badge-dot" />{label}</span>
}

function getContractStatus(employee: EmployeeDirectoryRecord, today: string) {
  if (employee.employmentStatus === 'Nonaktif') return 'Nonaktif'
  if (!employee.contractEndDate) return 'Aktif'
  const daysRemaining = daysBetween(today, employee.contractEndDate)
  if (daysRemaining < 0) return 'Berakhir'
  if (daysRemaining <= 30) return 'Segera berakhir'
  return 'Aktif'
}

function ContractRemaining({ employee, today }: { employee: EmployeeDirectoryRecord; today: string }) {
  if (!employee.contractEndDate) return <span className="employee-contract-remaining">Tidak ada tanggal selesai</span>
  if (employee.employmentStatus === 'Nonaktif') return <span className="employee-contract-remaining employee-contract-remaining--ended">Berakhir</span>
  const days = daysBetween(today, employee.contractEndDate)
  if (days < 0) return <span className="employee-contract-remaining employee-contract-remaining--ended">Berakhir</span>
  const label = days === 0 ? 'Hari ini' : days <= 30 ? `${days} hari lagi` : `${Math.floor(days / 30)} bulan lagi`
  return <span className={`employee-contract-remaining${days < 7 ? ' employee-contract-remaining--urgent' : ''}`}>
    {days < 7 && <AlertTriangle size={15} aria-hidden="true" />}
    {label}
  </span>
}

function SIMExpiryCell({ employee, today }: { employee: EmployeeDirectoryRecord; today: string }) {
  const expiryDate = employee.profileData?.personal.simExpiryDate?.trim()
  if (!expiryDate) return <span className="employee-sim-expiry-empty">—</span>
  const remaining = daysBetween(today, expiryDate)
  return <div className="employee-sim-expiry-cell"><strong>{formatDate(expiryDate)}</strong>{remaining < 0 ? <EmployeeBadge label={`Kedaluwarsa ${Math.abs(remaining)} hari lalu`} tone="pink" /> : remaining === 0 ? <EmployeeBadge label="Berakhir hari ini" tone="amber" /> : <span>{remaining} hari lagi</span>}</div>
}

function EmployeeActionMenu({ employee, onView, onEdit, onChangeStatus }: {
  employee: EmployeeDirectoryRecord
  onView: (employee: EmployeeDirectoryRecord) => void
  onEdit: (employee: EmployeeDirectoryRecord) => void
  onChangeStatus: (employee: EmployeeDirectoryRecord, statusType: 'employment' | 'account', nextStatus: EmployeeEmploymentStatus | EmployeeAccountStatus) => void
}) {
  const [open, setOpen] = useState(false)
  const anchorRef = useRef<HTMLDivElement>(null)
  const employmentIsActive = employee.employmentStatus === 'Aktif'
  const accountIsActive = employee.accountStatus === 'Aktif'
  const actions: ActionPopoverItem[] = [
    { label: 'Lihat detail karyawan', icon: <Eye size={16} />, onSelect: () => onView(employee) },
    { label: 'Ubah data karyawan', icon: <Pencil size={16} />, onSelect: () => onEdit(employee) },
    { label: employmentIsActive ? 'Nonaktifkan karyawan' : 'Aktifkan kembali karyawan', icon: employmentIsActive ? <UserRoundX size={16} /> : <UserRoundCheck size={16} />, onSelect: () => onChangeStatus(employee, 'employment', employmentIsActive ? 'Nonaktif' : 'Aktif') },
    { label: accountIsActive ? 'Nonaktifkan akun' : 'Aktifkan akun', icon: accountIsActive ? <UserRoundX size={16} /> : <UserRoundCheck size={16} />, onSelect: () => onChangeStatus(employee, 'account', accountIsActive ? 'Nonaktif' : 'Aktif') },
  ]
  return <div className="employee-action-control" ref={anchorRef}>
    <Button variant="icon" className="employee-more-action" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-haspopup="menu" aria-label={`Aksi ${employee.name}`}><MoreHorizontal size={21} /></Button>
    <ActionPopover open={open} anchorRef={anchorRef} label={`Aksi ${employee.name}`} onClose={() => setOpen(false)} actions={actions} />
  </div>
}

export function EmployeeDialogShell({ title, onClose, children, footer, className = '' }: { title: string; onClose: () => void; children: React.ReactNode; footer: React.ReactNode; className?: string }) {
  const titleId = useMemo(() => `employee-dialog-${title.toLocaleLowerCase('id-ID').replace(/[^a-z0-9]+/g, '-')}`, [title])
  const dialogRef = useRef<HTMLElement>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useBodyScrollLock(true)

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const dialog = dialogRef.current
    const getFocusable = () => Array.from(dialog?.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])') ?? [])
    dialog?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); closeRef.current(); return }
      if (event.key !== 'Tab') return
      const items = getFocusable()
      if (!items.length) { event.preventDefault(); dialog?.focus(); return }
      if (event.shiftKey && document.activeElement === items[0]) { event.preventDefault(); items[items.length - 1].focus() }
      else if (!event.shiftKey && document.activeElement === items[items.length - 1]) { event.preventDefault(); items[0].focus() }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => { document.removeEventListener('keydown', onKeyDown); if (previousFocus?.isConnected) previousFocus.focus() }
  }, [])

  return createPortal(<div className="onboarding-modal-backdrop employee-directory-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <section ref={dialogRef} tabIndex={-1} className={`onboarding-modal employee-directory-modal ${className}`.trim()} role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <header className="onboarding-modal-header"><h2 id={titleId}>{title}</h2><Button variant="icon" aria-label="Tutup dialog" onClick={onClose}><X size={19} /></Button></header>
      {children}
      {footer}
    </section>
  </div>, document.body)
}

function EmployeeDetailsDialog({ employee, onClose, today }: { employee: EmployeeDirectoryRecord; onClose: () => void; today: string }) {
  const contractStatus = getContractStatus(employee, today)
  const contractTone: BadgeTone = contractStatus === 'Aktif' ? 'green' : contractStatus === 'Segera berakhir' ? 'amber' : contractStatus === 'Nonaktif' ? 'gray' : 'pink'
  return <EmployeeDialogShell title="Detail karyawan" onClose={onClose} footer={<footer className="onboarding-modal-footer employee-directory-modal-footer"><Button variant="outline" onClick={onClose}>Tutup</Button></footer>}>
    <div className="onboarding-modal-body employee-details-body">
      <div className="employee-details-person"><span className={`avatar avatar-${employee.avatarTone}`} aria-hidden="true">{employee.initials}</span><div><strong>{employee.name}</strong><small>{employee.id} · {employee.department}</small></div></div>
      <div className="employee-details-grid">
        <div><span>Posisi pekerjaan</span><strong>{employee.position}</strong></div><div><span>Area</span><strong>{employee.area}</strong></div>
        <div><span>Jenis kontrak</span><strong>{employee.contractType}</strong></div><div><span>Status kontrak</span><EmployeeBadge label={contractStatus} tone={contractTone} /></div>
        <div><span>Tanggal bergabung</span><strong>{formatDate(employee.joinDate)}</strong></div><div><span>Tanggal selesai</span><strong>{formatDate(employee.contractEndDate)}</strong></div>
        <div><span>Role akun</span><strong>{employee.accountRole}</strong></div><div><span>Status akun</span><EmployeeBadge label={employee.accountStatus} tone={employee.accountStatus === 'Aktif' ? 'green' : 'gray'} /></div>
        <div><span>Status pekerjaan</span><EmployeeBadge label={employee.employmentStatus} tone={employee.employmentStatus === 'Aktif' ? 'green' : 'gray'} /></div>
        <div><span>Target pensiun</span><strong>{employee.retirementTargetDate ? formatDate(employee.retirementTargetDate) : 'Belum tercatat'}</strong></div>
      </div>
    </div>
  </EmployeeDialogShell>
}

export function EmployeeUpdateRequestDialog({ employees, onClose, onCreate, requestCount }: { employees: EmployeeDirectoryRecord[]; onClose: () => void; onCreate: (request: EmployeeUpdateRequestDemo) => void; requestCount: number }) {
  const [step, setStep] = useState<'configure' | 'review' | 'success'>('configure')
  const [employeeId, setEmployeeId] = useState('')
  const [fieldIds, setFieldIds] = useState<EmployeeUpdateFieldId[]>([])
  const [deadline, setDeadline] = useState('')
  const [createdRequest, setCreatedRequest] = useState<EmployeeUpdateRequestDemo | null>(null)
  const [expandedAlerts, setExpandedAlerts] = useState<string[]>([])
  const employeeOptions = employees.map((employee) => ({ value: employee.id, label: employee.name, description: employee.id, searchText: `${employee.name} ${employee.id}` }))
  const selectedEmployee = employees.find((employee) => employee.id === employeeId)
  const selectedFields = employeeUpdateFields.filter((field) => fieldIds.includes(field.id))
  const toggleField = (fieldId: EmployeeUpdateFieldId, checked: boolean) => setFieldIds((current) => checked ? [...new Set([...current, fieldId])] : current.filter((id) => id !== fieldId))
  const valid = Boolean(selectedEmployee) && selectedFields.length > 0 && Boolean(deadline)
  const createRequest = () => {
    if (!valid || !selectedEmployee) return
    const request: EmployeeUpdateRequestDemo = {
      id: `UPD-${Date.now()}`,
      employeeId: selectedEmployee.id,
      status: 'Belum diselesaikan',
      fieldIds: selectedFields.map((field) => field.id),
      createdAt: new Date().toISOString(),
      deadline,
    }
    onCreate(request)
    setCreatedRequest(request)
    setStep('success')
  }
  const toggleAlert = (employeeId: string) => setExpandedAlerts((current) => current.includes(employeeId) ? current.filter((id) => id !== employeeId) : [...current, employeeId])
  const requestEmployee = createdRequest ? employees.find((employee) => employee.id === createdRequest.employeeId) : undefined
  const requestFields = createdRequest ? employeeUpdateFields.filter((field) => createdRequest.fieldIds.includes(field.id)) : []
  const footer = step === 'configure'
    ? <footer className="onboarding-modal-footer employee-directory-modal-footer employee-update-request-footer"><Button variant="outline" onClick={onClose}>Batal</Button><Button variant="primary" onClick={() => setStep('review')} disabled={!valid}>Tinjau permintaan</Button></footer>
    : step === 'review'
      ? <footer className="onboarding-modal-footer employee-directory-modal-footer employee-update-request-footer"><Button variant="outline" onClick={() => setStep('configure')}>Kembali</Button><div><Button variant="ghost" onClick={onClose}>Batal</Button><Button variant="primary" onClick={createRequest} disabled={!valid}>Kirim permintaan</Button></div></footer>
      : <footer className="onboarding-modal-footer employee-directory-modal-footer employee-update-request-footer"><Button variant="primary" onClick={onClose}>Selesai</Button></footer>

  return <EmployeeDialogShell title={step === 'success' ? 'Permintaan demo dibuat' : 'Minta Pemutakhiran Data'} onClose={onClose} footer={footer} className="employee-update-request-modal">
    {step !== 'success' ? <>
      <ProgressStepper steps={employeeUpdateProgressSteps} currentStep={step === 'configure' ? 1 : 2} ariaLabel="Langkah permintaan pemutakhiran data" />
      {step === 'configure' ? <div className="onboarding-modal-body employee-update-request-body">
        <section className="employee-update-request-section">
          <h3><span>1</span>Pilih karyawan</h3>
          <p>Cari karyawan berdasarkan nama atau ID.</p>
          <FormField label="Pilih karyawan">
            <SelectField className="employee-update-request-select" value={employeeId} options={employeeOptions} onValueChange={setEmployeeId} ariaLabel="Pilih karyawan" placeholder="Pilih karyawan" searchable searchPlaceholder="Cari nama atau ID karyawan" maxMenuHeight={320} />
          </FormField>
          {employees.length === 0 && <EmptyState className="empty-state--compact" title="Data karyawan belum tersedia" text="Karyawan dari data demo akan muncul di sini." />}
        </section>
        <section className="employee-update-request-section">
          <h3><span>2</span>Pilih data yang perlu diperbarui</h3>
          <p>Pilih satu atau beberapa atribut profil karyawan untuk diminta diperiksa.</p>
            <div className="employee-update-request-field-groups">{employeeUpdateFieldGroups.flatMap((group) => group.fields).map((field) => <div className="employee-update-request-field" key={field.id}><Checkbox checked={fieldIds.includes(field.id)} onChange={(event) => toggleField(field.id, event.currentTarget.checked)} aria-label={field.label} /><span>{field.label}</span></div>)}</div>
          <p className="employee-update-request-selection-summary" aria-live="polite">{selectedFields.length} data dipilih</p>
          <FormField label="Batas waktu penyelesaian *"><DatePicker value={deadline} onChange={setDeadline} ariaLabel="Batas waktu penyelesaian" required /></FormField>
        </section>
      </div> : <div className="onboarding-modal-body employee-update-review-body">
        <p className="employee-update-review-intro">Periksa kembali daftar penerima dan data yang diminta sebelum membuat simulasi.</p>
        <section className="employee-update-review-section"><header><h3>Karyawan penerima</h3></header><ul>{selectedEmployee && <li><span className={`avatar avatar-${selectedEmployee.avatarTone}`} aria-hidden="true">{selectedEmployee.initials}</span><span><strong>{selectedEmployee.name}</strong><small>{selectedEmployee.id} - {selectedEmployee.position}</small></span></li>}</ul></section>
        <section className="employee-update-review-section"><header><h3>Data yang diminta</h3><span>{selectedFields.length} data</span></header><div className="employee-update-review-fields">{selectedFields.map((field) => <span key={field.id}>{field.label}</span>)}</div></section>
        <section className="employee-update-review-section"><header><h3>Batas waktu penyelesaian</h3></header><p>{deadline ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' }).format(new Date(`${deadline}T12:00:00`)) : 'Belum ditentukan'}</p></section>
        <p className="employee-update-prototype-note">Ini adalah simulasi front-end. Data karyawan tidak akan berubah.</p>
      </div>}
    </> : <div className="onboarding-modal-body employee-update-success-body">
      <div className="employee-update-success-summary"><span><CheckCircle2 size={22} aria-hidden="true" /></span><div><h3>Simulasi permintaan berhasil dibuat</h3><p>{requestEmployee?.name} tercatat sebagai penerima untuk {requestFields.length} data yang diminta.</p><small>{createdRequest?.id} · {createdRequest ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(createdRequest.createdAt)) : ''} · Batas waktu {createdRequest?.deadline ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(`${createdRequest.deadline}T12:00:00`)) : 'belum ditentukan'} · Permintaan ke-{requestCount} pada sesi demo</small></div></div>
      <p className="employee-update-prototype-note">Pratinjau alert di bawah hanya untuk demo ini. Tidak ada notifikasi mobile sungguhan yang dikirim.</p>
      <section className="employee-update-alert-preview"><header><div><h3>Pratinjau alert karyawan</h3><p>Contoh yang akan dilihat penerima di aplikasi karyawan.</p></div><span>PROTOTIPE</span></header><div className="employee-update-alert-list">{requestEmployee && (() => { const employee = requestEmployee; const expanded = expandedAlerts.includes(employee.id); return <article key={employee.id}>
        <div className="employee-update-alert-card"><span className="employee-update-alert-icon"><FilePenLine size={17} aria-hidden="true" /></span><div><strong>Pemutakhiran data diminta</strong><p>Halo {employee.name}, mohon tinjau {requestFields.length} data profil yang dipilih HR.</p><small>{employee.id}</small></div></div>
        <Button variant="link" aria-expanded={expanded} onClick={() => toggleAlert(employee.id)}>{expanded ? 'Tutup rincian' : 'Lihat data yang diminta'}</Button>
        {expanded && <ul className="employee-update-alert-fields">{requestFields.map((field) => <li key={field.id}>{field.label}</li>)}</ul>}
      </article> })()}</div></section>
    </div>}
  </EmployeeDialogShell>
}

export function EmployeeDirectoryPage({ employees, onEmployeesChange, onNavigate, profileEmployeeId, updateRequests, onCreateUpdateRequest }: { employees: EmployeeDirectoryRecord[]; onEmployeesChange: React.Dispatch<React.SetStateAction<EmployeeDirectoryRecord[]>>; onNavigate: (route: string) => void; profileEmployeeId?: string; updateRequests: EmployeeUpdateRequestDemo[]; onCreateUpdateRequest: (request: EmployeeUpdateRequestDemo) => void }) {
  const [search, setSearch] = useState('')
  const [employeeCategory, setEmployeeCategory] = useState<'organik' | 'vendor'>('organik')
  const [accountStatusFilter, setAccountStatusFilter] = useState('')
  const [simExpirySort, setSimExpirySort] = useState<'asc' | 'desc'>('asc')
  const [detailEmployee, setDetailEmployee] = useState<EmployeeDirectoryRecord | null>(null)
  const [pendingStatus, setPendingStatus] = useState<PendingStatusChange | null>(null)
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const [updateRequestOpen, setUpdateRequestOpen] = useState(false)
  useEffect(() => {
    if (!profileEmployeeId) return
    const employee = employees.find((item) => item.id === profileEmployeeId)
    if (employee) setDetailEmployee(employee)
  }, [employees, profileEmployeeId])
  const today = dateKey(new Date())
  const setEmployees = onEmployeesChange

  const categoryEmployees = useMemo(() => employees.filter((employee) => employeeCategory === 'vendor' ? Boolean(employeeVendorById[employee.id]) : !employeeVendorById[employee.id]), [employeeCategory, employees])
  const filteredEmployees = useMemo(() => categoryEmployees.filter((employee) => {
    const vendor = employeeVendorById[employee.id] ?? ''
    const haystack = `${employee.id} ${employee.name} ${employee.position} ${employee.area} ${vendor}`.toLocaleLowerCase('id-ID')
    return haystack.includes(search.trim().toLocaleLowerCase('id-ID'))
      && (!accountStatusFilter || employee.accountStatus === accountStatusFilter)
  }), [accountStatusFilter, categoryEmployees, employeeCategory, employees, search])
  const sortedEmployees = useMemo(() => [...filteredEmployees].sort((left, right) => {
    const leftDate = left.profileData?.personal.simExpiryDate?.trim() ?? ''
    const rightDate = right.profileData?.personal.simExpiryDate?.trim() ?? ''
    if (!leftDate && !rightDate) return left.name.localeCompare(right.name, 'id-ID')
    if (!leftDate) return 1
    if (!rightDate) return -1
    const result = leftDate.localeCompare(rightDate) || left.name.localeCompare(right.name, 'id-ID')
    return simExpirySort === 'asc' ? result : -result
  }), [filteredEmployees, simExpirySort])
  const activeCount = employees.filter((employee) => employee.employmentStatus === 'Aktif').length
  const expiringCount = employees.filter((employee) => employee.employmentStatus === 'Aktif' && employee.contractEndDate !== null && daysBetween(today, employee.contractEndDate) >= 0 && daysBetween(today, employee.contractEndDate) <= 30).length
  const retirementCount = employees.filter((employee) => employee.employmentStatus === 'Aktif' && employee.retirementTargetDate !== null && daysBetween(today, employee.retirementTargetDate) >= 0 && daysBetween(today, employee.retirementTargetDate) <= 365).length
  const newHireCount = employees.filter((employee) => { const tenure = daysBetween(employee.joinDate, today); return tenure >= 0 && tenure < 30 }).length

  const changeStatus = (employee: EmployeeDirectoryRecord, statusType: PendingStatusChange['statusType'], nextStatus: PendingStatusChange['nextStatus']) => setPendingStatus({ employeeId: employee.id, employeeName: employee.name, statusType, nextStatus })
  const statusTitle = pendingStatus?.statusType === 'employment'
    ? pendingStatus.nextStatus === 'Nonaktif' ? 'Nonaktifkan karyawan?' : 'Aktifkan kembali karyawan?'
    : pendingStatus?.nextStatus === 'Nonaktif' ? 'Nonaktifkan akun karyawan?' : 'Aktifkan akun karyawan?'
  const statusDescription = pendingStatus?.statusType === 'employment'
    ? `Status pekerjaan ${pendingStatus.employeeName} akan diubah menjadi ${pendingStatus.nextStatus}. Status akun tidak berubah.`
    : `Status akun ${pendingStatus?.employeeName} akan diubah menjadi ${pendingStatus?.nextStatus}. Status pekerjaan dan kontrak tidak berubah.`
  const applyStatusChange = () => {
    if (!pendingStatus) return
    setEmployees((current) => current.map((employee) => employee.id !== pendingStatus.employeeId ? employee : pendingStatus.statusType === 'employment'
      ? { ...employee, employmentStatus: pendingStatus.nextStatus as EmployeeEmploymentStatus }
      : { ...employee, accountStatus: pendingStatus.nextStatus as EmployeeAccountStatus }))
    const subject = pendingStatus.statusType === 'employment' ? 'Status pekerjaan' : 'Status akun'
    setToast({ id: Date.now(), text: `${subject} ${pendingStatus.employeeName} diubah menjadi ${pendingStatus.nextStatus}. Perubahan tersimpan selama sesi demo ini.` })
    setPendingStatus(null)
  }
  const resetFilters = () => { setSearch(''); setAccountStatusFilter('') }
  const hasFilters = Boolean(search || accountStatusFilter)

  return <>
    <main className="content employee-directory-page">
      <div className="page-heading employee-directory-heading"><div><div className="eyebrow">ADMINISTRASI KARYAWAN</div><h1>Daftar Karyawan</h1><p>Direktori karyawan aktif dan nonaktif beserta informasi masa kerja dan status akun.</p></div><SegmentedTabs value={employeeCategory} onChange={setEmployeeCategory} ariaLabel="Kategori karyawan" className="employee-category-tabs" options={[{ value: 'organik', label: 'Organik' }, { value: 'vendor', label: 'Vendor' }]} /></div>
      <section className="overview employee-summary-grid" aria-label="Ringkasan karyawan">
        <article className="overview-card"><div className="overview-icon overview-total"><UsersRound size={19} /></div><div><span>Karyawan Aktif</span><strong className="stat-value">{activeCount}</strong><small>Dari {employees.length} karyawan</small></div></article>
        <article className="overview-card"><div className="overview-icon overview-vendor"><CalendarClock size={19} /></div><div><span>Kontrak Segera Berakhir</span><strong className="stat-value">{expiringCount}</strong><small>Kontrak aktif dalam 30 hari ke depan</small></div></article>
        <article className="overview-card"><div className="overview-icon overview-organic"><CalendarDays size={19} /></div><div><span>Akan Pensiun</span><strong className="stat-value">{retirementCount}</strong><small>Target tercatat dalam 12 bulan ke depan</small></div></article>
        <article className="overview-card"><div className="overview-icon overview-total"><UserRoundPlus size={19} /></div><div><span>Karyawan Baru</span><strong className="stat-value">{newHireCount}</strong><small>Masa kerja kurang dari satu bulan</small></div></article>
      </section>
      <Surface className="employee-directory-card">
        <div className="employee-directory-toolbar">
          <div className="employee-directory-toolbar-filters">
            <TextField className="employee-directory-search" leading={<Search size={18} aria-hidden="true" />} value={search} onChange={(event) => setSearch(event.target.value)} placeholder={`Cari nama, ID, posisi, area${employeeCategory === 'vendor' ? ', atau vendor' : ''}`} aria-label={`Cari nama, ID karyawan, posisi, area${employeeCategory === 'vendor' ? ', atau vendor' : ''}`} />
            <SelectField className="employee-directory-filter" value={accountStatusFilter} onValueChange={setAccountStatusFilter} ariaLabel="Filter status akun" options={[{ value: '', label: 'Semua status akun' }, { value: 'Aktif', label: 'Aktif' }, { value: 'Nonaktif', label: 'Nonaktif' }]} />
            {hasFilters && <Button variant="link" className="employee-directory-reset" onClick={resetFilters}>Reset filter</Button>}
          </div>
          <div className="employee-directory-toolbar-actions"><Button variant="outline" onClick={() => onNavigate('/manajemen-manpower/karyawan-nonaktif')}><UserRoundX size={16} aria-hidden="true" />Karyawan Nonaktif</Button><Button variant="primary" className="employee-directory-add" onClick={() => onNavigate('/manajemen-manpower/daftar-karyawan/new')}><UserRoundPlus size={16} aria-hidden="true" />Tambah Karyawan</Button></div>
        </div>
        <SharedDataTable wrapperClassName="employee-directory-shared-table" resetKey={`${employeeCategory}-${search}-${accountStatusFilter}-${employees.map((employee) => `${employee.id}:${employee.employmentStatus}:${employee.accountStatus}:${employee.profileData?.personal.simExpiryDate ?? ''}`).join(',')}`} dataCount={sortedEmployees.length} caption={`Daftar karyawan ${employeeCategory}`} stickyActionColumn>
          <table className={`employee-directory-table${employeeCategory === 'vendor' ? ' employee-directory-table--vendor' : ''}`}><thead><tr><th>Nama karyawan</th>{employeeCategory === 'vendor' && <th>Vendor</th>}<th>Posisi pekerjaan</th><th>Jenis kontrak</th><th>Area</th><th>Tanggal bergabung</th><th>Tanggal selesai</th><th>Sisa masa kontrak</th><th>Status kontrak</th><th>Role akun</th><th>Status akun</th><th aria-sort={simExpirySort === 'asc' ? 'ascending' : 'descending'}><button type="button" className="employee-sim-expiry-sort" onClick={() => setSimExpirySort((current) => current === 'asc' ? 'desc' : 'asc')} aria-label={`Urutkan masa berlaku SIM ${simExpirySort === 'asc' ? 'menurun' : 'menaik'}`}>Masa Berlaku SIM <ArrowDownUp size={14} aria-hidden="true" /></button></th><th>Aksi</th></tr></thead><tbody>
            {sortedEmployees.map((employee) => {
              const contractStatus = getContractStatus(employee, today)
              const contractTone: BadgeTone = contractStatus === 'Aktif' ? 'green' : contractStatus === 'Segera berakhir' ? 'amber' : contractStatus === 'Nonaktif' ? 'gray' : 'pink'
              const vendorName = employeeVendorById[employee.id]
              return <tr className="employee-directory-row" key={employee.id}>
                <td><div className="employee-name-cell"><span className={`avatar avatar-${employee.avatarTone}`} aria-hidden="true">{employee.initials}</span><div><strong><EmployeeNameCell employeeId={employee.id} name={employee.name} /></strong><small>{employee.id}</small></div></div></td>
                {employeeCategory === 'vendor' && <td><span className="employee-vendor-name" title={vendorName}>{vendorName}</span></td>}
                <td><span className="employee-position-cell">{employee.position}</span></td>
                <td><EmploymentContractBadge type={employee.contractType} /></td>
                <td>{employee.area}</td>
                <td>{formatDate(employee.joinDate)}</td>
                <td>{formatDate(employee.contractEndDate)}</td>
                <td><ContractRemaining employee={employee} today={today} /></td>
                <td><EmployeeBadge label={contractStatus} tone={contractTone} /></td>
                <td>{employee.accountRole}</td>
                <td><EmployeeBadge label={employee.accountStatus} tone={employee.accountStatus === 'Aktif' ? 'green' : 'gray'} /></td>
                <td><SIMExpiryCell employee={employee} today={today} /></td>
                <td><EmployeeActionMenu employee={employee} onView={setDetailEmployee} onEdit={(selected) => onNavigate(`/manajemen-manpower/daftar-karyawan/${encodeURIComponent(selected.id)}/edit?from=directory`)} onChangeStatus={changeStatus} /></td>
              </tr>
            })}
            {sortedEmployees.length === 0 && <EmptyState asTableRow colSpan={employeeCategory === 'vendor' ? 13 : 12} className="empty-state--table" title={employees.length === 0 ? 'Belum ada data karyawan' : 'Tidak ada karyawan yang cocok'} text={employees.length === 0 ? 'Data karyawan akan tampil di sini.' : 'Ubah kata kunci atau filter untuk melihat karyawan.'} />}
          </tbody></table>
        </SharedDataTable>
      </Surface>
    </main>
    <PresenceGate show={Boolean(detailEmployee)}>{detailEmployee && <EmployeeDetailsDialog employee={detailEmployee} today={today} onClose={() => setDetailEmployee(null)} />}</PresenceGate>
    <PresenceGate show={updateRequestOpen}>{updateRequestOpen && <EmployeeUpdateRequestDialog employees={employees} onClose={() => setUpdateRequestOpen(false)} requestCount={updateRequests.length} onCreate={onCreateUpdateRequest} />}</PresenceGate>
    <PresenceGate show={Boolean(pendingStatus)}>{pendingStatus && <div className="onboarding-modal-backdrop employee-status-backdrop"><ConfirmationDialog title={statusTitle ?? 'Ubah status karyawan'} description={statusDescription} icon={pendingStatus.statusType === 'employment' ? pendingStatus.nextStatus === 'Nonaktif' ? <UserRoundX size={30} /> : <UserRoundCheck size={30} /> : pendingStatus.nextStatus === 'Nonaktif' ? <UserRoundX size={30} /> : <UserRoundCheck size={30} />} confirmLabel={pendingStatus.nextStatus === 'Nonaktif' ? 'Nonaktifkan' : 'Aktifkan'} cancelLabel="Kembali" actionTone={pendingStatus.nextStatus === 'Nonaktif' ? 'destructive' : 'primary'} onCancel={() => setPendingStatus(null)} onConfirm={applyStatusChange} /></div>}</PresenceGate>
    <Toast message={toast} onClose={() => setToast(null)} />
  </>
}
