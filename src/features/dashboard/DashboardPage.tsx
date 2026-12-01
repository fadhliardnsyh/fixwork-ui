import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { AlertTriangle, ArrowRight, Cake, CheckCheck, ChevronLeft, ChevronRight, Clock3, FileClock, MoreHorizontal, Pencil, Search, UserRoundX, UsersRound } from 'lucide-react'
import { ActionPopover, Button, DialogModal, EmptyState, SegmentedTabs, SelectField, Surface, TextField } from '../../components/ui'
import type { ActionPopoverItem, SelectOption } from '../../components/ui'
import { SharedDataTable } from '../../components/SharedDataTable'
import { getIssuedPOId } from '../purchase-orders/issuedPurchaseOrders'
import type { IssuedPurchaseOrder, POContextRole } from '../purchase-orders/issuedPurchaseOrders'
import type { Candidate } from '../candidates/types'
import type { AssessmentCycle, AssessmentTask } from '../performance-assessments/types'
import { taskIsComplete } from '../performance-assessments/assessmentData'
import type { EmployeeDirectoryRecord } from '../employees/employeeData'
import { EmployeeIdentityCell } from '../employees/EmployeeMiniProfile'
import { getNationalHolidaysForDate, hasNationalHolidayYear } from './nationalHolidays'

type DashboardPageProps = { employees: EmployeeDirectoryRecord[]; candidates: Candidate[]; assessments: AssessmentCycle[]; purchaseOrders: IssuedPurchaseOrder[]; actorName: string; actorId?: string; poRole: POContextRole; onNavigate: (path: string) => void; onViewEmployee: (employeeId: string) => void }
type ContractTab = 'contract' | 'pension'
type TodoType = 'purchase-order' | 'interview' | 'candidate-review' | 'assessment' | 'cuti' | 'izin' | 'lembur' | 'employee-request'
type TodoFilter = 'all' | TodoType
type TodoItem = { id: string; type: TodoType; title: string; person: string; detail: string; dueDate?: string; contextDate?: string; status?: string; route: string; action: string }
type CalendarSchedule = { date: string; title: string; time?: string }
const TODO_PAGE_SIZE = 5

const parseDate = (value: string) => new Date(`${value}T12:00:00`)
const formatDate = (value: string | null, options: Intl.DateTimeFormatOptions = { day: '2-digit', month: 'short', year: 'numeric' }) => value ? parseDate(value).toLocaleDateString('id-ID', options) : '—'
const dayDistance = (value: string, today: Date) => Math.ceil((parseDate(value).getTime() - new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()) / 86400000)
const isContractExpiringWithin30Days = (employee: EmployeeDirectoryRecord, today: Date) => employee.employmentStatus === 'Aktif' && Boolean(employee.contractEndDate) && dayDistance(employee.contractEndDate!, today) >= 0 && dayDistance(employee.contractEndDate!, today) <= 30
const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

// No schedule service is wired into the current app; this array stays empty until a real source is connected.
const calendarSchedules: CalendarSchedule[] = []

