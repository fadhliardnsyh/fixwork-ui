import { useId, useRef, useState } from 'react'
import { CalendarDays, Download, Edit3, Eraser, MoreHorizontal, Plus, Search, Trash2, Upload } from 'lucide-react'
import { ActionPopover, Button, Checkbox, DialogModal, SegmentedTabs, SelectField, Surface, TextAreaField, TextField } from '../../components/ui'
import { DatePicker } from '../../components/DatePicker'
import { DateRangePicker } from '../../components/DateRangePicker'
import { SharedDataTable } from '../../components/SharedDataTable'
import type { EmployeeDirectoryRecord } from '../employees/employeeData'
import { validateFlexibleScheduleAssignment } from './scheduleData'
import type { FlexibleScheduleAssignment, ScheduleKind, ScheduleTemplate, WeekdaySchedule } from './scheduleData'

const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']
const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`
const parseDate = (value: string) => new Date(`${value}T12:00:00`)
const formatDate = (value: string) => new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }).format(parseDate(value))
const shortDate = (date: Date) => `${dayNames[date.getDay()]}, ${String(date.getDate()).padStart(2,'0')} ${new Intl.DateTimeFormat('id-ID',{month:'short'}).format(date)}`
const scheduleTimeRange = (template: ScheduleTemplate) => template.startTime && template.endTime ? `${template.startTime}–${template.endTime}` : ''

function EmployeeCell({ employee, schedule, onEdit }: { employee: EmployeeDirectoryRecord; schedule?: ScheduleTemplate; onEdit: () => void }) {
  return <div className="schedule-employee"><span className="avatar avatar-slate">{employee.initials}</span><span className="schedule-employee-copy"><strong>{employee.name}</strong><small>{employee.id}</small></span><button className="schedule-type" style={{ '--schedule-color': schedule?.color ?? '#7c8797' } as React.CSSProperties} onClick={onEdit} title="Ubah penugasan jadwal"><i />{schedule?.kind ?? 'Belum Diatur'}</button></div>
}

function scheduleTextColor(color: string) {
  const hex = color.replace('#', '')
  if (!/^(?:[\da-f]{3}|[\da-f]{6})$/i.test(hex)) return '#344054'
  const expanded = hex.length === 3 ? [...hex].map((part) => part + part).join('') : hex
  const [red, green, blue] = [0, 2, 4].map((index) => parseInt(expanded.slice(index, index + 2), 16) / 255)
  const linear = [red, green, blue].map((channel) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
  const luminance = 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]
  return luminance > 0.179 ? '#1d2939' : '#ffffff'
}

type ScheduleCalendarItem = { id: string; name: string; color: string; kind: ScheduleKind; timeRange?: string }

function ScheduleGridCell({ items, dateLabel, employeeName, onAdd }: { items: ScheduleCalendarItem[]; dateLabel: string; employeeName: string; onAdd: () => void }) {
  const [expanded, setExpanded] = useState(false)
  if (!items.length) return <div className="schedule-cell-empty"><Button variant="icon" className="schedule-cell-add" aria-label={`Tambah jadwal ${employeeName} pada ${dateLabel}`} title={`Tambah jadwal ${employeeName} pada ${dateLabel}`} onClick={onAdd}><Plus size={19} /></Button></div>
  const visibleItems = expanded ? items : items.slice(0, 2)
  return <div className="schedule-cell-stack">{visibleItems.map((item) => <div key={item.id} className="schedule-cell-card" style={{ '--schedule-card-color': item.color, '--schedule-card-text': scheduleTextColor(item.color) } as React.CSSProperties}>
    <strong>{item.name}</strong>
    <span>{item.kind}{item.timeRange ? ` · ${item.timeRange}` : ''}</span>
  </div>)}{items.length > 2 && <button type="button" className="schedule-cell-overflow" aria-expanded={expanded} onClick={() => setExpanded((current) => !current)}>{expanded ? 'Tampilkan lebih sedikit' : `+${items.length - 2} jadwal lainnya`}</button>}</div>
}

function ScheduleTemplateRowActions({ template, onEdit, onAssign }: { template: ScheduleTemplate; onEdit: () => void; onAssign?: () => void }) {
  const anchorRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  return <div className="template-row-actions" ref={anchorRef}>
    <Button variant="icon" aria-label={`Aksi ${template.name}`} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((current) => !current)}><MoreHorizontal size={20} /></Button>
    <ActionPopover anchorRef={anchorRef} open={open} label={`Aksi ${template.name}`} onClose={() => setOpen(false)} actions={[{ label: 'Ubah', icon: <Edit3 size={15} />, onSelect: onEdit }, ...(onAssign ? [{ label: 'Assign Employee', icon: <Plus size={15} />, onSelect: onAssign }] : [])]} />
  </div>
}

function TemplateSelectedEmployees({ employeeIds, employees }: { employeeIds: string[]; employees: EmployeeDirectoryRecord[] }) {
  const selectedEmployees = employeeIds.map((id) => employees.find((employee) => employee.id === id)).filter((employee): employee is EmployeeDirectoryRecord => Boolean(employee))
  const visibleEmployees = selectedEmployees.slice(0, 3)
  const remainingEmployees = selectedEmployees.slice(3)
  const anchorRef = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const popoverId = useId()
  const filteredEmployees = remainingEmployees.filter((employee) => employee.name.toLocaleLowerCase('id-ID').includes(search.toLocaleLowerCase('id-ID')))
  if (!selectedEmployees.length) return <span className="schedule-muted">Belum ada karyawan yang dipilih</span>
  const closePopover = () => { setOpen(false); setSearch('') }
  const togglePopover = () => { setSearch(''); setOpen((current) => !current) }
  const content = <div className="template-employee-popover-content">
    <TextField className="template-employee-search" leading={<Search size={15}/>} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari nama karyawan" aria-label="Cari nama karyawan" />
    {filteredEmployees.length ? <ul className="template-employee-popover-list">{filteredEmployees.map((employee) => <li key={employee.id} title={employee.name}>{employee.name}</li>)}</ul> : <p className="template-employee-empty-search">Tidak ada nama karyawan yang cocok.</p>}
  </div>
  return <div className="template-employee-cell">
    <div className="template-employee-chips">{visibleEmployees.map((employee) => <span className="template-employee-chip" key={employee.id} title={employee.name}>{employee.name}</span>)}{remainingEmployees.length > 0 && <button ref={anchorRef} type="button" className="template-employee-more" aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? popoverId : undefined} onClick={togglePopover}>+{remainingEmployees.length} lainnya</button>}</div>
    {remainingEmployees.length > 0 && <ActionPopover id={popoverId} className="template-employee-popover" anchorRef={anchorRef} open={open} label={`Karyawan lainnya (${remainingEmployees.length})`} content={content} onClose={closePopover} />}
  </div>
}

export function SchedulePage({ employees, templates, assignments, employeeScheduleTemplateIds, onSaveAssignment, onNavigate }: { employees: EmployeeDirectoryRecord[]; templates: ScheduleTemplate[]; assignments: FlexibleScheduleAssignment[]; employeeScheduleTemplateIds: Record<string, string>; onSaveAssignment: (assignment: FlexibleScheduleAssignment) => void; onNavigate: (path: string) => void }) {
  const [dateRange, setDateRange] = useState(() => {
    const start = new Date(); start.setHours(12,0,0,0); start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
    const end = new Date(start); end.setDate(end.getDate() + 7)
    return { start: dateKey(start), end: dateKey(end) }
  })
  const [search, setSearch] = useState('')
  const [areaFilter, setAreaFilter] = useState('')
  const importRef = useRef<HTMLInputElement>(null)
  const rangeStartDate = parseDate(dateRange.start)
  const rangeEndDate = parseDate(dateRange.end)
  const rangeLength = Math.floor((rangeEndDate.getTime() - rangeStartDate.getTime()) / 86400000) + 1
  const days = rangeLength > 0 ? Array.from({length:rangeLength}, (_,i) => { const d=parseDate(dateRange.start); d.setDate(d.getDate()+i); return d }) : []
  const activeEmployees = employees.filter((employee) => employee.employmentStatus === 'Aktif')
  const areaOptions = [...new Set(activeEmployees.map((employee) => employee.area).filter(Boolean))].sort((left, right) => left.localeCompare(right, 'id-ID'))
  const shownEmployees = activeEmployees.filter((employee) => (!areaFilter || employee.area === areaFilter) && `${employee.name} ${employee.id} ${employee.department}`.toLocaleLowerCase('id-ID').includes(search.toLocaleLowerCase('id-ID')))
  const flexAssignmentFor = (id: string) => assignments.find((assignment) => assignment.employeeIds.includes(id) && templates.some((template) => template.id === assignment.templateId && template.status === 'Aktif'))
  const templateFor = (id: string) => templates.find((template) => template.kind !== 'Jadwal Fleksibel' && template.employeeIds.includes(id) && template.status === 'Aktif') ?? (flexAssignmentFor(id) ? templates.find((template) => template.id === flexAssignmentFor(id)?.templateId) : undefined)
  const [notice, setNotice] = useState('')
  const [assignmentTarget, setAssignmentTarget] = useState<{ employeeId?: string; date?: string; assignment?: FlexibleScheduleAssignment } | null>(null)
  const templatesForDay = (employeeId: string, day: Date): ScheduleCalendarItem[] => {
    const date = dateKey(day)
    const recurringItems = templates.filter((item) => item.kind !== 'Jadwal Fleksibel' && item.employeeIds.includes(employeeId) && item.status === 'Aktif' && item.effectiveDate <= date && item.workdays.includes(day.getDay())).map((item) => ({ id: item.id, name: item.name, color: item.color, kind: item.kind, timeRange: scheduleTimeRange(item) }))
    const flexibleItems = assignments.filter((assignment) => assignment.employeeIds.includes(employeeId) && assignment.workDates.includes(date) && assignment.startDate <= date && (!assignment.endDate || assignment.endDate >= date)).flatMap((assignment) => {
      const template = templates.find((item) => item.id === assignment.templateId && item.kind === 'Jadwal Fleksibel' && item.status === 'Aktif' && item.minimumRest.trim())
      return template ? [{ id: assignment.id, name: template.name, color: template.color, kind: 'Jadwal Fleksibel' as const }] : []
    })
    return [...recurringItems, ...flexibleItems]
  }
  const exportCsv = () => {
    const rows = [['Karyawan','ID',...days.map(dateKey)],...shownEmployees.map((employee) => [employee.name,employee.id,...days.map((day) => templatesForDay(employee.id, day).map((item) => `${item.name}${item.timeRange ? ` ${item.timeRange}` : ''} (${item.kind})`).join(' | '))])]
    const blob = new Blob([rows.map((row) => row.map((cell) => `"${cell.replace(/"/g,'""')}"`).join(',')).join('\n')], {type:'text/csv;charset=utf-8'})
    const href=URL.createObjectURL(blob); const link=document.createElement('a'); link.href=href; link.download='jadwal-kerja.csv'; link.click(); URL.revokeObjectURL(href); setNotice('Jadwal berhasil diekspor.')
  }
  return <main className="content schedule-page">
    <header className="page-heading schedule-heading"><div><span className="eyebrow">HR CORE</span><h1>Jadwal Kerja</h1><p>Atur jadwal kerja karyawan dan tinjau penugasannya.</p></div><div className="schedule-type-switch" role="group" aria-label="Jenis karyawan"><button type="button" aria-pressed="true">Internal</button><button type="button" disabled title="Jadwal vendor belum termasuk prototipe">Vendor</button></div></header>
    <Surface className="schedule-list-card">
      <div className="schedule-toolbar"><TextField className="schedule-search" leading={<Search size={17}/>} value={search} onChange={(event)=>setSearch(event.target.value)} placeholder="Cari karyawan atau ID" aria-label="Cari karyawan berdasarkan nama atau ID"/><div className="schedule-range-area-filters"><div className="schedule-date-control"><DateRangePicker className="schedule-range-field" value={dateRange} onChange={setDateRange} ariaLabel="Rentang tanggal jadwal"/></div><SelectField className="schedule-area-filter" value={areaFilter} options={[{value:'',label:'Semua area'},...areaOptions.map((area)=>({value:area,label:area}))]} onValueChange={setAreaFilter} ariaLabel="Filter area karyawan"/></div><div className="schedule-toolbar-actions"><input ref={importRef} type="file" accept=".csv,.xlsx,.xls" hidden onChange={(event)=>{const file=event.target.files?.[0];if(file)setNotice(`${file.name} dipilih. Impor belum terhubung di prototipe.`);event.target.value=''}}/><Button onClick={()=>importRef.current?.click()}><Upload size={16}/>Import</Button><Button onClick={exportCsv}><Download size={16}/>Export</Button><Button variant="primary" onClick={()=>onNavigate('/hr-core/jadwal-kerja/templates')}><CalendarDays size={16}/>Template Jadwal</Button></div></div>
      <SharedDataTable wrapperClassName="schedule-shared-table" dataCount={shownEmployees.length} caption="Jadwal Kerja karyawan" initialPageSize={10} minimumPageSize={10} pageSizeOptions={[10]} hidePageSizeSelector>
        <table className="schedule-grid"><caption className="sr-only">Penugasan jadwal karyawan dari {days[0] ? formatDate(dateKey(days[0])) : '—'} sampai {days[days.length - 1] ? formatDate(dateKey(days[days.length - 1])) : '—'}</caption><thead><tr><th className="schedule-sticky-col"><span>Karyawan</span><small>Penugasan jadwal</small></th>{days.map((day)=> <th key={dateKey(day)} className={dateKey(day)===dateKey(new Date())?'is-today':''}><span>{shortDate(day)}</span></th>)}</tr></thead><tbody>{shownEmployees.map((employee)=>{const schedule=templateFor(employee.id); const flexAssignment=flexAssignmentFor(employee.id);return <tr key={employee.id}><th className="schedule-sticky-col"><EmployeeCell employee={employee} schedule={schedule} onEdit={()=>schedule?.kind === 'Jadwal Fleksibel' && flexAssignment ? setAssignmentTarget({employeeId:employee.id,date:flexAssignment.startDate,assignment:flexAssignment}) : onNavigate(`/hr-core/jadwal-kerja/templates/${schedule?.id ?? 'new'}?employeeId=${encodeURIComponent(employee.id)}`)}/></th>{days.map((day)=>{const items=templatesForDay(employee.id, day); return <td key={dateKey(day)}><ScheduleGridCell items={items} dateLabel={shortDate(day)} employeeName={employee.name} onAdd={()=>setAssignmentTarget({employeeId:employee.id,date:dateKey(day)})} /></td>})}</tr>})}</tbody></table>
      </SharedDataTable>
    </Surface>
    {notice && <div className="schedule-toast" role="status">{notice}<button onClick={()=>setNotice('')} aria-label="Tutup">×</button></div>}
    {assignmentTarget && <FlexibleScheduleAssignmentModal templates={templates} employees={employees} assignments={assignments} employeeScheduleTemplateIds={employeeScheduleTemplateIds} assignment={assignmentTarget.assignment} initialEmployeeId={assignmentTarget.employeeId} initialDate={assignmentTarget.date} onClose={()=>setAssignmentTarget(null)} onSave={(assignment)=>{onSaveAssignment(assignment);setAssignmentTarget(null)}} />}
  </main>
}

