import { useState, type ReactNode } from 'react'
import { Activity, ArrowRight, BriefcaseBusiness, CircleDollarSign, GraduationCap, Info, UsersRound } from 'lucide-react'
import { CompactBarChart } from '../../components/CompactBarChart'
import { DonutChart, type DonutDatum } from '../../components/DonutChart'
import { EmptyState, SelectField, Surface } from '../../components/ui'
import type { Candidate } from '../candidates/types'
import type { EmployeeDirectoryRecord } from '../employees/employeeData'
import type { AssessmentCycle } from '../performance-assessments/types'
import { taskIsComplete } from '../performance-assessments/assessmentData'
import { calculateAssessmentKpiAchievement } from '../performance-assessments/assessmentKpiData'
import { calculateFinalAssessmentTargetResult } from '../performance-assessments/PerformanceAssessmentPages'
import { classifyPerformanceScore } from '../performance-assessments/scoring'
import type { QuestionnaireRecord } from '../performance-forms/questionnaireDemoData'
import { initialAreas } from '../areas/areaData'

type AnalyticsYear = number
type Area = 'overview' | 'employees' | 'recruitment' | 'payroll' | 'performance' | 'lms'
type ChartDatum = { label: string; value: number; color?: string }
type DateRange = { start: Date; end: Date; priorStart: Date; priorEnd: Date }

const formatNumber = (value: number) => new Intl.NumberFormat('id-ID').format(value)
const monthShort = (date: Date) => new Intl.DateTimeFormat('id-ID', { month: 'short' }).format(date)
const rangeText = (start: Date, _end: Date) => `${start.getFullYear()}`
const palette = ['#3973f6', '#7056ad', '#16865a', '#e19a32', '#d85b61', '#48a6bd', '#6b778c']
const comparisonText = (current: number, previous: number, priorPeriod: string) => {
  const difference = current - previous
  const change = !difference ? 'Tidak berubah' : `${difference > 0 ? 'Naik' : 'Turun'} ${formatNumber(Math.abs(difference))}${previous ? ` (${Math.round(Math.abs(difference) / previous * 100)}%)` : ''}`
  return `${change} · ${priorPeriod}`
}

function getDate(value?: string) {
  if (!value) return null
  const iso = value.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/)
  if (iso) return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]))
  const parts = value.trim().replace(',', '').split(/\s+/)
  if (parts.length === 3) {
    const monthIndex: Record<string, number> = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, mei: 4, jun: 5, jul: 6, aug: 7, agu: 7, sep: 8, oct: 9, okt: 9, nov: 10, dec: 11, des: 11 }
    const [day, month, year] = parts
    const monthNumber = monthIndex[month.slice(0, 3).toLocaleLowerCase('id-ID')]
    if (monthNumber !== undefined && Number.isFinite(Number(day)) && Number.isFinite(Number(year))) return new Date(Number(year), monthNumber, Number(day))
  }
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

function getDateRange(year: AnalyticsYear): DateRange {
  const start = new Date(year, 0, 1)
  const end = new Date(year, 11, 31, 23, 59, 59, 999)
  const priorStart = new Date(year - 1, 0, 1)
  const priorEnd = new Date(year - 1, 11, 31, 23, 59, 59, 999)
  return { start, end, priorStart, priorEnd }
}

function isWithin(value: string | undefined, start: Date, end: Date) {
  const date = getDate(value)
  return Boolean(date && date >= start && date <= end)
}

function YearControl({ value, options, onChange }: { value: AnalyticsYear; options: AnalyticsYear[]; onChange: (year: AnalyticsYear) => void }) {
  return <SelectField value={String(value)} onValueChange={(next) => onChange(Number(next))} ariaLabel="Tahun analitik" options={options.map((year) => ({ value: String(year), label: `Tahun ${year}` }))} />
}

function AreaControl({ value, options, onChange }: { value: string; options: string[]; onChange: (area: string) => void }) {
  return <SelectField value={value} onValueChange={onChange} ariaLabel="Filter area analitik" options={[{ value: '', label: 'Semua area' }, ...options.map((area) => ({ value: area, label: area }))]} />
}

function Metric({ title, value, period, comparison }: { title: string; value: string; period: string; comparison?: string }) {
  return <Surface className="analytics-overview-item executive-metric"><span>{title}</span><strong>{value}</strong><small>{period}{comparison && <em>{comparison}</em>}</small></Surface>
}