function CalendarDateDetails({ date, employees, schedules, onClose, onMonthChange }: { date: Date; employees: EmployeeDirectoryRecord[]; schedules: CalendarSchedule[]; onClose: () => void; onMonthChange: (offset: number) => void }) {
  const selectedKey = dateKey(date)
  const birthdays = employees.filter((employee) => employee.employmentStatus === 'Aktif' && (() => { const birthday = parseDate(employee.birthDate); return birthday.getMonth() === date.getMonth() && birthday.getDate() === date.getDate() })())
  const contractEndings = employees.filter((employee) => employee.employmentStatus === 'Aktif' && employee.contractEndDate === selectedKey)
  const daySchedules = schedules.filter((schedule) => schedule.date === selectedKey)
  const dayHolidays = getNationalHolidaysForDate(selectedKey)
  const isSunday = date.getDay() === 0
  const heading = date.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  const section = (title: string, icon: ReactNode, entries: string[], empty: string, sourceUnavailable = false) => <section className="dashboard-date-section"><h3>{icon}{title}</h3>{entries.length ? <ul>{entries.map((entry, index) => <li key={`${entry}-${index}`}>{entry}</li>)}</ul> : <p className="dashboard-date-empty">{sourceUnavailable ? `${empty} (sumber data belum tersedia)` : empty}</p>}</section>
  return <DialogModal title={heading} onClose={onClose} className="dashboard-date-modal">
    <div className="dashboard-date-modal-nav"><Button variant="outline" aria-label="Bulan sebelumnya" onClick={() => onMonthChange(-1)}><ChevronLeft size={16} />Bulan sebelumnya</Button><Button variant="outline" aria-label="Bulan berikutnya" onClick={() => onMonthChange(1)}>Bulan berikutnya<ChevronRight size={16} /></Button></div>
    <div className="dashboard-date-modal-body">
      {isSunday && <p className="dashboard-date-sunday">Hari Minggu</p>}
      {section('Ulang tahun', <Cake size={16} />, birthdays.map((employee) => employee.name), 'Tidak ada ulang tahun pada tanggal ini.')}
      {section('Jadwal', <Clock3 size={16} />, daySchedules.map((schedule) => `${schedule.time ? `${schedule.time} · ` : ''}${schedule.title}`), 'Tidak ada jadwal pada tanggal ini.', true)}
      {section('Hari libur nasional', <span className="dashboard-holiday-icon" aria-hidden="true">●</span>, dayHolidays.map((holiday) => holiday.name), hasNationalHolidayYear(date.getFullYear()) ? 'Tidak ada hari libur nasional pada tanggal ini.' : `Data hari libur nasional untuk ${date.getFullYear()} belum tersedia.`)}
      {section('Akhir kontrak', <AlertTriangle size={16} />, contractEndings.map((employee) => employee.name), 'Tidak ada kontrak karyawan yang berakhir pada tanggal ini.')}
    </div>
  </DialogModal>
}

function DashboardCalendar({ employees }: { employees: EmployeeDirectoryRecord[] }) {
  const [month, setMonth] = useState(() => { const today = new Date(); return new Date(today.getFullYear(), today.getMonth(), 1) })
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)
  const today = new Date()
  const year = month.getFullYear(), monthIndex = month.getMonth()
  const firstDay = new Date(year, monthIndex, 1)
  const start = new Date(year, monthIndex, 1 - firstDay.getDay())
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
  const dates = Array.from({ length: Math.ceil((firstDay.getDay() + daysInMonth) / 7) * 7 }, (_, index) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + index))
  const birthdaysToday = employees.filter((employee) => employee.employmentStatus === 'Aktif' && (() => { const date = parseDate(employee.birthDate); return date.getMonth() === today.getMonth() && date.getDate() === today.getDate() })())
  const navigateMonth = (offset: number) => {
    const nextMonth = new Date(year, monthIndex + offset, 1)
    setMonth(nextMonth)
    setSelectedDate((current) => {
      if (!current) return current
      const day = Math.min(current.getDate(), new Date(nextMonth.getFullYear(), nextMonth.getMonth() + 1, 0).getDate())
      return new Date(nextMonth.getFullYear(), nextMonth.getMonth(), day)
    })
  }
  return <Surface className="dashboard-calendar">
    <div className="dashboard-calendar-heading"><Button variant="icon" aria-label="Bulan sebelumnya" onClick={() => navigateMonth(-1)}><ChevronLeft size={18} /></Button><h2>{month.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}</h2><Button variant="icon" aria-label="Bulan berikutnya" onClick={() => navigateMonth(1)}><ChevronRight size={18} /></Button></div>
    <div className="dashboard-calendar-grid" role="grid" aria-label={`Kalender ${month.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}`}>
      {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map((day, index) => <span role="columnheader" className={`dashboard-calendar-weekday${index === 0 ? ' is-sunday' : ''}`} key={day}>{day}</span>)}
      {dates.map((date) => {
        const sameMonth = date.getMonth() === monthIndex
        const isToday = date.toDateString() === today.toDateString()
        const birthdayCount = employees.filter((employee) => employee.employmentStatus === 'Aktif' && (() => { const birth = parseDate(employee.birthDate); return birth.getMonth() === date.getMonth() && birth.getDate() === date.getDate() })()).length
        const holidayName = getNationalHolidaysForDate(dateKey(date))[0]?.name
        const contractCount = employees.filter((employee) => employee.employmentStatus === 'Aktif' && employee.contractEndDate === dateKey(date)).length
        const statuses = [date.getDay() === 0 ? 'Hari Minggu' : '', birthdayCount ? `${birthdayCount} ulang tahun` : '', contractCount ? `${contractCount} kontrak berakhir` : '', holidayName ? `Hari libur nasional: ${holidayName}` : ''].filter(Boolean)
        const accessibleLabel = [date.toLocaleDateString('id-ID', { dateStyle: 'full' }), ...statuses].join('. ')
        const isSunday = date.getDay() === 0
        const isHoliday = Boolean(holidayName)
        return <div role="gridcell" key={date.toISOString()}><button type="button" aria-label={accessibleLabel} aria-current={isToday ? 'date' : undefined} title={accessibleLabel} className={`dashboard-calendar-day${sameMonth ? '' : ' is-outside'}${isToday ? ' is-today' : ''}${isSunday ? ' is-sunday' : ''}${isHoliday ? ' is-holiday' : ''}`} onClick={() => { setSelectedDate(date); if (!sameMonth) setMonth(new Date(date.getFullYear(), date.getMonth(), 1)) }}><span>{date.getDate()}</span><span className="dashboard-calendar-indicators" aria-hidden="true">{isHoliday && <i className="has-holiday" />}{birthdayCount > 0 && <i className="has-birthday" />}{contractCount > 0 && <i className="has-contract" />}</span></button></div>
      })}
    </div>
    <div className="dashboard-calendar-summaries"><div className="dashboard-summary dashboard-summary--birthday"><Cake size={15} /><span>{birthdaysToday.length ? `${birthdaysToday.length} ulang tahun hari ini` : 'Tidak ada yang berulang tahun hari ini'}</span></div><div className="dashboard-summary dashboard-summary--schedule"><Clock3 size={15} /><span>Data jadwal belum tersedia</span></div></div>
    <div className="dashboard-calendar-legend"><span><i className="has-birthday" />Ulang tahun</span><span><i className="has-contract" />Kontrak berakhir</span><span><i className="has-holiday" />Libur nasional</span></div>
    {selectedDate && <CalendarDateDetails date={selectedDate} employees={employees} schedules={calendarSchedules} onClose={() => setSelectedDate(null)} onMonthChange={navigateMonth} />}
  </Surface>
}

