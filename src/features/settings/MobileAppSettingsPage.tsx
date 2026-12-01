import { useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Edit3, MoreHorizontal, Plus, Search, X } from 'lucide-react'
import { ActionPopover, Button, DialogModal, EmptyState, MultiSelectField, Surface, TextField } from '../../components/ui'
import { SharedDataTable } from '../../components/SharedDataTable'
import type { EmployeeDirectoryRecord } from '../employees/employeeData'

const storageKey = 'fixwork-mobile-app-configurations-v1'
const mobileMenus = [
  { id: 'kehadiran', label: 'Kehadiran' },
  { id: 'cuti', label: 'Cuti' },
  { id: 'izin', label: 'Izin' },
  { id: 'lembur', label: 'Lembur' },
  { id: 'reimburse', label: 'Reimburse' },
  { id: 'kunjungan-dinas', label: 'Kunjungan Dinas' },
  { id: 'payroll', label: 'Payroll' },
  { id: 'pelatihan', label: 'Pelatihan' },
  { id: 'aset', label: 'Aset' },
] as const
type MenuId = typeof mobileMenus[number]['id']
type MenuVisibility = Record<MenuId, boolean>
type MobileAppConfiguration = {
  id: string
  position: string
  menuVisibility: MenuVisibility
  submissionPermissions: { lembur: boolean; reimburse: boolean }
  updatedAt: string
}