function ChartCard({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return <Surface className="analytics-card executive-chart-card"><header className="analytics-card-heading"><div className="analytics-card-copy"><h2>{title}</h2><p>{description}</p></div></header>{children}</Surface>
}

const areas: Array<{ id: Exclude<Area, 'overview'>; label: string; icon: ReactNode }> = [
  { id: 'employees', label: 'Karyawan', icon: <UsersRound size={15} /> },
  { id: 'recruitment', label: 'Recruitment', icon: <BriefcaseBusiness size={15} /> },
  { id: 'payroll', label: 'Payroll', icon: <CircleDollarSign size={15} /> },
  { id: 'performance', label: 'Performa Karyawan', icon: <Activity size={15} /> },
  { id: 'lms', label: 'LMS', icon: <GraduationCap size={15} /> },
]

function AreaNavigation({ value, onChange }: { value: Area; onChange: (area: Area) => void }) {
  return <nav className="analytics-category-nav" aria-label="Area analitik"><button type="button" aria-current={value === 'overview' ? 'page' : undefined} className={value === 'overview' ? 'is-active' : ''} onClick={() => onChange('overview')}>Executive overview</button>{areas.map((area) => <button type="button" key={area.id} aria-current={value === area.id ? 'page' : undefined} className={value === area.id ? 'is-active' : ''} onClick={() => onChange(area.id)}>{area.icon}{area.label}</button>)}</nav>
}

function AreaCard({ id, title, value, detail, icon, unavailable, onSelect }: { id: Exclude<Area, 'overview'>; title: string; value: string; detail: string; icon: ReactNode; unavailable?: boolean; onSelect: (id: Area) => void }) {
  return <button type="button" className={`analytics-area-card${unavailable ? ' is-unavailable' : ''}`} onClick={() => onSelect(id)}><span className="analytics-area-icon" aria-hidden="true">{icon}</span><span className="analytics-area-copy"><strong>{title}</strong><b>{value}</b><small>{detail}</small></span><ArrowRight className="analytics-area-arrow" size={15} aria-hidden="true" /></button>
}

type Insight = { area: Exclude<Area, 'overview'>; title: string; observation: string; interpretation: string }
function InsightRow({ item, onSelect }: { item: Insight; onSelect: (area: Area) => void }) {
  return <button type="button" className="analytics-insight" onClick={() => onSelect(item.area)}><span className="analytics-insight-copy"><strong>{item.title}</strong><span><b>Observasi</b>{item.observation}</span><span><b>Interpretasi</b>{item.interpretation}</span></span><ArrowRight size={16} aria-hidden="true" /></button>
}

function AnalyticsOverview({ employees, candidates, assessments, questionnaires, range, today, selectedArea, onSelect }: { employees: EmployeeDirectoryRecord[]; candidates: Candidate[]; assessments: AssessmentCycle[]; questionnaires: QuestionnaireRecord[]; range: DateRange; today: Date; selectedArea: string; onSelect: (area: Area) => void }) {
  const scopedEmployees = employees.filter((employee) => !selectedArea || employee.area === selectedArea)
  const scopedEmployeeIds = new Set(scopedEmployees.map((employee) => employee.id))
  const active = scopedEmployees.filter((employee) => employee.employmentStatus === 'Aktif')
  const applications = candidates.flatMap((candidate) => candidate.applications).filter((application) => !selectedArea || application.area === selectedArea)
  const currentHires = scopedEmployees.filter((employee) => isWithin(employee.joinDate, range.start, range.end)).length
  const priorHires = scopedEmployees.filter((employee) => isWithin(employee.joinDate, range.priorStart, range.priorEnd)).length
  const currentApplications = applications.filter((application) => isWithin(application.appliedOn, range.start, range.end)).length
  const priorApplications = applications.filter((application) => isWithin(application.appliedOn, range.priorStart, range.priorEnd)).length
  const pendingApplications = applications.filter((application) => application.status === 'Pending').length
  const periodCycles = assessments.filter((cycle) => cycle.status !== 'Draft' && isWithin(cycle.startDate, range.start, range.end))
  const assessmentTasks = periodCycles.flatMap((cycle) => cycle.tasks.filter((task) => !selectedArea || scopedEmployeeIds.has(task.targetId)))
  const assessmentCompletion = assessmentTasks.length ? `${Math.round(assessmentTasks.filter((task) => taskIsComplete(task.status)).length / assessmentTasks.length * 100)}%` : '—'
  const lmsTemplates = questionnaires.filter((questionnaire) => questionnaire.type === 'LMS').length
  const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0)
  const contractsDue = active.filter((employee) => {
    const date = getDate(employee.contractEndDate ?? undefined)
    if (!date) return false
    const days = Math.ceil((date.getTime() - todayStart.getTime()) / 86400000)
    return days >= 0 && days <= 30
  }).length
  const change = (current: number, previous: number) => {
    const diff = current - previous
    if (!diff) return 'Tidak berubah'
    const direction = diff > 0 ? 'Naik' : 'Turun'
    const percentage = previous ? ` (${Math.round(Math.abs(diff) / previous * 100)}%)` : ''
    return `${direction} ${formatNumber(Math.abs(diff))}${percentage}`
  }
  const insights: Insight[] = []
  if (currentHires !== priorHires) insights.push({ area: 'employees', title: 'Tanggal bergabung tercatat', observation: `${formatNumber(currentHires)} pada ${rangeText(range.start, range.end)} dibanding ${formatNumber(priorHires)} pada ${rangeText(range.priorStart, range.priorEnd)} (${change(currentHires, priorHires)}).`, interpretation: 'Perubahan jumlah tanggal bergabung tercatat; data ini tidak menunjukkan penyebabnya.' })
  if (currentApplications !== priorApplications) insights.push({ area: 'recruitment', title: 'Volume lamaran', observation: `${formatNumber(currentApplications)} pada ${rangeText(range.start, range.end)} dibanding ${formatNumber(priorApplications)} pada ${rangeText(range.priorStart, range.priorEnd)} (${change(currentApplications, priorApplications)}).`, interpretation: 'Volume lamaran tidak menunjukkan konversi tahap atau kualitas kandidat.' })
  if (contractsDue > 0) insights.push({ area: 'employees', title: 'Kontrak aktif mendekati akhir', observation: `${formatNumber(contractsDue)} kontrak aktif berakhir dalam 30 hari ke depan.`, interpretation: 'Tanggal jatuh tempo tersedia; keputusan perpanjangan tidak tercatat dalam metrik ini.' })
  return <>
    <section className="analytics-overview executive-metrics" aria-label={`Ringkasan eksekutif · ${rangeText(range.start, range.end)}`}>
      <Metric title="Karyawan aktif" value={formatNumber(active.length)} period={`Per ${today.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })} · orang`} />
      <Metric title="Karyawan baru" value={formatNumber(currentHires)} period={`${rangeText(range.start, range.end)} · orang`} comparison={`${change(currentHires, priorHires)} · ${rangeText(range.priorStart, range.priorEnd)}`} />
      <Metric title="Lamaran masuk" value={formatNumber(currentApplications)} period={`${rangeText(range.start, range.end)} · lamaran`} comparison={`${change(currentApplications, priorApplications)} · ${rangeText(range.priorStart, range.priorEnd)}`} />
    </section>
    <section className="analytics-section" aria-labelledby="analytics-areas-heading"><div className="analytics-section-heading"><div><h2 id="analytics-areas-heading">Lima area analitik</h2><p>Ringkasan data yang tersedia dan akses ke rinciannya.</p></div></div><div className="analytics-area-grid">
      <AreaCard id="employees" title="Karyawan" value={`${formatNumber(active.length)} aktif`} detail="Komposisi dan masa kerja" icon={<UsersRound size={17} />} onSelect={onSelect} />
      <AreaCard id="recruitment" title="Recruitment" value={`${formatNumber(pendingApplications)} pending`} detail={`Snapshot · ${formatNumber(currentApplications)} lamaran dalam periode`} icon={<BriefcaseBusiness size={17} />} onSelect={onSelect} />
      <AreaCard id="payroll" title="Payroll" value="Belum tersedia" detail="Tidak ada realisasi biaya" icon={<CircleDollarSign size={17} />} unavailable onSelect={onSelect} />
      <AreaCard id="performance" title="Performa Karyawan" value={assessmentCompletion} detail={`${formatNumber(assessmentTasks.length)} tugas asesmen dalam periode`} icon={<Activity size={17} />} unavailable={!assessmentTasks.length} onSelect={onSelect} />
      <AreaCard id="lms" title="LMS" value={`${formatNumber(lmsTemplates)} template`} detail="Enrollment dan penyelesaian belum tersedia" icon={<GraduationCap size={17} />} unavailable onSelect={onSelect} />
    </div></section>
    <section className="analytics-section" aria-labelledby="analytics-insights-heading"><div className="analytics-section-heading"><div><h2 id="analytics-insights-heading">Insight utama</h2><p>Observasi ditampilkan terpisah dari interpretasi dan dibatasi pada cakupan data.</p></div></div><div className="analytics-insights-list">{insights.slice(0, 3).map((item, index) => <InsightRow key={`${item.title}-${index}`} item={item} onSelect={onSelect} />)}{!insights.length && <Surface className="analytics-insight-empty"><Info size={18} /><span>{employees.length || applications.length ? 'Tidak ada perubahan pada metrik perbandingan atau kontrak jatuh tempo yang menonjol.' : 'Belum tersedia cukup data bertanggal untuk mengidentifikasi perubahan atau risiko.'}</span></Surface>}</div></section>
  </>
}