export function ScheduleTemplateListPage({ templates, employees, assignments, employeeScheduleTemplateIds, onAssign, onNavigate, initialKind = 'Office Hours' }: { templates: ScheduleTemplate[]; employees: EmployeeDirectoryRecord[]; assignments: FlexibleScheduleAssignment[]; employeeScheduleTemplateIds: Record<string, string>; onAssign: (templateId: string) => void; onNavigate: (path: string) => void; initialKind?: ScheduleKind }) {
  const [kind,setKind]=useState<ScheduleKind>(initialKind); const [search,setSearch]=useState('')
  const filtered=templates.filter((item)=>item.kind===kind && `${item.name} ${item.status}`.toLocaleLowerCase('id-ID').includes(search.toLocaleLowerCase('id-ID')))
  return <main className="content schedule-page schedule-template-page"><header className="page-heading schedule-template-heading"><div><h1>Template Jadwal Kerja</h1><p>Kelola pola jadwal yang digunakan karyawan.</p></div></header>
    <SegmentedTabs className="schedule-template-tabs" value={kind} onChange={setKind} ariaLabel="Jenis template jadwal" options={[{value:'Office Hours',label:'Office Hours'},{value:'Shift',label:'Shift'},{value:'Jadwal Fleksibel',label:'Jadwal Fleksibel'}]} />
    <Surface className="schedule-list-card template-list-card"><div className="schedule-toolbar template-toolbar"><TextField className="schedule-search" leading={<Search size={17}/>} value={search} onChange={(event)=>setSearch(event.target.value)} placeholder="Cari template jadwal" aria-label="Cari template jadwal"/><Button variant="primary" onClick={()=>onNavigate(`/hr-core/jadwal-kerja/templates/new?kind=${encodeURIComponent(kind)}`)}><Plus size={17}/>Tambah Baru</Button></div><div className="template-table-wrap shared-table-scroll" role="region" aria-label="Daftar template jadwal; gulir horizontal untuk melihat semua kolom" tabIndex={0}><table className="template-table shared-data-table" data-shared-sticky-actions="true"><thead><tr><th>Nama Jadwal</th><th>Warna</th>{kind==='Jadwal Fleksibel'&&<th>Istirahat minimum</th>}<th>Tanggal Efektif</th><th>{kind==='Jadwal Fleksibel'?'Hari kerja ditentukan saat penugasan':'Jumlah Hari Kerja'}</th><th>Status</th><th>Karyawan Yang Dipilih</th><th className="template-action-cell">Aksi</th></tr></thead><tbody>{filtered.map((template)=>{const employeeIds=kind==='Jadwal Fleksibel'?[...new Set([...employees.filter((employee)=>employeeScheduleTemplateIds[employee.id]===template.id).map((employee)=>employee.id),...assignments.filter((assignment)=>assignment.templateId===template.id).flatMap((assignment)=>assignment.employeeIds)])]:template.employeeIds;return <tr key={template.id}><td><strong>{template.name}</strong>{kind==='Jadwal Fleksibel'&&<small className="schedule-template-eligibility">{employeeIds.length ? `${employeeIds.length} karyawan memenuhi kualifikasi` : 'Pilih jadwal ini pada kualifikasi karyawan'}</small>}</td><td><span className="template-color-dot" style={{background:template.color}}/></td>{kind==='Jadwal Fleksibel'&&<td>{template.minimumRest ? `${template.minimumRest} jam` : <span className="schedule-muted">Belum diisi</span>}</td>}<td>{formatDate(template.effectiveDate)}</td><td>{kind==='Jadwal Fleksibel'?'Per penugasan':`${template.workdays.length} Hari`}</td><td><span className={`template-status ${template.status==='Aktif'?'is-active':''}`}><i/>{template.status}</span></td><td className="template-employee-table-cell"><TemplateSelectedEmployees employeeIds={employeeIds} employees={employees}/></td><td className="template-action-cell"><ScheduleTemplateRowActions template={template} onEdit={()=>onNavigate(`/hr-core/jadwal-kerja/templates/${template.id}`)} onAssign={kind==='Jadwal Fleksibel'?()=>onAssign(template.id):undefined} /></td></tr>})}{!filtered.length&&<tr><td colSpan={kind==='Jadwal Fleksibel'?8:7} className="template-empty">Belum ada template {kind}.</td></tr>}</tbody></table></div><footer className="template-table-foot">{filtered.length} template</footer></Surface>
  </main>
}