const defaultMenus = (): MenuVisibility => Object.fromEntries(mobileMenus.map(({ id }) => [id, true])) as MenuVisibility
const isConfiguration = (value: unknown): value is MobileAppConfiguration => {
  if (!value || typeof value !== 'object') return false
  const item = value as Partial<MobileAppConfiguration>
  const visibility = item.menuVisibility
  const permissions = item.submissionPermissions
  return typeof item.id === 'string' && typeof item.position === 'string' && Boolean(item.position.trim()) && typeof item.updatedAt === 'string'
    && Boolean(visibility) && mobileMenus.every(({ id }) => typeof visibility?.[id] === 'boolean')
    && Boolean(permissions) && typeof permissions?.lembur === 'boolean' && typeof permissions?.reimburse === 'boolean'
}
const readConfigurations = (): MobileAppConfiguration[] => {
  const serialized = window.localStorage.getItem(storageKey)
  if (!serialized) return []
  const parsed: unknown = JSON.parse(serialized)
  if (!Array.isArray(parsed) || !parsed.every(isConfiguration)) throw new Error('Format data konfigurasi tidak valid.')
  return parsed as MobileAppConfiguration[]
}
const formatUpdatedAt = (value: string) => {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Waktu tidak tersedia' : new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

export function MobileAppSettingsPage({ employees }: { employees: EmployeeDirectoryRecord[] }) {
  const [initialData] = useState(() => {
    try { return { configurations: readConfigurations(), error: '' } }
    catch { return { configurations: [] as MobileAppConfiguration[], error: 'Data konfigurasi tidak dapat dibaca. Data lokal tidak diubah; periksa penyimpanan browser atau hubungi administrator.' } }
  })
  const [configurations, setConfigurations] = useState<MobileAppConfiguration[]>(initialData.configurations)
  const [storageError, setStorageError] = useState(initialData.error)
  const [search, setSearch] = useState('')
  const [draft, setDraft] = useState<{ positions: string[]; menuVisibility: MenuVisibility } | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [formError, setFormError] = useState('')
  const actionRef = useRef<HTMLButtonElement>(null)
  const [activeAction, setActiveAction] = useState<string | null>(null)
  const positions = useMemo(() => [...new Set(employees.map((employee) => employee.position.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'id-ID')), [employees])
  const positionOptions = useMemo(() => positions.map((position) => ({ value: position, label: position, description: configurations.some((item) => item.position === position) ? 'Sudah memiliki konfigurasi' : undefined })), [positions, configurations])
  const filtered = configurations.filter((item) => `${item.position} ${mobileMenus.filter(({ id }) => item.menuVisibility?.[id]).map(({ label }) => label).join(' ')}`.toLocaleLowerCase('id-ID').includes(search.trim().toLocaleLowerCase('id-ID')))
  const enabledMenus = (visibility: MenuVisibility) => mobileMenus.filter(({ id }) => visibility[id]).map(({ label }) => label)
  const startCreate = () => { setEditingId(null); setDraft({ positions: [], menuVisibility: defaultMenus() }); setFormError(''); setConfirming(false) }
  const startEdit = (item: MobileAppConfiguration) => { setEditingId(item.id); setDraft({ positions: [item.position], menuVisibility: { ...item.menuVisibility } }); setFormError(''); setConfirming(false); setActiveAction(null) }
  const closeForm = () => { setDraft(null); setEditingId(null); setFormError(''); setConfirming(false) }
  const updateMenu = (id: MenuId, checked: boolean) => setDraft((current) => current ? { ...current, menuVisibility: { ...current.menuVisibility, [id]: checked } } : current)
  const persist = (next: MobileAppConfiguration[]) => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next))
      setConfigurations(next)
      setStorageError('')
      return true
    } catch {
      setStorageError('Konfigurasi gagal disimpan di penyimpanan browser. Perubahan belum diterapkan.')
      return false
    }
  }
  const proceedToSave = () => {
    if (!draft?.positions.length) { setFormError('Pilih minimal satu posisi sebelum menyimpan.'); return }
    const duplicates = draft.positions.filter((position) => configurations.some((item) => item.position === position && item.id !== editingId))
    if (duplicates.length) { setFormError(`Posisi berikut sudah memiliki konfigurasi: ${duplicates.join(', ')}. Hapus pilihan tersebut atau edit konfigurasi yang ada.`); return }
    setFormError('')
    if (!editingId && draft.positions.length > 1) { setConfirming(true); return }
    saveDraft()
  }
  const saveDraft = () => {
    if (!draft?.positions.length) return
    const updatedAt = new Date().toISOString()
    const selectedMenus = { ...draft.menuVisibility }
    const makeRecord = (position: string, old?: MobileAppConfiguration): MobileAppConfiguration => ({
      id: old?.id ?? (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`),
      position,
      menuVisibility: selectedMenus,
      // Kept separate from shortcut visibility so the API can authorize new submissions independently.
      submissionPermissions: { lembur: selectedMenus.lembur, reimburse: selectedMenus.reimburse },
      updatedAt,
    })
    const next = editingId
      ? configurations.map((item) => item.id === editingId ? makeRecord(draft.positions[0], item) : item)
      : [...configurations, ...draft.positions.map((position) => makeRecord(position))]
    if (persist(next)) closeForm()
  }
  const retryStorage = () => {
    try { setConfigurations(readConfigurations()); setStorageError('') }
    catch { setStorageError('Data konfigurasi tidak dapat dibaca. Data lokal tidak diubah; periksa penyimpanan browser atau hubungi administrator.') }
  }

  return <main className="content mobile-app-settings-page">
    <header className="area-heading mobile-app-settings-heading"><div><div className="eyebrow">PENGATURAN</div><h1>Mobile App</h1><p>Atur menu yang terlihat untuk setiap posisi di aplikasi karyawan.</p></div></header>
    {storageError && <div className="mobile-app-error" role="alert"><span>{storageError}</span><Button variant="outline" onClick={retryStorage}>Coba lagi</Button></div>}
    {draft ? <DialogModal title={editingId ? `Pengaturan untuk ${draft.positions[0]}` : 'Atur menu aplikasi karyawan'} onClose={closeForm} closeLabel="Tutup konfigurasi" footer={<footer className="onboarding-modal-footer employee-directory-modal-footer mobile-app-editor-footer"><Button variant="outline" onClick={closeForm}>Batal</Button><Button variant="primary" onClick={proceedToSave} disabled={!draft.positions.length || Boolean(storageError)}>{editingId ? 'Simpan perubahan' : 'Lanjutkan'}</Button></footer>}>
      <div className="onboarding-modal-body mobile-app-modal-body"><div className="mobile-app-editor-body">
        <section className="mobile-app-editor-section mobile-app-position-section"><h3>Posisi</h3><p>{editingId ? 'Edit berlaku pada satu posisi yang dipilih.' : 'Pilih satu atau beberapa posisi. Setiap posisi akan mendapat pengaturan menu yang sama.'}</p>{editingId ? <div className="mobile-app-position-selected">{draft.positions[0]}</div> : <>
          {positions.length ? <MultiSelectField className="mobile-app-position-select" value={draft.positions} options={positionOptions} onValueChange={(next) => { setDraft((current) => current ? { ...current, positions: next } : current); setFormError('') }} ariaLabel="Posisi karyawan" searchPlaceholder="Cari posisi" selectionLabel="posisi" maxMenuHeight={300} avoidBottomSelector=".mobile-app-editor-footer" forceBelow menuZIndex={1460} /> : <p className="mobile-app-position-empty">Daftar posisi belum tersedia pada data karyawan.</p>}
          <small className="mobile-app-selected-count">{draft.positions.length} posisi dipilih</small>
        </>}</section>
        <section className="mobile-app-editor-section"><h3>Menu aplikasi karyawan</h3><p>Aktif menampilkan pintasan di aplikasi mobile.</p><div className="mobile-app-menu-list">{mobileMenus.map(({ id, label }) => <div className="mobile-app-menu-toggle" key={id}><span><strong>{label}</strong></span><button type="button" role="switch" aria-checked={draft.menuVisibility[id]} aria-label={`Tampilkan menu ${label}`} className={`mobile-app-switch${draft.menuVisibility[id] ? ' is-on' : ''}`} onClick={() => updateMenu(id, !draft.menuVisibility[id])}><span /></button></div>)}</div></section>
      </div>{formError && <p className="mobile-app-form-error" role="alert">{formError}</p>}</div>
    </DialogModal> : <Surface className="mobile-app-list-card">
      <div className="mobile-app-toolbar"><TextField leading={<Search size={17} aria-hidden="true" />} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari posisi atau menu" aria-label="Cari konfigurasi posisi atau menu" /><Button variant="primary" onClick={startCreate}><Plus size={16} aria-hidden="true" />Tambah konfigurasi</Button></div>
      <div className="mobile-app-table-wrap"><SharedDataTable dataCount={filtered.length} caption="Konfigurasi menu aplikasi karyawan" stickyActionColumn><table className="mobile-app-table"><thead><tr><th>Posisi</th><th>Menu yang ditampilkan</th><th>Terakhir diperbarui</th><th className="action-cell">Aksi</th></tr></thead><tbody>{filtered.map((item) => { const menus = enabledMenus(item.menuVisibility); return <tr key={item.id}><td><strong>{item.position}</strong></td><td><div className="mobile-app-menu-summary" tabIndex={0} aria-label={`Menu aktif ${item.position}: ${menus.join(', ') || 'Tidak ada menu yang ditampilkan'}`} title={menus.join(', ') || 'Tidak ada menu yang ditampilkan'}>{menus.length ? <>{menus.slice(0, 3).map((menu) => <span key={menu}>{menu}</span>)}{menus.length > 3 && <span className="mobile-app-more" title={menus.slice(3).join(', ')}>+{menus.length - 3} lainnya</span>}</> : <em>Tidak ada menu aktif</em>}</div></td><td>{formatUpdatedAt(item.updatedAt)}</td><td className="action-cell"><Button variant="icon" aria-label={`Aksi untuk ${item.position}`} aria-expanded={activeAction === item.id} onClick={(event) => { actionRef.current = event.currentTarget; setActiveAction(activeAction === item.id ? null : item.id) }}><MoreHorizontal size={19} /></Button><ActionPopover anchorRef={actionRef} open={activeAction === item.id} label={`Aksi ${item.position}`} onClose={() => setActiveAction(null)} actions={[{ label: 'Edit konfigurasi', icon: <Edit3 size={15} />, onSelect: () => startEdit(item) }]} /></td></tr> })}{!filtered.length && <EmptyState asTableRow colSpan={4} className="empty-state--table" title={configurations.length ? 'Tidak ada konfigurasi yang cocok' : 'Belum ada konfigurasi Mobile App'} text={configurations.length ? 'Ubah kata kunci pencarian.' : 'Tambahkan konfigurasi untuk mengatur pintasan aplikasi berdasarkan posisi karyawan.'} action={!configurations.length ? <Button variant="outline" onClick={startCreate}>Tambah konfigurasi</Button> : undefined} />}</tbody></table></SharedDataTable></div>
    </Surface>}
    {confirming && draft && createPortal(<div className="mobile-app-confirm-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setConfirming(false) }}><section className="mobile-app-confirm" role="dialog" aria-modal="true" aria-labelledby="mobile-app-confirm-title"><header><div><span>KONFIRMASI</span><h2 id="mobile-app-confirm-title">Terapkan konfigurasi ke beberapa posisi?</h2><p>Setiap posisi akan disimpan sebagai konfigurasi tersendiri dengan menu yang sama.</p></div><Button variant="icon" onClick={() => setConfirming(false)} aria-label="Tutup konfirmasi"><X size={19} /></Button></header><div className="mobile-app-confirm-summary"><div><strong>Posisi dipilih ({draft.positions.length})</strong><ul>{draft.positions.map((position) => <li key={position}>{position}</li>)}</ul></div><div><strong>Menu aktif ({enabledMenus(draft.menuVisibility).length})</strong><p>{enabledMenus(draft.menuVisibility).join(', ') || 'Tidak ada menu aktif'}</p></div></div>{formError && <p className="mobile-app-form-error" role="alert">{formError}</p>}<footer><Button variant="outline" onClick={() => setConfirming(false)}>Kembali</Button><Button variant="primary" onClick={saveDraft} disabled={Boolean(storageError)}>Konfirmasi &amp; simpan</Button></footer></section></div>, document.body)}
  </main>
}