function ContractActionMenu({ employee, onViewEmployee }: { employee: EmployeeDirectoryRecord; onViewEmployee: (employeeId: string) => void }) {
  const [open, setOpen] = useState(false)
  const anchorRef = useRef<HTMLDivElement>(null)
  const actions: ActionPopoverItem[] = [
    { label: 'Perpanjang kontrak', icon: <Pencil size={16} />, onSelect: () => onViewEmployee(employee.id) },
    // The prototype has no end-contract workflow; keep the requested option visible without mutating employee data.
    { label: 'Akhiri kontrak', icon: <UserRoundX size={16} />, disabled: true, onSelect: () => undefined },
  ]
  return <div className="dashboard-contract-action-control" ref={anchorRef}>
    <Button variant="icon" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-haspopup="menu" aria-label={`Aksi kontrak ${employee.name}`}><MoreHorizontal size={19} /></Button>
    <ActionPopover open={open} anchorRef={anchorRef} label={`Aksi kontrak ${employee.name}`} onClose={() => setOpen(false)} actions={actions} />
  </div>
}

function ContractMonitor({ employees, onViewEmployee }: { employees: EmployeeDirectoryRecord[]; onViewEmployee: (employeeId: string) => void }) {
  const [tab, setTab] = useState<ContractTab>('contract')
  const today = new Date()
  const rows = useMemo(() => employees.filter((employee) => employee.employmentStatus === 'Aktif' && (tab === 'contract' ? employee.contractEndDate && dayDistance(employee.contractEndDate, today) >= 0 : employee.retirementTargetDate && dayDistance(employee.retirementTargetDate, today) >= 0)).sort((a, b) => ((tab === 'contract' ? a.contractEndDate : a.retirementTargetDate) ?? '').localeCompare((tab === 'contract' ? b.contractEndDate : b.retirementTargetDate) ?? '')), [employees, tab])
  return <Surface className="dashboard-contract-panel">
    <header className="dashboard-panel-header dashboard-widget-header"><div className="dashboard-widget-heading"><span className="dashboard-widget-icon" aria-hidden="true"><FileClock size={18} /></span><div className="dashboard-widget-heading-copy"><h2>Monitoring Kontrak &amp; Pensiun Karyawan</h2><p>Pantau masa kontrak dan target pensiun karyawan.</p></div></div><SegmentedTabs value={tab} onChange={setTab} ariaLabel="Jenis monitoring karyawan" variant="pill" className="dashboard-tabs" options={[{ value: 'contract', label: 'Kontrak' }, { value: 'pension', label: 'Pensiun' }]} /></header>
    <SharedDataTable wrapperClassName="dashboard-contract-table-shell" dataCount={rows.length} resetKey={tab} caption={tab === 'contract' ? 'Monitoring kontrak karyawan' : 'Monitoring pensiun karyawan'} minimumPageSize={5} initialPageSize={5} pageSizeOptions={[5]} hidePageSizeSelector stickyActionColumn>
      <table className="dashboard-contract-table"><thead><tr><th>Nama Karyawan</th><th>Join Date</th><th>{tab === 'contract' ? 'Masa Berlaku Kontrak' : 'Target Pensiun'}</th><th>{tab === 'contract' ? 'Tanggal Selesai Kontrak' : 'Tanggal Target Pensiun'}</th><th>Aksi</th></tr></thead><tbody>{rows.length ? rows.map((employee) => { const endDate = tab === 'contract' ? employee.contractEndDate : employee.retirementTargetDate; const days = endDate ? dayDistance(endDate, today) : 0; const expiringSoon = tab === 'contract' && isContractExpiringWithin30Days(employee, today); return <tr key={employee.id}><td><EmployeeIdentityCell employee={employee} className="dashboard-employee-cell" /></td><td>{formatDate(employee.joinDate)}</td><td>{tab === 'contract' ? <span className={`dashboard-expiry${expiringSoon ? ' is-soon' : ''}`}>{expiringSoon && <AlertTriangle size={14} />}{days === 0 ? 'Berakhir hari ini' : `${days} hari lagi`}</span> : formatDate(endDate)}</td><td>{formatDate(endDate)}</td><td><ContractActionMenu employee={employee} onViewEmployee={onViewEmployee} /></td></tr> }) : <EmptyState asTableRow colSpan={5} className="empty-state--compact" title={tab === 'contract' ? 'Tidak ada kontrak mendekati akhir' : 'Belum ada target pensiun'} text={tab === 'contract' ? 'Karyawan dengan kontrak aktif akan tampil di sini.' : 'Target pensiun karyawan yang tercatat akan tampil di sini.'} />}</tbody></table>
    </SharedDataTable>
  </Surface>
}

