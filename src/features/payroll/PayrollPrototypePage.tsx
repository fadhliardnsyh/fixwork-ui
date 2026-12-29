import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Check, CheckCircle2, ChevronRight, CircleAlert, ClipboardList, FileCheck2, LockKeyhole, MoreHorizontal, Plus, UsersRound } from 'lucide-react'
import { ActionPopover, Button, Checkbox, EmptyState, FormField, SelectField, Surface, TextField, Toast } from '../../components/ui'
import { SharedDataTable } from '../../components/SharedDataTable'
import { payrollGroupDemoData, payrollPeopleDemoData, payrollProcessorDemoData, readPayrollGroups, resolvePayrollGroupEmployeeIds } from './payrollGroupDemoData'
import type { EmployeeDirectoryRecord } from '../employees/employeeData'

type ScopeMode = 'all-employees' | 'groups'
type WorkState = 'Draft' | 'In Progress' | 'Submitted for Review' | 'Needs Revision' | 'Approved' | 'Completed'
type PayrollPerson = { id: string; name: string; code: string; title: string; position: string; grade?: string }
type WorkGroup = { id: string; name: string; processor: string; employees: string[]; status: WorkState; history: string[]; reviewedEmployeeIds?: string[]; submittedBy?: string; returnReason?: string }
type PayrollRun = { id: string; name: string; period: string; scopeMode: ScopeMode; employeeCount: number; groupCount: number; groups: WorkGroup[]; status: 'Draft' | 'In Progress' | 'Ready to Finalize' | 'Completed'; snapshot: { createdAt: string; employeeIds: string[]; employees: PayrollPerson[]; assignments: Array<{ groupId: string; processor: string; employeeIds: string[] }> } }

const people: PayrollPerson[] = payrollPeopleDemoData.map((person) => ({ ...person, position: '', grade: person.level }))
const hrUsers = payrollProcessorDemoData
const initialGroups = payrollGroupDemoData
const statusTone = (status: string) => status === 'Completed' || status === 'Approved' ? 'green' : status === 'Needs Revision' ? 'amber' : status === 'Submitted for Review' || status === 'Ready to Finalize' ? 'blue' : 'gray'
const statusLabel = (status: string) => ({ Draft: 'Draf', 'In Progress': 'Diproses', 'Submitted for Review': 'Menunggu tinjauan', 'Needs Revision': 'Perlu koreksi', Approved: 'Disetujui', 'Ready to Finalize': 'Siap difinalisasi', Completed: 'Selesai' } as Record<string, string>)[status] ?? status
const periodLabel = (period: string) => { const [year, month] = period.split('-').map(Number); return year && month ? new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(new Date(year, month - 1, 1)) : period }

const payrollBaseRoute = '/compensation-benefit/payroll'
const payrollRunCreateRoute = `${payrollBaseRoute}/runs/new`
const payrollCurrentRunRoute = `${payrollBaseRoute}/runs/current`
const payrollRunRoute = (runId: string) => `${payrollBaseRoute}/runs/${encodeURIComponent(runId)}`
const payrollQueueRoute = (runId: string, groupId: string) => `${payrollRunRoute(runId)}/groups/${encodeURIComponent(groupId)}`
const payrollRunsStorageKey = 'fixwork.payroll.prototype.runs.v1'

const makeSampleRun = (): PayrollRun => {
  const groups: WorkGroup[] = initialGroups.filter((group) => group.active).map((group, index) => ({
    id: group.id, name: group.name, processor: group.processor, employees: [...new Set(group.employees)],
    status: index === 0 ? 'Submitted for Review' : index === 1 ? 'Needs Revision' : 'In Progress',
    history: index === 0 ? ['Dikirim untuk ditinjau · Nadia Putri'] : index === 1 ? ['Dikirim untuk ditinjau · Rizky Maulana', 'Dikembalikan untuk koreksi · Mohon tinjau kembali informasi payroll sebelum mengirim ulang.'] : ['Proses dimulai · Sari Amelia'],
    reviewedEmployeeIds: index === 0 ? [...new Set(group.employees)] : [],
    submittedBy: index === 0 ? group.processor : undefined,
    returnReason: index === 1 ? 'Mohon tinjau kembali informasi payroll sebelum mengirim ulang.' : undefined,
  }))
  const employeeIds = [...new Set(groups.flatMap((group) => group.employees))]
  return { id: 'payroll-demo-nov-2026', name: 'Payroll November 2026 · Contoh', period: '2026-11', scopeMode: 'groups', employeeCount: employeeIds.length, groupCount: groups.length, groups, status: 'In Progress', snapshot: { createdAt: '2026-11-01T00:00:00.000Z', employeeIds, employees: employeeIds.flatMap((id) => { const person = people.find((item) => item.id === id); return person ? [person] : [] }), assignments: groups.map((group) => ({ groupId: group.id, processor: group.processor, employeeIds: [...group.employees] })) } }
}

const readPayrollRuns = (): PayrollRun[] => {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(payrollRunsStorageKey) ?? '[]')
    return Array.isArray(parsed) ? (parsed as PayrollRun[]).map((run) => ({ ...run, groups: (run.groups ?? []).map((group) => ({ ...group, history: group.history ?? [], reviewedEmployeeIds: group.reviewedEmployeeIds ?? [] })) })) : []
  } catch {
    return []
  }
}