function EmployeeArea({ employees, year, selectedArea, today, onNavigate }: { employees: EmployeeDirectoryRecord[]; year: AnalyticsYear; selectedArea: string; today: Date; onNavigate: (path: string) => void }) {
  const [department, setDepartment] = useState('Semua departemen')
  const range = getDateRange(year)
  const departments = [...new Set(employees.filter((employee) => !selectedArea || employee.area === selectedArea).map((employee) => employee.department).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'id-ID'))
  const filtered = employees.filter((employee) => (!selectedArea || employee.area === selectedArea) && (department === 'Semua departemen' || employee.department === department))
  const active = filtered.filter((employee) => employee.employmentStatus === 'Aktif')
  const hires = filtered.filter((employee) => isWithin(employee.joinDate, range.start, range.end)).length
  const priorHires = filtered.filter((employee) => isWithin(employee.joinDate, range.priorStart, range.priorEnd)).length
  const contractTypes = [...new Set(active.map((employee) => employee.contractType))].sort((a, b) => a.localeCompare(b, 'id-ID'))
  const contracts: DonutDatum[] = contractTypes.map((label, index) => ({ label, value: active.filter((employee) => employee.contractType === label).length, color: palette[index % palette.length] }))
  const months = Array.from({ length: 12 }, (_, index) => new Date(range.start.getFullYear(), index, 1))
  const hireTrend = months.map((month) => ({ label: monthShort(month), value: filtered.filter((employee) => { const date = getDate(employee.joinDate); return Boolean(date && date.getFullYear() === month.getFullYear() && date.getMonth() === month.getMonth()) }).length }))
  const dayInMs = 86_400_000
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const tenureDays = active.flatMap((employee) => { const joined = getDate(employee.joinDate); if (!joined || joined > todayStart) return []; return [Math.floor((todayStart.getTime() - joined.getTime()) / dayInMs)] }).sort((a, b) => a - b)
  const tenureBands = [
    { label: '< 1 tahun', min: 0, max: 365 },
    { label: '1–3 tahun', min: 365, max: 3 * 365 },
    { label: '3–5 tahun', min: 3 * 365, max: 5 * 365 },
    { label: '> 5 tahun', min: 5 * 365, max: Infinity },
  ]
  const tenureDistribution = tenureBands.map((band) => ({ label: band.label, value: tenureDays.filter((days) => days >= band.min && days < band.max).length }))
  const meanTenure = tenureDays.length ? tenureDays.reduce((sum, days) => sum + days, 0) / tenureDays.length / 365.25 : null
  const medianDays = tenureDays.length ? tenureDays.length % 2 ? tenureDays[(tenureDays.length - 1) / 2] : (tenureDays[tenureDays.length / 2 - 1] + tenureDays[tenureDays.length / 2]) / 2 : null
  const medianTenure = medianDays === null ? null : medianDays / 365.25
  const departmentCounts: ChartDatum[] = [...new Set(active.map((employee) => employee.department).filter(Boolean))].map((label) => ({ label, value: active.filter((employee) => employee.department === label).length })).sort((a, b) => b.value - a.value)
  const locationCounts: ChartDatum[] = [...new Set(active.map((employee) => employee.area).filter(Boolean))].map((label) => ({ label, value: active.filter((employee) => employee.area === label).length })).sort((a, b) => b.value - a.value)
  const expiringRows = active.flatMap((employee) => { const date = getDate(employee.contractEndDate ?? undefined); if (!date) return []; const days = Math.ceil((date.getTime() - todayStart.getTime()) / dayInMs); return days >= 0 && days <= 30 ? [{ employee, date, days }] : [] }).sort((a, b) => a.days - b.days)
  const formatShortDate = (date: Date) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(date)
  const currentLabel = formatShortDate(todayStart)
  return <>
    <div className="analytics-area-heading"><div><h2>Karyawan</h2><p>Komposisi tenaga kerja, perubahan, masa kerja, dan tanggal kontrak dari data direktori.</p></div><div className="analytics-employee-filters"><SelectField value={department} onValueChange={setDepartment} ariaLabel="Filter departemen" options={['Semua departemen', ...departments].map((value) => ({ value, label: value }))} /></div></div>
    <div className="analytics-overview executive-metrics employee-analytics-overview"><Metric title="Karyawan aktif" value={formatNumber(active.length)} period={`Snapshot ${currentLabel} · orang`} /><Metric title="Karyawan baru" value={formatNumber(hires)} period={`${rangeText(range.start, range.end)} · orang`} comparison={comparisonText(hires, priorHires, rangeText(range.priorStart, range.priorEnd))} /><Metric title="Exit bertanggal" value="—" period="Tanggal keluar tidak tersedia" /><Metric title="Turnover" value="—" period="Belum ada definisi formula" /></div>
    <div className="analytics-grid employee-analytics-main-grid"><ChartCard title="Hiring per bulan" description={`${rangeText(range.start, range.end)} · karyawan baru menurut tanggal bergabung`}><CompactBarChart data={hireTrend} unit="karyawan" /><div className="analytics-unavailable-note"><strong>Exit, perubahan bersih, dan headcount historis belum tersedia</strong><span>Direktori menyimpan status pekerjaan saat ini dan tanggal bergabung, tetapi tidak memiliki tanggal keluar atau riwayat status bulanan. Jumlah Nonaktif saat ini bukan hitungan exit per bulan.</span></div></ChartCard><ChartCard title="Distribusi jenis kontrak" description={`Karyawan aktif per jenis kontrak · snapshot ${currentLabel} · jumlah dan persentase`}><DonutChart data={contracts} totalLabel="Aktif" itemName="karyawan" /></ChartCard><ChartCard title="Distribusi masa kerja" description={`Karyawan aktif berdasarkan tanggal bergabung · snapshot ${currentLabel}`}><CompactBarChart data={tenureDistribution} unit="karyawan" /><div className="analytics-tenure-summary"><span>Rata-rata<strong>{meanTenure === null ? '—' : `${meanTenure.toFixed(1)} tahun`}</strong></span><span>Median<strong>{medianTenure === null ? '—' : `${medianTenure.toFixed(1)} tahun`}</strong></span><small>n = {formatNumber(tenureDays.length)} · dihitung dari tanggal bergabung yang valid</small></div></ChartCard></div>
    <div className="analytics-grid employee-analytics-support-grid"><ChartCard title="Karyawan aktif menurut departemen" description={`Snapshot ${currentLabel} · karyawan`}>{departmentCounts.length ? <CompactBarChart data={departmentCounts} unit="karyawan" /> : <div className="analytics-chart-empty">Departemen belum tersedia.</div>}</ChartCard><ChartCard title="Karyawan aktif menurut lokasi" description={`Snapshot ${currentLabel} · karyawan`}>{locationCounts.length ? <CompactBarChart data={locationCounts} unit="karyawan" /> : <div className="analytics-chart-empty">Lokasi belum tersedia.</div>}</ChartCard><ChartCard title="Kontrak segera berakhir" description={`Karyawan aktif dengan kontrak berakhir dalam 30 hari ke depan · per ${currentLabel} · orang`}><div className="analytics-expiring-count">{formatNumber(expiringRows.length)}<span>kontrak</span></div>{expiringRows.length ? <ul className="analytics-expiring-list">{expiringRows.map(({ employee, date, days }) => <li key={employee.id}><button type="button" onClick={() => onNavigate(`/manajemen-manpower/daftar-karyawan/${encodeURIComponent(employee.id)}`)}>{employee.name}<small>{employee.id}</small></button><span>{formatShortDate(date)}<small>{days === 0 ? 'hari ini' : `${days} hari lagi`}</small></span></li>)}</ul> : <div className="analytics-chart-empty">Tidak ada kontrak aktif berakhir dalam 30 hari ke depan.</div>}</ChartCard></div>
    <p className="analytics-data-note analytics-employee-note">Turnover belum dihitung. Data ini belum menyimpan tanggal keluar; status Nonaktif dan exitReason tidak cukup untuk menentukan bulan exit atau memilih exit yang masuk ke formula.</p>
    <button type="button" className="analytics-detail-link" onClick={() => onNavigate('/manajemen-manpower/daftar-karyawan')}>Buka daftar karyawan<ArrowRight size={15} /></button>
  </>
}

