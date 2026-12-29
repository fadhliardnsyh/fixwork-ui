import { useMemo, useRef, useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import { ArrowRightLeft, CalendarClock, Eye, FileText, MoreHorizontal, Search, UserRoundCheck, UserRoundX } from 'lucide-react'
import { ActionPopover, Button, ConfirmationDialog, DialogModal, EmptyState, FormField, PresenceGate, SegmentedTabs, SelectField, Surface, TextAreaField, TextField, Toast } from '../../components/ui'
import type { ActionPopoverItem, ToastMessage } from '../../components/ui'
import { demoCurrentActor } from '../../components/layout'
import { SharedDataTable } from '../../components/SharedDataTable'
import type { EmployeeDirectoryRecord } from './employeeData'
import { EmployeeIdentityCell, EmployeeNameCell } from './EmployeeMiniProfile'
import { EmployeeBadge, EmployeeDialogShell } from './EmployeeDirectoryPage'

type InactiveCategory = 'whitelist' | 'blacklist'
const blacklistReasonOptions = [
  'Pelanggaran kebijakan perusahaan',
  'Ketidaksesuaian proses kerja',
  'Pelanggaran disiplin berulang',
  'Penyalahgunaan aset perusahaan',
  'Lainnya',
].map((reason) => ({ value: reason, label: reason }))

const dateLabel = (value: string | null) => value
  ? new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(`${value}T12:00:00`))
  : 'Belum ada data'
const terminationMethodLabels: Record<NonNullable<EmployeeDirectoryRecord['terminationMethod']>, string> = {
  'Kontrak Habis': 'Kontrak Habis',
  'Pengunduran Diri': 'Pengunduran Diri',
  'Pemutusan Hubungan Kerja': 'Pemutusan Hubungan Kerja',
  Pensiun: 'Pensiun',
}
const terminationMethodLabel = (value: EmployeeDirectoryRecord['terminationMethod']) => value ? terminationMethodLabels[value] : 'Pengunduran Diri'
function PicNameCell({ employee, fallbackName }: { employee?: EmployeeDirectoryRecord; fallbackName: string }) {
  return employee ? <EmployeeIdentityCell employee={employee} className="inactive-employee-pic-identity" /> : <span>{fallbackName}</span>
}

function InactiveEmployeeActions({ employee, category, onView, onExtend, onActivate, onDetail, onMoveToWhitelist, onMoveToBlacklist }: {
  employee: EmployeeDirectoryRecord
  category: InactiveCategory
  onView: (employee: EmployeeDirectoryRecord) => void
  onExtend: (employee: EmployeeDirectoryRecord) => void
  onActivate: (employee: EmployeeDirectoryRecord) => void
  onDetail: (employee: EmployeeDirectoryRecord) => void
  onMoveToWhitelist: (employee: EmployeeDirectoryRecord) => void
  onMoveToBlacklist: (employee: EmployeeDirectoryRecord) => void
}) {
  const [open, setOpen] = useState(false)
  const anchorRef = useRef<HTMLDivElement>(null)
  const actions: ActionPopoverItem[] = category === 'whitelist'
    ? [
      { label: 'Lihat Profil', icon: <Eye size={16} />, onSelect: () => onView(employee) },
      { label: 'Pindahkan ke Blacklist', icon: <ArrowRightLeft size={16} />, onSelect: () => onMoveToBlacklist(employee) },
      ...(employee.terminationMethod === 'Kontrak Habis' ? [
        { label: 'Perpanjang Kontrak', icon: <CalendarClock size={16} />, onSelect: () => onExtend(employee) },
        { label: employee.accountStatus === 'Aktif' ? 'Nonaktifkan Akun' : 'Aktifkan Akun', icon: employee.accountStatus === 'Aktif' ? <UserRoundX size={16} /> : <UserRoundCheck size={16} />, onSelect: () => onActivate(employee) },
      ] : []),
    ]
    : [
      { label: 'Detail Blacklist', icon: <FileText size={16} />, onSelect: () => onDetail(employee) },
      { label: 'Lihat Profil', icon: <Eye size={16} />, onSelect: () => onView(employee) },
      { label: 'Pindahkan ke Whitelist', icon: <ArrowRightLeft size={16} />, onSelect: () => onMoveToWhitelist(employee) },
    ]
  return <div className="inactive-employee-action" ref={anchorRef}>
    <Button variant="icon" aria-label={`Aksi ${employee.name}`} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((value) => !value)}><MoreHorizontal size={20} /></Button>
    <ActionPopover open={open} anchorRef={anchorRef} label={`Aksi ${employee.name}`} onClose={() => setOpen(false)} actions={actions} />
  </div>
}

