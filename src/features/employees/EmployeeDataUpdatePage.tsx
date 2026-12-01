import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AlertTriangle, Ban, CalendarDays, ClipboardList, Eye, Files, MoreHorizontal, Plus, Search, UsersRound, X } from 'lucide-react'
import { SharedDataTable } from '../../components/SharedDataTable'
import { ActionPopover, Button, ConfirmationDialog, EmptyState, PresenceGate, Surface, TextField, Toast, type ActionPopoverItem, type ToastMessage } from '../../components/ui'
import type { EmployeeDirectoryRecord } from './employeeData'
import { EmployeeNameCell } from './EmployeeMiniProfile'
import { employeeUpdateDocumentFields, employeeUpdateFieldGroups, employeeUpdateFields, employeeUpdatePayrollFields, employeeUpdatePersonalFields, employeeUpdatePersonalNestedGroups, employeeUpdateUserFields, type EmployeeUpdateFieldId, type EmployeeUpdateRecipientStatus, type EmployeeUpdateRequestDemo } from './employeeUpdateRequests'

type LoadState = 'ready' | 'loading' | 'error'

const formatDateTime = (value: string) => {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Tanggal tidak tersedia' : new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}
const formatDate = (value?: string) => value ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(`${value}T12:00:00`)) : 'Belum ditentukan'

function EmployeeUpdateRequestActions({ request, employeeName, onViewDetail, onCancel }: { request: EmployeeUpdateRequestDemo; employeeName: string; onViewDetail: () => void; onCancel: () => void }) {
  const [open, setOpen] = useState(false)
  const anchorRef = useRef<HTMLDivElement>(null)
  const actions: ActionPopoverItem[] = [
    { label: 'Lihat detail', icon: <Eye size={16} aria-hidden="true" />, onSelect: onViewDetail },
    ...(request.status === 'Belum diselesaikan' ? [{ label: 'Batalkan', icon: <Ban size={16} aria-hidden="true" />, onSelect: onCancel }] : []),
  ]
  const actionMenuId = `employee-update-actions-${request.id.replace(/[^a-zA-Z0-9_-]/g, '-')}`
  useEffect(() => {
    if (!open) return
    const frame = window.requestAnimationFrame(() => document.getElementById(actionMenuId)?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus())
    const onMenuKeyDown = (event: KeyboardEvent) => {
      const menu = document.getElementById(actionMenuId)
      if (!menu?.contains(event.target as Node)) return
      const items = Array.from(menu.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)'))
      const currentIndex = items.indexOf(document.activeElement as HTMLButtonElement)
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Home' || event.key === 'End') {
        event.preventDefault()
        event.stopPropagation()
        const nextIndex = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (currentIndex + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length
        items[nextIndex]?.focus()
      } else if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        setOpen(false)
        window.requestAnimationFrame(() => anchorRef.current?.querySelector<HTMLButtonElement>('button')?.focus())
      } else if (event.key === 'Tab') {
        event.preventDefault()
        event.stopPropagation()
        const trigger = anchorRef.current?.querySelector<HTMLButtonElement>('button')
        const focusableElements = Array.from(document.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex="0"]')).filter((element) => !menu.contains(element))
        const triggerIndex = trigger ? focusableElements.indexOf(trigger) : -1
        const next = focusableElements[triggerIndex + (event.shiftKey ? -1 : 1)]
        setOpen(false)
        window.requestAnimationFrame(() => (next ?? trigger)?.focus())
      }
    }
    document.addEventListener('keydown', onMenuKeyDown, true)
    return () => { window.cancelAnimationFrame(frame); document.removeEventListener('keydown', onMenuKeyDown, true) }
  }, [actionMenuId, open])
  return <div className="attendance-action-control" ref={anchorRef}>
    <Button variant="icon" className="po-action" onClick={() => setOpen((current) => !current)} aria-expanded={open} aria-haspopup="menu" aria-controls={open ? actionMenuId : undefined} aria-label={`Aksi permintaan untuk ${employeeName}`}><MoreHorizontal size={21} aria-hidden="true" /></Button>
    <ActionPopover id={actionMenuId} open={open} anchorRef={anchorRef} label={`Aksi permintaan untuk ${employeeName}`} onClose={() => setOpen(false)} actions={actions} />
  </div>
}