function RecruitmentArea({ candidates, year, selectedArea, today, onNavigate }: { candidates: Candidate[]; year: AnalyticsYear; selectedArea: string; today: Date; onNavigate: (path: string) => void }) {
  const range = getDateRange(year)
  const applications = candidates.flatMap((candidate) => candidate.applications.map((application) => ({ application, candidate })))
  const filtered = applications.filter(({ application }) => !selectedArea || application.area === selectedArea)
  const currentPeriod = filtered.filter(({ application }) => isWithin(application.appliedOn, range.start, range.end))
  const priorPeriod = filtered.filter(({ application }) => isWithin(application.appliedOn, range.priorStart, range.priorEnd))
  const pending = filtered.filter(({ application }) => application.status === 'Pending')
  const months = Array.from({ length: 12 }, (_, index) => new Date(range.start.getFullYear(), index, 1))
  const monthly = months.map((month) => ({ label: monthShort(month), value: filtered.filter(({ application }) => { const date = getDate(application.appliedOn); return Boolean(date && date.getFullYear() === month.getFullYear() && date.getMonth() === month.getMonth()) }).length }))
  const stageCounts = [...new Set(filtered.map(({ application }) => `${application.stage} · ${application.status}`))].map((label) => ({ label, value: filtered.filter(({ application }) => `${application.stage} · ${application.status}` === label).length })).sort((a, b) => b.value - a.value)
  const statusData: DonutDatum[] = ['Pending', 'Accepted', 'Archived', 'Bank Data'].map((label, index) => ({ label, value: filtered.filter(({ application }) => application.status === label).length, color: palette[index] })).filter((item) => item.value > 0)
  const pendingRoles = new Set(pending.map(({ application }) => application.job)).size
  return <>
    <div className="analytics-area-heading"><div><h2>Recruitment</h2><p>Volume lamaran dan posisi tahap saat ini; bukan ukuran konversi.</p></div></div>
    <div className="analytics-overview executive-metrics"><Metric title="Lamaran masuk" value={formatNumber(currentPeriod.length)} period={`${rangeText(range.start, range.end)} · lamaran`} comparison={comparisonText(currentPeriod.length, priorPeriod.length, rangeText(range.priorStart, range.priorEnd))} /><Metric title="Lamaran pending" value={formatNumber(pending.length)} period={`Per ${today.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })} · lamaran`} /><Metric title="Posisi dengan lamaran pending" value={formatNumber(pendingRoles)} period={`Snapshot ${today.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })} · bukan lowongan aktif`} /></div>
    <div className="analytics-grid analytics-grid--trends"><ChartCard title="Lamaran masuk" description={`Tanggal pengajuan · ${rangeText(range.start, range.end)} · lamaran`}><CompactBarChart data={monthly} unit="lamaran" /></ChartCard><ChartCard title="Pipeline saat ini" description="Tahap dan status aplikasi saat ini · aplikasi">{stageCounts.length ? <CompactBarChart data={stageCounts} unit="aplikasi" /> : <div className="analytics-chart-empty">Belum ada data aplikasi.</div>}</ChartCard></div>
    <ChartCard title="Status aplikasi" description="Snapshot seluruh lamaran pada dataset saat ini · aplikasi"><DonutChart data={statusData} totalLabel="Lamaran" itemName="aplikasi" /><p className="analytics-data-note">Riwayat perpindahan tahap tidak tersedia, sehingga conversion rate dan waktu rekrutmen tidak dihitung.</p><button type="button" className="analytics-detail-link" onClick={() => onNavigate('/manajemen-kandidat?tab=list')}>Buka data kandidat<ArrowRight size={15} /></button></ChartCard>
  </>
}

