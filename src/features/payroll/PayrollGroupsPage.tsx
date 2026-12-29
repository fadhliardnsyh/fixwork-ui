import { useEffect, useState } from 'react'
import { ArrowLeft, CircleAlert, Edit3, Plus, UsersRound } from 'lucide-react'
import { Button, Checkbox, EmptyState, FormField, SelectField, Surface } from '../../components/ui'
import { SharedDataTable } from '../../components/SharedDataTable'
import { payrollGradeMasterData, payrollPeopleDemoData, readPayrollGroups, resolvePayrollGroupEmployeeIds, savePayrollGroups } from './payrollGroupDemoData'
import type { PayrollGroupDemo } from './payrollGroupDemoData'

const baseRoute = '/compensation-benefit/konfigurasi-payroll'
const groupsRoute = `${baseRoute}/groups`
const groupPeople = payrollPeopleDemoData.map((person) => ({ ...person, grade: person.level }))
const gradeOptions = payrollGradeMasterData.map((grade) => ({ value: grade, label: grade }))
const emptyGroup = (): PayrollGroupDemo => ({ id: crypto.randomUUID(), name: '', grade: '', level: '', processor: '', employees: [], active: true })
const resolvedEmployees = (group: PayrollGroupDemo) => resolvePayrollGroupEmployeeIds(group, groupPeople)