const todoTypeLabels: Record<TodoType, string> = { 'purchase-order': 'Purchase Order', interview: 'Interview', 'candidate-review': 'Review kandidat', assessment: 'Penilaian', cuti: 'Cuti', izin: 'Izin', lembur: 'Lembur', 'employee-request': 'Permintaan Karyawan' }
const todoDateLabel = (value: string) => parseDate(value).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
function TodoPanel({ candidates, assessments, purchaseOrders, employees, actorName, actorId, poRole, onNavigate, onOverdueCountChange }: Pick<DashboardPageProps, 'candidates' | 'assessments' | 'purchaseOrders' | 'employees' | 'actorName' | 'actorId' | 'poRole' | 'onNavigate'> & { onOverdueCountChange: (count: number) => void }) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<TodoFilter>('all')
  const [currentPage, setCurrentPage] = useState(0)
  const todayKey = dateKey(new Date())
  const queue = useMemo(() => {
    const candidateTasks: TodoItem[] = candidates.flatMap((candidate) => candidate.applications.filter((application) => application.status === 'Pending' && (/interview/i.test(application.stage) || /review/i.test(application.stage))).map((application) => {
      const interview = /interview/i.test(application.stage)
      const reviewStage = application.stage.replace(/^review\s*/i, '').trim()
      return { id: `candidate-${candidate.id}-${application.id}`, type: interview ? 'interview' : 'candidate-review', title: interview ? `Tindak lanjuti ${application.stage}` : reviewStage ? `Tinjau kandidat · ${reviewStage}` : 'Tinjau kandidat', person: candidate.name, detail: application.job, route: `/manajemen-kandidat/${candidate.id}`, action: 'Buka kandidat' }
    }))

    const approvalTasks: TodoItem[] = purchaseOrders.flatMap((order) => {
      const assignedToActor = order.status === 'In Approval' && (order.statusContext ?? '').toLocaleLowerCase('id-ID').includes(actorName.toLocaleLowerCase('id-ID'))
      const clientAction = poRole === 'Client' && (assignedToActor || order.status === 'Vendor Revision' || order.status === 'Pending Client Confirmation')
      const vendorAction = poRole === 'Vendor' && order.status === 'Pending Vendor Response'
      if (!clientAction && !vendorAction) return []
      const isRevision = order.status === 'Vendor Revision'
      const vendorResponse = order.status === 'Pending Vendor Response'
      const title = isRevision ? 'Tinjau revisi Vendor' : order.status === 'Pending Client Confirmation' ? 'Konfirmasi komitmen PO' : vendorResponse ? 'Persetujuan PO oleh Vendor' : 'Persetujuan internal PO'
      return [{ id: `po-${getIssuedPOId(order)}`, type: 'purchase-order', title, person: order.vendor, detail: `${getIssuedPOId(order)} · ${order.area}`, contextDate: order.requiredDate ? `Tanggal dibutuhkan ${todoDateLabel(order.requiredDate)}` : undefined, status: isRevision ? 'Perlu ditinjau' : 'Menunggu tindakan', route: `/purchase-orders/${encodeURIComponent(getIssuedPOId(order))}?direction=${poRole === 'Vendor' ? 'received' : 'issued'}&tab=Ringkasan`, action: isRevision || vendorResponse ? 'Tinjau PO' : 'Buka PO' }]
    })

    const assessmentTasks: TodoItem[] = []
    assessments.forEach((cycle) => {
      cycle.tasks.forEach((task: AssessmentTask) => {
        const target = employees.find((employee) => employee.id === task.targetId)
        const activeReviewerTask = cycle.status === 'Aktif' && task.reviewerId === actorId && (task.status === 'Menunggu' || task.status === 'Dalam Proses')
        const returnedToCurrentEmployee = task.targetId === actorId && task.status === 'Dikembalikan'
        if (!actorId || taskIsComplete(task.status) || (!activeReviewerTask && !returnedToCurrentEmployee)) return
        const statusLabel = returnedToCurrentEmployee ? 'Perlu diperbaiki' : task.status === 'Dalam Proses' ? 'Sedang dikerjakan' : 'Belum dimulai'
        assessmentTasks.push({ id: `assessment-${cycle.id}-${task.id}`, type: 'assessment', title: returnedToCurrentEmployee ? `Perbaiki ${task.assessmentTemplateName}` : `Isi ${task.assessmentTemplateName}`, person: target?.name ?? task.targetId, detail: cycle.name, dueDate: task.dueDate, status: statusLabel, route: `/performa/penilaian/${encodeURIComponent(cycle.id)}/tasks/${encodeURIComponent(task.id)}`, action: 'Buka penilaian' })
      })
      if (cycle.resultStatus === 'Menunggu HR') cycle.tasks.filter((task) => task.assessmentTemplateSnapshot.componentType === 'Self-assessment' && taskIsComplete(task.status) && task.selfAssessmentHrEvaluation?.status !== 'Submitted').forEach((task) => {
        assessmentTasks.push({ id: `assessment-hr-${cycle.id}-${task.id}`, type: 'assessment', title: 'Tinjau Self-assessment', person: employees.find((employee) => employee.id === task.targetId)?.name ?? task.targetId, detail: cycle.name, dueDate: task.dueDate, status: 'Menunggu review HR', route: `/performa/penilaian/${encodeURIComponent(cycle.id)}/hr-review/${encodeURIComponent(task.id)}`, action: 'Tinjau penilaian' })
      })
    })

    return [...approvalTasks, ...candidateTasks, ...assessmentTasks].sort((a, b) => {
      const aOverdue = Boolean(a.dueDate && a.dueDate < todayKey)
      const bOverdue = Boolean(b.dueDate && b.dueDate < todayKey)
      if (aOverdue !== bOverdue) return aOverdue ? -1 : 1
      if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate)
      if (a.dueDate) return -1
      if (b.dueDate) return 1
      return a.title.localeCompare(b.title, 'id-ID')
    })
  }, [actorId, actorName, assessments, candidates, employees, poRole, purchaseOrders, todayKey])

  const normalizedSearch = search.trim().toLocaleLowerCase('id-ID')
  const matchingQueue = queue.filter((item) => !normalizedSearch || [item.title, item.person, item.detail, item.status].some((value) => value?.toLocaleLowerCase('id-ID').includes(normalizedSearch)))
  const typeCounts = matchingQueue.reduce<Partial<Record<TodoType, number>>>((counts, item) => { counts[item.type] = (counts[item.type] ?? 0) + 1; return counts }, {})
  const filteredQueue = filter === 'all' ? matchingQueue : matchingQueue.filter((item) => item.type === filter)
  const totalPages = Math.ceil(filteredQueue.length / TODO_PAGE_SIZE)
  const safePage = Math.min(currentPage, Math.max(0, totalPages - 1))
  const visibleTasks = filteredQueue.slice(safePage * TODO_PAGE_SIZE, (safePage + 1) * TODO_PAGE_SIZE)
  const firstVisibleTask = filteredQueue.length ? safePage * TODO_PAGE_SIZE + 1 : 0
  const lastVisibleTask = Math.min((safePage + 1) * TODO_PAGE_SIZE, filteredQueue.length)
  const datedItems = queue.filter((item) => item.dueDate)
  const overdueCount = datedItems.filter((item) => item.dueDate! < todayKey).length
  useEffect(() => { onOverdueCountChange(overdueCount) }, [onOverdueCountChange, overdueCount])
  useEffect(() => { if (currentPage !== safePage) setCurrentPage(safePage) }, [currentPage, safePage])
  const filterLabel = filter === 'all' ? 'tindakan' : todoTypeLabels[filter]
  const filterOptions: SelectOption[] = [
    { value: 'all', label: `Semua${normalizedSearch ? ` (${matchingQueue.length})` : ` (${queue.length})`}` },
    ...(['cuti', 'izin', 'lembur', 'employee-request', 'purchase-order', 'interview', 'candidate-review', 'assessment'] as TodoType[]).map((type) => ({
      value: type,
      label: `${todoTypeLabels[type]} (${typeCounts[type] ?? 0})`,
    })),
  ]
  return <Surface className="dashboard-todo-panel">
    <header className="dashboard-panel-header dashboard-todo-header dashboard-widget-header"><div className="dashboard-widget-heading"><span className="dashboard-widget-icon" aria-hidden="true"><CheckCheck size={18} /></span><div className="dashboard-widget-heading-copy"><h2 id="dashboard-todo-section">To Do</h2><p>Tindakan tertunda yang perlu ditangani.</p></div></div></header>
    <div className="dashboard-todo-toolbar"><TextField value={search} onChange={(event) => { setSearch(event.currentTarget.value); setCurrentPage(0) }} placeholder="Cari tugas atau orang..." aria-label="Cari To Do" leading={<Search size={16} />} className="dashboard-todo-search" /><SelectField value={filter} onValueChange={(value) => { setFilter(value as TodoFilter); setCurrentPage(0) }} ariaLabel="Jenis tugas To Do" options={filterOptions} placeholder="Jenis tugas" floating maxMenuHeight={320} menuZIndex={1100} className="dashboard-todo-type-filter" /></div>
    <div className="dashboard-todo-content" role="region" aria-label="Daftar tugas To Do">
      {!queue.length ? <EmptyState icon={<CheckCheck size={25} />} className="dashboard-todo-empty" title="Tidak ada tindakan tertunda" text="Persetujuan, interview, dan penilaian yang memerlukan tindakan akan tampil di sini." /> : !filteredQueue.length ? <EmptyState className="dashboard-todo-empty" title={normalizedSearch ? 'Tugas tidak ditemukan' : `Tidak ada ${filterLabel} tertunda`} text={normalizedSearch ? 'Coba ubah kata kunci atau filter.' : 'Tindakan yang sesuai akan tampil di sini saat tersedia.'} /> : <ul className="dashboard-todo-list">{visibleTasks.map((item) => {
          const overdue = Boolean(item.dueDate && item.dueDate < todayKey)
          const dueSoon = Boolean(item.dueDate && !overdue && Math.ceil((parseDate(item.dueDate).getTime() - parseDate(todayKey).getTime()) / 86400000) <= 7)
          return <li className="dashboard-todo-item" key={item.id}><div className="dashboard-todo-item-copy"><div className="dashboard-todo-type-line"><span className={`dashboard-todo-type is-${item.type}`}>{todoTypeLabels[item.type]}</span></div><strong className="dashboard-todo-title">{item.title}</strong><div className="dashboard-todo-person-line"><span>{item.person}</span>{item.detail && <><span className="dashboard-todo-separator" aria-hidden="true">·</span><small>{item.detail}</small></>}</div></div><div className="dashboard-todo-item-meta">{item.dueDate && <span className={`dashboard-todo-date${overdue ? ' is-overdue' : dueSoon ? ' is-due-soon' : ''}`}><Clock3 size={14} />{overdue ? `Terlambat · ${todoDateLabel(item.dueDate)}` : dueSoon ? `Segera · ${todoDateLabel(item.dueDate)}` : `Jatuh tempo · ${todoDateLabel(item.dueDate)}`}</span>}{item.status && <span className="dashboard-todo-status">{item.status}</span>}{item.contextDate && <span className="dashboard-todo-context-date">{item.contextDate}</span>}</div><Button variant="outline" className="dashboard-todo-action" onClick={() => onNavigate(item.route)}>{item.action}<ArrowRight size={15} /></Button></li>
        })}</ul>}
    </div>
    {filteredQueue.length > 0 && <footer className="dashboard-todo-pagination"><span aria-live="polite">Menampilkan {firstVisibleTask}–{lastVisibleTask} dari {filteredQueue.length} tugas</span><nav aria-label="Navigasi tugas To Do"><Button variant="outline" onClick={() => setCurrentPage((page) => Math.max(0, page - 1))} disabled={safePage === 0}><ChevronLeft size={15} />Sebelumnya</Button><Button variant="outline" onClick={() => setCurrentPage((page) => Math.min(totalPages - 1, page + 1))} disabled={safePage >= totalPages - 1}>Selanjutnya<ChevronRight size={15} /></Button></nav></footer>}
  </Surface>
}