export function FlexibleScheduleAssignmentModal({ templates, employees, assignments, employeeScheduleTemplateIds, assignment, initialEmployeeId, initialTemplateId, initialDate, onClose, onSave }: { templates: ScheduleTemplate[]; employees: EmployeeDirectoryRecord[]; assignments: FlexibleScheduleAssignment[]; employeeScheduleTemplateIds: Record<string, string>; assignment?: FlexibleScheduleAssignment; initialEmployeeId?: string; initialTemplateId?: string; initialDate?: string; onClose: () => void; onSave: (assignment: FlexibleScheduleAssignment) => void }) {
  const [employeeIds, setEmployeeIds] = useState<string[]>(assignment?.employeeIds ?? (initialEmployeeId ? [initialEmployeeId] : []))
  const [templateId, setTemplateId] = useState(assignment?.templateId ?? initialTemplateId ?? '')
  const [startDate, setStartDate] = useState(assignment?.startDate ?? initialDate ?? '')
  const [endDate, setEndDate] = useState(assignment?.endDate ?? '')
  const [workDates, setWorkDates] = useState<string[]>(assignment?.workDates ?? (initialDate ? [initialDate] : []))
  const [newWorkDate, setNewWorkDate] = useState('')
  const [search, setSearch] = useState('')
  const [errors, setErrors] = useState<string[]>([])
  const activeFlexTemplates = templates.filter((template) => template.kind === 'Jadwal Fleksibel' && template.status === 'Aktif' && template.minimumRest.trim() && Number.isFinite(Number(template.minimumRest)) && Number(template.minimumRest) >= 0)
  const qualifiedForTemplate = (id: string, targetTemplateId: string) => employeeScheduleTemplateIds[id] === targetTemplateId
  const employeeOptions = employees.filter((employee) => employee.employmentStatus === 'Aktif' && activeFlexTemplates.some((template) => (!templateId || template.id === templateId) && qualifiedForTemplate(employee.id, template.id)))
  const shownEmployees = employeeOptions.filter((employee) => `${employee.name} ${employee.id} ${employee.department}`.toLocaleLowerCase('id-ID').includes(search.toLocaleLowerCase('id-ID')))
  const selectedEmployees = employeeIds.map((id) => employees.find((employee) => employee.id === id)).filter((employee): employee is EmployeeDirectoryRecord => Boolean(employee))
  const eligibleTemplates = selectedEmployees.length ? activeFlexTemplates.filter((template) => selectedEmployees.every((employee) => qualifiedForTemplate(employee.id, template.id)) && (!startDate || template.effectiveDate <= startDate)) : activeFlexTemplates
  const draft: FlexibleScheduleAssignment = { id: assignment?.id ?? `flex-assignment-${Date.now()}`, templateId, employeeIds, startDate, endDate, workDates }
  const toggleEmployee = (id: string) => { setEmployeeIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]); setErrors([]) }
  const save = (event: React.FormEvent) => { event.preventDefault(); const nextErrors = validateFlexibleScheduleAssignment(draft, templates, assignments, employees, employeeIds.filter((id) => qualifiedForTemplate(id, templateId)), assignment?.id); setErrors(nextErrors); if (!nextErrors.length) onSave(draft) }
  const addWorkDate = () => { if (!newWorkDate) return; setWorkDates((current) => current.includes(newWorkDate) ? current : [...current, newWorkDate].sort()); setNewWorkDate('') }
  return <DialogModal title="Assign Jadwal Fleksibel" onClose={onClose} className="flexible-assignment-modal" footer={<><Button variant="outline" onClick={onClose}>Batal</Button><Button variant="primary" onClick={() => (document.getElementById('flexible-assignment-form') as HTMLFormElement | null)?.requestSubmit()}>Simpan Penugasan</Button></>}>
    <form id="flexible-assignment-form" className="flexible-assignment-modal-form" onSubmit={save}>
      <p className="schedule-modal-intro">Pilih karyawan yang memenuhi kualifikasi, template, rentang penugasan, dan tanggal kerjanya.</p>
      <label className="schedule-field"><span>Template Jadwal Fleksibel <b>*</b></span><SelectField value={templateId} onValueChange={(value) => { setTemplateId(value); setEmployeeIds((current) => current.filter((id) => qualifiedForTemplate(id, value))); setErrors([]) }} ariaLabel="Template Jadwal Fleksibel" placeholder="Pilih template" options={activeFlexTemplates.map((template) => ({ value: template.id, label: `${template.name} · istirahat minimum ${template.minimumRest} jam` }))} /></label>
      {!activeFlexTemplates.length && <p className="schedule-inline-warning">Belum ada Jadwal Fleksibel yang aktif dengan nilai istirahat minimum. Lengkapi template terlebih dahulu.</p>}
      <label className="schedule-field"><span>Cari karyawan</span><TextField value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari nama atau ID" aria-label="Cari karyawan" /></label>
      <div className="schedule-assignment-employee-list" role="group" aria-label="Pilih karyawan">{shownEmployees.map((employee) => <Checkbox key={employee.id} checked={employeeIds.includes(employee.id)} onChange={() => toggleEmployee(employee.id)} label={`${employee.name} · ${employee.id} · ${employee.department}`} />)}{!shownEmployees.length && <p className="schedule-inline-warning">Belum ada karyawan dengan template ini pada kualifikasi. Atur Jadwal Jam Kerja dari Struktur Organisasi.</p>}</div>
      <div className="schedule-form-grid schedule-assignment-dates"><label className="schedule-field"><span>Tanggal mulai <b>*</b></span><input type="date" value={startDate} onChange={(event) => { setStartDate(event.target.value); setErrors([]) }} required /></label><label className="schedule-field"><span>Tanggal selesai</span><input type="date" value={endDate} min={startDate || undefined} onChange={(event) => { setEndDate(event.target.value); setErrors([]) }} /><small>Kosongkan jika belum ada tanggal akhir.</small></label></div>
      <div className="schedule-assignment-workdates-heading"><div><h3>Tanggal kerja <b>*</b></h3><p>Pilih tanggal kerja yang berlaku pada penugasan ini.</p></div></div>
      <div className="flexible-workdate-add"><input type="date" value={newWorkDate} min={startDate || undefined} max={endDate || undefined} onChange={(event) => setNewWorkDate(event.target.value)} aria-label="Tanggal kerja"/><Button type="button" variant="outline" onClick={addWorkDate}><Plus size={15}/>Tambah tanggal</Button></div>
      {workDates.length ? <div className="schedule-assignment-workdates">{workDates.map((date) => <span className="flexible-workdate-chip" key={date}>{formatDate(date)}<button type="button" onClick={() => setWorkDates((current) => current.filter((item) => item !== date))} aria-label={`Hapus ${formatDate(date)}`}>×</button></span>)}</div> : <p className="schedule-inline-warning">Tambahkan satu atau lebih tanggal kerja.</p>}
      {errors.length > 0 && <ul className="schedule-assignment-errors" role="alert">{errors.map((error) => <li key={error}>{error}</li>)}</ul>}
    </form>
  </DialogModal>
}