const scoreMethodKey = (cycle: AssessmentCycle) => JSON.stringify({
  scoring: cycle.ratingConfigurationSnapshot && { ...cycle.ratingConfigurationSnapshot, updatedAt: undefined, status: undefined },
  templates: cycle.assessmentTemplates.map((item) => ({ weight: item.weight, snapshot: item.snapshot })),
  kpiTemplates: (cycle.kpiTemplateSelections ?? []).map((item) => ({ weight: item.weight, snapshot: item.snapshot })),
})
const isReleasedFinalCycle = (cycle: AssessmentCycle) => (cycle.status === 'Selesai' || cycle.status === 'Ditutup') && cycle.resultStatus === 'Final' && cycle.releaseStatus === 'Dirilis' && Boolean(cycle.ratingConfigurationSnapshot)

function PerformanceArea({ assessments, employees, year, selectedArea }: { assessments: AssessmentCycle[]; employees: EmployeeDirectoryRecord[]; year: AnalyticsYear; selectedArea: string }) {
  const range = getDateRange(year)
  if (!Array.isArray(assessments)) return <><div className="analytics-area-heading"><div><h2>Performa Karyawan</h2><p>Ringkasan agregat hasil final dan cakupan penilaian perusahaan.</p></div></div><Surface className="analytics-state-card"><EmptyState icon={<Activity size={26} />} title="Data penilaian sedang dimuat" text="Ringkasan akan tampil setelah data siklus tersedia." /></Surface></>

  const scopedEmployeeIds = new Set(employees.filter((employee) => !selectedArea || employee.area === selectedArea).map((employee) => employee.id))
  const inSelectedArea = (cycle: AssessmentCycle) => !selectedArea || cycle.targetIds.some((targetId) => scopedEmployeeIds.has(targetId))
  const finalized = assessments.filter((cycle) => isReleasedFinalCycle(cycle) && inSelectedArea(cycle))
  const currentFinalized = finalized.filter((cycle) => isWithin(cycle.startDate, range.start, range.end))
  const priorFinalized = finalized.filter((cycle) => isWithin(cycle.startDate, range.priorStart, range.priorEnd))
  const calculationFailures = new Set<string>()
  const resultFor = (cycle: AssessmentCycle, targetId: string) => {
    let computed: ReturnType<typeof calculateFinalAssessmentTargetResult> = { score: null, grade: null, responseCount: 0 }
    try { computed = calculateFinalAssessmentTargetResult(cycle, targetId) } catch { calculationFailures.add(cycle.id) }
    const saved = cycle.targetIds.length === 1 ? [...(cycle.resultVersions ?? [])].filter((version) => version.resultStatus === 'Final').sort((a, b) => b.version - a.version).find((version) => version.version === cycle.resultVersion) ?? [...(cycle.resultVersions ?? [])].filter((version) => version.resultStatus === 'Final').sort((a, b) => b.version - a.version)[0] : undefined
    const score = typeof saved?.score === 'number' ? saved.score : computed.score
    const grade = saved?.grade ?? computed.grade ?? (typeof score === 'number' && cycle.ratingConfigurationSnapshot ? classifyPerformanceScore(score, cycle.ratingConfigurationSnapshot) : null)
    return { score, grade }
  }
  const newestFirst = (cycles: AssessmentCycle[]) => [...cycles].sort((a, b) => b.startDate.localeCompare(a.startDate) || b.updatedAt.localeCompare(a.updatedAt))
  const anchorCycle = newestFirst(currentFinalized).find((cycle) => cycle.targetIds.some((targetId) => (!selectedArea || scopedEmployeeIds.has(targetId)) && typeof resultFor(cycle, targetId).score === 'number'))
  const methodKey = anchorCycle ? scoreMethodKey(anchorCycle) : ''
  const currentCycles = anchorCycle ? currentFinalized.filter((cycle) => scoreMethodKey(cycle) === methodKey) : currentFinalized
  const priorCycles = anchorCycle ? priorFinalized.filter((cycle) => scoreMethodKey(cycle) === methodKey) : []
  const collectLatestTargets = (cycles: AssessmentCycle[]) => {
    const collected = new Map<string, { cycle: AssessmentCycle; score: number | null; grade: string | null }>()
    newestFirst(cycles).forEach((cycle) => cycle.targetIds.filter((targetId) => !selectedArea || scopedEmployeeIds.has(targetId)).forEach((targetId) => {
      if (collected.has(targetId)) return
      const result = resultFor(cycle, targetId)
      collected.set(targetId, { cycle, score: result.score, grade: result.grade })
    }))
    return [...collected.values()]
  }
  const currentTargets = collectLatestTargets(currentCycles)
  const priorTargets = collectLatestTargets(priorCycles)
  const scoredTargets = currentTargets.filter((target) => typeof target.score === 'number' && Boolean(target.grade))
  const priorScoredTargets = priorTargets.filter((target) => typeof target.score === 'number')
  const scores = scoredTargets.map((target) => target.score!).sort((a, b) => a - b)
  const average = scores.length ? scores.reduce((sum, score) => sum + score, 0) / scores.length : null
  const median = scores.length ? scores.length % 2 ? scores[(scores.length - 1) / 2] : (scores[scores.length / 2 - 1] + scores[scores.length / 2]) / 2 : null
  const priorAverage = priorScoredTargets.length ? priorScoredTargets.reduce((sum, target) => sum + target.score!, 0) / priorScoredTargets.length : null
  const ratingCategories = [...(anchorCycle?.ratingConfigurationSnapshot?.grades ?? [])].sort((a, b) => b.min - a.min)
  const distribution = ratingCategories.map((grade, index) => ({ label: grade.label, value: scoredTargets.filter((target) => target.grade === grade.label).length, color: palette[index % palette.length] }))
  const currentTasks = currentFinalized.flatMap((cycle) => cycle.tasks.filter((task) => !selectedArea || scopedEmployeeIds.has(task.targetId)))
  const completedTasks = currentTasks.filter((task) => taskIsComplete(task.status)).length
  const taskCompletionRate = currentTasks.length ? Math.round(completedTasks / currentTasks.length * 100) : null
  const includedCount = scoredTargets.length
  const coverageRate = currentTargets.length ? Math.round(includedCount / currentTargets.length * 100) : null
  const trend = average !== null && priorAverage !== null ? [{ label: String(year - 1), value: priorAverage }, { label: String(year), value: average }] : []
  const kpiRecords = currentCycles.flatMap((cycle) => cycle.targetIds.filter((targetId) => !selectedArea || scopedEmployeeIds.has(targetId)).flatMap((targetId) => cycle.kpiRecordsByTarget?.[targetId] ?? []))
  const verifiedKpiScores = currentCycles.flatMap((cycle) => {
    const scoring = cycle.ratingConfigurationSnapshot
    if (!scoring) return []
    return cycle.targetIds.filter((targetId) => !selectedArea || scopedEmployeeIds.has(targetId)).flatMap((targetId) => (cycle.kpiRecordsByTarget?.[targetId] ?? []).flatMap((record) => {
      if (record.verificationStatus !== 'Terverifikasi') return []
      const achievement = calculateAssessmentKpiAchievement(record.verifiedActualValue, record.targetValue, record.direction, scoring)
      return achievement === null ? [] : [{ achievement, scoreCap: scoring.scoreCap }]
    }))
  })
  const averageKpiAchievement = verifiedKpiScores.length ? verifiedKpiScores.reduce((sum, item) => sum + item.achievement, 0) / verifiedKpiScores.length : null
  const selectedLabel = selectedArea || 'Semua area'
  const trendDescription = anchorCycle ? `Rata-rata skor final dengan metode penilaian yang sama · ${year - 1}–${year}` : `Perbandingan tahun penuh · ${year - 1}–${year}`
  return <>
    <div className="analytics-area-heading"><div><h2>Performa Karyawan</h2><p>Analitik performa agregat · tahun ${year} · ${selectedLabel}. Hasil hanya mencakup siklus final yang dirilis.</p></div></div>
    {currentFinalized.length === 0 ? <Surface className="analytics-state-card"><EmptyState icon={<Activity size={26} />} title="Hasil final belum tersedia untuk cakupan ini" text={`Tidak ada siklus penilaian final yang dirilis untuk tahun ${year} dan area ${selectedLabel}. Draft, siklus aktif, dan hasil yang belum dirilis tidak dihitung.`} /></Surface> : <>
      {!anchorCycle && <Surface className="analytics-state-card"><EmptyState icon={<Info size={24} />} title="Skor final agregat belum tersedia" text="Siklus final tersedia, tetapi belum ada skor final yang dapat dihitung dengan definisi penilaian tersimpan. Cakupan penyelesaian tetap ditampilkan." /></Surface>}
      <div className="analytics-overview executive-metrics">
        <Metric title="Rata-rata skor final" value={average === null ? '—' : average.toFixed(2)} period={`${year} · skor / ${anchorCycle?.ratingConfigurationSnapshot?.scoreCap ?? '—'}`} />
        <Metric title="Median skor final" value={median === null ? '—' : median.toFixed(2)} period={`${year} · skor / ${anchorCycle?.ratingConfigurationSnapshot?.scoreCap ?? '—'}`} />
        <Metric title="Karyawan dengan hasil final" value={formatNumber(includedCount)} period={`${formatNumber(currentTargets.length)} target siklus · cakupan skor ${coverageRate ?? 0}%`} />
      </div>
      <div className="analytics-overview executive-metrics">
        <Metric title="Penyelesaian asesmen" value={taskCompletionRate === null ? '—' : `${taskCompletionRate}%`} period={currentTasks.length ? `${formatNumber(completedTasks)} / ${formatNumber(currentTasks.length)} tugas selesai · ${year}` : `Tidak ada tugas asesmen pada ${year}`} />
        <Metric title="Kategori rating tertinggi" value={ratingCategories.length ? formatNumber(distribution[0]?.value ?? 0) : '—'} period={ratingCategories.length ? `${ratingCategories[0].label} · karyawan dengan skor final` : 'Kategori rating tidak tersedia'} />
        <Metric title="Perubahan rata-rata YoY" value={average !== null && priorAverage !== null ? `${average - priorAverage > 0 ? '+' : ''}${(average - priorAverage).toFixed(2)}` : '—'} period={average !== null && priorAverage !== null ? `Skor ${year} dibanding ${year - 1} · metode sama` : 'Data pembanding comparable belum tersedia'} />
      </div>
      <div className="analytics-grid analytics-grid--trends">
        <ChartCard title="Distribusi rating final" description={`Kategori rating terkonfigurasi · ${year} · ${includedCount} karyawan`}>
          {distribution.length && includedCount ? <DonutChart data={distribution} totalLabel="Karyawan" itemName="karyawan" /> : <div className="analytics-chart-empty">Distribusi rating final belum tersedia untuk cakupan ini.</div>}
        </ChartCard>
        <ChartCard title="Tren rata-rata skor final" description={trendDescription}>
          {trend.length === 2 ? <CompactBarChart data={trend} unit="skor" /> : <div className="analytics-chart-empty">Belum tersedia hasil final comparable dari tahun ini dan tahun sebelumnya dengan metode penilaian yang sama.</div>}
        </ChartCard>
      </div>
      <div className="analytics-grid analytics-grid--trends">
        <ChartCard title="Skor capaian KPI terverifikasi" description={`Rata-rata skor capaian indikator terverifikasi · ${year} · skala sesuai konfigurasi penilaian`}>
          {averageKpiAchievement === null ? <div className="analytics-chart-empty">Data aktual KPI terverifikasi tidak tersedia pada siklus final dalam cakupan ini.</div> : <><div className="analytics-expiring-count">{averageKpiAchievement.toFixed(1)}<span>skor / {anchorCycle?.ratingConfigurationSnapshot?.scoreCap ?? '—'}</span></div><p className="analytics-data-note">{formatNumber(verifiedKpiScores.length)} indikator terverifikasi dari {formatNumber(kpiRecords.length)} indikator KPI tersimpan. Perhitungan menggunakan definisi capaian KPI dan arah indikator yang ada.</p></>}
        </ChartCard>
        <Surface className="analytics-unavailable"><span className="analytics-unavailable-icon" aria-hidden="true"><Info size={21} /></span><div><h3>Produktivitas perusahaan belum tersedia</h3><p>Prototype tidak menyediakan metrik output produktivitas yang ditautkan ke penilaian. Hasil di halaman ini adalah analitik performa dan capaian KPI terverifikasi; rating asesmen tidak ditafsirkan sebagai produktivitas.</p></div></Surface>
      </div>
      {anchorCycle && <p className="analytics-data-note">Cakupan agregat memakai siklus dengan definisi skor yang sama seperti konfigurasi final terbaru di {year}. {currentCycles.length} siklus comparable · {ratingCategories.length} kategori rating terkonfigurasi. Skor individual dan peringkat tidak ditampilkan.</p>}
      {calculationFailures.size > 0 && <Surface className="analytics-insight-empty" role="status"><Info size={18} /><span>{calculationFailures.size} siklus final memiliki data yang tidak dapat dihitung dan dikeluarkan dari perhitungan skor agregat.</span></Surface>}
    </>}
  </>
}
function PayrollArea({ onNavigate }: { onNavigate: (path: string) => void }) {
  return <Surface className="analytics-unavailable"><span className="analytics-unavailable-icon"><CircleDollarSign size={22} /></span><div><h3>Data biaya payroll belum tersedia</h3><p>Prototype tidak menyediakan realisasi payroll atau agregat biaya per periode. Komponen dan aturan payroll yang tersedia adalah konfigurasi, bukan biaya aktual.</p><button type="button" className="analytics-detail-link" onClick={() => onNavigate('/compensation-benefit/komponen-payroll?category=earning')}>Buka konfigurasi payroll<ArrowRight size={15} /></button></div></Surface>
}