export function DashboardPage({ employees, candidates, assessments, purchaseOrders, actorName, actorId, poRole, onNavigate, onViewEmployee }: DashboardPageProps) {
  const [overdueTodoCount, setOverdueTodoCount] = useState(0)
  const today = new Date()
  const activeEmployeeCount = employees.filter((employee) => employee.employmentStatus === 'Aktif').length
  const expiringContractCount = employees.filter((employee) => isContractExpiringWithin30Days(employee, today)).length
  const scrollToPanel = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  return <main className="content dashboard-page">
    <header className="page-heading dashboard-page-heading"><div><div className="eyebrow">DASHBOARD</div><h1>Dashboard</h1><p>Ringkasan tindakan, pemantauan karyawan, dan aktivitas kerja Anda.</p></div></header>
    <section className="dashboard-summary-grid" aria-label="Ringkasan karyawan dan tindakan">
      <button type="button" className="dashboard-summary-card" onClick={() => onNavigate('/manajemen-manpower/daftar-karyawan')}><span className="dashboard-summary-icon"><UsersRound size={18} /></span><span className="dashboard-summary-copy"><span>Karyawan aktif</span><strong>{activeEmployeeCount}</strong></span><ArrowRight className="dashboard-summary-arrow" size={16} /></button>
      <button type="button" className="dashboard-summary-card" onClick={() => scrollToPanel('dashboard-contract-panel')}><span className="dashboard-summary-icon is-contract"><FileClock size={18} /></span><span className="dashboard-summary-copy"><span>Kontrak segera berakhir</span><strong>{expiringContractCount}</strong></span><ArrowRight className="dashboard-summary-arrow" size={16} /></button>
      <button type="button" className="dashboard-summary-card" onClick={() => scrollToPanel('dashboard-todo-section')}><span className="dashboard-summary-icon is-overdue"><Clock3 size={18} /></span><span className="dashboard-summary-copy"><span>To Do terlambat</span><strong>{overdueTodoCount}</strong></span><ArrowRight className="dashboard-summary-arrow" size={16} /></button>
    </section>
    <section className="dashboard-section" aria-label="Pemantauan karyawan">
      <div id="dashboard-contract-panel" className="dashboard-primary-grid"><ContractMonitor employees={employees} onViewEmployee={onViewEmployee} /><DashboardCalendar employees={employees} /></div>
    </section>
    <section className="dashboard-section dashboard-section--todo" aria-labelledby="dashboard-todo-section">
      <TodoPanel employees={employees} candidates={candidates} assessments={assessments} purchaseOrders={purchaseOrders} actorName={actorName} actorId={actorId} poRole={poRole} onNavigate={onNavigate} onOverdueCountChange={setOverdueTodoCount} />
    </section>
  </main>
}