const comparisonGroups: Array<{ label: string; fieldIds: EmployeeUpdateFieldId[] }> = [
  { label: 'Data User', fieldIds: employeeUpdateUserFields.map((field) => field.id) },
  { label: 'Data Personal', fieldIds: employeeUpdatePersonalFields.map((field) => field.id) },
  ...employeeUpdatePersonalNestedGroups.map((group) => ({ label: group.label, fieldIds: group.fields.map((field) => field.id) })),
  { label: 'Data anak', fieldIds: ['children-data'] },
  { label: 'Pengalaman dan Pendidikan', fieldIds: ['education-history', 'work-experience-history'] },
  { label: 'Berkas karyawan', fieldIds: employeeUpdateDocumentFields.map((field) => field.id) },
  { label: 'Payroll', fieldIds: employeeUpdatePayrollFields.map((field) => field.id) },
  { label: '', fieldIds: employeeUpdateFieldGroups.flatMap((group) => group.fields.filter((field) => field.id !== 'birthDate').map((field) => field.id)) },
]

function EmployeeUpdateRequestDetail({ request, employees, onClose }: { request: EmployeeUpdateRequestDemo; employees: EmployeeDirectoryRecord[]; onClose: () => void }) {
  const dialogRef = useRef<HTMLElement>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  const fieldItems = employeeUpdateFields.filter((field) => request.fieldIds.includes(field.id))
  const employee = employees.find((item) => item.id === request.employeeId)
  const changes = (request.demoChanges ?? []).filter((change) => request.fieldIds.includes(change.fieldId) && JSON.stringify(change.before) !== JSON.stringify(change.after))
  const groupedChanges = comparisonGroups.map((group) => ({ ...group, changes: changes.filter((change) => group.fieldIds.includes(change.fieldId)) })).filter((group) => group.changes.length)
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
  return createPortal(<div className="attendance-detail-overlay employee-update-detail-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <section ref={dialogRef} tabIndex={-1} className="attendance-detail-dialog employee-update-detail-modal" role="dialog" aria-modal="true" aria-labelledby="employee-update-detail-title">
      <header className="attendance-detail-header employee-update-detail-header"><div><h2 id="employee-update-detail-title">Detail Pemutakhiran Data</h2></div><Button variant="icon" aria-label="Tutup detail permintaan" onClick={onClose}><X size={18} /></Button></header>
      <div className="attendance-detail-body employee-update-detail-body">
        <div className="employee-update-detail-identity">
          {employee ? <div className="employee-name-cell"><span className={`avatar avatar-${employee.avatarTone}`} aria-hidden="true">{employee.initials}</span><div><strong>{employee.name}</strong><small>{employee.id} - {employee.position}</small></div></div> : <p className="employee-update-detail-empty">Data karyawan untuk permintaan ini tidak tersedia.</p>}
          <dl className="employee-update-detail-meta"><div><dt>Tanggal dibuat</dt><dd><CalendarDays size={14} aria-hidden="true" />{formatDateTime(request.createdAt)}</dd></div><div><dt>Batas waktu penyelesaian</dt><dd><CalendarDays size={14} aria-hidden="true" />{formatDate(request.deadline)}</dd></div></dl>
        </div>
        {request.status !== 'Selesai' ? <section className="employee-update-detail-section"><header><h3>Data yang diminta</h3><span>{fieldItems.length} data</span></header>{fieldItems.length ? <ul className="employee-update-detail-fields">{fieldItems.map((field) => <li key={field.id}>{field.label}</li>)}</ul> : <p className="employee-update-detail-empty">Rincian data yang diminta tidak tersedia.</p>}<p className="employee-update-detail-note">{request.status === 'Dibatalkan' ? 'Permintaan ini telah dibatalkan.' : 'Karyawan belum mengirimkan pemutakhiran data.'}</p></section> : <section className="employee-update-detail-section" aria-labelledby="employee-update-changes-title">
          <header><h3 id="employee-update-changes-title">Perubahan data</h3></header>
          {groupedChanges.length ? <div className="employee-update-comparison-groups">{groupedChanges.map((group) => <section className="employee-update-comparison-group" key={group.label || 'employee-core-fields'}>{group.label && <h4>{group.label}</h4>}{group.changes.map((change) => <article className="employee-update-comparison-item" key={change.fieldId}><h5>{employeeUpdateFields.find((field) => field.id === change.fieldId)?.label ?? change.fieldId}</h5><dl>{([['Sebelum', change.before], ['Sesudah', change.after]] as const).map(([label, values]) => <div key={label}><dt>{label}</dt><dd>{values.length ? <ul>{values.map((value, index) => <li key={`${index}-${value}`}>{value}</li>)}</ul> : <span>Tidak ada data</span>}</dd></div>)}</dl></article>)}</section>)}</div> : <p className="employee-update-detail-empty">Perbandingan perubahan tidak tersedia.</p>}
        </section>}
        <section className="employee-update-detail-alert-preview"><header><h3>Pratinjau alert karyawan</h3></header><div>{employee && <p><strong>{employee.name}</strong><span>{request.status === 'Dibatalkan' ? 'Permintaan ini telah dibatalkan.' : `HR meminta Anda meninjau ${fieldItems.length} data profil.`}</span></p>}</div><ul>{fieldItems.map((field) => <li key={field.id}>{field.label}</li>)}</ul><small className="employee-update-detail-alert-disclaimer">Pratinjau ini tidak mengirim notifikasi mobile.</small></section>
      </div>
      <footer className="attendance-detail-footer"><Button variant="outline" onClick={onClose}>Tutup</Button></footer>
    </section>
  </div>, document.body)
}