const officeWeekdays = [{ day:1, label:'Senin' },{ day:2, label:'Selasa' },{ day:3, label:'Rabu' },{ day:4, label:'Kamis' },{ day:5, label:'Jumat' },{ day:6, label:'Sabtu' },{ day:0, label:'Minggu' }]
const emptyWeekdaySchedule = (day: number): WeekdaySchedule => ({ day, workStart:'', workEnd:'', breakStart:'', breakEnd:'', lateTolerance:'' })
type WeekdayScheduleField = Exclude<keyof WeekdaySchedule, 'day'>

function OfficeHoursTemplateEditorPage({ template, initialEmployeeId, onSave, onCancel }: { template?: ScheduleTemplate; initialEmployeeId?: string; onSave:(template:ScheduleTemplate)=>void; onCancel:()=>void }) {
  const [name,setName]=useState(template?.name ?? '')
  const [color,setColor]=useState(template?.color ?? '#1246a8')
  const [effectiveDate,setEffectiveDate]=useState(template?.effectiveDate ?? dateKey(new Date()))
  const [description,setDescription]=useState(template?.description ?? '')
  const [ignoreNationalHolidays,setIgnoreNationalHolidays]=useState(template?.ignoreNationalHolidays ?? false)
  const [ignoreCollectiveLeave,setIgnoreCollectiveLeave]=useState(template?.ignoreCollectiveLeave ?? false)
  const [weekdaySchedules,setWeekdaySchedules]=useState<WeekdaySchedule[]>(() => officeWeekdays.map(({day}) => template?.weekdaySchedules?.find((item) => item.day === day) ?? emptyWeekdaySchedule(day)))
  const updateWeekday=(day:number,field:WeekdayScheduleField,value:string)=>setWeekdaySchedules((current)=>current.map((item)=>item.day===day?{...item,[field]:value}:item))
  const clearWeekday=(day:number)=>setWeekdaySchedules((current)=>current.map((item)=>item.day===day?emptyWeekdaySchedule(day):item))
  const save=(event:React.FormEvent)=>{
    event.preventDefault()
    const populatedDays=weekdaySchedules.filter((item)=>item.workStart||item.workEnd||item.breakStart||item.breakEnd||item.lateTolerance).map((item)=>item.day)
    const workdays=populatedDays.length ? populatedDays : template && !template.weekdaySchedules ? template.workdays : []
    onSave({id:template?.id??`schedule-${Date.now()}`,kind:'Office Hours',name:name.trim(),color,effectiveDate,workdays,status:template?.status??'Aktif',employeeIds:template?.employeeIds??(initialEmployeeId?[initialEmployeeId]:[]),minimumRest:'',description:description.trim(),ignoreNationalHolidays,ignoreCollectiveLeave,weekdaySchedules})
  }
  return <main className="content schedule-page schedule-editor-page office-hours-editor-page">
    <header className="page-heading schedule-template-heading"><div><span className="eyebrow">HR CORE · JADWAL KERJA</span><h1>{template?'Ubah Template Office Hours':'Tambah Template Office Hours'}</h1><p>Atur informasi jadwal dan jam kerja untuk setiap hari.</p></div></header>
    <form className="schedule-editor-form" onSubmit={save}>
      <Surface className="schedule-form-card office-hours-form-card">
        <h2>Informasi Jadwal</h2>
        <div className="office-hours-form-grid">
          <label className="schedule-field office-hours-name-field"><span>Nama Jadwal <b>*</b></span><input value={name} onChange={(event)=>setName(event.target.value)} placeholder="Masukkan nama jadwal" required/></label>
          <label className="schedule-field"><span>Tanggal Efektif <b>*</b></span><DatePicker className="schedule-effective-date" value={effectiveDate} onChange={setEffectiveDate} ariaLabel="Tanggal efektif" required/></label>
          <label className="schedule-field"><span>Warna Jadwal <b>*</b></span><span className="schedule-color-input office-hours-color-input"><input type="color" value={color} onChange={(event)=>setColor(event.target.value)} required aria-label="Warna jadwal"/><small>{color.toUpperCase()}</small></span></label>
          <label className="schedule-field office-hours-description-field"><span>Deskripsi</span><TextAreaField value={description} onChange={(event)=>setDescription(event.target.value)} placeholder="Masukkan deskripsi" rows={3} aria-label="Deskripsi jadwal"/></label>
        </div>
        <div className="office-hours-options" aria-label="Pengaturan hari libur">
          <div className="office-hours-option"><Checkbox id="office-hours-ignore-national-holidays" checked={ignoreNationalHolidays} onChange={(event)=>setIgnoreNationalHolidays(event.target.checked)} aria-label="Abaikan Hari Libur Nasional"/><label htmlFor="office-hours-ignore-national-holidays">Abaikan Hari Libur Nasional</label></div>
          <div className="office-hours-option"><Checkbox id="office-hours-ignore-collective-leave" checked={ignoreCollectiveLeave} onChange={(event)=>setIgnoreCollectiveLeave(event.target.checked)} aria-label="Abaikan Cuti Bersama"/><label htmlFor="office-hours-ignore-collective-leave">Abaikan Cuti Bersama</label></div>
        </div>
      </Surface>
      <Surface className="schedule-form-card office-hours-days-card">
        <div className="office-hours-days-heading"><div><h2>Hari Kerja</h2><p>Atur jam kerja, istirahat, dan toleransi keterlambatan untuk setiap hari.</p></div></div>
        <div className="office-hours-table-scroll" role="region" aria-label="Tabel pengaturan Hari Kerja" tabIndex={0}>
          <table className="office-hours-weekday-table"><thead><tr><th scope="col">Hari Kerja</th><th scope="col">Jam Mulai Kerja</th><th scope="col">Jam Selesai Kerja</th><th scope="col">Jam Mulai Istirahat</th><th scope="col">Jam Selesai Istirahat</th><th scope="col">Toleransi Keterlambatan <small>(menit)</small></th><th scope="col">Aksi</th></tr></thead><tbody>{officeWeekdays.map(({day,label})=>{const row=weekdaySchedules.find((item)=>item.day===day)??emptyWeekdaySchedule(day);return <tr key={day}><th scope="row">{label}</th>{([['workStart','Jam mulai kerja'],['workEnd','Jam selesai kerja'],['breakStart','Jam mulai istirahat'],['breakEnd','Jam selesai istirahat']] as const).map(([field,ariaLabel])=><td key={field}><input className="office-hours-time-input" type="time" value={row[field]} onChange={(event)=>updateWeekday(day,field,event.target.value)} aria-label={`${ariaLabel}, ${label}`} /></td>)}<td><input className="office-hours-tolerance-input" type="number" inputMode="numeric" value={row.lateTolerance} onChange={(event)=>updateWeekday(day,'lateTolerance',event.target.value)} placeholder="Menit" aria-label={`Toleransi keterlambatan ${label}, menit`}/></td><td><Button type="button" variant="icon" className="office-hours-clear-button" aria-label={`Kosongkan jadwal ${label}`} title={`Kosongkan jadwal ${label}`} onClick={()=>clearWeekday(day)}><Eraser size={16}/></Button></td></tr>})}</tbody></table>
        </div>
      </Surface>
      <div className="schedule-editor-actions office-hours-editor-actions"><Button type="button" variant="outline" onClick={onCancel}>Batalkan</Button><Button variant="primary" type="submit">{template?'Simpan Perubahan':'Buat Jadwal'}</Button></div>
    </form>
  </main>
}