export function InactiveEmployeesPage({ employees, onEmployeesChange, onNavigate }: { employees: EmployeeDirectoryRecord[]; onEmployeesChange: Dispatch<SetStateAction<EmployeeDirectoryRecord[]>>; onNavigate: (route: string) => void }) {
  const [category, setCategory] = useState<InactiveCategory>('whitelist')
  const [search, setSearch] = useState('')
  const [detailEmployee, setDetailEmployee] = useState<EmployeeDirectoryRecord | null>(null)
  const [moveTarget, setMoveTarget] = useState<EmployeeDirectoryRecord | null>(null)
  const [blacklistTarget, setBlacklistTarget] = useState<EmployeeDirectoryRecord | null>(null)
  const [blacklistReason, setBlacklistReason] = useState('')
  const [blacklistNotes, setBlacklistNotes] = useState('')
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const inactiveEmployees = useMemo(() => employees
    .map((employee, index) => ({ employee, index }))
    .filter(({ employee }) => employee.employmentStatus === 'Nonaktif' && employee.rehireEligibility === category)
    .sort((a, b) => {
      const aDate = category === 'blacklist' ? a.employee.blacklistDate ?? '' : a.employee.contractEndDate ?? ''
      const bDate = category === 'blacklist' ? b.employee.blacklistDate ?? '' : b.employee.contractEndDate ?? ''
      return bDate.localeCompare(aDate) || a.index - b.index
    })
    .map(({ employee }) => employee), [employees, category])
  const normalizedSearch = search.trim().toLocaleLowerCase('id-ID')
  const filteredEmployees = useMemo(() => inactiveEmployees.filter((employee) => [employee.name, employee.id, employee.position, employee.area, employee.terminationMethod ?? '', employee.blacklistPic ?? '', employee.accountStatus].some((value) => value.toLocaleLowerCase('id-ID').includes(normalizedSearch))), [inactiveEmployees, normalizedSearch])
  const changeEligibility = (employee: EmployeeDirectoryRecord, nextCategory: InactiveCategory) => {
    onEmployeesChange((current) => current.map((item) => item.id === employee.id ? { ...item, rehireEligibility: nextCategory } : item))
    setToast({ id: Date.now(), text: `${employee.name} berhasil dipindahkan ke ${nextCategory === 'whitelist' ? 'Whitelist' : 'Blacklist'}.` })
  }
  const toggleAccount = (employee: EmployeeDirectoryRecord) => {
    const nextStatus = employee.accountStatus === 'Aktif' ? 'Nonaktif' : 'Aktif'
    onEmployeesChange((current) => current.map((item) => item.id === employee.id ? { ...item, accountStatus: nextStatus } : item))
    setToast({ id: Date.now(), text: nextStatus === 'Aktif' ? `Akun ${employee.name} diaktifkan kembali.` : `Akun ${employee.name} dinonaktifkan.` })
  }
  const closeBlacklistDialog = () => {
    setBlacklistTarget(null)
    setBlacklistReason('')
    setBlacklistNotes('')
  }
  const confirmMoveToBlacklist = () => {
    if (!blacklistTarget || !blacklistReason) return
    const employee = blacklistTarget
    const blacklistDate = new Date().toISOString().slice(0, 10)
    onEmployeesChange((current) => current.map((item) => item.id === employee.id ? {
      ...item,
      rehireEligibility: 'blacklist',
      blacklistDate,
      blacklistReason,
      blacklistNotes: blacklistNotes.trim() || undefined,
      blacklistPic: demoCurrentActor.name,
      blacklistPicEmployeeId: employees.find((item) => item.name === demoCurrentActor.name)?.id,
    } : item))
    setToast({ id: Date.now(), text: `${employee.name} berhasil dipindahkan ke Blacklist.` })
    closeBlacklistDialog()
  }
  return <main className="content inactive-employees-page">
    <div className="page-heading inactive-employees-heading">
      <div><div className="eyebrow">ADMINISTRASI KARYAWAN</div><h1>Karyawan Nonaktif</h1><p>Data dan riwayat karyawan tetap tersedia setelah masa kerja berakhir.</p></div>
      <SegmentedTabs value={category} onChange={(value) => { setCategory(value as InactiveCategory); setSearch('') }} ariaLabel="Kategori karyawan nonaktif" className="inactive-employees-tabs" options={[{ value: 'whitelist', label: 'Whitelist' }, { value: 'blacklist', label: 'Blacklist' }]} />
    </div>
    <Surface className="inactive-employees-card">
      <div className="inactive-employees-toolbar">
        <TextField className="inactive-employees-search" leading={<Search size={18} aria-hidden="true" />} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari nama, ID, posisi, atau area" aria-label="Cari karyawan nonaktif" />
      </div>
      <SharedDataTable wrapperClassName="inactive-employees-table-wrap" dataCount={filteredEmployees.length} caption={`Karyawan nonaktif ${category}`} stickyActionColumn initialPageSize={10} minimumPageSize={10} pageSizeOptions={[10]} hidePageSizeSelector countText={(start, end, total) => `${start}–${end} dari ${total} data`} resetKey={`${category}-${normalizedSearch}`}>
        <table className={`inactive-employees-table${category === 'blacklist' ? ' inactive-employees-table--blacklist' : ''}`}>
          <thead><tr><th>Nama karyawan</th><th>Posisi terakhir</th><th>Area</th><th>Tanggal selesai bekerja</th><th>Metode terminasi</th>{category === 'whitelist' ? <th>Status Akun</th> : <th>PIC</th>}<th className="inactive-employee-action-header">Aksi</th></tr></thead>
          <tbody>{filteredEmployees.map((employee) => <tr key={employee.id}>
            <td><div className="employee-name-cell"><span className={`avatar avatar-${employee.avatarTone}`} aria-hidden="true">{employee.initials}</span><div><strong><EmployeeNameCell employeeId={employee.id} name={employee.name} /></strong><small>{employee.id}</small></div></div></td>
            <td>{employee.position}</td><td>{employee.area}</td><td>{dateLabel(employee.contractEndDate)}</td><td>{terminationMethodLabel(employee.terminationMethod)}</td>
            {category === 'whitelist' ? <td><EmployeeBadge label={employee.accountStatus === 'Aktif' ? 'Aktif' : 'Tidak Aktif'} tone={employee.accountStatus === 'Aktif' ? 'green' : 'gray'} /></td> : <td><PicNameCell employee={employees.find((pic) => pic.id === employee.blacklistPicEmployeeId) ?? employees.find((pic) => pic.name === employee.blacklistPic)} fallbackName={employee.blacklistPic ?? 'Mira Handayani'} /></td>}
            <td className="inactive-employee-action-cell"><InactiveEmployeeActions employee={employee} category={category} onView={(selected) => onNavigate(`/manajemen-manpower/daftar-karyawan/${encodeURIComponent(selected.id)}`)} onExtend={(selected) => onNavigate(`/manajemen-manpower/daftar-karyawan/${encodeURIComponent(selected.id)}/edit?from=directory`)} onActivate={toggleAccount} onDetail={setDetailEmployee} onMoveToWhitelist={setMoveTarget} onMoveToBlacklist={(selected) => { setBlacklistReason(''); setBlacklistNotes(''); setBlacklistTarget(selected) }} /></td>
          </tr>)}
          {filteredEmployees.length === 0 && <EmptyState asTableRow colSpan={7} className="empty-state--table" title={normalizedSearch ? 'Tidak ada karyawan yang cocok' : `Belum ada karyawan ${category}`} text={normalizedSearch ? 'Coba nama, ID, posisi, atau area lain.' : 'Data karyawan nonaktif akan tampil di sini. Data dan riwayat kerjanya tetap tersimpan.'} icon={<UserRoundX size={24} />} />}</tbody>
        </table>
      </SharedDataTable>
    </Surface>
    <PresenceGate show={Boolean(detailEmployee)}>{detailEmployee && <EmployeeDialogShell title="Detail Blacklist" onClose={() => setDetailEmployee(null)} footer={<footer className="onboarding-modal-footer employee-directory-modal-footer"><Button variant="outline" onClick={() => setDetailEmployee(null)}>Tutup</Button></footer>} className="employee-directory-modal inactive-blacklist-modal">
      <div className="onboarding-modal-body employee-details-body"><div className="employee-details-person"><span className={`avatar avatar-${detailEmployee.avatarTone}`} aria-hidden="true">{detailEmployee.initials}</span><div><strong>{detailEmployee.name}</strong><small>{detailEmployee.id}</small></div></div><div className="employee-details-grid"><div><span>Tanggal Blacklist</span><strong>{dateLabel(detailEmployee.blacklistDate ?? null)}</strong></div><div><span>Metode terminasi</span><strong>{terminationMethodLabel(detailEmployee.terminationMethod)}</strong></div><div><span>Alasan Blacklist</span><strong>{detailEmployee.blacklistReason ?? 'Belum ada data'}</strong></div><div><span>Catatan</span><strong>{detailEmployee.blacklistNotes ?? 'Belum ada catatan'}</strong></div></div></div>
    </EmployeeDialogShell>}</PresenceGate>
    <PresenceGate show={Boolean(moveTarget)}>{moveTarget && <div className="onboarding-modal-backdrop inactive-move-confirm-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setMoveTarget(null) }}><ConfirmationDialog className="inactive-move-confirm-dialog" icon={<ArrowRightLeft size={30} />} title="Pindahkan ke Whitelist?" description={`${moveTarget.name} (${moveTarget.id}) akan dikeluarkan dari Blacklist dan dimasukkan ke Whitelist.`} confirmLabel="Pindahkan ke Whitelist" cancelLabel="Batal" onCancel={() => setMoveTarget(null)} onClose={() => setMoveTarget(null)} onConfirm={() => { changeEligibility(moveTarget, 'whitelist'); setMoveTarget(null) }} /></div>}</PresenceGate>
    <PresenceGate show={Boolean(blacklistTarget)}>{blacklistTarget && <DialogModal title="Pindahkan ke Blacklist" onClose={closeBlacklistDialog} footer={<footer className="onboarding-modal-footer employee-directory-modal-footer"><Button variant="outline" onClick={closeBlacklistDialog}>Batal</Button><Button variant="primary" onClick={confirmMoveToBlacklist} disabled={!blacklistReason}>Pindahkan ke Blacklist</Button></footer>}>
      <div className="onboarding-modal-body employee-blacklist-move-body">
        <div className="employee-details-person"><span className={`avatar avatar-${blacklistTarget.avatarTone}`} aria-hidden="true">{blacklistTarget.initials}</span><div><strong>{blacklistTarget.name}</strong><small>{blacklistTarget.id}</small></div></div>
        <FormField label="Alasan Blacklist *"><SelectField value={blacklistReason} options={blacklistReasonOptions} onValueChange={setBlacklistReason} ariaLabel="Alasan Blacklist" placeholder="Pilih alasan blacklist" floating maxMenuHeight={260} avoidTopSelector=".employee-directory-modal .onboarding-modal-header" avoidBottomSelector=".employee-directory-modal .employee-directory-modal-footer" /></FormField>
        <FormField label="Catatan"><TextAreaField value={blacklistNotes} onChange={(event) => setBlacklistNotes(event.target.value)} placeholder="Tambahkan catatan jika diperlukan" aria-label="Catatan" rows={4} /></FormField>
      </div>
    </DialogModal>}</PresenceGate>
    <Toast message={toast} onClose={() => setToast(null)} />
  </main>
}