const readOrSeedPayrollRuns = () => {
  if (window.localStorage.getItem(payrollRunsStorageKey) !== null) return readPayrollRuns()
  return [makeSampleRun()]
}

export function PayrollPrototypePage({ route, employees: _employeeRecords, onNavigate }: { route: string; employees: EmployeeDirectoryRecord[]; onNavigate: (route: string) => void }) {
  const routePath = route.split('?')[0]
  const [screen, setScreen] = useState<'runs' | 'create' | 'run'>(() => routePath.startsWith(`${payrollBaseRoute}/groups`) ? 'runs' : routePath === payrollRunCreateRoute ? 'create' : 'runs')
  const [runs, setRuns] = useState<PayrollRun[]>(readOrSeedPayrollRuns)
  const [groups] = useState(readPayrollGroups)
  const groupPeople: PayrollPerson[] = useMemo(() => payrollPeopleDemoData.map((person) => ({ ...person, position: '', grade: person.level })), [])
  const allKnownPeople = useMemo(() => new Map<string, PayrollPerson>([...people, ...groupPeople].map((person): [string, PayrollPerson] => [person.id, person])), [groupPeople])
  const [selectedRunId, setSelectedRunId] = useState<string | null>(() => routePath.startsWith(`${payrollBaseRoute}/runs/`) && routePath !== payrollRunCreateRoute && routePath !== payrollCurrentRunRoute ? decodeURIComponent(routePath.slice(`${payrollBaseRoute}/runs/`.length).split('/')[0]) : null)
  const run = runs.find((item) => item.id === selectedRunId) ?? null
  const [runName, setRunName] = useState('Payroll November 2026')
  const [period, setPeriod] = useState('2026-11')
  const [role, setRole] = useState('Payroll Admin')
  const [selectedGroup, setSelectedGroup] = useState('staff')
  const [scopeMode, setScopeMode] = useState<ScopeMode>('all-employees')
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>([])
  const [allEmployeesAssignee, setAllEmployeesAssignee] = useState(hrUsers[0] ?? '')
  const [reviewConfirm, setReviewConfirm] = useState(false)
  const [returnReasonDraft, setReturnReasonDraft] = useState('')
  const [activeRunAction, setActiveRunAction] = useState<string | null>(null)
  const runActionAnchorRef = useRef<HTMLButtonElement | null>(null)
  const [error, setError] = useState('')
  const [toastMessage, setToastMessage] = useState<{ id: number; text: string } | null>(null)
  const [creatingRun, setCreatingRun] = useState(false)
  const notify = (text: string) => setToastMessage({ id: Date.now(), text })

  useEffect(() => {
    window.localStorage.setItem(payrollRunsStorageKey, JSON.stringify(runs))
  }, [runs])

  useEffect(() => {
    if (routePath.startsWith(`${payrollBaseRoute}/groups`)) { setScreen('runs'); onNavigate(payrollBaseRoute) }
    else if (routePath === payrollRunCreateRoute) setScreen('create')
    else if (routePath === payrollCurrentRunRoute) {
      if (run) setScreen('run')
      else { setScreen('runs'); onNavigate(payrollBaseRoute) }
    } else if (routePath.startsWith(`${payrollBaseRoute}/runs/`)) {
      const routeParts = routePath.slice(`${payrollBaseRoute}/runs/`.length).split('/')
      const requestedId = decodeURIComponent(routeParts[0])
      const requestedRun = runs.find((item) => item.id === requestedId)
      if (requestedRun) {
        setSelectedRunId(requestedId)
        const routeGroupId = routeParts[1] === 'groups' && routeParts[2] ? decodeURIComponent(routeParts[2]) : null
        if (routeGroupId && requestedRun.groups.some((group) => group.id === routeGroupId)) setSelectedGroup(routeGroupId)
        else if (!requestedRun.groups.some((group) => group.id === selectedGroup)) setSelectedGroup(requestedRun.groups[0]?.id ?? '')
        setScreen('run')
      }
      else { setScreen('runs'); onNavigate(payrollBaseRoute) }
    } else if (routePath === payrollBaseRoute) setScreen('runs')
  }, [routePath, runs, selectedGroup])

  const activeGroups = groups.filter((group) => group.active)
  const selectedGroups = activeGroups.filter((group) => selectedGroupIds.includes(group.id))
  const selectedMembership = useMemo(() => groupPeople.map((employee) => ({ employee, groups: selectedGroups.filter((group) => resolvePayrollGroupEmployeeIds(group, groupPeople).includes(employee.id)) })), [selectedGroupIds, groups, groupPeople])
  const overlaps = selectedMembership.filter((item) => item.groups.length > 1)
  const globallyAssigned = useMemo(() => groupPeople.map((employee) => ({ employee, groups: activeGroups.filter((group) => resolvePayrollGroupEmployeeIds(group, groupPeople).includes(employee.id)) })), [groups, groupPeople])
  const unassigned = globallyAssigned.filter((item) => item.groups.length === 0)
  const selectedGroupsWithoutProcessor = selectedGroups.filter((group) => !group.processor)
  const selectedGroupsWithoutEmployees = selectedGroups.filter((group) => resolvePayrollGroupEmployeeIds(group, groupPeople).length === 0)
  const includedGroupEmployeeIds = [...new Set(selectedGroups.flatMap((group) => resolvePayrollGroupEmployeeIds(group, groupPeople)))]
  const scopeEmployeeCount = scopeMode === 'all-employees' ? people.length : includedGroupEmployeeIds.length
  const selectedGroupEmployeeAssignments = selectedGroups.reduce((count, group) => count + resolvePayrollGroupEmployeeIds(group, groupPeople).length, 0)
  const actorGroupIds = run?.groups.filter((group) => Boolean(group.processor) && role === `HR - ${group.processor}`).map((group) => group.id) ?? []
  const visibleGroups = role === 'Payroll Admin' || role === 'Approver' ? run?.groups ?? [] : run?.groups.filter((group) => actorGroupIds.includes(group.id)) ?? []
  const routeGroupId = routePath.match(/\/groups\/([^/]+)$/)?.[1] ? decodeURIComponent(routePath.match(/\/groups\/([^/]+)$/)![1]) : null
  const totalEmployees = run?.snapshot.employeeIds.length ?? 0
  const completedGroups = run?.groups.filter((group) => ['Submitted for Review', 'Approved', 'Completed'].includes(group.status)).length ?? 0
  const allSubmitted = Boolean(run && run.groups.every((group) => group.status === 'Approved' || group.status === 'Completed'))

  const startRun = () => {
    setError(''); setToastMessage(null)
    if (!runName.trim()) { setError('Masukkan nama payroll run.'); return }
    if (scopeMode === 'groups' && selectedGroups.length === 0) { setError('Pilih minimal satu Payroll Group.'); return }
    if (scopeMode === 'groups' && overlaps.length > 0) { setError('Hapus salah satu grup yang memiliki karyawan ganda sebelum membuat payroll run.'); return }
    if (scopeMode === 'groups' && selectedGroupsWithoutEmployees.length > 0) { setError('Setiap Payroll Group yang dipilih harus mencakup minimal satu karyawan berdasarkan scope saat ini.'); return }
    if (scopeMode === 'groups' && selectedGroupsWithoutProcessor.length > 0) { setError('Lengkapi HR processor default pada setiap Payroll Group terpilih di Konfigurasi Payroll.'); return }
    setCreatingRun(true)
    window.setTimeout(() => {
      const snapshotGroups: WorkGroup[] = scopeMode === 'all-employees'
        ? [{ id: 'all-employees', name: 'Seluruh karyawan', processor: allEmployeesAssignee, employees: people.map((person) => person.id), status: 'Draft', history: [], reviewedEmployeeIds: [] }]
        : selectedGroups.map((group) => ({ id: group.id, name: group.name, processor: group.processor, employees: resolvePayrollGroupEmployeeIds(group, groupPeople), status: 'Draft', history: [], reviewedEmployeeIds: [] }))
      const employeeIds = [...new Set(snapshotGroups.flatMap((group) => group.employees))]
      const createdAt = new Date().toISOString()
      const newRun: PayrollRun = {
        id: `payroll-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        name: runName.trim(),
        period,
        scopeMode,
        employeeCount: employeeIds.length,
        groupCount: snapshotGroups.length,
        groups: snapshotGroups,
        status: 'Draft',
        snapshot: {
          createdAt,
          employeeIds,
          employees: employeeIds.flatMap((id) => { const person = allKnownPeople.get(id); return person ? [person] : [] }),
          assignments: snapshotGroups.map((group) => ({ groupId: group.id, processor: group.processor, employeeIds: [...group.employees] })),
        },
      }
      setRuns((current) => [newRun, ...current])
      setSelectedRunId(newRun.id)
      setScreen('run')
      onNavigate(payrollRunRoute(newRun.id))
      setSelectedGroup(snapshotGroups[0]?.id ?? '')
      setRole('Payroll Admin')
      setReviewConfirm(false)
      notify('Payroll run dibuat dengan cakupan dan penanggung jawab HR dari data prototipe.')
      setCreatingRun(false)
    }, 450)
  }

  const changeGroupStatus = (groupId: string, status: WorkState, note?: string) => {
    if (!run) return
    setRuns((current) => current.map((item) => {
      if (item.id !== run.id) return item
      const updated = item.groups.map((group) => group.id === groupId ? { ...group, status, submittedBy: status === 'Submitted for Review' ? role.replace(/^HR - /, '') : group.submittedBy, returnReason: status === 'Needs Revision' ? note : status === 'Submitted for Review' ? undefined : group.returnReason, history: [...group.history, `${status} · ${role}${note ? ` · ${note}` : ''}`] } : group)
      const parentStatus = updated.every((group) => group.status === 'Approved' || group.status === 'Completed') ? 'Ready to Finalize' : updated.some((group) => group.status !== 'Draft') ? 'In Progress' : 'Draft'
      return { ...item, groups: updated, status: item.status === 'Completed' ? 'Completed' : parentStatus }
    }))
    setReturnReasonDraft('')
  }

  const toggleEmployeeReviewed = (groupId: string, employeeId: string) => {
    if (!run) return
    setRuns((current) => current.map((item) => item.id !== run.id ? item : { ...item, groups: item.groups.map((group) => group.id !== groupId ? group : { ...group, reviewedEmployeeIds: group.reviewedEmployeeIds?.includes(employeeId) ? group.reviewedEmployeeIds.filter((id) => id !== employeeId) : [...(group.reviewedEmployeeIds ?? []), employeeId] }) }))
  }

  const employee = (id: string) => allKnownPeople.get(id)
  const openCreateRun = () => { if (role !== 'Payroll Admin') { setError('Akses ditolak. Hanya Payroll Admin yang dapat membuat payroll run.'); return } setError(''); setToastMessage(null); onNavigate(payrollRunCreateRoute) }
  const openRun = (runId: string) => { setError(''); setToastMessage(null); setSelectedRunId(runId); setScreen('run'); setSelectedGroup(runs.find((item) => item.id === runId)?.groups[0]?.id ?? ''); setReviewConfirm(false); setReturnReasonDraft(''); onNavigate(payrollRunRoute(runId)) }
  const openQueue = (groupId: string) => { setSelectedGroup(groupId); setReturnReasonDraft(''); onNavigate(run ? payrollQueueRoute(run.id, groupId) : payrollBaseRoute) }

  return <main className={`content payroll-prototype-page${screen === 'create' ? ' payroll-run-create-page payroll-component-form-page' : ''}`}>
    {screen === 'create' ? <header className="payroll-component-form-heading payroll-run-create-heading"><div><div className="eyebrow">KOMPENSASI &amp; BENEFIT</div><h1>Buat Payroll Run</h1><p>Atur periode dan pilih metode pemrosesan payroll.</p></div><div className="payroll-proto-tools"><label className="payroll-role-switch"><span className="form-field-label">Simulasikan peran</span><SelectField value={role} options={[{ value: 'Payroll Admin', label: 'Payroll Admin' }, { value: 'Approver', label: 'Approver' }, ...hrUsers.map((name) => ({ value: name, label: `HR - ${name}` }))]} onValueChange={setRole} ariaLabel="Simulasikan peran" /></label></div></header> : <header className="page-heading payroll-components-heading payroll-proto-heading"><div><div className="eyebrow">KOMPENSASI &amp; BENEFIT</div><h1>{screen === 'run' && run ? run.name : 'Payroll'}</h1><p>{screen === 'run' && run ? `${periodLabel(run.period)} · ${run.scopeMode === 'all-employees' ? 'Run Payroll Keseluruhan' : 'Run Payroll per Group'}` : 'Kelola proses payroll dan tinjau status run.'}</p></div>
      <div className="payroll-proto-tools payroll-run-nav-tools"><label className="payroll-role-switch"><span className="form-field-label">Simulasikan peran</span><SelectField value={role} options={[{ value: 'Payroll Admin', label: 'Payroll Admin' }, { value: 'Approver', label: 'Approver' }, ...hrUsers.map((name) => ({ value: name, label: `HR - ${name}` }))]} onValueChange={setRole} ariaLabel="Simulasikan peran" /></label></div></header>}
    {screen === 'runs' && <div className="payroll-proto-section-heading"><div className="payroll-component-form-section"><h2>Riwayat payroll run</h2><p>Run payroll yang dibuat akan muncul di sini.</p></div>{role === 'Payroll Admin' && <Button variant="primary" onClick={openCreateRun}><Plus size={16} />Buat Payroll Run</Button>}</div>}
    {error && <p className="payroll-component-error" role="alert">{error}</p>}
    <Toast message={toastMessage} onClose={() => setToastMessage(null)} />

    {screen === 'runs' && <>
      {runs.length > 0 ? <Surface className="payroll-run-history"><SharedDataTable wrapperClassName="payroll-runs-table-scroll" dataCount={runs.length} caption="Riwayat payroll run" stickyActionColumn hidePaginationWhenSinglePage><table className="payroll-runs-table"><thead><tr><th>Nama payroll run</th><th>Periode payroll</th><th>Karyawan</th><th>Metode</th><th>Status</th><th className="action-cell">Aksi</th></tr></thead><tbody>{runs.map((item) => <tr key={item.id}><td><Button variant="ghost" className="payroll-run-name-link" onClick={() => openRun(item.id)}>{item.name}</Button></td><td>{periodLabel(item.period)}</td><td>{item.employeeCount} karyawan</td><td>{item.scopeMode === 'all-employees' ? 'Run Payroll Keseluruhan' : `Run Payroll per Group · ${item.groupCount} grup`}</td><td><span className={`ui-badge ui-badge--${statusTone(item.status)}`}>{item.status}</span></td><td className="action-cell"><Button variant="icon" aria-label={`Aksi payroll run ${item.name}`} aria-haspopup="menu" aria-expanded={activeRunAction === item.id} onClick={(event) => { runActionAnchorRef.current = event.currentTarget; setActiveRunAction(activeRunAction === item.id ? null : item.id) }}><MoreHorizontal size={20} /></Button><ActionPopover anchorRef={runActionAnchorRef} open={activeRunAction === item.id} label={`Aksi payroll run ${item.name}`} onClose={() => setActiveRunAction(null)} actions={[{ label: item.status === 'Completed' ? 'Lihat ringkasan run' : 'Lanjutkan payroll run', icon: <ChevronRight size={15} />, onSelect: () => openRun(item.id) }]} /></td></tr>)}</tbody></table></SharedDataTable></Surface> : <Surface className="payroll-run-empty"><EmptyState title="Belum ada payroll run" text="Buat payroll run untuk meninjau dan memproses cakupan karyawan." icon={<ClipboardList size={27} />} /></Surface>}
    </>}

    {screen === 'create' && role !== 'Payroll Admin' && <Surface className="payroll-run-empty"><EmptyState title="Akses ditolak" text="Hanya Payroll Admin yang dapat membuat payroll run." icon={<LockKeyhole size={27} />} /></Surface>}
    {screen === 'create' && role === 'Payroll Admin' && <>
      <section className="payroll-component-form-section payroll-run-setup-section">
        <h2>Detail payroll run</h2>
        <p>Tentukan nama dan periode payroll sebelum meninjau cakupan karyawan.</p>
        <div className="payroll-component-form-grid">
          <FormField label="Nama payroll run *"><TextField value={runName} onChange={(event) => setRunName(event.target.value)} placeholder="Contoh: Payroll November 2026" /></FormField>
          <FormField label="Periode payroll *"><SelectField value={period} options={[{ value: '2026-11', label: 'November 2026 (1-30 Nov)' }, { value: '2026-12', label: 'Desember 2026 (1-31 Des)' }, { value: '2027-01', label: 'Januari 2027 (1-31 Jan)' }]} onValueChange={setPeriod} ariaLabel="Periode payroll" /></FormField>
        </div>
      </section>
      <section className="payroll-component-form-section payroll-run-scope-section">
        <div className="payroll-scope-heading">
          <div className="payroll-component-form-section"><h2>Metode pemrosesan payroll</h2><p>Pilih cara karyawan dibagi untuk payroll periode ini. Pilihan tersedia untuk semua ukuran perusahaan.</p></div>
          <span className="ui-badge ui-badge--gray">{scopeEmployeeCount} {scopeMode === 'groups' ? 'karyawan unik' : 'karyawan eligible'}</span>
        </div>
        <fieldset className="payroll-scope-mode-options"><legend className="form-field-label">Pilih metode</legend><Button className={`payroll-scope-mode-option${scopeMode === 'all-employees' ? ' is-selected' : ''}`} variant="outline" aria-pressed={scopeMode === 'all-employees'} onClick={() => { setScopeMode('all-employees'); setError('') }}><span className="payroll-scope-mode-radio" aria-hidden="true">{scopeMode === 'all-employees' && <span />}</span><span><strong>Run Payroll Keseluruhan</strong><small>Proses semua {people.length} karyawan yang eligible dalam satu run dan satu antrean. Pilihan praktis untuk perusahaan kecil atau startup.</small></span></Button><Button className={`payroll-scope-mode-option${scopeMode === 'groups' ? ' is-selected' : ''}`} variant="outline" aria-pressed={scopeMode === 'groups'} onClick={() => { setScopeMode('groups'); setError('') }}><span className="payroll-scope-mode-radio" aria-hidden="true">{scopeMode === 'groups' && <span />}</span><span><strong>Run Payroll per Group</strong><small>Pilih Payroll Group yang akan diproses. Tiap grup memiliki antrean dan HR processor sendiri; cocok untuk organisasi korporat besar.</small></span></Button></fieldset>
        {scopeMode === 'all-employees' ? <div className="payroll-scope-summary payroll-scope-summary--all"><div className="payroll-scope-summary-icon"><UsersRound size={19} /></div><div><strong>{people.length} karyawan eligible otomatis disertakan</strong><p>Cakupan ini hanya-baca: semua karyawan eligible masuk ke satu payroll run dan satu antrean. Tidak perlu memilih karyawan; Payroll Group tidak digunakan.</p></div><label className="payroll-group-select-processor payroll-all-processor"><span>HR processor</span><SelectField value={allEmployeesAssignee} options={hrUsers.map((name) => ({ value: name, label: name }))} onValueChange={setAllEmployeesAssignee} ariaLabel="HR processor untuk seluruh karyawan" placeholder="Pilih HR processor" /></label></div> : <>
          {activeGroups.length ? <div className="payroll-group-select-list">{activeGroups.map((group) => {
            const selected = selectedGroupIds.includes(group.id)
            return <article className={`payroll-group-select-card${selected ? ' is-selected' : ''}`} key={group.id}>
              <Checkbox checked={selected} aria-label={`Pilih grup ${group.name}`} onChange={() => { setSelectedGroupIds((current) => selected ? current.filter((id) => id !== group.id) : [...current, group.id]); setError('') }} />
              <div className="payroll-group-select-main"><strong>{group.name}</strong><span>{resolvePayrollGroupEmployeeIds(group, groupPeople).length} karyawan</span></div>
              <div className="payroll-group-select-processor"><span>HR processor · dari konfigurasi</span><strong>{group.processor || 'Belum ditentukan'}</strong></div>
            </article>
          })}</div> : <Surface className="payroll-run-empty"><EmptyState title="Belum ada Payroll Group aktif" text="Buat Payroll Group beserta cakupan karyawan dan HR processor default di Konfigurasi Payroll." action={<Button variant="outline" onClick={() => onNavigate('/compensation-benefit/konfigurasi-payroll')}>Buka Konfigurasi Payroll</Button>} icon={<UsersRound size={27} />} /></Surface>}
          {selectedGroups.length > 0 && <div className="payroll-scope-summary"><div className="payroll-scope-summary-icon"><CheckCircle2 size={19} /></div><div><strong>{scopeEmployeeCount} karyawan unik · {selectedGroupEmployeeAssignments} keanggotaan grup · {selectedGroups.length} antrean kerja</strong><p>{selectedGroups.map((group) => `${group.name} · HR processor: ${group.processor || 'Belum ditentukan'}`).join(' | ')}</p></div></div>}
          {overlaps.length > 0 && <div className="payroll-scope-validation payroll-scope-validation--error" role="alert"><CircleAlert size={18} /><div><strong>Karyawan terdaftar di lebih dari satu grup yang dipilih</strong><ul>{overlaps.map(({ employee: person, groups: assigned }) => <li key={person.id}>{person.name}: {assigned.map((group) => group.name).join(' dan ')}</li>)}</ul><p>Hapus salah satu grup yang tercantum agar karyawan tidak masuk ke beberapa antrean.</p></div></div>}
          {selectedGroupsWithoutEmployees.length > 0 && <div className="payroll-scope-validation payroll-scope-validation--error" role="alert"><CircleAlert size={18} /><div><strong>Grup yang dipilih belum memiliki karyawan dalam scope saat ini</strong><p>{selectedGroupsWithoutEmployees.map((group) => group.name).join(', ')} tidak dapat dijalankan sampai cakupan posisi atau karyawan diperbarui di Konfigurasi Payroll.</p></div></div>}
          {unassigned.length > 0 && activeGroups.length > 0 && <div className="payroll-scope-validation payroll-scope-validation--notice"><CircleAlert size={18} /><div><strong>{unassigned.length} karyawan belum memiliki Payroll Group aktif</strong><p>{unassigned.map(({ employee: person }) => person.name).join(', ')} tidak termasuk dalam cakupan grup yang dipilih. Atur cakupan grup di Konfigurasi Payroll jika karyawan ini perlu diproses per group.</p></div></div>}
          {selectedGroupsWithoutProcessor.length > 0 && <div className="payroll-scope-validation payroll-scope-validation--notice"><CircleAlert size={18} /><div><strong>HR processor default belum tersedia</strong><p>{selectedGroupsWithoutProcessor.map((group) => group.name).join(', ')} belum memiliki processor di Konfigurasi Payroll. Lengkapi pengaturan grup sebelum membuat run.</p></div></div>}
        </>}
        <div className="payroll-scope-confirmation"><strong>Ringkasan konfirmasi</strong><span>{scopeMode === 'all-employees' ? `${people.length} karyawan eligible otomatis masuk ke satu payroll run dan satu antrean oleh ${allEmployeesAssignee || 'HR processor yang dipilih'}.` : selectedGroups.length === 0 ? 'Pilih minimal satu Payroll Group untuk melanjutkan.' : overlaps.length > 0 ? `${scopeEmployeeCount} karyawan unik memiliki ${selectedGroupEmployeeAssignments} keanggotaan grup. Selesaikan karyawan yang tercantum ganda sebelum melanjutkan.` : `${scopeEmployeeCount} karyawan unik akan diproses dalam satu payroll run dengan ${selectedGroups.length} antrean kerja. ${unassigned.length ? `${unassigned.length} karyawan tanpa grup tidak termasuk dalam cakupan ini.` : ''}`}</span></div>
        <footer className="payroll-component-form-footer form-action-bar performance-editor-footer payroll-run-create-footer"><div><Button variant="outline" onClick={() => onNavigate(payrollBaseRoute)}>Batal</Button><Button variant="primary" disabled={creatingRun || (scopeMode === 'groups' && (!selectedGroups.length || overlaps.length > 0 || selectedGroupsWithoutEmployees.length > 0 || selectedGroupsWithoutProcessor.length > 0))} onClick={startRun}>{creatingRun ? 'Membuat payroll run...' : 'Konfirmasi cakupan dan buat run'} {!creatingRun && <ArrowRight size={16} />}</Button></div></footer>
      </section>
    </>}
      {screen === 'run' && run && <><div className="payroll-run-overview"><section className="payroll-run-metrics" aria-label="Status dan metrik payroll run"><Surface className="payroll-run-status-card"><span>Status payroll run</span><span className={`ui-badge ui-badge--${statusTone(run.status)}`}>{statusLabel(run.status)}</span></Surface><Surface className="payroll-run-stat-card"><strong>{run.employeeCount}</strong><span>{run.scopeMode === 'all-employees' ? 'Karyawan eligible' : 'Karyawan unik'}</span></Surface><Surface className="payroll-run-stat-card"><strong>{run.groupCount}</strong><span>Antrean kerja</span></Surface><Surface className="payroll-run-stat-card"><strong>{completedGroups}/{run.groupCount}</strong><span>Terkirim atau disetujui</span></Surface></section>
      <Surface className="payroll-run-snapshot"><strong>Ringkasan payroll run</strong><div className="payroll-run-snapshot-details"><span>{periodLabel(run.period)}</span><span>{run.scopeMode === 'all-employees' ? 'Run Payroll Keseluruhan' : 'Run Payroll per Group'}</span><span>{run.employeeCount} karyawan · {run.groupCount} antrean dalam satu run</span></div></Surface></div>
      <div className="payroll-proto-section-heading"><div className="payroll-component-form-section"><h2>Antrean kerja</h2><p>{run.scopeMode === 'all-employees' ? 'Seluruh karyawan diproses bersama dalam satu antrean.' : 'Setiap Payroll Group terpilih memiliki antrean dan HR processor sendiri.'}</p></div>{(role === 'Payroll Admin' || role === 'Approver') && <span className="ui-badge ui-badge--gray">{run.groupCount} antrean dalam satu payroll run</span>}</div>
      <div className="payroll-queue-layout"><section className="payroll-queue-list">{visibleGroups.map((group) => <button className={`payroll-queue-item ${selectedGroup === group.id ? 'selected' : ''}`} key={group.id} onClick={() => openQueue(group.id)} aria-current={selectedGroup === group.id ? 'true' : undefined}><div className="payroll-queue-content"><div className="payroll-queue-item-heading"><strong>{group.name}</strong><span className={`ui-badge ui-badge--${statusTone(group.status)}`}>{statusLabel(group.status)}</span></div><span className="payroll-queue-item-meta">{group.employees.length} karyawan</span><span className="payroll-queue-item-meta">Penanggung jawab HR: {group.processor || 'Belum ditentukan'}</span></div><ChevronRight size={16} /></button>)}{role !== 'Payroll Admin' && role !== 'Approver' && <div className="payroll-permission-note"><LockKeyhole size={15} />Anda hanya dapat membuka antrean yang ditugaskan kepada Anda. Antrean tanpa penanggung jawab HR yang ditentukan tidak tersedia untuk peran HR.</div>}</section>
      <Surface className="payroll-queue-detail">{(() => { if (routeGroupId && !visibleGroups.some((item) => item.id === routeGroupId)) return <EmptyState title="Akses antrean dibatasi" text="Peran ini tidak memiliki penugasan ke grup tersebut. Status run tersedia, tetapi data karyawan dan payroll grup tidak ditampilkan." icon={<LockKeyhole size={27} />} />; const group = visibleGroups.find((item) => item.id === (routeGroupId ?? selectedGroup)) ?? visibleGroups[0]; if (!group) return <EmptyState title="Akses dibatasi" text="Tidak ada antrean yang ditugaskan kepada peran ini. Status run tetap terlihat, detail karyawan tidak tersedia." icon={<LockKeyhole size={27} />} />; return <><header className="payroll-queue-detail-heading"><div><div className="eyebrow">ANTREAN KERJA</div><h3>{group.name}</h3><p>{group.employees.length} karyawan · {group.processor ? `Penanggung jawab HR: ${group.processor}` : 'Penanggung jawab HR belum ditentukan'}</p></div><span className={`ui-badge ui-badge--${statusTone(group.status)}`}>{statusLabel(group.status)}</span><Button variant="outline" onClick={() => onNavigate(payrollRunRoute(run.id))}>Ringkasan run</Button></header>
        {group.returnReason && role === `HR - ${group.processor}` && <div className="payroll-scope-validation payroll-scope-validation--notice" role="status"><CircleAlert size={18} /><div><strong>{run.scopeMode === 'groups' ? 'Grup' : 'Antrean'} dikembalikan untuk koreksi</strong><p>Alasan reviewer: {group.returnReason}</p></div></div>}
        <SharedDataTable wrapperClassName="payroll-components-shared-table" dataCount={group.employees.length} caption={run.scopeMode === 'groups' ? `Karyawan grup ${group.name}` : 'Seluruh karyawan eligible'} stickyActionColumn><table className="payroll-components-table"><thead><tr><th>Karyawan</th><th>Status tinjauan</th><th className="action-cell">Aksi</th></tr></thead><tbody>{group.employees.map((id) => employee(id)).filter(Boolean).map((person) => { const reviewed = group.reviewedEmployeeIds?.includes(person!.id) ?? false; return <tr key={person!.id}><td><div className="employee-name-cell"><span className="avatar avatar-organic" aria-hidden="true">{person!.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}</span><div><strong>{person!.name}</strong><small>{person!.code} · {person!.title}</small></div></div></td><td>{reviewed ? <span className="ui-badge ui-badge--green">Ditinjau</span> : <span className="ui-badge ui-badge--gray">Belum ditinjau</span>}</td><td className="action-cell">{role === `HR - ${group.processor}` && group.status !== 'Submitted for Review' && group.status !== 'Approved' && group.status !== 'Completed' && <Button variant={reviewed ? 'outline' : 'primary'} onClick={() => toggleEmployeeReviewed(group.id, person!.id)}>{reviewed ? 'Batalkan tinjauan' : 'Tandai ditinjau'}</Button>}</td></tr>})}{group.employees.length === 0 && <EmptyState asTableRow colSpan={3} title="Belum ada karyawan" text="Karyawan yang masuk ke antrean akan tampil di sini." />}</tbody></table></SharedDataTable>
        {role === `HR - ${group.processor}` && group.status !== 'Submitted for Review' && group.status !== 'Approved' && group.status !== 'Completed' && group.employees.some((id) => !group.reviewedEmployeeIds?.includes(id)) && <p className="payroll-component-method-help">Tinjau seluruh {group.employees.length} data karyawan sebelum mengirim antrean untuk ditinjau. Belum ditinjau: {group.employees.filter((id) => !group.reviewedEmployeeIds?.includes(id)).length}.</p>}
        <footer className="payroll-queue-actions">{Boolean(group.processor) && role === `HR - ${group.processor}` && group.status !== 'Submitted for Review' && group.status !== 'Approved' && group.status !== 'Completed' && <><Button variant="outline" onClick={() => changeGroupStatus(group.id, 'In Progress')}>Mulai proses</Button><Button variant="primary" disabled={group.employees.some((id) => !group.reviewedEmployeeIds?.includes(id))} onClick={() => changeGroupStatus(group.id, 'Submitted for Review')}>Kirim untuk ditinjau <ArrowRight size={15} /></Button></>}
          {(role === 'Approver' || role === 'Payroll Admin') && group.status === 'Submitted for Review' && <div className="payroll-review-actions"><FormField label="Alasan koreksi (wajib jika dikembalikan)"><TextField value={returnReasonDraft} onChange={(event) => setReturnReasonDraft(event.target.value)} placeholder="Jelaskan perbaikan yang diperlukan" /></FormField><div><Button variant="outline" disabled={!returnReasonDraft.trim()} onClick={() => changeGroupStatus(group.id, 'Needs Revision', returnReasonDraft.trim())}>Kembalikan untuk koreksi</Button><Button variant="primary" onClick={() => changeGroupStatus(group.id, 'Approved', 'Disetujui oleh reviewer')}>Setujui {run.scopeMode === 'groups' ? 'grup' : 'antrean'} <Check size={15} /></Button></div></div>}
          {group.status === 'Approved' && <span className="payroll-completed-label"><CheckCircle2 size={16} />{run.scopeMode === 'groups' ? 'Grup disetujui' : 'Antrean disetujui'}</span>}
          {group.status === 'Completed' && <span className="payroll-completed-label"><CheckCircle2 size={16} />Antrean selesai</span>}</footer>
      </> })()}</Surface></div>
      {(role === 'Payroll Admin' || role === 'Approver') && <Surface className="payroll-finalize-card"><div><div className="payroll-finalize-icon"><FileCheck2 size={18} /></div><div><strong>{run.status === 'Completed' ? 'Ringkasan payroll selesai' : 'Review payroll gabungan'}</strong><p>{allSubmitted ? 'Semua antrean disetujui. Tinjau cakupan run sebelum finalisasi.' : `${run.groups.filter((group) => group.status !== 'Approved' && group.status !== 'Completed').length} antrean belum disetujui. Run belum dapat difinalisasi.`}</p></div></div>{!allSubmitted ? <Button variant="primary" disabled>Finalisasi run</Button> : run.status === 'Completed' ? <span className="ui-badge ui-badge--green">Selesai</span> : !reviewConfirm ? <Button variant="outline" onClick={() => setReviewConfirm(true)}>Tinjau ringkasan <ArrowRight size={15} /></Button> : <div className="payroll-confirm-finalize"><div className="payroll-final-summary"><strong>{run.employeeCount} karyawan · {run.groupCount} antrean</strong><span>{run.scopeMode === 'all-employees' ? 'Semua karyawan eligible diproses bersama dalam satu antrean.' : 'Karyawan tercantum satu kali dalam snapshot cakupan.'}</span>{run.groups.map((group) => <span key={group.id}>{run.scopeMode === 'all-employees' ? `${group.employees.length} karyawan` : group.name} · {group.employees.length} karyawan · HR processor: {group.processor || 'Belum ditentukan'} · {statusLabel(group.status)}</span>)}<span>Validasi payroll dan nilai perhitungan belum tersedia pada modul payroll run prototype.</span></div><Button variant="primary" onClick={() => { setRuns((current) => current.map((item) => item.id === run.id ? { ...item, status: 'Completed', groups: item.groups.map((group) => ({ ...group, status: 'Completed', history: [...group.history, `Selesai · ${role}`] })) } : item)); setReviewConfirm(false); notify('Payroll run dan seluruh antrean selesai.') }}>Konfirmasi finalisasi</Button></div>}</Surface>}
      {run.status === 'Completed' && <Surface className="payroll-completed-banner"><CheckCircle2 size={21} /><div><strong>Payroll run selesai</strong><p>{run.name} · {totalEmployees} karyawan · {run.groupCount} antrean selesai.</p><span>Ringkasan nilai payroll belum tersedia karena prototipe ini belum memiliki kalkulasi payroll run. Status slip gaji: belum tersedia di data prototipe.</span></div></Surface>}
    </>}
  </main>
}
