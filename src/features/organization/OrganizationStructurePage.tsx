import { useMemo, useState } from 'react'
import { Search, UserRound } from 'lucide-react'
import { SelectField, Surface, TextField } from '../../components/ui'
import type { EmployeeDirectoryRecord } from '../employees/employeeData'
import { assessmentDepartments, assessmentDirectoryEmployees, assessmentTeams } from '../performance-assessments/assessmentData'
import type { ScheduleKind } from '../schedule/scheduleData'

type Props = { employees: EmployeeDirectoryRecord[]; employeeScheduleCategories: Record<string, ScheduleKind>; onQualificationChange: (employeeId: string, category: ScheduleKind | '') => void }

export function OrganizationStructurePage({ employees, employeeScheduleCategories, onQualificationChange }: Props) {
  const [selectedId, setSelectedId] = useState('EMP-0102')
  const [tab, setTab] = useState<'Struktur' | 'Kualifikasi'>('Struktur')
  const [search, setSearch] = useState('')
  const assessmentEmployee = assessmentDirectoryEmployees.find((employee) => employee.id === selectedId)
  const selected = employees.find((employee) => employee.id === selectedId)
  const people = useMemo(() => assessmentDirectoryEmployees.filter((person) => `${person.name} ${person.id} ${person.position}`.toLocaleLowerCase('id-ID').includes(search.toLocaleLowerCase('id-ID'))), [search])
  const scheduleCategoryOptions = [{ value: 'Office Hours', label: 'Office Hours' }, { value: 'Shift', label: 'Shift' }, { value: 'Jadwal Fleksibel', label: 'Jadwal Fleksibel' }]
  const team = assessmentTeams.find((item) => item.id === assessmentEmployee?.teamId)
  const department = assessmentDepartments.find((item) => item.id === assessmentEmployee?.departmentId)
  const manager = assessmentDirectoryEmployees.find((item) => item.id === assessmentEmployee?.managerId)
  return <main className="content organization-page">
    <header className="page-heading"><div><span className="eyebrow">PERUSAHAAN</span><h1>Struktur Organisasi</h1><p>Pilih karyawan pada bagan untuk melihat dan mengubah informasi posisinya.</p></div></header>
    <div className="organization-layout">
      <Surface className="organization-chart-panel">
        <div className="organization-panel-heading"><div><h2>Bagan organisasi</h2><p>{assessmentDirectoryEmployees.length} karyawan</p></div><TextField className="organization-search" leading={<Search size={16}/>} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari karyawan" aria-label="Cari karyawan di bagan" /></div>
        <div className="organization-teams">{assessmentTeams.map((item) => {
          const teamPeople = people.filter((person) => person.teamId === item.id)
          if (!teamPeople.length) return null
          const roots = teamPeople.filter((person) => !person.managerId || !teamPeople.some((candidate) => candidate.id === person.managerId))
          return <section className="organization-team" key={item.id}><h3>{item.name}</h3><div className="organization-root-nodes">{roots.map((root) => {
            const reports = teamPeople.filter((person) => person.managerId === root.id)
            return <div className="organization-reporting-group" key={root.id}><EmployeeNode person={root} employee={employees.find((employee) => employee.id === root.id)} category={employeeScheduleCategories[root.id]} selected={root.id === selectedId} onSelect={() => { setSelectedId(root.id); setTab('Struktur') }} />{reports.length > 0 && <div className="organization-reporting-children">{reports.map((person) => <EmployeeNode key={person.id} person={person} employee={employees.find((employee) => employee.id === person.id)} category={employeeScheduleCategories[person.id]} selected={person.id === selectedId} onSelect={() => { setSelectedId(person.id); setTab('Struktur') }} />)}</div>}</div>
          })}</div></section>
        })}</div>
      </Surface>
      <Surface className="organization-editor-panel">
        {selected && assessmentEmployee ? <>
          <header className="organization-selected-employee"><span className="avatar avatar-slate">{selected.initials}</span><div><h2>{selected.name}</h2><p>{selected.id} · {selected.position}</p></div></header>
          <div className="organization-tabs" role="tablist" aria-label="Informasi karyawan"><button type="button" role="tab" aria-selected={tab === 'Struktur'} onClick={() => setTab('Struktur')}>Struktur</button><button type="button" role="tab" aria-selected={tab === 'Kualifikasi'} onClick={() => setTab('Kualifikasi')}>Kualifikasi</button></div>
          {tab === 'Struktur' ? <div className="organization-structure-details"><h3>Posisi dan pelaporan</h3><InfoRow label="Posisi" value={assessmentEmployee.position}/><InfoRow label="Tim" value={team?.name ?? assessmentEmployee.teamId}/><InfoRow label="Departemen" value={department?.name ?? assessmentEmployee.departmentId}/><InfoRow label="Atasan langsung" value={manager?.name ?? 'Tidak ada'}/><p className="organization-hint">Bagan menggunakan data contoh yang tersedia pada prototipe HRMS.</p></div> : <div className="organization-qualification"><h3>Kualifikasi</h3><p>Tentukan kategori jadwal kerja untuk karyawan ini.</p><label className="schedule-field"><span>Jadwal Jam Kerja</span><SelectField value={employeeScheduleCategories[selected.id] ?? ''} options={scheduleCategoryOptions} onValueChange={(value) => onQualificationChange(selected.id, value as ScheduleKind | '')} ariaLabel="Jadwal Jam Kerja" placeholder="Pilih Jadwal Jam Kerja" /></label><small>Template tertentu dipilih pada halaman jadwal kerja saat Admin menambahkan jadwal.</small></div>}
        </> : <div className="organization-no-selection"><UserRound size={24}/><strong>Pilih karyawan di bagan</strong><span>Detail posisi dan kualifikasi akan muncul di sini.</span></div>}
      </Surface>
    </div>
  </main>
}

function EmployeeNode({ person, employee, category, selected, onSelect }: { person: typeof assessmentDirectoryEmployees[number]; employee?: EmployeeDirectoryRecord; category?: ScheduleKind; selected: boolean; onSelect: () => void }) {
  return <button type="button" className={`organization-employee-node${selected ? ' is-selected' : ''}`} aria-pressed={selected} onClick={onSelect}><span className="avatar avatar-slate">{employee?.initials ?? person.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}</span><span><strong>{person.name}</strong><small>{person.position} · {person.id}</small>{category && <small className="organization-schedule-chip">{category}</small>}</span><span className="organization-node-edit">Edit</span></button>
}

function InfoRow({ label, value }: { label: string; value: string }) { return <div className="organization-info-row"><span>{label}</span><strong>{value}</strong></div> }