export function ScheduleTemplateEditorPage({ template, kind: kindProp, initialEmployeeId, onSave, onCancel }: { template?: ScheduleTemplate; kind?: ScheduleKind; initialEmployeeId?: string; onSave:(template:ScheduleTemplate)=>void; onCancel:()=>void }) {
  const kind = template?.kind ?? kindProp ?? 'Office Hours'
  if (kind === 'Office Hours') return <OfficeHoursTemplateEditorPage template={template} initialEmployeeId={initialEmployeeId} onSave={onSave} onCancel={onCancel}/>
  return <ScheduleLegacyTemplateEditorPage template={template} kind={kind} initialEmployeeId={initialEmployeeId} onSave={onSave} onCancel={onCancel}/>
}

function ScheduleLegacyTemplateEditorPage({ template, kind: kindProp, initialEmployeeId, onSave, onCancel }: { template?: ScheduleTemplate; kind?: ScheduleKind; initialEmployeeId?: string; onSave:(template:ScheduleTemplate)=>void; onCancel:()=>void }) {
  const kind: ScheduleKind = template?.kind ?? kindProp ?? 'Office Hours'
  const [name,setName]=useState(template?.name ?? ''); const [color,setColor]=useState(template?.color ?? '#1553b7'); const [effectiveDate,setEffectiveDate]=useState(template?.effectiveDate ?? dateKey(new Date())); const [status,setStatus]=useState<ScheduleTemplate['status']>(template?.status ?? (kind==='Jadwal Fleksibel'?'Nonaktif':'Aktif')); const [startTime,setStartTime]=useState(template?.startTime ?? ''); const [endTime,setEndTime]=useState(template?.endTime ?? '')
  const [workdays,setWorkdays]=useState<number[]>(template?.workdays ?? (kind==='Jadwal Fleksibel'?[]:[1,2,3,4,5])); const [minimumRest,setMinimumRest]=useState(template?.minimumRest ?? '')
  const [employeeIds,setEmployeeIds]=useState<string[]>(template?.employeeIds ?? (initialEmployeeId?[initialEmployeeId]:[])); const [error,setError]=useState('')
  const save=(event:React.FormEvent)=>{event.preventDefault();if(!name.trim()){setError('Nama jadwal wajib diisi.');return}if(kind!=='Jadwal Fleksibel'&&workdays.length===0){setError('Pilih setidaknya satu hari kerja.');return}if(kind!=='Jadwal Fleksibel'&&((startTime&&!endTime)||(!startTime&&endTime))){setError('Isi jam mulai dan jam selesai, atau kosongkan keduanya.');return}const rest=Number(minimumRest);if(kind==='Jadwal Fleksibel'&&(!minimumRest.trim()||!Number.isFinite(rest)||rest<0)){setError('Isi interval istirahat minimum dengan angka 0 atau lebih.');return}setError('');onSave({id:template?.id??`schedule-${Date.now()}`,kind,name:name.trim(),color,effectiveDate,workdays:kind==='Jadwal Fleksibel'?[]:workdays,status,employeeIds:kind==='Jadwal Fleksibel'?[]:employeeIds,minimumRest:kind==='Jadwal Fleksibel'?minimumRest.trim():'',...(kind!=='Jadwal Fleksibel'&&startTime?{startTime}:{}),...(kind!=='Jadwal Fleksibel'&&endTime?{endTime}:{})})}
  return <main className="content schedule-page schedule-editor-page"><header className="page-heading schedule-template-heading"><div><span className="eyebrow">HR CORE · JADWAL KERJA</span><h1>{template?'Ubah':'Tambah'} Template Jadwal</h1><p>Atur informasi dan hari kerja template jadwal.</p></div></header><form className="schedule-editor-form" onSubmit={save}>
    <Surface className="schedule-form-card"><h2>Informasi Jadwal</h2><div className="schedule-form-grid"><label className="schedule-field"><span>Nama Jadwal <b>*</b></span><input value={name} onChange={(event)=>setName(event.target.value)} placeholder="Contoh: Tim Operasional" required/></label><label className="schedule-field"><span>Warna jadwal</span><span className="schedule-color-input"><input type="color" value={color} onChange={(event)=>setColor(event.target.value)}/><small>{color.toUpperCase()}</small></span></label><label className="schedule-field"><span>Tanggal efektif <b>*</b></span><DatePicker className="schedule-effective-date" value={effectiveDate} onChange={setEffectiveDate} ariaLabel="Tanggal efektif"/></label><label className="schedule-field"><span>Status</span><SelectField className="schedule-status-select" value={status} options={[{value:'Aktif',label:'Aktif'},{value:'Nonaktif',label:'Nonaktif'}]} onValueChange={(value)=>setStatus(value as ScheduleTemplate['status'])} ariaLabel="Status jadwal"/></label>{kind!=='Jadwal Fleksibel'&&<><label className="schedule-field"><span>Jam mulai</span><input type="time" value={startTime} onChange={(event)=>setStartTime(event.target.value)}/></label><label className="schedule-field"><span>Jam selesai</span><input type="time" value={endTime} onChange={(event)=>setEndTime(event.target.value)}/></label></>}
      {kind==='Jadwal Fleksibel'&&<><label className="schedule-field schedule-rest-field"><span>Interval istirahat minimum (jam) <b>*</b></span><span className="schedule-duration-input"><input type="number" min="0" step="any" aria-label="Interval istirahat minimum (jam)" value={minimumRest} onChange={(event)=>setMinimumRest(event.target.value)} placeholder="Masukkan nilai" required/><span className="schedule-duration-unit">jam</span></span><small>Nilai wajib ditentukan Admin; tidak ada nilai bawaan.</small></label><p className="schedule-field schedule-flex-dates-note">Hari kerja tidak diatur pada template. Admin memilih setiap tanggal kerja saat membuat penugasan.</p></>}
    </div></Surface>
    {error&&<p className="schedule-form-error" role="alert">{error}</p>}
    <div className="schedule-editor-actions"><Button type="button" variant="outline" onClick={onCancel}>Batalkan</Button><Button variant="primary" type="submit">Simpan Template</Button></div>
    </form></main>
}