function LmsArea({ questionnaires, onNavigate }: { questionnaires: QuestionnaireRecord[]; onNavigate: (path: string) => void }) {
  const templates = questionnaires.filter((questionnaire) => questionnaire.type === 'LMS')
  const active = templates.filter((questionnaire) => questionnaire.status === 'Aktif').length
  return <>
    <div className="analytics-area-heading"><div><h2>LMS</h2><p>Status template kuis yang tersedia; bukan aktivitas belajar peserta.</p></div></div>
    <div className="analytics-overview executive-metrics"><Metric title="Template LMS" value={formatNumber(templates.length)} period="Semua status · template" /><Metric title="Template aktif" value={formatNumber(active)} period="Dapat digunakan · template" /><Metric title="Template draft/arsip" value={formatNumber(templates.length - active)} period="Draft atau diarsipkan · template" /></div>
    <PayrollLikeUnavailable title="Data aktivitas belajar belum tersedia" description="Enrollment, penyelesaian peserta, tenggat, dan tren partisipasi tidak tersedia. Jumlah template tidak mewakili penyelesaian belajar." action="Buka master template LMS" onClick={() => onNavigate('/master-data/master-form?tab=quiz')} icon={<GraduationCap size={21} />} />
  </>
}

function PayrollLikeUnavailable({ title, description, action, onClick, icon }: { title: string; description: string; action: string; onClick: () => void; icon: ReactNode }) {
  return <Surface className="analytics-unavailable"><span className="analytics-unavailable-icon" aria-hidden="true">{icon}</span><div><h3>{title}</h3><p>{description}</p><button type="button" className="analytics-detail-link" onClick={onClick}>{action}<ArrowRight size={15} /></button></div></Surface>
}