export function EmployeeDataUpdatePage({ employees, requests, createdRequestId, onNavigate, onCancelRequest, loadState = 'ready', errorMessage = 'Riwayat permintaan tidak dapat dimuat.', onRetry }: {
  employees: EmployeeDirectoryRecord[]
  requests: EmployeeUpdateRequestDemo[]
  createdRequestId?: string | null
  onNavigate: (route: string, replace?: boolean) => void
  onCancelRequest: (requestId: string) => void
  loadState?: LoadState
  errorMessage?: string
  onRetry?: () => void
}) {
  const [search, setSearch] = useState('')
  const [selectedRequest, setSelectedRequest] = useState<EmployeeUpdateRequestDemo | null>(null)
  const [requestToCancel, setRequestToCancel] = useState<EmployeeUpdateRequestDemo | null>(null)
  const [successToast, setSuccessToast] = useState<ToastMessage | null>(null)
  const successToastTimer = useRef<number | null>(null)
  const announcedCreatedRequestId = useRef<string | null>(null)
  const employeeById = useMemo(() => new Map(employees.map((employee) => [employee.id, employee])), [employees])
  const employeeNameById = (id: string) => employeeById.get(id)?.name ?? id
  const recipientCount = useMemo(() => new Set(requests.map((request) => request.employeeId)).size, [requests])
  const requestedFieldCount = useMemo(() => new Set(requests.flatMap((request) => request.fieldIds)).size, [requests])
  const now = new Date()
  const currentMonthRequestCount = useMemo(() => requests.filter((request) => {
    const createdAt = new Date(request.createdAt)
    return !Number.isNaN(createdAt.getTime()) && createdAt.getFullYear() === now.getFullYear() && createdAt.getMonth() === now.getMonth()
  }).length, [requests, now.getFullYear(), now.getMonth()])
  const createdRequestIds = createdRequestId ? new Set(createdRequestId.split(',')) : new Set<string>()
  const createdRequests = requests.filter((request) => createdRequestIds.has(request.id))
  useEffect(() => {
    if (!createdRequestId || !createdRequests.length || announcedCreatedRequestId.current === createdRequestId) return
    announcedCreatedRequestId.current = createdRequestId
    setSuccessToast({ id: Date.now(), text: `${createdRequests.length} permintaan berhasil dibuat dan ditambahkan ke riwayat.` })
    successToastTimer.current = window.setTimeout(() => {
      successToastTimer.current = null
      setSuccessToast(null)
    }, 3000)
    return () => {
      if (successToastTimer.current !== null) window.clearTimeout(successToastTimer.current)
      successToastTimer.current = null
    }
  }, [createdRequestId, createdRequests.length])
  useEffect(() => () => {
    if (successToastTimer.current !== null) window.clearTimeout(successToastTimer.current)
  }, [])
  const filteredRequests = useMemo(() => {
    const term = search.trim().toLocaleLowerCase('id-ID')
    return requests.filter((request) => {
      if (!term) return true
      const requestedFields = employeeUpdateFields.filter((field) => request.fieldIds.includes(field.id)).map((field) => field.label).join(' ')
      const recipientText = `${request.employeeId} ${employeeNameById(request.employeeId)}`
      return `${request.id} ${requestedFields} ${recipientText} Permintaan HR`.toLocaleLowerCase('id-ID').includes(term)
    })
  }, [employeeById, requests, search])

  if (loadState === 'loading') return <main className="content employee-data-update-page"><div className="page-heading employee-data-update-heading"><div><div className="eyebrow">ADMINISTRASI KARYAWAN</div><h1>Pemutakhiran Data</h1></div></div><Surface><div className="employee-update-history-loading" role="status" aria-live="polite"><span className="loading-spinner" aria-hidden="true" />Memuat riwayat permintaan…</div></Surface></main>
  if (loadState === 'error') return <main className="content employee-data-update-page"><div className="page-heading employee-data-update-heading"><div><div className="eyebrow">ADMINISTRASI KARYAWAN</div><h1>Pemutakhiran Data</h1></div></div><Surface><EmptyState title="Riwayat tidak dapat dimuat" text={errorMessage} action={onRetry ? <Button variant="outline" onClick={onRetry}>Coba lagi</Button> : undefined} /></Surface></main>

  return <main className="content employee-data-update-page">
    <div className="page-heading employee-data-update-heading"><div><div className="eyebrow">ADMINISTRASI KARYAWAN</div><h1>Pemutakhiran Data</h1><p>Riwayat permintaan HR untuk peninjauan data karyawan.</p></div></div>
    <section className="overview employee-update-overview" aria-label="Ringkasan permintaan pemutakhiran data">
      <article className="overview-card"><div className="overview-icon overview-total"><ClipboardList size={19} aria-hidden="true" /></div><div><span>Permintaan tercatat</span><strong className="stat-value">{requests.length}</strong><small>Seluruh permintaan</small></div></article>
      <article className="overview-card"><div className="overview-icon overview-organic"><UsersRound size={19} aria-hidden="true" /></div><div><span>Karyawan penerima</span><strong className="stat-value">{recipientCount}</strong><small>Karyawan unik</small></div></article>
      <article className="overview-card"><div className="overview-icon overview-fields"><Files size={19} aria-hidden="true" /></div><div><span>Jenis data diminta</span><strong className="stat-value">{requestedFieldCount}</strong><small>Field unik diminta</small></div></article>
      <article className="overview-card"><div className="overview-icon overview-monthly"><CalendarDays size={19} aria-hidden="true" /></div><div><span>Permintaan bulan ini</span><strong className="stat-value">{currentMonthRequestCount}</strong><small>Bulan berjalan</small></div></article>
    </section>
    <Surface className="employee-update-history-card">
      <div className="employee-update-history-toolbar"><TextField className="employee-update-history-search" leading={<Search size={17} aria-hidden="true" />} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari ID permintaan, karyawan, atau data" aria-label="Cari riwayat permintaan" /><Button variant="primary" className="employee-update-create-trigger" onClick={() => onNavigate('/administrasi-karyawan/pemutakhiran-data/buat')}><Plus size={17} aria-hidden="true" />Buat permintaan</Button></div>
      <SharedDataTable dataCount={filteredRequests.length} resetKey={`${search}-${requests.length}`} caption="Riwayat permintaan pemutakhiran data" initialPageSize={10} stickyActionColumn>
        <table className="employee-update-history-table"><thead><tr><th>Karyawan</th><th>Data yang diminta</th><th>Tanggal dibuat</th><th>Batas waktu</th><th>Status</th><th className="action-cell">Aksi</th></tr></thead><tbody>
          {filteredRequests.map((request) => {
            const fields = employeeUpdateFields.filter((field) => request.fieldIds.includes(field.id))
            const status: EmployeeUpdateRecipientStatus = request.status
            const employee = employeeById.get(request.employeeId)
            const statusClass = status === 'Selesai' ? 'performance-status--active' : status === 'Dibatalkan' ? 'performance-status--archived' : 'performance-status--draft'
            return <tr key={request.id}><td>{employee ? <div className="employee-name-cell"><span className={`avatar avatar-${employee.avatarTone}`} aria-hidden="true">{employee.initials}</span><div><strong><EmployeeNameCell employeeId={employee.id} name={employee.name} /></strong><small>{employee.id}</small></div></div> : <span>{request.employeeId}</span>}</td><td><div className="employee-update-history-field-list">{fields.slice(0, 3).map((field) => <span key={field.id}>{field.label}</span>)}{fields.length > 3 && <small>+{fields.length - 3} lainnya</small>}{!fields.length && <small>Data tidak tersedia</small>}</div></td><td>{formatDateTime(request.createdAt)}</td><td>{formatDate(request.deadline)}</td><td><span className={`performance-status ${statusClass}`}><i aria-hidden="true" />{status}</span></td><td className="action-cell"><EmployeeUpdateRequestActions request={request} employeeName={employee?.name ?? request.employeeId} onViewDetail={() => setSelectedRequest(request)} onCancel={() => setRequestToCancel(request)} /></td></tr>
          })}
          {!filteredRequests.length && <EmptyState asTableRow colSpan={6} className="empty-state--table" title={requests.length ? 'Tidak ada permintaan yang cocok' : 'Belum ada permintaan pemutakhiran data'} text={requests.length ? 'Ubah kata kunci untuk melihat permintaan.' : 'Permintaan yang dibuat dari Daftar Karyawan atau halaman ini akan muncul di sini.'} />}
        </tbody></table>
      </SharedDataTable>
    </Surface>
    {selectedRequest && <EmployeeUpdateRequestDetail request={selectedRequest} employees={employees} onClose={() => setSelectedRequest(null)} />}
    <PresenceGate show={Boolean(requestToCancel)}>{requestToCancel && createPortal(<div className="onboarding-modal-backdrop employee-status-backdrop employee-update-cancel-backdrop"><ConfirmationDialog title="Batalkan permintaan?" description={`Permintaan pemutakhiran data untuk ${employeeNameById(requestToCancel.employeeId)} akan ditandai Dibatalkan dan tetap tersimpan di riwayat.`} icon={<AlertTriangle size={30} />} confirmLabel="Batalkan permintaan" cancelLabel="Kembali" actionTone="destructive" onCancel={() => setRequestToCancel(null)} onConfirm={() => { onCancelRequest(requestToCancel.id); setRequestToCancel(null) }} /></div>, document.body)}</PresenceGate>
    <Toast message={successToast} onClose={() => {
      if (successToastTimer.current !== null) window.clearTimeout(successToastTimer.current)
      successToastTimer.current = null
      setSuccessToast(null)
      onNavigate('/administrasi-karyawan/pemutakhiran-data', true)
    }} />
  </main>
}