export function PayrollGroupsPage({ route, processors, onNavigate }: { route: string; employees?: unknown[]; processors: string[]; onNavigate: (route: string) => void }) {
  const routePath = route.split('?')[0]
  const [groups, setGroups] = useState<PayrollGroupDemo[]>(readPayrollGroups)
  const [role, setRole] = useState(() => window.sessionStorage.getItem('fixwork-payroll-groups-role') ?? 'Payroll Admin')
  const editingId = routePath.match(/^\/compensation-benefit\/konfigurasi-payroll\/groups\/([^/]+)\/edit$/)?.[1]
  const isCreate = routePath === `${groupsRoute}/new`
  const existing = editingId ? groups.find((group) => group.id === decodeURIComponent(editingId)) : undefined
  const [draft, setDraft] = useState<PayrollGroupDemo>(() => existing ? { ...existing } : emptyGroup())
  const [error, setError] = useState('')
  const canEdit = role === 'Payroll Admin'
  const candidateGroups = groups.some((group) => group.id === draft.id) ? groups.map((group) => group.id === draft.id ? draft : group) : [...groups, draft]
  const duplicateGrade = draft.active && Boolean(draft.grade) && candidateGroups.some((group) => group.active && group.id !== draft.id && group.grade === draft.grade)
  const activeGroups = groups.filter((group) => group.active)
  const assignedGrades = new Set(activeGroups.map((group) => group.grade))
  const unassignedPeople = groupPeople.filter((person) => !assignedGrades.has(person.grade))

  useEffect(() => {
    setError('')
    setDraft(isCreate ? emptyGroup() : existing ? { ...existing } : emptyGroup())
  }, [routePath, groups])

  const persist = (next: PayrollGroupDemo[]) => { setGroups(next); savePayrollGroups(next) }
  const save = () => {
    setError('')
    if (!canEdit) return
    if (!gradeOptions.some((option) => option.value === draft.grade)) { setError('Pilih grade dari data grade yang tersedia.'); return }
    if (!draft.processor) { setError('Pilih HR processor default untuk Payroll Group ini.'); return }
    if (draft.active && duplicateGrade) { setError(`Payroll Group untuk grade ${draft.grade} sudah tersedia dan masih aktif. Pilih grade lain atau nonaktifkan grup tersebut terlebih dahulu.`); return }
    const savedDraft: PayrollGroupDemo = { ...draft, name: draft.grade, level: draft.grade, employees: [], positions: [], scopeMode: undefined }
    const next = groups.some((group) => group.id === draft.id) ? groups.map((group) => group.id === draft.id ? savedDraft : group) : [...groups, savedDraft]
    persist(next)
    onNavigate(groupsRoute)
  }
  const deactivate = (group: PayrollGroupDemo) => persist(groups.map((item) => item.id === group.id ? { ...item, active: false } : item))

  if (!isCreate && !existing && editingId) return <main className="content payroll-component-form-page"><Surface><EmptyState title="Payroll Group tidak ditemukan" text="Grup ini mungkin sudah dihapus atau tautannya tidak valid." action={<Button variant="outline" onClick={() => onNavigate(groupsRoute)}>Kembali ke Payroll Groups</Button>} /></Surface></main>
  if (isCreate || existing) return <main className="content payroll-component-form-page payroll-groups-page">
    <header className="payroll-component-form-heading"><div><div className="eyebrow">KOMPENSASI &amp; BENEFIT · KONFIGURASI PAYROLL</div><h1>{isCreate ? 'Tambah Payroll Group' : 'Ubah Payroll Group'}</h1><p>Grup akan mencakup otomatis karyawan dengan grade yang dipilih.</p></div></header>
    {!canEdit ? <Surface><EmptyState title="Akses terbatas" text="Hanya Payroll Admin yang dapat membuat atau mengubah Payroll Group." /></Surface> : <>
      <section className="payroll-component-form-section"><div className="payroll-component-form-grid">
        <FormField label="Grade *"><SelectField value={draft.grade} options={gradeOptions} onValueChange={(value) => { setError(''); setDraft({ ...draft, grade: value, name: value, level: value }) }} ariaLabel="Pilih grade Payroll Group" placeholder="Pilih grade" /></FormField>
        <FormField label="HR processor default *"><SelectField value={draft.processor} options={processors.map((name) => ({ value: name, label: name }))} onValueChange={(value) => setDraft({ ...draft, processor: value })} ariaLabel="HR processor default" placeholder="Pilih HR processor" /></FormField>
      </div></section>
      <section className="payroll-component-form-section payroll-group-employee-scope"><div><h2>Cakupan karyawan</h2><p>Nama grup mengikuti grade. Anggota grup ditentukan otomatis dari grade karyawan saat ini dan tidak dapat dipilih satu per satu.</p></div>
        <div className="payroll-group-scope-preview"><strong>{draft.grade || 'Grade belum dipilih'} · {draft.grade ? resolvedEmployees({ ...draft, grade: draft.grade }).length : 0} karyawan saat ini</strong><p>Hanya karyawan dengan grade yang sama persis yang disertakan.</p></div>
        {draft.active && duplicateGrade && <div className="payroll-scope-validation payroll-scope-validation--error" role="alert"><CircleAlert size={18} /><div><strong>Grade ini sudah memiliki Payroll Group aktif</strong><p>Nonaktifkan grup yang menggunakan grade ini atau pilih grade lain sebelum menyimpan.</p></div></div>}
      </section>
      <section className="payroll-component-form-section payroll-component-status-section"><div className="payroll-component-status-row"><div className="payroll-component-status-copy"><strong>Status grup</strong><p>Grup nonaktif tidak tersedia untuk run payroll baru.</p></div><div className="payroll-component-status-action"><span>{draft.active ? 'Aktif' : 'Nonaktif'}</span><Checkbox role="switch" aria-label="Status Payroll Group" aria-checked={draft.active} checked={draft.active} onChange={(event) => setDraft({ ...draft, active: event.currentTarget.checked })} /></div></div></section>
      {error && <p className="payroll-component-error" role="alert">{error}</p>}
      <footer className="payroll-component-form-footer form-action-bar performance-editor-footer"><div><Button variant="outline" onClick={() => onNavigate(groupsRoute)}><ArrowLeft size={15} />Kembali</Button></div><div><Button variant="outline" onClick={() => onNavigate(groupsRoute)}>Batal</Button><Button variant="primary" disabled={draft.active && duplicateGrade} onClick={save}>Simpan Payroll Group</Button></div></footer>
    </>}
  </main>

  return <main className="content payroll-components-content payroll-groups-page">
    <header className="payroll-components-heading"><div><div className="eyebrow">KOMPENSASI &amp; BENEFIT</div><h1>Konfigurasi Payroll</h1><p>Atur Payroll Group berdasarkan grade dan penanggung jawab HR.</p></div><label className="payroll-role-switch"><span className="form-field-label">Simulasikan peran</span><SelectField value={role} options={[{ value: 'Payroll Admin', label: 'Payroll Admin' }, { value: 'HR', label: 'HR' }]} onValueChange={(value) => { setRole(value); window.sessionStorage.setItem('fixwork-payroll-groups-role', value) }} ariaLabel="Simulasikan peran" /></label></header>
    <div className="payroll-proto-section-heading"><div className="payroll-component-form-section"><h2>Payroll Groups</h2><p>Setiap grade hanya dapat memiliki satu grup aktif.</p></div>{canEdit && <Button variant="primary" onClick={() => onNavigate(`${groupsRoute}/new`)}><Plus size={16} />Tambah Payroll Group</Button>}</div>
    {unassignedPeople.length > 0 && <div className="payroll-scope-validation payroll-scope-validation--notice"><CircleAlert size={18} /><div><strong>{unassignedPeople.length} karyawan belum masuk ke Payroll Group aktif</strong><p>{unassignedPeople.map((person) => person.name).join(', ')} tidak akan disertakan saat payroll per group dijalankan. Gunakan Run Payroll Keseluruhan untuk memproses seluruh karyawan eligible.</p></div></div>}
    {groups.length ? <Surface className="payroll-components-list"><SharedDataTable wrapperClassName="payroll-components-shared-table" dataCount={groups.length} caption="Konfigurasi Payroll Groups" stickyActionColumn><table className="payroll-components-table"><thead><tr><th>Payroll Group</th><th>Grade</th><th>Karyawan saat ini</th><th>HR processor default</th><th>Status</th><th className="action-cell">Aksi</th></tr></thead><tbody>{groups.map((group) => {
      const count = resolvedEmployees(group).length
      return <tr key={group.id}><td><strong>{group.grade || group.name}</strong></td><td>{group.grade || '—'}</td><td>{count}</td><td>{group.processor || 'Belum ditentukan'}</td><td><span className={`ui-badge ui-badge--${group.active ? 'green' : 'gray'}`}>{group.active ? 'Aktif' : 'Nonaktif'}</span></td><td className="action-cell"><div className="payroll-group-row-actions"><Button variant="outline" onClick={() => onNavigate(`${groupsRoute}/${encodeURIComponent(group.id)}/edit`)}><Edit3 size={15} />Ubah</Button>{group.active && canEdit && <Button variant="outline" onClick={() => deactivate(group)}>Nonaktifkan</Button>}</div></td></tr>
    })}</tbody></table></SharedDataTable></Surface> : <Surface><EmptyState title="Belum ada Payroll Group" text="Tambahkan grup untuk membagi karyawan ke antrean payroll terpisah." icon={<UsersRound size={26} />} /></Surface>}
    {!canEdit && <p className="payroll-permission-note">Mode baca saja. Hanya Payroll Admin yang dapat mengubah konfigurasi.</p>}
  </main>
}