export function ExecutiveAnalyticsPage({ employees, candidates, assessments, questionnaires, onNavigate }: { employees: EmployeeDirectoryRecord[]; candidates: Candidate[]; assessments: AssessmentCycle[]; questionnaires: QuestionnaireRecord[]; onNavigate: (path: string) => void }) {
  const today = new Date()
  const currentYear = today.getFullYear()
  const dateYears = [
    ...employees.map((employee) => getDate(employee.joinDate)?.getFullYear()),
    ...candidates.flatMap((candidate) => candidate.applications.map((application) => getDate(application.appliedOn)?.getFullYear())),
    ...assessments.map((cycle) => getDate(cycle.startDate)?.getFullYear()),
    ...assessments.map((cycle) => Number(cycle.periodYear) || undefined),
    currentYear,
  ].filter((year): year is number => Boolean(year))
  const yearOptions = [...new Set(dateYears)].sort((a, b) => b - a)
  const [year, setYear] = useState<AnalyticsYear>(currentYear)
  const areaOptions = [...new Set([
    ...initialAreas.map((area) => area.name),
    ...employees.map((employee) => employee.area),
    ...candidates.flatMap((candidate) => candidate.applications.map((application) => application.area)),
  ].filter(Boolean))].sort((a, b) => a.localeCompare(b, 'id-ID'))
  const [selectedArea, setSelectedArea] = useState('')
  const [area, setArea] = useState<Area>('overview')
  const range = getDateRange(year)
  const title = areas.find((item) => item.id === area)?.label
  return <main className="content employee-analytics-page executive-analytics-page">
    <header className="page-heading analytics-page-heading"><div><div className="eyebrow">ANALYTICS</div><h1>Analytics</h1><p>Ringkasan workforce dan wawasan bisnis untuk mendukung keputusan.</p></div><div className="analytics-header-controls"><YearControl value={year} options={yearOptions} onChange={setYear} /><AreaControl value={selectedArea} options={areaOptions} onChange={setSelectedArea} /></div></header>
    <AreaNavigation value={area} onChange={setArea} />
    {area === 'overview' ? <AnalyticsOverview employees={employees} candidates={candidates} assessments={assessments} questionnaires={questionnaires} range={range} today={today} selectedArea={selectedArea} onSelect={setArea} /> : <section className="analytics-category-view" aria-label={`Analitik ${title}`}>
      {area === 'employees' && <EmployeeArea employees={employees} year={year} selectedArea={selectedArea} today={today} onNavigate={onNavigate} />}
      {area === 'recruitment' && <RecruitmentArea candidates={candidates} year={year} selectedArea={selectedArea} today={today} onNavigate={onNavigate} />}
      {area === 'payroll' && <><div className="analytics-area-heading"><div><h2>Payroll</h2><p>Realisasi biaya payroll dan tren pengeluaran karyawan.</p></div></div><PayrollArea onNavigate={onNavigate} /></>}
      {area === 'performance' && <PerformanceArea assessments={assessments} employees={employees} year={year} selectedArea={selectedArea} />}
      {area === 'lms' && <LmsArea questionnaires={questionnaires} onNavigate={onNavigate} />}
    </section>}
    <p className="analytics-data-footnote">Sumber: data prototype FixWork. Periode berlaku pada tanggal bergabung, pengajuan, dan mulai siklus yang tercatat; status saat ini dan template LMS adalah snapshot.</p>
  </main>
}
