import { useMemo, useRef, useState } from 'react'
import { AlignLeft, CalendarClock, CalendarDays, Check, Clock3, Edit3, MoreHorizontal, Paperclip, Search, Settings2, Upload } from 'lucide-react'
import { ActionPopover, Button, Checkbox, DialogModal, EmptyState, FormField, SegmentedTabs, Surface, TextField } from '../../components/ui'
import { SharedDataTable } from '../../components/SharedDataTable'
import { EmployeeIdentityCell } from '../employees/EmployeeMiniProfile'
import type { EmployeeDirectoryRecord } from '../employees/employeeData'
import { LeavePolicyDialog } from './LeavePolicyPage'
import { leavePermissionFields, leavePermissionTypes, readLeaveBalances, readLeavePermissionConfigs, readLeavePermissionTypeStates, readLeavePolicies, saveLeaveBalances, saveLeavePermissionConfigs, saveLeavePermissionTypeStates, saveLeavePolicies, type LeaveBalances, type LeavePermissionConfigs, type LeavePermissionTypeId, type LeavePermissionTypeStates, type LeavePolicies, type LeavePolicy } from './leavePermissionData'

type ManagementTab = 'cuti' | 'izin'

export function LeavePermissionManagementPage({ employees, onNavigate }: { employees: EmployeeDirectoryRecord[]; onNavigate: (route: string) => void }) {
  const [tab, setTab] = useState<ManagementTab>('cuti')
  const [configs, setConfigs] = useState<LeavePermissionConfigs>(readLeavePermissionConfigs)
  const [permissionTypeStates, setPermissionTypeStates] = useState<LeavePermissionTypeStates>(readLeavePermissionTypeStates)
  const [selectedType, setSelectedType] = useState<LeavePermissionTypeId>(leavePermissionTypes[0].id)
  const [draft, setDraft] = useState(() => readLeavePermissionConfigs()[leavePermissionTypes[0].id])
  const [notice, setNotice] = useState('')
  const [balances, setBalances] = useState<LeaveBalances>(readLeaveBalances)
  const [balanceSearch, setBalanceSearch] = useState('')
  const [editingEmployee, setEditingEmployee] = useState<EmployeeDirectoryRecord | null>(null)
  const [leavePolicies, setLeavePolicies] = useState<LeavePolicies>(readLeavePolicies)
  const [policyDialogOpen, setPolicyDialogOpen] = useState(false)
  const [balanceDraft, setBalanceDraft] = useState({ remainingDays: '', entitledDays: '' })
  const [balanceError, setBalanceError] = useState('')
  const [activeBalanceAction, setActiveBalanceAction] = useState<string | null>(null)
  const balanceActionRef = useRef<HTMLDivElement>(null)
  const savedDraft = configs[selectedType]
  const isDirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(savedDraft), [draft, savedDraft])
  const selectedTypeLabel = leavePermissionTypes.find(({ id }) => id === selectedType)?.label ?? ''
  const filteredEmployees = useMemo(() => {
    const query = balanceSearch.trim().toLocaleLowerCase('id-ID')
    return query ? employees.filter(({ name }) => name.toLocaleLowerCase('id-ID').includes(query)) : employees
  }, [balanceSearch, employees])

  const startBalanceEdit = (employee: EmployeeDirectoryRecord) => {
    const balance = balances[employee.id]
    setBalanceDraft({ remainingDays: String(balance?.remainingDays ?? 0), entitledDays: String(balance?.entitledDays ?? 0) })
    setBalanceError('')
    setEditingEmployee(employee)
  }
  const closeBalanceEdit = () => { setEditingEmployee(null); setBalanceError('') }
  const saveBalance = () => {
    const remainingDays = Number(balanceDraft.remainingDays)
    const entitledDays = Number(balanceDraft.entitledDays)
    if (!Number.isInteger(remainingDays) || remainingDays < 0 || !Number.isInteger(entitledDays) || entitledDays < 0) {
      setBalanceError('Masukkan jumlah hari berupa bilangan bulat nol atau lebih.')
      return
    }
    if (!editingEmployee) return
    const next = { ...balances, [editingEmployee.id]: { remainingDays, entitledDays } }
    try {
      saveLeaveBalances(next)
      setBalances(next)
      setNotice(`Saldo cuti ${editingEmployee.name} berhasil diperbarui.`)
      closeBalanceEdit()
    } catch {
      setBalanceError('Saldo belum dapat disimpan di penyimpanan prototype.')
    }
  }

  const saveLeavePolicy = (typeId: string, typeLabel: string, policy: LeavePolicy) => {
    const next = { ...leavePolicies, [typeId]: policy }
    try {
      saveLeavePolicies(next)
      setLeavePolicies(next)
      setNotice(`Kebijakan ${typeLabel} berhasil disimpan.`)
      return true
    } catch {
      return false
    }
  }

  const selectType = (nextType: LeavePermissionTypeId) => {
    if (nextType === selectedType) return
    if (isDirty) { setNotice('Simpan atau batalkan perubahan sebelum memilih jenis izin lain.'); return }
    setSelectedType(nextType)
    setDraft(configs[nextType])
    setNotice('')
  }
  const updateField = (fieldId: keyof typeof draft, patch: Partial<(typeof draft)[keyof typeof draft]>) => {
    setDraft((current) => ({ ...current, [fieldId]: { ...current[fieldId], ...patch } }))
    setNotice('')
  }
  const togglePermissionType = (typeId: LeavePermissionTypeId, active: boolean) => {
    const next = { ...permissionTypeStates, [typeId]: active }
    setPermissionTypeStates(next)
    saveLeavePermissionTypeStates(next)
  }
  const save = () => {
    const next = { ...configs, [selectedType]: draft }
    saveLeavePermissionConfigs(next)
    setConfigs(next)
    setNotice(`Konfigurasi ${selectedTypeLabel} berhasil disimpan.`)
  }
  const cancel = () => {
    setDraft(configs[selectedType])
    setNotice('Perubahan dibatalkan.')
  }

  return <main className="content leave-management-page">
    <header className="leave-management-header">
      <div className="leave-management-heading"><div className="eyebrow">HR CORE</div><h1>Manajemen Cuti dan Izin</h1><p>Kelola saldo cuti karyawan dan konfigurasi jenis izin yang tersedia.</p></div>
      <SegmentedTabs value={tab} onChange={setTab} ariaLabel="Jenis manajemen kehadiran" className="leave-management-tabs" options={[{ value: 'cuti', label: 'Cuti' }, { value: 'izin', label: 'Izin' }]} />
    </header>

    {tab === 'cuti' ? <section className="leave-balance-content" aria-label="Saldo cuti">
      <Surface className="leave-balance-surface">
        <div className="leave-balance-toolbar"><TextField className="leave-balance-search" leading={<Search size={17} aria-hidden="true" />} value={balanceSearch} onChange={(event) => setBalanceSearch(event.currentTarget.value)} placeholder="Cari nama karyawan" aria-label="Cari karyawan berdasarkan nama" /><div className="leave-balance-toolbar-actions"><Button variant="outline" onClick={() => setPolicyDialogOpen(true)}><CalendarClock size={16} />Kebijakan Cuti</Button><Button variant="outline" onClick={() => onNavigate('/hr-core/cuti-izin/cuti-spesial/new')}><Settings2 size={16} />Konfigurasi Cuti Spesial</Button><Button variant="primary" onClick={() => onNavigate('/hr-core/cuti-izin/bulk/new')}><Upload size={16} />Bulk Data Cuti</Button></div></div>
        {notice && tab === 'cuti' && <p className="leave-balance-notice" role="status">{notice}</p>}
        <div className="leave-balance-table-wrap"><SharedDataTable dataCount={filteredEmployees.length} caption="Saldo cuti seluruh karyawan" stickyActionColumn resetKey={balanceSearch}><table className="leave-balance-table"><thead><tr><th>Karyawan</th><th>Sisa / hak cuti</th><th className="action-cell">Aksi</th></tr></thead><tbody>{filteredEmployees.map((employee) => { const balance = balances[employee.id]; return <tr key={employee.id}><td><EmployeeIdentityCell employee={employee} className="leave-balance-employee" /></td><td><span className={`leave-balance-value${balance ? '' : ' is-unconfigured'}`}>{balance ? `${balance.remainingDays}/${balance.entitledDays}` : '0/0'}</span></td><td className="action-cell"><div className="leave-balance-action-control" ref={activeBalanceAction === employee.id ? balanceActionRef : undefined}><Button variant="icon" className="more-action" aria-label={`Aksi saldo cuti ${employee.name}`} aria-haspopup="menu" aria-expanded={activeBalanceAction === employee.id} onClick={() => setActiveBalanceAction(activeBalanceAction === employee.id ? null : employee.id)}><MoreHorizontal size={20} /></Button><ActionPopover anchorRef={balanceActionRef} open={activeBalanceAction === employee.id} label={`Aksi saldo cuti ${employee.name}`} onClose={() => setActiveBalanceAction(null)} actions={[{ label: 'Edit saldo', icon: <Edit3 size={15} />, onSelect: () => { startBalanceEdit(employee); setActiveBalanceAction(null) } }]} /></div></td></tr> })}{!filteredEmployees.length && <EmptyState asTableRow colSpan={3} title="Karyawan tidak ditemukan" text="Coba kata kunci nama yang lain." />}</tbody></table></SharedDataTable></div>
      </Surface>
    </section> : <section className="leave-permission-content" aria-label="Konfigurasi izin">
      <div className="leave-permission-layout">
        <Surface className="leave-permission-types">
          <h3>Jenis izin</h3>
          <div className="leave-permission-type-list" role="list" aria-label="Jenis izin yang dikonfigurasi">
            {leavePermissionTypes.map(({ id, label }) => {
              const activeCount = leavePermissionFields.filter(({ id: fieldId }) => configs[id][fieldId].active).length
              const typeActive = permissionTypeStates[id]
              return <div className={`leave-permission-type${selectedType === id ? ' is-selected' : ''}${typeActive ? '' : ' is-inactive'}`} role="listitem" key={id}><button type="button" className="leave-permission-type-select" aria-pressed={selectedType === id} onClick={() => selectType(id)}><span><strong>{label}</strong><small>{activeCount} dari {leavePermissionFields.length} field aktif</small></span></button><div className="leave-permission-type-toggle"><Checkbox className="payroll-component-status-switch" role="switch" aria-label={`${label}: ${typeActive ? 'aktif' : 'nonaktif'}`} aria-checked={typeActive} checked={typeActive} onChange={(event) => togglePermissionType(id, event.currentTarget.checked)} /></div></div>
            })}
          </div>
        </Surface>

        <Surface className="leave-permission-editor">
          <header className="leave-permission-editor-heading"><div><h3 id="leave-permission-editor-title">{selectedTypeLabel}</h3><p>Atur field aktif dan apakah setiap field wajib diisi untuk jenis izin ini.</p></div></header>
          <div className="leave-permission-fields" role="group" aria-label={`Field formulir ${selectedTypeLabel}`}>
            {leavePermissionFields.map(({ id, label, kind }) => {
              const field = draft[id]
              return <div className={`leave-permission-field${field.active ? '' : ' is-inactive'}`} key={id}>
                <div className="leave-permission-field-main"><span className="leave-permission-field-icon" aria-hidden="true">{kind === 'date' ? <CalendarDays size={16} /> : kind === 'time' ? <Clock3 size={16} /> : kind === 'note' ? <AlignLeft size={16} /> : <Paperclip size={16} />}</span><span className="leave-permission-field-copy"><strong>{label}</strong><small>{field.active ? field.required ? 'Aktif · wajib diisi' : 'Aktif · opsional' : 'Tidak ditampilkan pada formulir pengajuan'}</small></span></div>
                <div className="leave-permission-field-controls"><div className="leave-permission-active-control"><span>{field.active ? 'Aktif' : 'Nonaktif'}</span><Checkbox className="payroll-component-status-switch" role="switch" aria-label={`${label}: ${field.active ? 'aktif' : 'nonaktif'}`} aria-checked={field.active} checked={field.active} onChange={(event) => updateField(id, { active: event.currentTarget.checked, ...(!event.currentTarget.checked ? { required: false } : {}) })} /></div><div className={`leave-permission-required-control${field.active ? '' : ' is-disabled'}`}><Checkbox checked={field.active && field.required} disabled={!field.active} onChange={(event) => updateField(id, { required: event.currentTarget.checked })} aria-label={`${label}: wajib diisi`} /><span>Wajib diisi</span></div></div>
              </div>
            })}
          </div>
          <div className="leave-permission-editor-footer">
            <p className="leave-permission-rule"><Check size={15} aria-hidden="true" />Field wajib diterapkan hanya saat statusnya aktif.</p>
            <div className="leave-permission-actions"><Button variant="outline" onClick={cancel} disabled={!isDirty}>Batal</Button><Button variant="primary" onClick={save} disabled={!isDirty}>Simpan konfigurasi</Button></div>
          </div>
          {notice && <p className="leave-permission-notice" role="status">{notice}</p>}
        </Surface>
      </div>
    </section>}
    {editingEmployee && <DialogModal title={`Edit saldo cuti · ${editingEmployee.name}`} onClose={closeBalanceEdit} className="leave-balance-edit-modal" footer={<footer className="onboarding-modal-footer employee-directory-modal-footer leave-balance-edit-footer"><Button variant="outline" onClick={closeBalanceEdit}>Batal</Button><Button variant="primary" onClick={saveBalance}>Simpan saldo</Button></footer>}><div className="leave-balance-edit-body"><EmployeeIdentityCell employee={editingEmployee} className="leave-balance-edit-employee" /><p>Isi saldo tersisa dan hak cuti sesuai data karyawan.</p><div className="leave-balance-edit-fields"><FormField label="Sisa cuti"><TextField type="number" min="0" step="1" value={balanceDraft.remainingDays} onChange={(event) => { const value = event.currentTarget.value; setBalanceDraft((current) => ({ ...current, remainingDays: value })) }} /></FormField><FormField label="Hak cuti"><TextField type="number" min="0" step="1" value={balanceDraft.entitledDays} onChange={(event) => { const value = event.currentTarget.value; setBalanceDraft((current) => ({ ...current, entitledDays: value })) }} /></FormField></div>{balanceError && <p className="leave-balance-edit-error" role="alert">{balanceError}</p>}</div></DialogModal>}
    {policyDialogOpen && <LeavePolicyDialog policies={leavePolicies} onSave={saveLeavePolicy} onClose={() => setPolicyDialogOpen(false)} />}
  </main>
}
