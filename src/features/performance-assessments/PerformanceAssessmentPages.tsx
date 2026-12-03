import { Fragment, useEffect, useId, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ActionPopover, Button, Checkbox, ConfirmationDialog, EmptyState, FormField, MultiSelectField, PresenceGate, ProgressStepper, SelectField, Surface, TextAreaField, TextField, Toast } from '../../components/ui'
import type { ToastMessage } from '../../components/ui'
import { DatePicker } from '../../components/DatePicker'
import { ArrowLeft, Check, CircleCheck, CircleX, ClipboardList, ChevronDown, Download, Edit3, Eye, FileText, FileSpreadsheet, Link2, LoaderCircle, MoreHorizontal, Plus, RotateCcw, Save, Search, Settings2, Trash2, Users, X } from 'lucide-react'
import { SharedDataTable } from '../../components/SharedDataTable'
import { EmployeeNameCell } from '../employees/EmployeeMiniProfile'
import type { PerformanceFormTemplate } from '../performance-forms/types'
import type { AssessmentEmployee } from './assessmentData'
import {
  assessmentDepartments, assessmentDirectoryEmployees, assessmentTeams, buildAssessmentTasks, companyRatingConfiguration,
  createAssessmentDraft, formatAssessmentDate, formatAssessmentPeriod, getEligibleReviewers, getKpiReviewerId, getReviewerAssignmentIssues, getTargetsForDraft, hasKpiReviewerRequirement, hasRatingQuestions, KPI_REVIEWER_GROUP_ID,
  makeReviewerGroup, manualReviewerKinds, taskIsComplete, taskIsOverdue, validateAssessmentAssignments,
  parseAssessmentPeriod,
} from './assessmentData'
import type { CompanyRatingConfiguration } from './assessmentData'
import type { AssessmentCycle, AssessmentDraft, AssessmentTask, AssessmentTemplate, KpiPeriodPlan, KpiTemplate, KpiTemplateSelection, KpiTemplateSnapshot, ReviewerGroup, TaskResponse, TaskStatus } from './types'
import type { PerformanceScoringConfiguration, ScoreGrade } from './scoring'
import { classifyPerformanceScore, defaultPerformanceScoringConfiguration, roundHalfUp, validatePerformanceScoringConfiguration } from './scoring'
import { getKpiIndicatorIssues, getTemplateFormWeightIssues, getTemplateReviewerWeightIssues, migrateAssessmentTemplate } from './assessmentTemplateData'
import type { AssessmentKpiRecord } from './types'
import { calculateAssessmentKpiAchievement, calculateAssessmentKpiScore } from './assessmentKpiData'
import { findKpiPeriodPlan, getKpiTemplateJobFamily, loadKpiTemplatePeriodRecords, resolveKpiIndicatorValue, snapshotKpiTemplate } from './kpiTemplateData'
import { reviewerKpiFormatHelp, reviewerKpiGuidance, reviewerKpiUnitLabel } from './reviewerKpiGuidance'
import { downloadAssessmentResult } from './assessmentResultExport'
import type { AssessmentPdfBlock } from './assessmentResultExport'

const assessmentListRoute = '/performa/penilaian'
const formatKpiMeasurement = (value: number | string, unit: string) => unit === '%' ? `${value}%` : `${value} ${unit}`
const stepTitles = [
  { id: 'details', label: 'Informasi Penilaian & Karyawan yang Dinilai' },
  { id: 'templates', label: 'Template Penilaian dan Bobot' },
  { id: 'reviewers', label: 'Penilai' },
  { id: 'review', label: 'Tinjau dan Publikasi' },
]
const periodOptions = ['Q1', 'Q2', 'Q3', 'Q4', 'Semester 1', 'Semester 2', 'Tahunan', 'Kustom']
const currentYear = new Date().getFullYear()
const periodYearOptions = Array.from({ length: 11 }, (_, index) => String(currentYear - 5 + index))
const kpiJobFamilyKeywords: Record<string, string[]> = {
  'Customer Support Performance': ['customer support', 'customer success', 'support'],
  Engineering: ['engineering', 'engineer'],
  'Product Management': ['product'],
  'UI/UX Design': ['design', 'ux'],
  'Sales & Account Management': ['sales', 'account', 'commercial'],
  'Finance & Accounting': ['finance', 'accounting'],
  'People Operations': ['people', 'human resources', 'hr', 'culture'],
  Recruitment: ['recruit', 'talent acquisition'],
  'Talent Development': ['talent', 'learning', 'development'],
  'People Leadership': ['manager', 'lead', 'leadership'],
}

const employeeMatchesKpiFamily = (employee: AssessmentEmployee | undefined, family: string) => {
  if (!employee) return false
  const department = assessmentDepartments.find((item) => item.id === employee.departmentId)?.name ?? ''
  const role = `${employee.position} ${department}`.toLocaleLowerCase('id-ID')
  return (kpiJobFamilyKeywords[family] ?? []).some((keyword) => role.includes(keyword))
}

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T
const employeeName = (id: string) => assessmentDirectoryEmployees.find((employee) => employee.id === id)?.name ?? id
const employeeById = (id: string) => assessmentDirectoryEmployees.find((employee) => employee.id === id)
function AssessmentEmployeeAvatar({ employee, stacked = false, large = false }: { employee: AssessmentEmployee; stacked?: boolean; large?: boolean }) {
 const initials = employee.name.trim().split(/\s+/).map((part) => part[0]).filter(Boolean).slice(0, 2).join('').toLocaleUpperCase('id-ID')
 return <span className={`avatar avatar-slate assessment-target-avatar${stacked ? ' is-stacked' : ''}${large ? ' assessment-overall-avatar' : ''}`} role="img" aria-label={`Foto ${employee.name}`}>
  {initials}{employee.photoUrl && <img src={employee.photoUrl} alt="" aria-hidden="true" onError={(event) => { event.currentTarget.style.display = 'none' }} />}
 </span>
}
function AssessmentTargetIdentity({ employees }: { employees: AssessmentEmployee[] }) {
 const anchorRef = useRef<HTMLDivElement>(null)
 const [open, setOpen] = useState(false)
 const popoverId = useId()
 const first = employees[0]
 const remaining = employees.slice(1)
 if (!first) return <span>—</span>
 const content = <ul className="assessment-target-popover-list">{remaining.map((employee) => <li key={employee.id}><AssessmentEmployeeAvatar employee={employee} /><span><strong>{employee.name}</strong><small>{employee.position}</small></span></li>)}</ul>
 return <div className={`assessment-target-identity${employees.length > 1 ? ' is-multiple' : ''}`}>
  {employees.length > 1 && <div className="assessment-target-avatar-stack" aria-label={`${employees.length} karyawan yang dinilai`}>
   {employees.slice(0, 3).map((employee) => <AssessmentEmployeeAvatar key={employee.id} employee={employee} stacked />)}
   {employees.length > 3 && <span className="assessment-target-avatar-overflow" aria-label={`${employees.length - 3} karyawan lainnya di tumpukan`}>+{employees.length - 3}</span>}
  </div>}
  {employees.length === 1 && <AssessmentEmployeeAvatar employee={first} />}
  <div className="assessment-target-identity-copy" ref={anchorRef}><strong>{first.name}</strong>{remaining.length > 0 && <Button variant="link" className="assessment-target-overflow-trigger" aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? popoverId : undefined} onClick={() => setOpen((current) => !current)}>+{remaining.length} lainnya</Button>}<small>{first.position}</small></div>
  {remaining.length > 0 && <ActionPopover id={popoverId} anchorRef={anchorRef} open={open} label={`Karyawan lainnya yang dinilai (${remaining.length})`} content={content} onClose={() => setOpen(false)} />}
 </div>
}
const templateQuestions = (template: PerformanceFormTemplate) => template.sections.flatMap((section) => section.questions)
const taskStatus = (task: AssessmentTask, cycle: AssessmentCycle): TaskStatus | 'Terlambat' => taskIsOverdue(task.dueDate ?? cycle.deadline, task.status) ? 'Terlambat' : task.status
const statusClass = (status: string) => status === 'Aktif' || status === 'Terkirim' || status === 'Terverifikasi' || status === 'Verified' ? 'performance-status--active' : status === 'Draft' || status === 'Dalam Proses' || status === 'Dikembalikan' ? 'performance-status--draft' : status === 'Ditutup' || status === 'Terlambat' ? 'performance-status--archived' : 'performance-status--active'
const assessmentCycleStatusClass = (status: string) => status === 'Aktif' ? 'assessment-status--active' : statusClass(status)
const completionCount = (cycle: AssessmentCycle) => cycle.tasks.filter((task) => taskIsComplete(task.status)).length

type NumericResult = { score: number | null; grade: string | null; responseCount: number; kpiScore?: number | null; kpiContribution?: number | null; components?: Array<{ label: string; score: number; weight: number; contribution: number }> }
const getSubmittedTaskScore = (task: AssessmentTask, config: CompanyRatingConfiguration) => {
  if (task.assessmentTemplateSnapshot.componentType === 'Self-assessment') {
   const evaluation = task.selfAssessmentHrEvaluation
   return evaluation?.status === 'Submitted' && typeof evaluation.score === 'number' && Number.isFinite(evaluation.score) && evaluation.score >= 0 && evaluation.score <= config.scoreCap
    ? evaluation.score
    : null
  }
  const questions = task.templateSnapshot.sections.flatMap((section) => section.questions.filter((question) => (question.type ?? 'rating') === 'rating'))
  if (!questions.length) return null
  const scores = questions.map((question) => {
   const response = task.responses[question.id]
   const qualitativeScore = config.scaleType === 'Kualitatif' && response?.ratingLabel ? config.qualitativeMapping[response.ratingLabel] : undefined
   const numericScore = response?.ratingScore
   const scaleMaximum = Math.max(...config.ratingScale.map((item) => item.value))
   const score = qualitativeScore ?? (typeof numericScore === 'number' && Number.isFinite(numericScore) && scaleMaximum > 0 ? numericScore / scaleMaximum * 100 : undefined)
   return score
  })
  if (scores.some((score) => typeof score !== 'number' || !Number.isFinite(score))) return null
  const validScores = scores as number[]
  return validScores.length ? validScores.reduce((sum, score) => sum + score, 0) / validScores.length : null
}
const calculateTargetResult = (cycle: AssessmentCycle, targetId: string, config: CompanyRatingConfiguration | null, displayGrades?: ScoreGrade[]): NumericResult => {
  if (!config) return { score: null, grade: null, responseCount: 0 }
  if (cycle.tasks.some((task) => task.targetId === targetId && !taskIsComplete(task.status))) return { score: null, grade: null, responseCount: cycle.tasks.filter((task) => task.targetId === targetId && taskIsComplete(task.status)).length }
  if (cycle.tasks.some((task) => task.targetId === targetId && taskIsComplete(task.status) && (task.taskPurpose ?? 'Assessment') === 'Assessment' && task.countsTowardScore !== false && getSubmittedTaskScore(task, config) === null)) return { score: null, grade: null, responseCount: cycle.tasks.filter((task) => task.targetId === targetId && taskIsComplete(task.status)).length }
  const standaloneKpis = cycle.kpiRecordsByTarget?.[targetId]
  if (standaloneKpis?.length && !cycle.kpiTemplateSelections?.length) {
   const scoringConfig = cycle.ratingConfigurationSnapshot ?? defaultPerformanceScoringConfiguration
   const kpiScore = calculateAssessmentKpiScore(standaloneKpis, scoringConfig)
   if (kpiScore === null) return { score: null, grade: null, responseCount: cycle.tasks.filter((task) => task.targetId === targetId && taskIsComplete(task.status)).length, kpiScore: null, kpiContribution: null }
   const componentScores = (cycle.assessmentTemplates ?? []).filter((selection) => selection.snapshot.componentType !== 'KPI').map((selection) => {
    const selectedTasks = cycle.tasks.filter((task) => task.targetId === targetId && task.assessmentTemplateId === selection.templateId && taskIsComplete(task.status))
    const formScores = selectedTasks.map((task) => getSubmittedTaskScore(task, config)).filter((score): score is number => score !== null)
    if (!formScores.length) return null
    const score = formScores.reduce((sum, value) => sum + value, 0) / formScores.length
    return { score, component: selection.snapshot.componentType === 'Self-assessment' ? 'Self' as const : '360' as const, selectionWeight: selection.weight }
   }).filter((item): item is { score: number; component: 'Self' | '360'; selectionWeight: number } => item !== null)
   const otherContribution = (['360', 'Self'] as const).reduce((sum, component) => {
    const rows = componentScores.filter((item) => item.component === component)
    const denominator = rows.reduce((total, item) => total + item.selectionWeight, 0)
    if (!denominator) return sum
    const componentScore = rows.reduce((total, item) => total + item.score * item.selectionWeight / denominator, 0)
    return sum + componentScore * scoringConfig.formWeights[component] / 100
   }, 0)
   const kpiContribution = kpiScore * scoringConfig.formWeights.KPI / 100
   const score = roundHalfUp(Math.min(scoringConfig.scoreCap, kpiContribution + otherContribution))
   const components = [
    { label: 'KPI', score: kpiScore, weight: scoringConfig.formWeights.KPI, contribution: kpiContribution },
    ...(['360', 'Self'] as const).flatMap((component) => {
     const rows = componentScores.filter((item) => item.component === component)
     const weight = scoringConfig.formWeights[component]
     if (!rows.length) return []
     const score = rows.reduce((total, item) => total + item.score * item.selectionWeight, 0) / rows.reduce((total, item) => total + item.selectionWeight, 0)
     return [{ label: component === '360' ? '360 Review' : 'Self-assessment', score, weight, contribution: score * weight / 100 }]
    }),
   ]
   return { score, grade: classifyPerformanceScore(score, displayGrades ? { ...scoringConfig, grades: displayGrades } : scoringConfig), responseCount: cycle.tasks.filter((task) => task.targetId === targetId && taskIsComplete(task.status)).length, kpiScore, kpiContribution, components }
  }
  const templateScores = (cycle.assessmentTemplates ?? []).flatMap<{ score: number; weight: number; responseCount: number; component: 'KPI' | '360 Review' | 'Self-assessment' }>((selected) => {
   const recipe = selected.snapshot
   if (recipe.componentType === 'KPI') {
    const submitted = cycle.tasks.find((task) => task.targetId === targetId && task.assessmentTemplateId === selected.templateId && task.taskPurpose === 'KPI actual submission' && taskIsComplete(task.status))
    const verified = cycle.tasks.find((task) => task.targetId === targetId && task.assessmentTemplateId === selected.templateId && task.taskPurpose === 'KPI actual verification' && taskIsComplete(task.status))
    const kpiQuestions = verified?.templateSnapshot.sections.flatMap((section) => section.questions).filter((question) => question.type === 'kpi') ?? []
    if (submitted && verified && kpiQuestions.length) {
      const scores = kpiQuestions.map((question) => {
       const actual = verified.responses[question.id]?.verifiedValue
       const target = question.targetValue
       if (actual === undefined || target === undefined || !Number.isFinite(target)) return null
       const weight = question.weight ?? 0
       if (question.kpiDirection === 'Lower is better') return { score: actual <= target ? config.scoreCap : Math.max(0, target / actual * config.scoreCap), weight }
       if (question.kpiDirection === 'Target range') {
        const upper = question.kpiTargetMax
        if (upper === undefined || !Number.isFinite(upper)) return null
        const score = actual < target ? actual / target * config.scoreCap : actual > upper ? upper / actual * config.scoreCap : config.scoreCap
        return { score: Math.max(0, score), weight }
       }
       return { score: target === 0 ? actual >= 0 ? config.scoreCap : 0 : Math.min(config.scoreCap, Math.max(0, actual / target * config.scoreCap)), weight }
      })
      if (scores.some((item) => item === null) || scores.reduce((sum, item) => sum + (item?.weight ?? 0), 0) !== 100) return []
      const rows = scores as Array<{ score: number; weight: number }>
      return [{ score: rows.reduce((sum, item) => sum + item.score * item.weight / 100, 0), weight: selected.weight, responseCount: 1, component: 'KPI' as const }]
    }
    const indicators = recipe.kpiIndicators ?? []
    if (!submitted || !verified || !indicators.length) return []
    const indicatorScores = indicators.map((indicator) => {
      const actual = verified.responses[indicator.id]?.numericValue
      const target = Number(indicator.target)
      if (actual === undefined || !Number.isFinite(target)) return null
      if (indicator.direction === 'Lebih rendah lebih baik') return { score: actual <= target ? config.scoreCap : Math.max(0, target / actual * config.scoreCap), weight: indicator.weight }
      if (indicator.direction === 'Rentang target') {
       const upper = Number(indicator.targetMax)
       if (!Number.isFinite(upper)) return null
       const score = actual < target ? actual / target * config.scoreCap : actual > upper ? upper / actual * config.scoreCap : config.scoreCap
       return { score: Math.max(0, score), weight: indicator.weight }
      }
      return { score: target === 0 ? actual >= 0 ? config.scoreCap : 0 : Math.min(config.scoreCap, Math.max(0, actual / target * config.scoreCap)), weight: indicator.weight }
    })
    if (indicatorScores.some((item) => item === null) || indicatorScores.reduce((sum, item) => sum + (item?.weight ?? 0), 0) !== 100) return []
    const rows = indicatorScores as Array<{ score: number; weight: number }>
    return [{ score: rows.reduce((sum, item) => sum + item.score * item.weight / 100, 0), weight: selected.weight, responseCount: 1, component: 'KPI' as const }]
   }
   const formScores = recipe.reviewerGroups.flatMap((group) => group.forms.map((assignment) => {
    const submitted = cycle.tasks.filter((task) => task.targetId === targetId && task.assessmentTemplateId === selected.templateId && task.reviewerGroupKind === group.kind && task.templateId === assignment.formId && taskIsComplete(task.status))
    const responseScores = submitted.map((task) => getSubmittedTaskScore(task, config)).filter((score): score is number => score !== null)
    const score = responseScores.length === submitted.length && submitted.length ? responseScores.reduce((sum, value) => sum + value, 0) / responseScores.length : null
    return { score, weight: group.weight === undefined ? assignment.weight : group.weight * assignment.weight / 100, responseCount: responseScores.length }
   }))
   if (formScores.some((item) => item.weight > 0 && item.score === null)) return []
   const availableForms = formScores.filter((item): item is typeof item & { score: number } => item.score !== null && item.weight > 0)
   const denominator = availableForms.reduce((sum, item) => sum + item.weight, 0)
   if (!recipe.componentType) return []
   return denominator ? [{ score: availableForms.reduce((sum, item) => sum + item.score * item.weight, 0) / denominator, weight: selected.weight, responseCount: availableForms.reduce((sum, item) => sum + item.responseCount, 0), component: recipe.componentType }] : []
  })
  const templateKpiScores = (cycle.kpiTemplateSelections ?? []).filter((selection) => selection.snapshot.scope === 'Individu').map((selection) => {
   const records = (cycle.kpiRecordsByTarget?.[targetId] ?? []).filter((record) => record.templateId === selection.templateId)
   const score = calculateAssessmentKpiScore(records, cycle.ratingConfigurationSnapshot ?? defaultPerformanceScoringConfiguration)
   return score === null ? null : { score, weight: selection.weight, responseCount: 0, component: 'KPI' as const }
  })
  const hasNewKpiComponents = (cycle.kpiTemplateSelections ?? []).some((selection) => selection.snapshot.scope === 'Individu')
  if (templateScores.length !== (cycle.assessmentTemplates ?? []).length) return { score: null, grade: null, responseCount: cycle.tasks.filter((task) => task.targetId === targetId && taskIsComplete(task.status)).length }
  if (hasNewKpiComponents && (templateKpiScores.some((item) => item === null) || templateScores.length !== (cycle.assessmentTemplates ?? []).filter((selection) => selection.snapshot.componentType !== 'KPI').length)) return { score: null, grade: null, responseCount: cycle.tasks.filter((task) => task.targetId === targetId && taskIsComplete(task.status)).length, kpiScore: null, kpiContribution: null }
  const availableTemplates = [...templateScores, ...templateKpiScores.filter((item): item is NonNullable<typeof item> => item !== null)].filter((item) => item.weight > 0)
  const denominator = availableTemplates.reduce((sum, item) => sum + item.weight, 0)
  if (!denominator) return { score: null, grade: null, responseCount: 0 }
  const hasKpiTemplateSelection = (cycle.kpiTemplateSelections ?? []).some((selection) => selection.snapshot.scope === 'Individu')
  const weightedScore = availableTemplates.reduce((sum, item) => sum + item.score * item.weight, 0) / (hasKpiTemplateSelection ? 100 : denominator)
  const score = roundHalfUp(Math.min(config.scoreCap, weightedScore))
  const grade = (displayGrades ?? config.grades).find((item) => score >= item.min && score <= item.max)
  const kpiWeight = (cycle.kpiTemplateSelections ?? []).filter((selection) => selection.snapshot.scope === 'Individu').reduce((sum, selection) => sum + selection.weight, 0)
  const kpiContribution = hasKpiTemplateSelection ? templateKpiScores.reduce((sum, item) => sum + (item?.score ?? 0) * (item?.weight ?? 0) / 100, 0) : undefined
  const kpiScore = hasKpiTemplateSelection && kpiWeight ? roundHalfUp((kpiContribution ?? 0) / kpiWeight * 100) : undefined
  const components = (['KPI', '360 Review', 'Self-assessment'] as const).flatMap<{ label: string; score: number; weight: number; contribution: number }>((component) => {
   const rows = availableTemplates.filter((item) => item.component === component)
   if (!rows.length) return []
   const weight = rows.reduce((sum, item) => sum + item.weight, 0)
   const componentScore = rows.reduce((sum, item) => sum + item.score * item.weight, 0) / weight
   return [{ label: component, score: componentScore, weight, contribution: componentScore * weight / 100 }]
  })
  return { score, grade: grade?.label ?? null, responseCount: availableTemplates.reduce((sum, item) => sum + item.responseCount, 0), components, ...(hasKpiTemplateSelection ? { kpiScore, kpiContribution } : {}) }
}

/** Shared result calculation for released analytics, using the same cycle snapshots as the result workflow. */
export const calculateFinalAssessmentTargetResult = (cycle: AssessmentCycle, targetId: string): NumericResult =>
 calculateTargetResult(cycle, targetId, cycle.ratingConfigurationSnapshot, cycle.ratingConfigurationSnapshot?.grades)

function AssessmentEmployeeTablePicker({ employees, selectedIds, onToggle, selectionMode = 'multiple', ariaLabel }: {
  employees: AssessmentEmployee[]
  selectedIds: string[]
  onToggle: (employeeId: string) => void
  selectionMode?: 'multiple' | 'single'
  ariaLabel: string
}) {
  const [query, setQuery] = useState('')
  const [departmentId, setDepartmentId] = useState('')
  const [teamId, setTeamId] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const departments = [...new Set(employees.map((employee) => employee.departmentId))].map((id) => ({ id, name: assessmentDepartments.find((department) => department.id === id)?.name ?? id }))
  const teams = [...new Set(employees.map((employee) => employee.teamId))].map((id) => ({ id, name: assessmentTeams.find((team) => team.id === id)?.name ?? id }))
  const filtered = useMemo(() => {
   const normalizedQuery = query.trim().toLocaleLowerCase('id-ID')
   return employees.filter((employee) => {
    const matchesQuery = !normalizedQuery || `${employee.name} ${employee.position} ${employee.id}`.toLocaleLowerCase('id-ID').includes(normalizedQuery)
    return matchesQuery && (!departmentId || employee.departmentId === departmentId) && (!teamId || employee.teamId === teamId)
   })
  }, [employees, query, departmentId, teamId])
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const visiblePage = Math.min(page, totalPages)
  const pageEmployees = filtered.slice((visiblePage - 1) * pageSize, visiblePage * pageSize)
  const allPageSelected = pageEmployees.length > 0 && pageEmployees.every((employee) => selectedIds.includes(employee.id))
  const somePageSelected = pageEmployees.some((employee) => selectedIds.includes(employee.id))
  const departmentName = (id: string) => assessmentDepartments.find((item) => item.id === id)?.name ?? id
  const resetPage = () => setPage(1)
  const togglePage = () => {
   const shouldSelect = !allPageSelected
   pageEmployees.forEach((employee) => {
    const isSelected = selectedIds.includes(employee.id)
    if (isSelected !== shouldSelect) onToggle(employee.id)
   })
  }

  return <div className="assessment-employee-picker" aria-label={ariaLabel}>
   <div className="assessment-employee-picker-toolbar">
    <TextField leading={<Search size={16} aria-hidden="true" />} value={query} onChange={(event) => { setQuery(event.target.value); resetPage() }} placeholder="Cari nama, jabatan, atau ID karyawan" aria-label="Cari karyawan berdasarkan nama, jabatan, atau ID" />
    <SelectField searchable value={departmentId} options={[{ value: '', label: 'Semua departemen' }, ...departments.map((item) => ({ value: item.id, label: item.name }))]} onValueChange={(value) => { setDepartmentId(value); resetPage() }} ariaLabel="Filter departemen karyawan" />
    <SelectField searchable value={teamId} options={[{ value: '', label: 'Semua tim' }, ...teams.map((item) => ({ value: item.id, label: item.name }))]} onValueChange={(value) => { setTeamId(value); resetPage() }} ariaLabel="Filter tim karyawan" />
   </div>
   <div className="assessment-picker-page-selection">{selectionMode === 'multiple' && <><Checkbox checked={allPageSelected} indeterminate={somePageSelected && !allPageSelected} onChange={togglePage} aria-label={`Pilih semua ${pageEmployees.length} karyawan di halaman ini`} /><span>Pilih semua di halaman ini <small>({pageEmployees.length} karyawan)</small></span></>}<span className="assessment-picker-result-count">{filtered.length} karyawan ditemukan</span></div>
   <SharedDataTable wrapperClassName="assessment-employee-shared-table" dataCount={filtered.length} caption={ariaLabel} initialPageSize={10} pageSizeOptions={[10]} resetKey={`${query}|${departmentId}|${teamId}`} onPaginationChange={(nextPage, nextPageSize) => { setPage(nextPage); setPageSize(nextPageSize) }} externallyPaginated>
    <table className="assessment-table assessment-employee-picker-table"><thead><tr><th scope="col"><span className="sr-only">Pilih</span></th><th scope="col">Nama karyawan</th><th scope="col">Jabatan</th><th scope="col">Departemen</th></tr></thead><tbody>
      {pageEmployees.map((employee) => <tr key={employee.id}>
       <td><Checkbox checked={selectedIds.includes(employee.id)} onChange={() => onToggle(employee.id)} aria-label={`${selectionMode === 'single' ? 'Pilih' : selectedIds.includes(employee.id) ? 'Hapus pilihan' : 'Pilih'} ${employee.name}`} /></td>
       <td><strong><EmployeeNameCell employeeId={employee.id} name={employee.name} /></strong><small>{employee.id}{employee.isDemo ? ' · Data demo' : ''}</small></td>
       <td>{employee.position}</td>
       <td>{departmentName(employee.departmentId)}</td>
      </tr>)}
      {!filtered.length && <EmptyState asTableRow colSpan={4} title="Karyawan tidak ditemukan" text="Ubah kata pencarian atau filter organisasi untuk melihat hasil lainnya." />}
    </tbody></table>
   </SharedDataTable>
  </div>
}

type PageProps = { onNavigate: (path: string, replace?: boolean) => void }
type AssessmentLifecycleAction = 'publish' | 'close' | 'delete'
type ListProps = PageProps & {
  assessments: AssessmentCycle[]
  templates: PerformanceFormTemplate[]
  assessmentTemplates: AssessmentTemplate[]
  onUpdateAssessment: (cycle: AssessmentCycle) => void
  onDeleteAssessment: (id: string) => void
  scoringConfiguration: PerformanceScoringConfiguration
  onSaveScoringConfiguration: (configuration: PerformanceScoringConfiguration) => void
  canManageScoring: boolean
}

const defaultScoreCategoryColors = ['#3974f3', '#087c4c', '#956000', '#667085', '#b54747']

function scoreGradeBadgeStyle(grade: ScoreGrade | undefined) {
 const color = grade?.color
 return color ? { color, borderColor: `${color}55`, backgroundColor: `${color}14` } : undefined
}

function ScoreCategoryConfigurationDialog({ configuration, onClose, onSave }: {
 configuration: PerformanceScoringConfiguration
 onClose: () => void
 onSave: (configuration: PerformanceScoringConfiguration) => void
}) {
 const initialFocus = useRef<HTMLInputElement>(null)
 const dialogRef = useRef<HTMLElement>(null)
 const [grades, setGrades] = useState<ScoreGrade[]>(() => configuration.grades.map((grade, index) => ({ ...grade, color: grade.color ?? defaultScoreCategoryColors[index % defaultScoreCategoryColors.length] })))
 const dialogId = useId()
 const draft = { ...configuration, grades }
 const errors = validatePerformanceScoringConfiguration(draft)
 const update = (index: number, patch: Partial<ScoreGrade>) => setGrades((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, ...patch } : item))

 useEffect(() => {
  const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
  initialFocus.current?.focus()
  const onKeyDown = (event: KeyboardEvent) => {
   if (event.key === 'Escape') { event.preventDefault(); onClose(); return }
   if (event.key !== 'Tab' || !dialogRef.current) return
   const items = Array.from(dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'))
   if (!items.length) { event.preventDefault(); dialogRef.current.focus(); return }
   if (event.shiftKey && document.activeElement === items[0]) { event.preventDefault(); items[items.length - 1].focus() }
   else if (!event.shiftKey && document.activeElement === items[items.length - 1]) { event.preventDefault(); items[0].focus() }
  }
  document.addEventListener('keydown', onKeyDown)
  return () => { document.removeEventListener('keydown', onKeyDown); if (previousFocus?.isConnected) previousFocus.focus() }
 }, [onClose])

 const save = () => {
  if (errors.length) return
  onSave({ ...configuration, grades: grades.map((grade) => ({ ...grade, label: grade.label.trim() })), version: configuration.version + 1, status: 'Aktif', updatedAt: new Date().toISOString() })
  onClose()
 }

 return <div className="workflow-dialog-backdrop score-category-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
  <section ref={dialogRef} className="workflow-dialog score-category-dialog" role="dialog" aria-modal="true" aria-labelledby={`${dialogId}-title`} tabIndex={-1}>
   <header className="workflow-dialog-title-header"><div><h2 id={`${dialogId}-title`}>Konfigurasi Kategori Nilai</h2><p>Atur label dan warna berdasarkan rentang skor akhir 0–{configuration.scoreCap}. Perubahan ini tidak mengubah perhitungan skor.</p></div><Button variant="icon" aria-label="Tutup konfigurasi kategori nilai" onClick={onClose}><X size={18} /></Button></header>
   <div className="workflow-dialog-body score-category-dialog-body">
    <div className="score-category-guidance"><strong>Batas rentang diperiksa secara inklusif.</strong><span>Rentang mengikuti batas 0–{configuration.scoreCap} dan toleransi pemisah 0,0001 yang digunakan validasi grade perusahaan saat ini.</span></div>
    <div className="score-category-list">{grades.map((grade, index) => <section className="score-category-row" key={`grade-${index}`}>
     <div className="score-category-row-heading"><strong>Kategori {index + 1}</strong>{grades.length > 1 && <Button variant="link" className="score-category-remove" onClick={() => setGrades((items) => items.filter((_, itemIndex) => itemIndex !== index))}>Hapus</Button>}</div>
     <FormField label="Label kategori" className="score-category-label-field"><TextField inputRef={index === 0 ? initialFocus : undefined} value={grade.label} placeholder="Contoh: Sangat Baik" onChange={(event) => update(index, { label: event.target.value })} aria-label={`Label kategori ${index + 1}`} /></FormField>
     <div className="score-category-range-row">
      <FormField label="Nilai dari"><TextField type="number" min="0" max={configuration.scoreCap} step="0.0001" value={Number.isFinite(grade.min) ? grade.min : ''} onChange={(event) => update(index, { min: event.target.value === '' ? Number.NaN : Number(event.target.value) })} aria-label={`Nilai dari kategori ${index + 1}`} /></FormField>
      <FormField label="Nilai sampai"><TextField type="number" min="0" max={configuration.scoreCap} step="0.0001" value={Number.isFinite(grade.max) ? grade.max : ''} onChange={(event) => update(index, { max: event.target.value === '' ? Number.NaN : Number(event.target.value) })} aria-label={`Nilai sampai kategori ${index + 1}`} /></FormField>
     </div>
     <FormField label="Warna label" className="score-category-color-field"><div className="score-category-color-control"><input type="color" value={grade.color ?? '#3974f3'} onChange={(event) => update(index, { color: event.target.value })} aria-label={`Pilih warna label kategori ${index + 1}`} /><code>{grade.color ?? '#3974f3'}</code><span className="score-category-preview" style={scoreGradeBadgeStyle(grade)}>{grade.label.trim() || 'Pratinjau label'}</span></div></FormField>
    </section>)}</div>
    <Button variant="outline" className="score-category-add" onClick={() => setGrades((items) => [...items, { label: '', min: Number.NaN, max: Number.NaN, color: defaultScoreCategoryColors[0] }])}><Plus size={16} />Tambah kategori</Button>
    {errors.length > 0 && <div className="assessment-validation score-category-errors" role="alert"><strong>Periksa kategori nilai.</strong><ul>{errors.map((error) => <li key={error}>{error}</li>)}</ul></div>}
   </div>
   <footer className="workflow-dialog-footer"><Button variant="outline" onClick={onClose}>Batal</Button><Button variant="primary" onClick={save} disabled={errors.length > 0}><Save size={16} />Simpan kategori</Button></footer>
  </section>
 </div>
}

const canPublishAssessment = (cycle: AssessmentCycle, templates: PerformanceFormTemplate[], assessmentTemplates: AssessmentTemplate[]) => {
  const performancePeriod = parseAssessmentPeriod(cycle.period, cycle.periodYear)
  const renewalAssessment = cycle.purpose === 'Tinjauan perpanjangan kontrak' || `${cycle.name} ${cycle.description}`.toLocaleLowerCase('id-ID').includes('kontrak') || `${cycle.name} ${cycle.description}`.toLocaleLowerCase('id-ID').includes('renewal') || `${cycle.name} ${cycle.description}`.toLocaleLowerCase('id-ID').includes('perpanjang')
  const hasAnyComponent = Boolean(cycle.assessmentTemplates?.length || cycle.kpiTemplateSelections?.length)
  if (cycle.scope !== 'Individu' || (cycle.kpiTemplateSelections ?? []).some((selection) => selection.snapshot.scope !== 'Individu') || cycle.status !== 'Draft' || !cycle.name.trim() || !performancePeriod.period || !performancePeriod.year || cycle.period === 'Kustom' && (!cycle.performanceStartDate || !cycle.performanceEndDate || cycle.performanceEndDate < cycle.performanceStartDate) || !cycle.startDate || !cycle.deadline || getTargetsForDraft(cycle).length !== 1 || !hasAnyComponent || cycle.assessmentTemplates?.length > 0 && !cycle.reviewerGroups.length) return false
  if (renewalAssessment && !cycle.kpiTemplateSelections?.length && getTargetsForDraft(cycle).some((targetId) => {
   const records = cycle.kpiRecordsByTarget?.[targetId] ?? []
   return !records.length || records.reduce((sum, item) => sum + item.weight, 0) !== 100 || records.some((item) => !item.name.trim() || !item.description.trim() || !item.unit.trim() || !Number.isFinite(item.targetValue))
  })) return false
  if ((cycle.assessmentTemplates.length || cycle.kpiTemplateSelections?.length) && validateAssessmentAssignments(cycle).length) return false
  if ([...cycle.assessmentTemplates, ...(cycle.kpiTemplateSelections ?? [])].reduce((sum, item) => sum + item.weight, 0) !== 100) return false
  if ((cycle.kpiTemplateSelections ?? []).some((selection) => {
   const targetIds = selection.snapshot.scope === 'Individu' ? getTargetsForDraft(cycle) : cycle.scopeUnitIds
   return !targetIds.length || targetIds.some((targetId) => {
    const rows = (selection.snapshot.scope === 'Individu' ? cycle.kpiRecordsByTarget?.[targetId] : cycle.kpiRecordsByScope?.[targetId])?.filter((record) => record.templateId === selection.templateId) ?? []
    return rows.length !== selection.snapshot.indicators.length || rows.some((record) => !Number.isFinite(record.targetValue))
   })
  })) return false
  const activeRecipes = new Map(assessmentTemplates.filter((item) => item.status === 'Aktif').map((item) => [item.id, item]))
  const assignmentsAreValid = cycle.assessmentTemplates.every((item) => {
   const recipe = item.snapshot
   if (!activeRecipes.get(item.templateId) || !recipe || recipe.legacyComponentTypeReviewRequired || validatePerformanceScoringConfiguration(recipe.scoringConfigurationSnapshot ?? defaultPerformanceScoringConfiguration).length) return false
   if (recipe.componentType === 'KPI') return !getKpiIndicatorIssues(recipe).length
   return recipe.reviewerGroups.length > 0 && recipe.reviewerGroups.every((group) => group.forms.length > 0 && group.forms.every((assignment) => Boolean(templates.find((candidate) => candidate.id === assignment.formId && candidate.status === 'Aktif'))))
  })
  return assignmentsAreValid && (buildAssessmentTasks(cycle, templates, assessmentTemplates).length > 0 || Boolean(cycle.kpiTemplateSelections?.length))
}

function AssessmentLifecycleConfirmation({ cycle, action, onCancel, onConfirm }: { cycle: AssessmentCycle; action: AssessmentLifecycleAction; onCancel: () => void; onConfirm: () => void }) {
  const config = action === 'delete'
   ? { tone: 'destructive' as const, title: `Hapus penilaian "${cycle.name}"?`, description: 'Penilaian ini akan dihapus dari daftar dan tidak dapat dipulihkan.', label: 'Hapus penilaian', icon: <Trash2 size={30} /> }
   : action === 'close'
    ? { tone: 'warning' as const, title: `Tutup siklus "${cycle.name}"?`, description: 'Tugas yang belum terkirim tidak dapat dilanjutkan setelah siklus ditutup.', label: 'Tutup penilaian', icon: <CircleX size={30} /> }
    : { tone: 'primary' as const, title: `Terbitkan penilaian "${cycle.name}"?`, description: 'Tugas penilaian akan dibuat untuk target dan kelompok penilai yang sudah ditetapkan.', label: 'Terbitkan penilaian', icon: <CircleCheck size={30} /> }
  return <div className="po-create-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onCancel() }}>
   <ConfirmationDialog actionTone={config.tone} icon={config.icon} title={config.title} description={config.description} confirmLabel={config.label} cancelLabel="Batal" onCancel={onCancel} onConfirm={onConfirm} />
  </div>
}

export function PerformanceAssessmentsPage({ assessments, templates, assessmentTemplates, onUpdateAssessment, onDeleteAssessment, scoringConfiguration, onSaveScoringConfiguration, canManageScoring, onNavigate }: ListProps) {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('Semua status')
  const [activeActionId, setActiveActionId] = useState<string | null>(null)
  const [confirmation, setConfirmation] = useState<{ cycle: AssessmentCycle; action: AssessmentLifecycleAction } | null>(null)
  const [scoreCategoryOpen, setScoreCategoryOpen] = useState(false)
  const actionRef = useRef<HTMLDivElement>(null)
  const individualAssessments = useMemo(() => assessments.filter((cycle) => cycle.scope === 'Individu').sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [assessments])
  const assessmentSummary = useMemo(() => individualAssessments.reduce((counts, cycle) => {
   counts.total += 1
   if (cycle.status === 'Aktif') counts.inProgress += 1
   else if (cycle.status === 'Selesai') counts.completed += 1
   else if (cycle.status === 'Draft') counts.draft += 1
   return counts
  }, { total: 0, inProgress: 0, completed: 0, draft: 0 }), [individualAssessments])
  const filtered = useMemo(() => individualAssessments.filter((cycle) => {
   const matchesText = `${cycle.name} ${cycle.period} ${cycle.periodYear ?? ''} ${formatAssessmentPeriod(cycle.period, cycle.periodYear)} ${cycle.scope}`.toLocaleLowerCase('id-ID').includes(search.toLocaleLowerCase('id-ID'))
   return matchesText && (status === 'Semua status' || cycle.status === status)
  }), [individualAssessments, search, status])
  const confirmLifecycleAction = () => {
   if (!confirmation) return
   const { cycle, action } = confirmation
   if (action === 'delete') {
    if (cycle.tasks.some((task) => taskIsComplete(task.status))) { setConfirmation(null); return }
    onDeleteAssessment(cycle.id)
   } else if (action === 'close') {
    if (cycle.status !== 'Aktif') { setConfirmation(null); return }
    onUpdateAssessment({ ...cycle, status: 'Ditutup', updatedAt: new Date().toISOString() })
   } else {
    if (!canPublishAssessment(cycle, templates, assessmentTemplates)) { setConfirmation(null); return }
    const now = new Date().toISOString()
    onUpdateAssessment({ ...cycle, status: 'Aktif', tasks: buildAssessmentTasks(cycle, templates, assessmentTemplates), ratingConfigurationSnapshot: clone(scoringConfiguration), publishedAt: now, updatedAt: now })
   }
   setConfirmation(null)
  }
  const rowActions = (cycle: AssessmentCycle) => {
   const openDetails = () => onNavigate(`${assessmentListRoute}/${encodeURIComponent(cycle.id)}`)
   const submittedResponses = cycle.tasks.filter((task) => taskIsComplete(task.status)).length
   const canDelete = cycle.status !== 'Selesai' && submittedResponses === 0
   if (cycle.status === 'Draft') return [
    { label: 'Lihat detail', icon: <Eye size={16} />, onSelect: openDetails },
    { label: 'Edit draf', icon: <Edit3 size={16} />, onSelect: () => onNavigate(`${assessmentListRoute}/${encodeURIComponent(cycle.id)}/edit?wizardStep=1`) },
    ...(canPublishAssessment(cycle, templates, assessmentTemplates) ? [{ label: 'Terbitkan', icon: <CircleCheck size={16} />, onSelect: () => setConfirmation({ cycle, action: 'publish' }) }] : []),
    ...(canDelete ? [{ label: 'Hapus draf', icon: <Trash2 size={16} />, onSelect: () => setConfirmation({ cycle, action: 'delete' }) }] : []),
   ]
   if (cycle.status === 'Aktif') return [
    { label: 'Kelola progres', icon: <ClipboardList size={16} />, onSelect: openDetails },
    { label: 'Lihat hasil', icon: <FileText size={16} />, onSelect: () => onNavigate(`${assessmentListRoute}/${encodeURIComponent(cycle.id)}/results`) },
    { label: 'Tutup penilaian', icon: <CircleX size={16} />, onSelect: () => setConfirmation({ cycle, action: 'close' }) },
    ...(canDelete ? [{ label: 'Hapus penilaian', icon: <Trash2 size={16} />, onSelect: () => setConfirmation({ cycle, action: 'delete' }) }] : []),
   ]
   return [
    { label: 'Lihat detail', icon: <Eye size={16} />, onSelect: openDetails },
    { label: 'Lihat hasil', icon: <FileText size={16} />, onSelect: () => onNavigate(`${assessmentListRoute}/${encodeURIComponent(cycle.id)}/results`) },
    ...(canDelete ? [{ label: 'Hapus penilaian', icon: <Trash2 size={16} />, onSelect: () => setConfirmation({ cycle, action: 'delete' }) }] : []),
   ]
  }
  return <main className="content performance-content assessment-content">
   <div className="area-heading assessment-heading"><div><div className="eyebrow">PERFORMA</div><h1>Penilaian</h1><p>Kelola siklus penilaian kinerja dan pantau penyelesaiannya.</p></div>{canManageScoring && <div className="assessment-heading-actions"><Button variant="outline" onClick={() => setScoreCategoryOpen(true)}><Settings2 size={16} />Konfigurasi Kategori Nilai</Button></div>}</div>
   <section className="assessment-detail-metrics assessment-list-metrics" aria-label="Ringkasan siklus penilaian">
    <Surface><span>Total siklus</span><strong>{assessmentSummary.total}</strong></Surface>
    <Surface><span>Dalam proses</span><strong>{assessmentSummary.inProgress}</strong></Surface>
    <Surface><span>Selesai</span><strong>{assessmentSummary.completed}</strong></Surface>
    <Surface><span>Draf / belum diterbitkan</span><strong>{assessmentSummary.draft}</strong></Surface>
   </section>
   <Surface className="assessment-list-surface">
    <div className="assessment-toolbar"><TextField className="search-field" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari nama penilaian, periode, tahun, atau cakupan" aria-label="Cari penilaian" /><SelectField searchable className="assessment-status-filter" value={status} options={['Semua status', 'Draft', 'Aktif', 'Selesai', 'Ditutup'].map((value) => ({ value, label: value }))} onValueChange={setStatus} ariaLabel="Filter status penilaian" /><Button variant="primary" onClick={() => onNavigate(`${assessmentListRoute}/new?wizardStep=1`)}><Plus size={17} />Buat Penilaian</Button></div>
       <div className="assessment-table-wrap"><SharedDataTable dataCount={filtered.length} caption="Daftar penilaian karyawan individu" stickyActionColumn><table className="assessment-table assessment-cycle-list-table"><thead><tr><th>Nama penilaian</th><th>Periode</th><th>Tanggal dibuat</th><th>Karyawan yang dinilai</th><th>Penyelesaian</th><th>Tenggat reviewer</th><th>Status</th><th className="action-cell">Aksi</th></tr></thead><tbody>
      {filtered.map((cycle) => {
       const targetEmployees = getTargetsForDraft(cycle).map((targetId) => employeeById(targetId)).filter((employee): employee is AssessmentEmployee => Boolean(employee))
       return <tr key={cycle.id}>
       <td><button className="assessment-title-link" type="button" onClick={() => onNavigate(`${assessmentListRoute}/${encodeURIComponent(cycle.id)}`)}>{cycle.name || 'Penilaian tanpa nama'}</button><small>{cycle.description || cycle.id}</small></td>
       <td>{formatAssessmentPeriod(cycle.period, cycle.periodYear)}{cycle.period === 'Kustom' && cycle.performanceStartDate && cycle.performanceEndDate && <small>{formatAssessmentDate(cycle.performanceStartDate)} – {formatAssessmentDate(cycle.performanceEndDate)}</small>}</td><td>{formatAssessmentDate(cycle.createdAt.slice(0, 10))}</td><td className="assessment-target-cell"><AssessmentTargetIdentity employees={targetEmployees} /></td>
       <td>{cycle.status === 'Draft' ? 'Belum diterbitkan' : `${completionCount(cycle)} / ${cycle.tasks.length} tugas`}</td><td>{formatAssessmentDate(cycle.deadline)}</td>
       <td><span className={`performance-status ${assessmentCycleStatusClass(cycle.status)}`}><i />{cycle.status}</span>{cycle.status === 'Draft' && <Button className="assessment-resume" variant="link" onClick={() => onNavigate(`${assessmentListRoute}/${encodeURIComponent(cycle.id)}/edit?wizardStep=1`)}>Lanjutkan</Button>}</td>
       <td className="action-cell"><div className="candidate-action-control" ref={activeActionId === cycle.id ? actionRef : undefined}><Button variant="icon" className="more-action" onClick={() => setActiveActionId(activeActionId === cycle.id ? null : cycle.id)} aria-expanded={activeActionId === cycle.id} aria-haspopup="menu" aria-label={`Aksi penilaian ${cycle.name}`}><MoreHorizontal size={20} /></Button><ActionPopover open={activeActionId === cycle.id} anchorRef={actionRef} label={`Aksi penilaian ${cycle.name}`} onClose={() => setActiveActionId(null)} actions={rowActions(cycle)} /></div></td>
      </tr>
      })}
      {!filtered.length && <tr><td colSpan={8}><EmptyState className="empty-state--table" icon={<ClipboardList size={27} />} title={assessments.length ? 'Tidak ada penilaian yang cocok' : 'Belum ada siklus penilaian'} text={assessments.length ? 'Ubah kata kunci atau filter status.' : 'Buat siklus penilaian untuk mulai menetapkan target, penilai, dan formulir.'} /></td></tr>}
    </tbody></table></SharedDataTable></div>
   </Surface>
   <PresenceGate show={Boolean(confirmation)}>{confirmation && createPortal(<AssessmentLifecycleConfirmation cycle={confirmation.cycle} action={confirmation.action} onCancel={() => setConfirmation(null)} onConfirm={confirmLifecycleAction} />, document.body)}</PresenceGate>
   <PresenceGate show={scoreCategoryOpen}>{scoreCategoryOpen && createPortal(<ScoreCategoryConfigurationDialog configuration={scoringConfiguration} onClose={() => setScoreCategoryOpen(false)} onSave={onSaveScoringConfiguration} />, document.body)}</PresenceGate>
  </main>
}

type CreateProps = PageProps & {
  templates: PerformanceFormTemplate[]
  assessmentTemplates: AssessmentTemplate[]
  kpiTemplates: KpiTemplate[]
  kpiPlans: KpiPeriodPlan[]
  onKpiPlansChange: (plans: KpiPeriodPlan[]) => void
  onSaveDraft: (cycle: AssessmentCycle) => void
  onPublish: (cycle: AssessmentCycle) => void
  initialDraft?: AssessmentCycle
  routeStep: number
  editingId?: string
  scoringConfiguration: PerformanceScoringConfiguration
}

export function PerformanceAssessmentCreatePage({ templates, assessmentTemplates, kpiTemplates, kpiPlans, onKpiPlansChange, onNavigate, onSaveDraft, onPublish, initialDraft, routeStep, editingId, scoringConfiguration }: CreateProps) {
  const [draft, setDraft] = useState<AssessmentDraft>(() => {
   if (!initialDraft) return createAssessmentDraft()
   const existing = clone(initialDraft)
   const periodParts = parseAssessmentPeriod(existing.period, existing.periodYear)
   const migratedTargetIds = existing.targetIds.length ? existing.targetIds : getTargetsForDraft(existing)
   return { ...existing, scope: 'Individu', targetIds: migratedTargetIds, scopeUnitIds: [], period: periodParts.period, periodYear: periodParts.year,
    kpiTemplateSelections: (existing.kpiTemplateSelections ?? []).filter((selection) => selection.snapshot.scope === 'Individu'), kpiRecordsByScope: {} }
  })
  const [pendingEmployeeSelection, setPendingEmployeeSelection] = useState<string | null>(null)
  const periodDateRange = useMemo(() => {
   if (draft.period === 'Kustom') return [draft.performanceStartDate ?? '', draft.performanceEndDate ?? ''] as const
   const year = Number(draft.periodYear)
   const periodMonths: Record<string, [number, number]> = { Q1: [1, 3], Q2: [4, 6], Q3: [7, 9], Q4: [10, 12], 'Semester 1': [1, 6], 'Semester 2': [7, 12], Tahunan: [1, 12] }
   const months = periodMonths[draft.period]
   if (!months || !Number.isFinite(year)) return ['', ''] as const
   return [`${year}-${String(months[0]).padStart(2, '0')}-01`, `${year}-${String(months[1]).padStart(2, '0')}-${new Date(year, months[1], 0).getDate()}`] as const
  }, [draft.period, draft.periodYear, draft.performanceStartDate, draft.performanceEndDate])
  const [step, setStep] = useState(Math.max(1, Math.min(4, routeStep)))
  const [errors, setErrors] = useState<string[]>([])
  const [expandedReviewerGroups, setExpandedReviewerGroups] = useState<Record<string, boolean>>({})
  const [manualReviewerEditing, setManualReviewerEditing] = useState<Record<string, boolean>>({})
  const [reviewerValidationAttempted, setReviewerValidationAttempted] = useState(false)
  const [expandedAssessmentTemplates, setExpandedAssessmentTemplates] = useState<Record<string, boolean>>({})
  const [kpiStatusFilter, setKpiStatusFilter] = useState('Aktif')
  const [recommendedKpiOnly, setRecommendedKpiOnly] = useState(false)
  const activeTemplates = templates.filter((template) => template.status === 'Aktif')
  const activeAssessmentTemplates = assessmentTemplates.filter((template) => template.status === 'Aktif' && template.componentType !== 'KPI').map((template) => migrateAssessmentTemplate(template, templates))
  const isAssessmentTemplateUsable = (template: AssessmentTemplate) => {
   if (!template.componentType || template.legacyComponentTypeReviewRequired || validatePerformanceScoringConfiguration(template.scoringConfigurationSnapshot ?? defaultPerformanceScoringConfiguration).length) return false
   const forms = template.reviewerGroups.flatMap((group) => group.forms)
   if (template.componentType === 'KPI') {
    if (template.reviewerGroups.length === 0) return !getKpiIndicatorIssues(template).length
    const selfOnly = template.reviewerGroups.length === 1 && template.reviewerGroups[0].kind === 'Diri sendiri'
    const selectedKpiForms = forms.map((assignment) => templates.find((candidate) => candidate.id === assignment.formId))
    return selfOnly && forms.length > 0 && !getTemplateReviewerWeightIssues(template).length && !getTemplateFormWeightIssues(template).length && selectedKpiForms.every((form) => Boolean(form && form.status === 'Aktif' && form.sections.some((section) => section.questions.some((question) => question.type === 'kpi'))))
   }
   const reviewerSetupValid = template.componentType === 'Self-assessment'
    ? template.reviewerGroups.length === 1 && template.reviewerGroups[0]?.kind === 'Diri sendiri'
    : template.reviewerGroups.length > 0 && template.reviewerGroups.every((group) => group.kind !== 'Diri sendiri')
   return reviewerSetupValid && forms.length > 0 && !getTemplateReviewerWeightIssues(template).length && !getTemplateFormWeightIssues(template).length && forms.every((assignment) => {
    const form = templates.find((candidate) => candidate.id === assignment.formId)
    return Boolean(form && form.status === 'Aktif')
   })
  }
  const templatesNeedingReview = activeAssessmentTemplates.filter((template) => template.legacyComponentTypeReviewRequired)
  const availableAssessmentTemplates = activeAssessmentTemplates.filter((template) => !template.legacyComponentTypeReviewRequired && isAssessmentTemplateUsable(template))
  const hasRatingUnavailableTemplates = activeAssessmentTemplates.some((template) => !isAssessmentTemplateUsable(template))
  const kpiTemplateSelections = draft.kpiTemplateSelections ?? []
  const templateWeightTotal = [...(draft.assessmentTemplates ?? []), ...kpiTemplateSelections].reduce((sum, item) => sum + item.weight, 0)
  const applicableKpiScope = 'Individu'
  const showKpiTemplateSection = true
  const targets = getTargetsForDraft(draft)
  const kpiCatalogTemplates = kpiTemplates.filter((item) => item.scope === 'Individu')
  const kpiJobFamilies = [...new Set(kpiCatalogTemplates.map(getKpiTemplateJobFamily).filter((family): family is string => Boolean(family)))].sort((a, b) => a.localeCompare(b, 'id-ID'))
  const recommendedKpiFamilies = new Set(kpiJobFamilies.filter((family) => targets.some((targetId) => employeeMatchesKpiFamily(assessmentDirectoryEmployees.find((employee) => employee.id === targetId), family))))
  const recommendedKpiTemplates = kpiCatalogTemplates.filter((template) => { const family = getKpiTemplateJobFamily(template); return Boolean(family && recommendedKpiFamilies.has(family) && !kpiTemplateSelections.some((selection) => selection.templateId === template.id)) })
  const kpiTemplateOptions = kpiCatalogTemplates.filter((template) => {
   const selected = kpiTemplateSelections.some((selection) => selection.templateId === template.id)
   const statusMatches = kpiStatusFilter === 'Semua status' || template.status === kpiStatusFilter
   const recommendationMatches = !recommendedKpiOnly || recommendedKpiTemplates.some((item) => item.id === template.id)
   return selected || (statusMatches && recommendationMatches)
  }).map((template) => {
   const family = getKpiTemplateJobFamily(template) ?? 'Job family tidak ditentukan'
   const internalWeight = template.indicators.reduce((sum, indicator) => sum + indicator.weight, 0)
   const internalWeightValid = template.indicators.length > 0 && template.indicators.every((indicator) => Number.isInteger(indicator.weight) && indicator.weight >= 1 && indicator.weight <= 100) && internalWeight === 100
   return { value: template.id, label: template.name, description: family + ' | ' + template.indicators.length + ' indikator | ' + (internalWeightValid ? 'Bobot internal valid' : 'Bobot internal perlu ditinjau') + ' | ' + template.status, searchText: family + ' ' + template.description + ' ' + template.indicators.map((indicator) => indicator.name + ' ' + indicator.description).join(' ') + ' ' + internalWeight + '%', disabled: template.status !== 'Aktif' }
  })
  const assessmentTemplateOptions = availableAssessmentTemplates.map((template) => {
   const forms = template.reviewerGroups.flatMap((group) => group.forms.map((assignment) => templates.find((form) => form.id === assignment.formId))).filter((form): form is PerformanceFormTemplate => Boolean(form))
   const groups = template.reviewerGroups.map((group) => group.label).join(', ') || 'Reviewer belum ditentukan'
   const formTitles = forms.flatMap((form) => [form.title, ...form.sections.flatMap((section) => section.questions.map((question) => question.title))]).join(' ')
   return { value: template.id, label: template.name, description: (template.componentType ?? 'Tipe belum dikonfirmasi') + ' | ' + groups + ' | ' + forms.length + ' form', searchText: template.name + ' ' + template.description + ' ' + groups + ' ' + formTitles + ' ' + template.reviewerGroups.map((group) => group.kind).join(' ') }
  })
  const isContractRenewalAssessment = draft.purpose === 'Tinjauan perpanjangan kontrak' || `${draft.name} ${draft.description}`.toLocaleLowerCase('id-ID').includes('kontrak') || `${draft.name} ${draft.description}`.toLocaleLowerCase('id-ID').includes('renewal') || `${draft.name} ${draft.description}`.toLocaleLowerCase('id-ID').includes('perpanjang')
  const kpiRowsForTarget = (targetId: string) => draft.kpiRecordsByTarget?.[targetId] ?? []
  const updateKpiRecord = (targetId: string, recordId: string, patch: Partial<AssessmentKpiRecord>) => setDraft((current) => ({ ...current, kpiRecordsByTarget: { ...current.kpiRecordsByTarget, [targetId]: (current.kpiRecordsByTarget?.[targetId] ?? []).map((record) => record.id === recordId ? { ...record, ...patch, auditTrail: [...record.auditTrail, { actor: 'HR Demo', action: 'Pembaruan saat setup penilaian', occurredAt: new Date().toISOString() }] } : record) } }))
  const addAssessmentKpi = (targetId: string) => setDraft((current) => {
   const range = periodDateRange
   const record: AssessmentKpiRecord = { id: `KPI-ASSESS-${Date.now()}-${targetId}`, employeeId: targetId, contractId: `CTR-${targetId}-${range[0].slice(0, 4)}-ASSESS`, contractPeriodLabel: 'Kontrak periode penilaian · perlu konfirmasi', contractStartDate: range[0], contractEndDate: range[1], name: '', description: '', unit: '', direction: 'Lebih tinggi lebih baik', weight: 0, evidence: '', verificationStatus: 'Menunggu verifikasi', enteredDuringAssessment: true, auditTrail: [{ actor: 'HR Demo', action: 'Record KPI ditambahkan saat setup penilaian', occurredAt: new Date().toISOString() }] }
   return { ...current, kpiRecordsByTarget: { ...current.kpiRecordsByTarget, [targetId]: [...(current.kpiRecordsByTarget?.[targetId] ?? []), record] } }
  })
  useEffect(() => {
   if ((!targets.length && !draft.scopeUnitIds.length) || !periodDateRange[0] || !periodDateRange[1]) return
   setDraft((current) => {
    let records = { ...current.kpiRecordsByTarget }
    let scopeRecords = { ...current.kpiRecordsByScope }
    const periodKey = `${periodDateRange[0]}:${periodDateRange[1]}`
    const changedPeriod = current.kpiPeriodKey !== periodKey
    if (changedPeriod) { records = {}; scopeRecords = {} }
    let changed = changedPeriod
     for (const targetId of targets) if (changedPeriod || !records[targetId]) {
      records[targetId] = []
     changed = true
    }
    for (const selection of current.kpiTemplateSelections ?? []) {
     const targetIds = selection.snapshot.scope === 'Individu' ? targets : current.scopeUnitIds
     for (const targetId of targetIds) {
      const currentBucket = selection.snapshot.scope === 'Individu' ? records[targetId] ?? [] : scopeRecords[targetId] ?? []
      if (!changedPeriod && currentBucket.some((record) => record.templateId === selection.templateId)) continue
      const plan = findKpiPeriodPlan(kpiPlans, selection.templateId, selection.snapshot.scope, targetId, periodDateRange[0], periodDateRange[1])
      const loaded = loadKpiTemplatePeriodRecords({ ...selection.snapshot, id: selection.templateId }, targetId, periodDateRange[0], periodDateRange[1], plan)
      if (selection.snapshot.scope === 'Individu') records[targetId] = [...(records[targetId] ?? []), ...loaded]
      else scopeRecords[targetId] = [...(scopeRecords[targetId] ?? []), ...loaded]
     }
    }
    return changed || !current.kpiPeriodKey ? { ...current, kpiRecordsByTarget: records, kpiRecordsByScope: scopeRecords, kpiPeriodKey: periodKey } : current
   })
  }, [targets.join('|'), draft.scopeUnitIds.join('|'), periodDateRange[0], periodDateRange[1], kpiTemplateSelections.map((item) => item.templateId).join('|')])
  const usesPeerReviewers = draft.assessmentTemplates.some((selection) => selection.snapshot.componentType === '360 Review' && selection.snapshot.reviewerGroups.some((group) => group.kind === 'Rekan kerja'))
  const peerReviewerMinimum = scoringConfiguration.minimumPeerResponses
  const requiresKpiReviewer = hasKpiReviewerRequirement(draft)
  const baseReviewerAssignmentIssues = draft.assessmentTemplates.length || draft.reviewerGroups.length || requiresKpiReviewer ? getReviewerAssignmentIssues(draft) : []
  const peerReviewerAssignmentIssues = usesPeerReviewers ? targets.flatMap((targetId) => {
   const peerGroup = draft.reviewerGroups.find((group) => group.kind === 'Rekan kerja')
   const assignedCount = peerGroup ? getEligibleReviewers(targetId, peerGroup).length : 0
   if (!peerGroup || assignedCount === 0 || assignedCount >= peerReviewerMinimum) return []
   return [{ targetId, groupId: peerGroup.id, targetName: employeeName(targetId), groupLabel: peerGroup.label, message: `${employeeName(targetId)}: pilih minimal ${peerReviewerMinimum} reviewer Peer untuk menjaga agregat anonim.` }]
  }) : []
  const reviewerAssignmentIssues = [...baseReviewerAssignmentIssues, ...peerReviewerAssignmentIssues]
  const reviewerIssueGroups = Array.from(new Map(reviewerAssignmentIssues.filter((issue) => issue.groupId).map((issue) => [issue.groupId as string, issue])).values())
  const reviewerAssignmentTotal = targets.length * (draft.reviewerGroups.length + (requiresKpiReviewer ? 1 : 0))
  const reviewerAssignmentNeedsAttention = (targetId: string, groupId: string) => reviewerAssignmentIssues.some((issue) => issue.groupId === groupId && (!issue.targetId || issue.targetId === targetId))
  const reviewerAssignmentReadyCount = targets.reduce((count, targetId) => count + draft.reviewerGroups.filter((group) => !reviewerAssignmentNeedsAttention(targetId, group.id)).length + (requiresKpiReviewer && !reviewerAssignmentNeedsAttention(targetId, KPI_REVIEWER_GROUP_ID) ? 1 : 0), 0)
  const reviewerAssignmentAttentionCount = reviewerAssignmentTotal - reviewerAssignmentReadyCount
  const reviewerGroupIds = [...draft.reviewerGroups.map((group) => group.id), ...(requiresKpiReviewer ? [KPI_REVIEWER_GROUP_ID] : [])]
  useEffect(() => {
   setExpandedReviewerGroups((current) => {
    const activeIds = reviewerGroupIds
    const retained = Object.fromEntries(Object.entries(current).filter(([id]) => activeIds.includes(id)))
    if (activeIds.some((id) => Object.prototype.hasOwnProperty.call(retained, id))) return retained
    const firstIncomplete = activeIds.find((id) => targets.some((targetId) => reviewerAssignmentNeedsAttention(targetId, id)))
    return Object.fromEntries(activeIds.map((id) => [id, id === firstIncomplete]))
   })
  }, [reviewerGroupIds.join('|'), targets.join('|')])
  const setField = <K extends keyof AssessmentDraft>(key: K, value: AssessmentDraft[K]) => setDraft((current) => ({ ...current, [key]: value }))
  const updateGroup = (groupId: string, patch: Partial<ReviewerGroup>) => setDraft((current) => ({ ...current, reviewerGroups: current.reviewerGroups.map((group) => group.id === groupId ? { ...group, ...patch } : group) }))
  const toggleAssessmentTemplate = (template: AssessmentTemplate) => setDraft((current) => {
   const exists = current.assessmentTemplates.some((item) => item.templateId === template.id)
   const assessmentTemplateSelections = exists
    ? current.assessmentTemplates.filter((item) => item.templateId !== template.id)
    : [...current.assessmentTemplates, { templateId: template.id, weight: template.componentType === 'KPI' ? scoringConfiguration.formWeights.KPI : template.componentType === '360 Review' ? scoringConfiguration.formWeights['360'] : scoringConfiguration.formWeights.Self, snapshot: clone(template) }]
   const requiredKinds = new Set(assessmentTemplateSelections.flatMap((selection) => selection.snapshot.componentType === 'KPI' ? [selection.snapshot.kpiVerificationReviewerKind ?? 'Manajer'] : selection.snapshot.reviewerGroups.map((group) => group.kind)))
   const reviewerGroups = current.reviewerGroups.filter((group) => requiredKinds.has(group.kind))
   for (const kind of requiredKinds) if (!reviewerGroups.some((group) => group.kind === kind)) {
    const group = makeReviewerGroup(kind)
    const recipeGroup = assessmentTemplateSelections.flatMap((selection) => selection.snapshot.reviewerGroups).find((item) => item.kind === kind)
    if (recipeGroup) group.label = recipeGroup.label
    reviewerGroups.push(group)
   }
   return { ...current, assessmentTemplates: assessmentTemplateSelections, reviewerGroups }
  })
  const updateAssessmentTemplateWeight = (templateId: string, weight: number) => setDraft((current) => ({ ...current, assessmentTemplates: current.assessmentTemplates.map((item) => item.templateId === templateId ? { ...item, weight } : item) }))
  const updateKpiTemplateWeight = (templateId: string, weight: number) => setDraft((current) => ({ ...current, kpiTemplateSelections: (current.kpiTemplateSelections ?? []).map((item) => item.templateId === templateId ? { ...item, weight } : item) }))
  const withoutKpiTemplate = (current: AssessmentDraft, templateId: string): AssessmentDraft => ({
   ...current,
   kpiTemplateSelections: (current.kpiTemplateSelections ?? []).filter((item) => item.templateId !== templateId),
   kpiRecordsByTarget: Object.fromEntries(Object.entries(current.kpiRecordsByTarget ?? {}).map(([key, rows]) => [key, rows.filter((row) => row.templateId !== templateId)])),
   kpiRecordsByScope: Object.fromEntries(Object.entries(current.kpiRecordsByScope ?? {}).map(([key, rows]) => [key, rows.filter((row) => row.templateId !== templateId)])),
  })
  const removeKpiTemplateSelection = (templateId: string) => setDraft((current) => withoutKpiTemplate(current, templateId))
  const toggleKpiTemplate = (template: KpiTemplate) => setDraft((current) => {
   if (template.scope !== 'Individu') return current
   const selections = current.kpiTemplateSelections ?? []
   if (selections.some((item) => item.templateId === template.id)) return withoutKpiTemplate(current, template.id)
   const selection: KpiTemplateSelection = { templateId: template.id, weight: template.scope === 'Individu' ? scoringConfiguration.formWeights.KPI : scoringConfiguration.formWeights.KPI, snapshot: snapshotKpiTemplate(template) }
   const targetIds = template.scope === 'Individu' ? getTargetsForDraft(current) : current.scopeUnitIds
   const recordsByTarget = { ...current.kpiRecordsByTarget }
   const recordsByScope = { ...current.kpiRecordsByScope }
   for (const targetId of targetIds) {
    const plan = periodDateRange[0] && periodDateRange[1] ? findKpiPeriodPlan(kpiPlans, template.id, template.scope, targetId, periodDateRange[0], periodDateRange[1]) : undefined
    const records = periodDateRange[0] && periodDateRange[1] ? loadKpiTemplatePeriodRecords(template, targetId, periodDateRange[0], periodDateRange[1], plan) : []
    if (template.scope === 'Individu') recordsByTarget[targetId] = [...(recordsByTarget[targetId] ?? []).filter((record) => record.templateId !== template.id), ...records]
    else recordsByScope[targetId] = [...(recordsByScope[targetId] ?? []).filter((record) => record.templateId !== template.id), ...records]
   }
   return { ...current, kpiTemplateSelections: [...selections, selection], kpiRecordsByTarget: recordsByTarget, kpiRecordsByScope: recordsByScope }
  })
  const updateKpiTemplateSelections = (nextIds: string[]) => {
   const manageableIds = kpiTemplateOptions.map((option) => option.value)
   const currentIds = kpiTemplateSelections.map((selection) => selection.templateId)
   nextIds.filter((id) => !currentIds.includes(id)).forEach((id) => { const template = kpiCatalogTemplates.find((item) => item.id === id); if (template?.status === 'Aktif') toggleKpiTemplate(template) })
   currentIds.filter((id) => manageableIds.includes(id) && !nextIds.includes(id)).forEach(removeKpiTemplateSelection)
  }
  const updateAssessmentTemplateSelections = (nextIds: string[]) => {
   const manageableIds = assessmentTemplateOptions.map((option) => option.value)
   const currentIds = draft.assessmentTemplates.map((selection) => selection.templateId)
   nextIds.filter((id) => !currentIds.includes(id)).forEach((id) => { const template = availableAssessmentTemplates.find((item) => item.id === id); if (template) toggleAssessmentTemplate(template) })
   currentIds.filter((id) => manageableIds.includes(id) && !nextIds.includes(id)).forEach((id) => { const template = availableAssessmentTemplates.find((item) => item.id === id); if (template) toggleAssessmentTemplate(template) })
  }
  const selectedKpiRecords = (template: KpiTemplateSelection, targetId: string) => {
   const records = template.snapshot.scope === 'Individu' ? draft.kpiRecordsByTarget?.[targetId] : draft.kpiRecordsByScope?.[targetId]
   return records?.filter((record) => record.templateId === template.templateId) ?? []
  }
  const updateSelectedKpiRecord = (template: KpiTemplateSelection, targetId: string, recordId: string, patch: Partial<AssessmentKpiRecord>) => setDraft((current) => {
   const key = template.snapshot.scope === 'Individu' ? 'kpiRecordsByTarget' : 'kpiRecordsByScope'
   const records = current[key] ?? {}
   const updatesActual = Object.prototype.hasOwnProperty.call(patch, 'actualValue') || Object.prototype.hasOwnProperty.call(patch, 'verifiedActualValue')
   const nextRows = (records[targetId] ?? []).map((record) => record.id === recordId ? { ...record, ...patch, ...(updatesActual ? { actualsPeriodStart: periodDateRange[0], actualsPeriodEnd: periodDateRange[1] } : {}), auditTrail: [...record.auditTrail, { actor: 'HR Demo', action: 'Target atau aktual diperbarui pada setup assessment', occurredAt: new Date().toISOString() }] } : record)
   return { ...current, [key]: { ...records, [targetId]: nextRows } }
  })
  const persistKpiPlans = (cycleDraft: AssessmentDraft) => {
   const plans = [...kpiPlans]
   for (const selection of cycleDraft.kpiTemplateSelections ?? []) {
    const targetIds = selection.snapshot.scope === 'Individu' ? getTargetsForDraft(cycleDraft) : cycleDraft.scopeUnitIds
    for (const targetId of targetIds) {
     const records = (selection.snapshot.scope === 'Individu' ? cycleDraft.kpiRecordsByTarget?.[targetId] : cycleDraft.kpiRecordsByScope?.[targetId])?.filter((record) => record.templateId === selection.templateId) ?? []
     if (!records.length || !periodDateRange[0] || !periodDateRange[1]) continue
     const existingPlan = findKpiPeriodPlan(plans, selection.templateId, selection.snapshot.scope, targetId, periodDateRange[0], periodDateRange[1])
     const updated: KpiPeriodPlan = { id: existingPlan?.id ?? `KPI-PLAN-${selection.templateId}-${targetId}-${periodDateRange[0]}`, templateId: selection.templateId, templateSnapshot: clone(selection.snapshot), scope: selection.snapshot.scope, targetId, periodStartDate: existingPlan?.periodStartDate ?? periodDateRange[0], periodEndDate: existingPlan?.periodEndDate ?? periodDateRange[1], contractId: existingPlan?.contractId ?? `PLAN-${targetId}-${periodDateRange[0]}`, contractPeriodLabel: existingPlan?.contractPeriodLabel ?? 'Periode KPI', records: clone(records), updatedAt: new Date().toISOString() }
     const at = plans.findIndex((item) => item.id === updated.id)
     if (at >= 0) plans[at] = updated; else plans.push(updated)
    }
   }
   onKpiPlansChange(plans)
  }
  const updateKpiTarget = (targetId: string, questionId: string, value: number | undefined) => setDraft((current) => {
   const targetsForEmployee = { ...current.kpiTargetsByTarget?.[targetId] }
   if (value === undefined) delete targetsForEmployee[questionId]
   else targetsForEmployee[questionId] = value
   return { ...current, kpiTargetsByTarget: { ...current.kpiTargetsByTarget, [targetId]: targetsForEmployee } }
  })
  const setStepRoute = (next: number) => {
   setStep(next); setErrors([]); setReviewerValidationAttempted(false)
   onNavigate(`${assessmentListRoute}/${editingId ? `${encodeURIComponent(editingId)}/edit` : 'new'}?wizardStep=${next}`)
  }
  const getStepErrors = (targetStep: number) => {
   const nextErrors: string[] = []
   if (targetStep === 1) {
    if (!draft.name.trim()) nextErrors.push('Isi nama penilaian.')
    if (!draft.period) nextErrors.push('Pilih periode kinerja.')
    if (!parseAssessmentPeriod(draft.period, draft.periodYear).year) nextErrors.push('Pilih tahun periode kinerja.')
    if (draft.period === 'Kustom') {
     if (!draft.performanceStartDate || !draft.performanceEndDate) nextErrors.push('Periode kustom memerlukan tanggal mulai dan tanggal selesai.')
     else if (draft.performanceEndDate < draft.performanceStartDate) nextErrors.push('Tanggal selesai harus sama dengan atau setelah tanggal mulai.')
    }
    if (!draft.startDate || !draft.deadline || draft.deadline < draft.startDate) nextErrors.push('Isi jadwal pengisian reviewer dengan tenggat yang sama atau setelah tanggal mulai.')
   }
   if (targetStep === 1) {
    const targetCount = getTargetsForDraft(draft).length
    if (targetCount === 0) nextErrors.push('Pilih satu karyawan yang akan dinilai.')
    else if (targetCount !== 1) nextErrors.push(`Pilih tepat satu karyawan untuk melanjutkan. Draf ini saat ini memiliki ${targetCount} karyawan yang dinilai.`)
   }
   if (targetStep === 2) {
    if (!draft.assessmentTemplates.length && !kpiTemplateSelections.length) nextErrors.push('Pilih minimal satu template KPI atau template berbasis form yang aktif.')
    if ([...draft.assessmentTemplates, ...kpiTemplateSelections].some((selected) => !Number.isInteger(selected.weight) || selected.weight <= 0 || selected.weight > 100)) nextErrors.push('Isi bobot komponen antara 1% dan 100% untuk setiap template yang dipilih.')
    if ((draft.assessmentTemplates.length || kpiTemplateSelections.length) && templateWeightTotal !== 100) nextErrors.push(`Total bobot komponen penilaian harus 100% (saat ini ${templateWeightTotal}%).`)
    for (const selected of kpiTemplateSelections) {
     const available = kpiTemplates.find((item) => item.id === selected.templateId && item.status === 'Aktif')
     if (!available) nextErrors.push(`${selected.snapshot.name}: template KPI tidak lagi aktif.`)
     if (selected.snapshot.scope !== 'Individu' || available?.scope !== 'Individu') nextErrors.push(`${selected.snapshot.name}: MVP hanya mendukung template KPI individu.`)
     const targetIds = selected.snapshot.scope === 'Individu' ? targets : draft.scopeUnitIds
     for (const targetId of targetIds) {
      const rows = selectedKpiRecords(selected, targetId)
      if (rows.length !== selected.snapshot.indicators.length) nextErrors.push(`${selected.snapshot.name} · ${targetId}: lengkapi semua target indikator untuk periode ini.`)
      for (const indicator of selected.snapshot.indicators) {
       const row = rows.find((item) => item.indicatorId === indicator.id)
       if (!Number.isFinite(row?.targetValue)) nextErrors.push(`${selected.snapshot.name} · ${targetId}: isi target “${indicator.name}” untuk periode ini.`)
      }
     }
    }
    for (const selected of draft.assessmentTemplates.filter((item) => item.snapshot.componentType === 'KPI')) {
      for (const group of selected.snapshot.reviewerGroups) for (const assignment of group.forms) {
        const form = templates.find((candidate) => candidate.id === assignment.formId)
        for (const question of form?.sections.flatMap((section) => section.questions) ?? []) if (question.type === 'kpi' && question.kpiTargetMode === 'Per employee') {
          for (const targetId of targets) if (!Number.isFinite(draft.kpiTargetsByTarget?.[targetId]?.[question.id])) nextErrors.push(`${employeeName(targetId)}: tetapkan target untuk KPI “${question.title}”.`)
        }
      }
    }
    for (const selected of draft.assessmentTemplates) {
      const activeRecipe = activeAssessmentTemplates.find((item) => item.id === selected.templateId)
      const recipe = selected.snapshot
      if (!activeRecipe) { nextErrors.push('Salah satu Template Penilaian yang dipilih tidak lagi aktif.'); continue }
      if (recipe.legacyComponentTypeReviewRequired) nextErrors.push(`${recipe.name}: konfirmasikan tipe komponen lama sebelum memakai template ini.`)
      nextErrors.push(...validatePerformanceScoringConfiguration(recipe.scoringConfigurationSnapshot ?? defaultPerformanceScoringConfiguration).map((issue) => `${recipe.name}: konfigurasi perusahaan snapshot tidak valid: ${issue}`))
      if (recipe.componentType === 'KPI') {
       if (!recipe.reviewerGroups.length) nextErrors.push(...getKpiIndicatorIssues(recipe).map((issue) => `${recipe.name}: ${issue}`))
       else {
        if (recipe.reviewerGroups.length !== 1 || recipe.reviewerGroups[0]?.kind !== 'Diri sendiri') nextErrors.push(`${recipe.name}: KPI harus menggunakan form yang diisi karyawan yang dinilai.`)
        nextErrors.push(...getTemplateReviewerWeightIssues(recipe).map((issue) => `${recipe.name}: ${issue}`))
        nextErrors.push(...getTemplateFormWeightIssues(recipe).map((issue) => `${recipe.name}: ${issue}`))
        const kpiForms = recipe.reviewerGroups.flatMap((group) => group.forms)
        for (const assignment of kpiForms) {
          const form = activeTemplates.find((item) => item.id === assignment.formId)
          if (!form) nextErrors.push(`${recipe.name}: form KPI ${assignment.formId} tidak lagi aktif.`)
          else {
            const questions = form.sections.flatMap((section) => section.questions).filter((question) => assignment.questionIds === undefined || assignment.questionIds.includes(question.id))
            const kpiQuestions = questions.filter((question) => question.type === 'kpi')
            if (!kpiQuestions.length) nextErrors.push(`${recipe.name}: form terpilih harus memiliki pertanyaan KPI.`)
            if (kpiQuestions.some((question) => !Number.isFinite(question.weight) || !question.kpiUnit?.trim() || question.kpiTargetMode !== 'Per employee' && !Number.isFinite(question.targetValue))) nextErrors.push(`${recipe.name}: lengkapi unit, target, dan bobot pertanyaan KPI pada Performance Form.`)
            if (kpiQuestions.length && kpiQuestions.reduce((sum, question) => sum + (question.weight ?? 0), 0) !== 100) nextErrors.push(`${recipe.name}: total bobot pertanyaan KPI pada setiap form harus 100%.`)
          }
        }
       }
      } else {
       if (!recipe.reviewerGroups.length) nextErrors.push(`${recipe.name}: tambahkan kelompok reviewer pada template.`)
       if (recipe.componentType === 'Self-assessment' && (recipe.reviewerGroups.length !== 1 || recipe.reviewerGroups[0]?.kind !== 'Diri sendiri')) nextErrors.push(`${recipe.name}: Self-assessment hanya boleh memakai kelompok Diri sendiri.`)
       if (recipe.componentType === '360 Review' && recipe.reviewerGroups.some((group) => group.kind === 'Diri sendiri')) nextErrors.push(`${recipe.name}: kelompok Diri sendiri tidak berlaku pada komponen 360 Review.`)
       nextErrors.push(...getTemplateReviewerWeightIssues(recipe).map((issue) => `${recipe.name}: ${issue}`))
       nextErrors.push(...getTemplateFormWeightIssues(recipe).map((issue) => `${recipe.name}: ${issue}`))
       for (const recipeGroup of recipe.reviewerGroups) {
        if (!recipeGroup.forms.length) nextErrors.push(`${recipe.name}: belum ada form yang dipetakan untuk ${recipeGroup.label}.`)
        for (const assignment of recipeGroup.forms) {
          const form = activeTemplates.find((item) => item.id === assignment.formId)
          if (!form) nextErrors.push(`${recipe.name}: form ${assignment.formId} tidak lagi aktif. Buat atau aktifkan form pengganti, lalu terbitkan versi template baru.`)
        }
       }
      }
    }
   }
   if (targetStep === 3) {
    if (!draft.assessmentTemplates.length && !kpiTemplateSelections.length) nextErrors.push('Pilih template KPI atau Template Penilaian terlebih dahulu pada langkah sebelumnya.')
    if (getTargetsForDraft(draft).length !== 1) nextErrors.push('Pilih tepat satu karyawan pada langkah pertama sebelum mengatur reviewer.')
    else {
      if (draft.assessmentTemplates.length || kpiTemplateSelections.length) nextErrors.push(...validateAssessmentAssignments(draft).filter((error) => !error.toLocaleLowerCase('id-ID').includes('sebagai target')))
      nextErrors.push(...peerReviewerAssignmentIssues.map((issue) => issue.message))
    }
   }
   if (targetStep === 4 && isContractRenewalAssessment && !kpiTemplateSelections.length) {
    for (const targetId of targets) {
     const rows = kpiRowsForTarget(targetId)
     if (!rows.length) nextErrors.push(`${employeeName(targetId)}: tambahkan KPI untuk periode kontrak yang sedang dinilai.`)
     rows.forEach((record) => {
      const label = `${employeeName(targetId)} · ${record.name || 'KPI tanpa nama'}`
      if (!record.name.trim()) nextErrors.push(`${label}: isi nama KPI.`)
      if (!record.description.trim()) nextErrors.push(`${label}: isi deskripsi KPI.`)
      if (!record.unit.trim()) nextErrors.push(`${label}: isi unit pengukuran.`)
      if (!record.contractPeriodLabel.trim() || !record.contractStartDate || !record.contractEndDate || record.contractStartDate > record.contractEndDate || record.contractStartDate > periodDateRange[1] || record.contractEndDate < periodDateRange[0]) nextErrors.push(`${label}: pastikan periode kontrak dan tanggalnya mencakup periode penilaian ${periodDateRange[0]}–${periodDateRange[1]}.`)
      if (!Number.isFinite(record.targetValue)) nextErrors.push(`${label}: isi nilai target.`)
      if (!Number.isInteger(record.weight) || record.weight <= 0) nextErrors.push(`${label}: isi bobot KPI lebih dari 0%.`)
     })
     if (rows.length && rows.reduce((sum, row) => sum + row.weight, 0) !== 100) nextErrors.push(`${employeeName(targetId)}: total bobot KPI harus 100%.`)
    }
   }
   if (targetStep === 4) for (const selection of kpiTemplateSelections) {
    const targetIds = selection.snapshot.scope === 'Individu' ? targets : draft.scopeUnitIds
    for (const targetId of targetIds) for (const record of selectedKpiRecords(selection, targetId)) {
     const targetLabel = selection.snapshot.scope === 'Individu' ? employeeName(targetId) : [...assessmentTeams, ...assessmentDepartments].find((unit) => unit.id === targetId)?.name ?? targetId
     const label = `${selection.snapshot.name} · ${targetLabel} · ${record.name}`
     if (!Number.isFinite(record.targetValue)) nextErrors.push(`${label}: isi target KPI periode ini pada langkah sebelumnya.`)
    }
   }
   return [...new Set(nextErrors)]
  }
  const templateStepErrors = getStepErrors(2)
  const templateStructuralErrors = templateStepErrors.filter((error) => !error.startsWith('Total bobot Template Penilaian'))
  useEffect(() => {
  const requestedStep = Math.max(1, Math.min(4, routeStep))
   const incompleteStep = [1, 2, 3].find((candidate) => candidate < requestedStep && getStepErrors(candidate).length > 0)
   const activeStep = incompleteStep ?? requestedStep
   setStep(activeStep)
   setErrors(incompleteStep ? getStepErrors(activeStep) : [])
   setReviewerValidationAttempted(activeStep === 3 && Boolean(incompleteStep))
   if (incompleteStep) onNavigate(`${assessmentListRoute}/${editingId ? `${encodeURIComponent(editingId)}/edit` : 'new'}?wizardStep=${activeStep}`, true)
  }, [routeStep])
  const validateStep = (targetStep: number) => {
   const unique = getStepErrors(targetStep)
   setErrors(unique)
   return unique.length === 0
  }
  const saveAsDraft = () => {
   if (targets.length === 1) persistKpiPlans(draft)
   const cycle: AssessmentCycle = { ...clone(draft), scope: 'Individu', status: 'Draft', tasks: initialDraft?.tasks ?? [], ratingConfigurationSnapshot: initialDraft?.ratingConfigurationSnapshot ?? null, createdAt: initialDraft?.createdAt ?? new Date().toISOString(), updatedAt: new Date().toISOString() }
   onSaveDraft(cycle)
   onNavigate(assessmentListRoute)
  }
  const next = () => {
   if (step === 3) {
    setReviewerValidationAttempted(true)
    setExpandedReviewerGroups((current) => ({ ...current, ...Object.fromEntries(reviewerAssignmentIssues.filter((issue) => issue.groupId).map((issue) => [issue.groupId as string, true])) }))
   }
   if (validateStep(step)) setStepRoute(Math.min(4, step + 1))
  }
  const publish = () => {
   const publicationErrors = [1, 2, 3, 4].flatMap(getStepErrors)
   if (publicationErrors.length) {
    const firstInvalidStep = [1, 2, 3, 4].find((candidate) => getStepErrors(candidate).length) ?? 1
    setStepRoute(firstInvalidStep)
    setErrors(getStepErrors(firstInvalidStep))
    if (firstInvalidStep === 3) setReviewerValidationAttempted(true)
    return
   }
   const tasks = buildAssessmentTasks(draft, templates, assessmentTemplates)
   if (!tasks.length && !kpiTemplateSelections.length) { setErrors(['Tidak ada tugas yang dapat dibuat. Periksa kembali target, penilai, dan template yang dipilih.']); return }
   persistKpiPlans(draft)
   const now = new Date().toISOString()
   onPublish({ ...clone(draft), scope: 'Individu', status: 'Aktif', tasks, ratingConfigurationSnapshot: clone(scoringConfiguration), resultStatus: 'Provisional', releaseStatus: 'Belum Dirilis', showResults: false, showComments: false, resultVersion: 0, approvals: [], auditEvents: [{ actor: 'HR Demo', action: 'Cycle published', occurredAt: now }], publishedAt: now, createdAt: initialDraft?.createdAt ?? now, updatedAt: now })
   onNavigate(`${assessmentListRoute}/${encodeURIComponent(draft.id)}?published=1`)
  }
  const clearTargetSelectionError = () => setErrors((current) => current.filter((error) => !error.startsWith('Pilih satu karyawan') && !error.startsWith('Pilih tepat satu karyawan')))
  const addManualReviewer = (group: ReviewerGroup, targetId: string, reviewerId: string) => {
   if (!reviewerId || reviewerId === targetId) return
   const target = employeeById(targetId)
   const candidate = employeeById(reviewerId)
   if (group.kind === 'Rekan lintas divisi' && target?.divisionId === candidate?.divisionId) return
   const assignedElsewhere = draft.reviewerGroups.some((item) => item.id !== group.id && getEligibleReviewers(targetId, item).some((person) => person.id === reviewerId))
   const current = group.reviewersByTarget[targetId] ?? []
   if (assignedElsewhere || current.includes(reviewerId)) return
   updateGroup(group.id, { reviewersByTarget: { ...group.reviewersByTarget, [targetId]: [...current, reviewerId] } })
  }
  const focusReviewerIssue = (issue: (typeof reviewerAssignmentIssues)[number]) => {
   if (!issue.groupId) {
    document.querySelector('.assessment-reviewer-setup')?.scrollIntoView({ block: 'center' })
    return
   }
   const groupId = issue.groupId
   setExpandedReviewerGroups((current) => ({ ...current, [groupId]: true }))
   window.setTimeout(() => document.getElementById(`assessment-reviewer-group-${groupId}`)?.scrollIntoView({ block: 'center' }), 0)
  }
  const errorFor = (match: string) => errors.find((error) => error.toLocaleLowerCase('id-ID').includes(match.toLocaleLowerCase('id-ID')))
  const nameError = errorFor('nama penilaian')
  const periodError = errors.find((error) => error === 'Pilih periode kinerja.')
  const periodYearError = errors.find((error) => error === 'Pilih tahun periode kinerja.')
  const customPeriodError = errors.find((error) => error.toLocaleLowerCase('id-ID').includes('periode kustom') || error.includes('Tanggal selesai harus'))
  const availablePeriodYearOptions = periodYearOptions.includes(draft.periodYear ?? '')
   ? periodYearOptions
   : [...periodYearOptions, ...(draft.periodYear ? [draft.periodYear] : [])].sort((a, b) => Number(a) - Number(b))
  const datesError = errors.find((error) => error.startsWith('Isi jadwal pengisian reviewer'))
  const targetSelectionError = errors.find((error) => error.startsWith('Pilih satu karyawan') || error.startsWith('Pilih tepat satu karyawan'))
  const employeeOptions = assessmentDirectoryEmployees.map((employee) => {
   const department = assessmentDepartments.find((item) => item.id === employee.departmentId)?.name ?? employee.departmentId
   return { value: employee.id, label: employee.name, description: `${employee.id} · ${employee.position} · ${department}`, searchText: `${employee.name} ${employee.id} ${employee.position} ${department}` }
  })
  const employeeSelectionImpact = (employeeId: string, current: AssessmentDraft) => {
   const removedReviewerCount = current.reviewerGroups.reduce((sum, group) => sum + Object.entries(group.reviewersByTarget ?? {}).reduce((groupSum, [targetId, reviewerIds]) => groupSum + (targetId !== employeeId ? reviewerIds.length : 0), 0), 0)
   const removedKpiRows = Object.entries(current.kpiRecordsByTarget ?? {}).reduce((sum, [targetId, rows]) => sum + (targetId !== employeeId ? rows.length : 0), 0)
   const removedKpiTargets = Object.entries(current.kpiTargetsByTarget ?? {}).reduce((sum, [targetId, values]) => sum + (targetId !== employeeId ? Object.keys(values).length : 0), 0)
   const removedTasks = ((current as AssessmentCycle).tasks ?? []).filter((task) => task.targetId !== employeeId).length
   return { removedReviewerCount, removedKpiRows, removedKpiTargets, removedTasks }
  }
  const applyEmployeeSelection = (employeeId: string) => setDraft((current) => {
   if (!employeeId) return { ...current, targetIds: [], scopeUnitIds: [] }
   const reviewerGroups = current.reviewerGroups.map((group) => ({ ...group, reviewersByTarget: Object.fromEntries(Object.entries(group.reviewersByTarget ?? {}).filter(([targetId]) => targetId === employeeId)) }))
   const next: AssessmentDraft = {
    ...current,
    scope: 'Individu',
    targetIds: [employeeId],
    scopeUnitIds: [],
    reviewerGroups,
    kpiReviewerByTarget: Object.fromEntries(Object.entries(current.kpiReviewerByTarget ?? {}).filter(([targetId]) => targetId === employeeId)),
    kpiRecordsByTarget: Object.fromEntries(Object.entries(current.kpiRecordsByTarget ?? {}).filter(([targetId]) => targetId === employeeId)),
    kpiTargetsByTarget: Object.fromEntries(Object.entries(current.kpiTargetsByTarget ?? {}).filter(([targetId]) => targetId === employeeId)),
   }
   const existingTasks = (current as AssessmentCycle).tasks
   return existingTasks ? { ...next, tasks: existingTasks.filter((task) => task.targetId === employeeId) } as AssessmentDraft : next
  })
  const requestEmployeeSelection = (employeeId: string) => {
   clearTargetSelectionError()
   if (!employeeId) { applyEmployeeSelection(''); return }
   if (targets.length === 1 && targets[0] === employeeId) return
   const impact = employeeSelectionImpact(employeeId, draft)
   if (impact.removedReviewerCount || impact.removedKpiRows || impact.removedKpiTargets || impact.removedTasks) {
    setPendingEmployeeSelection(employeeId)
    return
   }
   applyEmployeeSelection(employeeId)
  }
  const pendingEmployee = pendingEmployeeSelection ? employeeById(pendingEmployeeSelection) : undefined
  const pendingEmployeeImpact = pendingEmployeeSelection ? employeeSelectionImpact(pendingEmployeeSelection, draft) : null
  const pendingEmployeeImpactSummary = pendingEmployeeImpact ? [
   pendingEmployeeImpact.removedReviewerCount ? `${pendingEmployeeImpact.removedReviewerCount} pilihan reviewer` : '',
   pendingEmployeeImpact.removedKpiTargets ? `${pendingEmployeeImpact.removedKpiTargets} target KPI` : '',
   pendingEmployeeImpact.removedKpiRows ? `${pendingEmployeeImpact.removedKpiRows} data KPI, termasuk aktual/verifikasi` : '',
   pendingEmployeeImpact.removedTasks ? `${pendingEmployeeImpact.removedTasks} tugas dan respons reviewer` : '',
  ].filter(Boolean).join(', ') : ''
  const selectedEmployee = targets.length === 1 ? employeeById(targets[0]) : undefined

  return <main className="content performance-content assessment-content assessment-cycle-editor">
   <div className="performance-editor-heading"><div><h1>{editingId ? 'Edit Penilaian' : 'Buat Penilaian'}</h1><p>Atur siklus, target, penilai, dan formulir untuk evaluasi kinerja.</p></div><span className={`performance-status ${assessmentCycleStatusClass(initialDraft?.status ?? 'Draft')}`}><i />{initialDraft?.status ?? 'Draft'}</span></div>
   <ProgressStepper steps={stepTitles} currentStep={step} ariaLabel="Langkah pembuatan penilaian" />

   {step === 1 && <section className="assessment-form-step" aria-labelledby="assessment-step-heading"><h2 id="assessment-step-heading">Informasi Penilaian &amp; Karyawan yang Dinilai</h2><p className="assessment-section-help">Informasi ini berlaku untuk satu siklus penilaian. Pilih satu karyawan yang akan dinilai.</p>
    <div className="assessment-fields-grid"><FormField label="Nama penilaian *"><TextField value={draft.name} onChange={(event) => setField('name', event.target.value)} placeholder="Contoh: Review Perpanjangan Kontrak Alta Waluyo" aria-label="Nama penilaian" aria-invalid={Boolean(nameError)} aria-describedby={nameError ? 'assessment-name-error' : undefined} required />{nameError && <small className="assessment-field-error" id="assessment-name-error" role="alert">{nameError}</small>}</FormField>
      <FormField label="Tujuan penilaian *"><SelectField searchable value={draft.purpose ?? 'Tinjauan kinerja berkala'} options={['Tinjauan kinerja berkala', 'Tinjauan perpanjangan kontrak', 'Tinjauan masa percobaan', 'Tinjauan promosi', 'Pengembangan karyawan', 'Tinjauan peran atau jabatan', 'Lainnya'].map((value) => ({ value, label: value }))} onValueChange={(value) => setField('purpose', value as AssessmentDraft['purpose'])} ariaLabel="Tujuan penilaian" /></FormField>
      <FormField label="Periode kinerja *"><SelectField searchable value={draft.period} options={periodOptions.map((value) => ({ value, label: value }))} onValueChange={(value) => setDraft((current) => ({ ...current, period: value, ...(value !== 'Kustom' ? { performanceStartDate: undefined, performanceEndDate: undefined } : {}) }))} ariaLabel="Periode kinerja" invalid={Boolean(periodError)} ariaDescribedBy={periodError ? 'assessment-period-error' : undefined} />{periodError && <small className="assessment-field-error" id="assessment-period-error" role="alert">{periodError}</small>}</FormField>
      <FormField label="Tahun *"><SelectField searchable value={draft.periodYear ?? ''} options={availablePeriodYearOptions.map((value) => ({ value, label: value }))} onValueChange={(value) => setField('periodYear', value)} ariaLabel="Tahun periode kinerja" invalid={Boolean(periodYearError)} ariaDescribedBy={periodYearError ? 'assessment-period-year-error' : undefined} />{periodYearError && <small className="assessment-field-error" id="assessment-period-year-error" role="alert">{periodYearError}</small>}</FormField>
      <FormField className="assessment-employee-field" label="Karyawan yang Dinilai *"><SelectField className="assessment-employee-select" searchable floating avoidBottomSelector=".assessment-editor-footer" maxMenuHeight={340} clearable={!initialDraft || initialDraft.status === 'Draft'} disabled={Boolean(initialDraft && initialDraft.status !== 'Draft')} value={draft.targetIds.length === 1 ? draft.targetIds[0] : ''} options={employeeOptions} onValueChange={requestEmployeeSelection} ariaLabel="Karyawan yang Dinilai" placeholder="Pilih karyawan" searchPlaceholder="Cari nama, ID karyawan, jabatan, atau departemen" invalid={Boolean(targetSelectionError)} ariaDescribedBy={targetSelectionError ? 'assessment-target-selection-error' : undefined} />{selectedEmployee && <small className="assessment-employee-helper" aria-live="polite">{selectedEmployee.id} · {selectedEmployee.position} · {assessmentDepartments.find((item) => item.id === selectedEmployee.departmentId)?.name ?? selectedEmployee.departmentId}</small>}{initialDraft && initialDraft.status !== 'Draft' && <small className="assessment-target-migration-note" role="status">Karyawan dikunci karena siklus ini sudah diterbitkan. Data siklus berjalan dan riwayatnya tetap terlindungi.</small>}{draft.targetIds.length > 1 && <small className="assessment-target-migration-note" role="status">Draf lama ini memiliki {draft.targetIds.length} karyawan. Pilih satu karyawan untuk melanjutkan; data target yang tidak dipilih akan diminta konfirmasi sebelum diganti.</small>}{targetSelectionError && <small className="assessment-field-error" id="assessment-target-selection-error" role="alert">{targetSelectionError}</small>}</FormField>
      {draft.period === 'Kustom' && <><FormField label="Tanggal mulai *"><DatePicker value={draft.performanceStartDate ?? ''} onChange={(value) => setField('performanceStartDate', value)} ariaLabel="Tanggal mulai periode penilaian" required invalid={Boolean(customPeriodError)} ariaDescribedBy={customPeriodError ? 'assessment-custom-period-error' : undefined} /></FormField>
      <FormField label="Tanggal selesai *"><DatePicker value={draft.performanceEndDate ?? ''} onChange={(value) => setField('performanceEndDate', value)} ariaLabel="Tanggal selesai periode penilaian" required invalid={Boolean(customPeriodError)} ariaDescribedBy={customPeriodError ? 'assessment-custom-period-error' : undefined} />{customPeriodError && <small className="assessment-field-error" id="assessment-custom-period-error" role="alert">{customPeriodError}</small>}</FormField></>}
      <div className="assessment-field-wide assessment-subsection"><h3>Jadwal pengisian reviewer</h3><p className="assessment-section-help">Jadwal ini mengatur kapan tugas reviewer dibuka dan kapan harus dikumpulkan.</p></div>
      <FormField label="Mulai pengisian reviewer *"><DatePicker value={draft.startDate} onChange={(value) => setField('startDate', value)} ariaLabel="Tanggal mulai pengisian reviewer" required invalid={Boolean(datesError)} ariaDescribedBy={datesError ? 'assessment-dates-error' : undefined} /></FormField>
      <FormField label="Tenggat pengumpulan reviewer *"><DatePicker value={draft.deadline} onChange={(value) => setField('deadline', value)} ariaLabel="Tenggat pengumpulan reviewer" required invalid={Boolean(datesError)} ariaDescribedBy={datesError ? 'assessment-dates-error' : undefined} />{datesError && <small className="assessment-field-error" id="assessment-dates-error" role="alert">{datesError}</small>}</FormField>
      <FormField className="assessment-field-wide" label="Tujuan siklus (opsional)"><TextAreaField value={draft.description} onChange={(event) => setField('description', event.target.value)} placeholder="Jelaskan alasan penilaian ini, misalnya pertimbangan perpanjangan kontrak." aria-label="Tujuan siklus penilaian" rows={3} /></FormField>
    </div>
   </section>}

   {step === 3 && <section className="assessment-form-step assessment-reviewer-step" aria-labelledby="assessment-step-heading"><h2 id="assessment-step-heading">Penilai</h2><p className="assessment-section-help">Tetapkan reviewer untuk karyawan ini. Reviewer dari data organisasi terisi otomatis; lengkapi kelompok yang memerlukan pilihan manual.</p>
    {selectedEmployee && <article className="assessment-reviewer-employee"><AssessmentEmployeeAvatar employee={selectedEmployee} large /><div><small>KARYAWAN YANG DINILAI</small><strong>{selectedEmployee.name}</strong><span>{selectedEmployee.id} · {selectedEmployee.position}</span><span>{assessmentDepartments.find((item) => item.id === selectedEmployee.departmentId)?.name ?? selectedEmployee.departmentId}</span></div></article>}
    {(draft.reviewerGroups.length || requiresKpiReviewer) ? <div className="assessment-reviewer-setup">
     <div className="assessment-reviewer-progress-line"><strong>{reviewerAssignmentReadyCount} dari {reviewerAssignmentTotal} kelompok reviewer siap</strong><span className={reviewerAssignmentAttentionCount ? 'needs-attention' : 'is-ready'}>{reviewerAssignmentAttentionCount ? `${reviewerAssignmentAttentionCount} perlu perhatian` : 'Semua penugasan siap'}</span></div>
     <div className="assessment-reviewer-accordion-list" aria-label="Kelompok penilai yang diperlukan">
      {draft.reviewerGroups.map((group) => {
       const targetId = targets[0] ?? ''
       const targetEmployee = employeeById(targetId)
       const assigned = getEligibleReviewers(targetId, group)
       const assignedIds = assigned.map((person) => person.id)
       const groupIssues = reviewerAssignmentIssues.filter((issue) => issue.groupId === group.id && (!issue.targetId || issue.targetId === targetId))
       const isManualGroup = manualReviewerKinds.has(group.kind)
       const isSelfGroup = group.kind === 'Diri sendiri'
       const savedReviewerIds = group.reviewersByTarget[targetId] ?? []
       const organizationReviewerIds = group.kind === 'Manajer' ? [targetEmployee?.managerId].filter((id): id is string => Boolean(id)) : group.kind === 'Bawahan langsung' ? assessmentDirectoryEmployees.filter((person) => person.managerId === targetId).map((person) => person.id) : group.kind === 'Direksi' ? assessmentDirectoryEmployees.filter((person) => person.isBoardMember && person.id !== targetId).map((person) => person.id) : []
       const savedMatchesOrganization = savedReviewerIds.length === organizationReviewerIds.length && savedReviewerIds.every((id) => organizationReviewerIds.includes(id))
       const isManualOverride = !isManualGroup && !isSelfGroup && Boolean(savedReviewerIds.length) && !savedMatchesOrganization
       const reviewerEditKey = `${targetId}:${group.id}`
       const isEditingManualReviewer = Boolean(manualReviewerEditing[reviewerEditKey])
       const canEditReviewers = isManualGroup || isManualOverride || isEditingManualReviewer
       const assignedElsewhere = draft.reviewerGroups.filter((item) => item.id !== group.id).flatMap((item) => getEligibleReviewers(targetId, item).map((person) => person.id))
       const eligibleOptions = assessmentDirectoryEmployees.filter((person) => person.id !== targetId && !assignedElsewhere.includes(person.id) && (group.kind !== 'Rekan lintas divisi' || person.divisionId !== targetEmployee?.divisionId))
       const optionEmployees = assessmentDirectoryEmployees.filter((person) => person.id !== targetId && ((canEditReviewers && assignedIds.includes(person.id)) || (!assignedElsewhere.includes(person.id) && !(assignedIds.includes(person.id) && !canEditReviewers))) && (group.kind !== 'Rekan lintas divisi' || person.divisionId !== targetEmployee?.divisionId))
       const reviewerOptions = optionEmployees.map((person) => { const department = assessmentDepartments.find((item) => item.id === person.departmentId)?.name ?? person.departmentId; const suggestionReason = group.kind === 'Rekan kerja' && targetEmployee?.teamId && person.teamId === targetEmployee.teamId ? 'Disarankan · satu tim' : group.kind === 'Rekan kerja' && targetEmployee?.departmentId && person.departmentId === targetEmployee.departmentId ? 'Disarankan · satu departemen' : ''; return { value: person.id, label: person.name, description: `${person.id} · ${person.position} · ${department}${suggestionReason ? ` · ${suggestionReason}` : ''}`, searchText: `${person.name} ${person.id} ${person.position} ${department} ${suggestionReason}` } })
       const sourceLabel = isManualGroup ? 'Dipilih manual' : isManualOverride ? 'Koreksi manual' : isSelfGroup ? 'Karyawan yang dinilai' : 'Dari data organisasi'
       const sourceDetail = isManualGroup ? 'HR memilih reviewer untuk kelompok ini.' : isManualOverride ? 'Reviewer dikoreksi secara manual.' : isSelfGroup ? 'Karyawan yang dinilai mengisi penilaian sendiri.' : group.kind === 'Manajer' ? 'Atasan langsung berdasarkan data organisasi.' : group.kind === 'Bawahan langsung' ? 'Relasi manajer berdasarkan data organisasi.' : group.kind === 'Direksi' ? 'Anggota Direksi berdasarkan data organisasi.' : 'Reviewer ditentukan dari data organisasi.'
       const groupMinimum = group.kind === 'Rekan kerja' && usesPeerReviewers ? peerReviewerMinimum : 1
       const isKpiVerifierGroup = draft.assessmentTemplates.some((selection) => selection.snapshot.componentType === 'KPI' && (selection.snapshot.kpiVerificationReviewerKind ?? 'Manajer') === group.kind)
       const needsAssignment = !assigned.length || group.kind === 'Rekan kerja' && usesPeerReviewers && assigned.length < peerReviewerMinimum
       const expanded = Boolean(expandedReviewerGroups[group.id])
       const suggestions = group.kind === 'Rekan kerja' && targetEmployee ? eligibleOptions.filter((person) => person.teamId === targetEmployee.teamId && !assignedIds.includes(person.id)).slice(0, 3) : []
       const departmentSuggestions = group.kind === 'Rekan kerja' && targetEmployee && !suggestions.length ? eligibleOptions.filter((person) => person.departmentId === targetEmployee.departmentId && !assignedIds.includes(person.id)).slice(0, 3) : []
       const peerSuggestions = suggestions.length ? suggestions : departmentSuggestions
       const statusLabel = groupIssues.length ? (needsAssignment ? 'Perlu penugasan' : 'Perlu ditinjau') : 'Siap'
       const statusClass = groupIssues.length ? 'performance-status--draft' : 'performance-status--active'
       return <article className={`assessment-reviewer-accordion${expanded ? ' is-expanded' : ''}${groupIssues.length ? ' has-attention' : ''}`} id={`assessment-reviewer-group-${group.id}`} key={group.id}>
        <button type="button" className="assessment-reviewer-accordion-trigger" aria-expanded={expanded} aria-controls={`assessment-reviewer-panel-${group.id}`} onClick={() => setExpandedReviewerGroups((current) => ({ ...current, [group.id]: !current[group.id] }))}>
         <span className="assessment-reviewer-accordion-copy"><strong>{group.label}{isKpiVerifierGroup ? ' · Verifikator KPI' : ''}</strong><small>{sourceLabel} · {assigned.length} reviewer</small></span>
         <span className="assessment-reviewer-accordion-meta"><span className={`performance-status ${statusClass}`}><i aria-hidden="true" />{statusLabel}</span><span className="assessment-reviewer-accordion-count">{assigned.length} / min. {groupMinimum}</span></span><ChevronDown size={17} aria-hidden="true" />
        </button>
        {expanded && <div className="assessment-reviewer-accordion-panel" id={`assessment-reviewer-panel-${group.id}`}>
         <p className="assessment-reviewer-source-detail">{sourceDetail}{isKpiVerifierGroup ? ' Verifikasi dilakukan pada tugas penilaian setelah publikasi.' : ''}</p>
         {isSelfGroup ? <div className="assessment-reviewer-people">{targetEmployee && <div className="assessment-reviewer-person"><AssessmentEmployeeAvatar employee={targetEmployee} /><span><strong>{targetEmployee.name}</strong><small>{targetEmployee.position} · {assessmentDepartments.find((item) => item.id === targetEmployee.departmentId)?.name ?? targetEmployee.departmentId}</small></span></div>}</div> : <>
          {canEditReviewers && <div className="assessment-reviewer-picker"><FormField label={isManualGroup ? 'Pilih reviewer' : 'Koreksi reviewer'}><MultiSelectField className="assessment-reviewer-multiselect" value={assignedIds} options={reviewerOptions} showSelectedItems={false} closeOnSelect maxMenuHeight={280} avoidBottomSelector=".assessment-wizard-footer" invalid={Boolean(groupIssues.length)} ariaDescribedBy={reviewerValidationAttempted && groupIssues.length ? `assessment-reviewer-error-${group.id}` : undefined} onValueChange={(nextIds) => { setDraft((current) => {
             const currentGroup = current.reviewerGroups.find((item) => item.id === group.id)
             if (!currentGroup) return current
             const otherReviewerIds = current.reviewerGroups.filter((item) => item.id !== group.id).flatMap((item) => getEligibleReviewers(targetId, item).map((person) => person.id))
             const currentTargetEmployee = employeeById(targetId)
             const nextValidIds = nextIds.filter((id) => { const person = employeeById(id); return Boolean(person && person.id !== targetId && !otherReviewerIds.includes(id) && (group.kind !== 'Rekan lintas divisi' || person.divisionId !== currentTargetEmployee?.divisionId)) })
             return { ...current, reviewerGroups: current.reviewerGroups.map((item) => item.id === group.id ? { ...item, reviewersByTarget: { ...item.reviewersByTarget, [targetId]: nextValidIds } } : item) }
            }) }} ariaLabel={`Pilih reviewer untuk ${employeeName(targetId)} · ${group.label}`} searchPlaceholder="Cari nama, ID, jabatan, atau departemen" /></FormField>{!isManualGroup && <Button variant="ghost" className="assessment-reviewer-revert" onClick={() => { updateGroup(group.id, { reviewersByTarget: { ...group.reviewersByTarget, [targetId]: [] } }); setManualReviewerEditing((current) => ({ ...current, [reviewerEditKey]: false })) }}>Gunakan data organisasi</Button>}</div>}
          {assigned.length > 0 && <div className="assessment-reviewer-people" aria-label="Reviewer terpilih">{assigned.map((person) => <div className="assessment-reviewer-person" key={person.id}><AssessmentEmployeeAvatar employee={person} /><span><strong>{person.name}</strong><small>{person.position} · {assessmentDepartments.find((item) => item.id === person.departmentId)?.name ?? person.departmentId}</small></span>{canEditReviewers && <Button variant="icon" aria-label={`Hapus ${person.name} dari kelompok ${group.label}`} onClick={() => setDraft((current) => ({ ...current, reviewerGroups: current.reviewerGroups.map((item) => item.id === group.id ? { ...item, reviewersByTarget: { ...item.reviewersByTarget, [targetId]: assignedIds.filter((id) => id !== person.id) } } : item) }))}><X size={15} /></Button>}</div>)}</div>}
          {canEditReviewers && assigned.length === 0 && !reviewerValidationAttempted && <p className="assessment-reviewer-source-detail">Belum ada reviewer dipilih.</p>}
           {!canEditReviewers && assigned.length === 0 && <p className="assessment-reviewer-source-detail">Belum ada reviewer yang ditemukan. Pilih koreksi manual untuk menetapkan reviewer.</p>}
           {!canEditReviewers && !isManualGroup && <Button variant="outline" className="assessment-reviewer-correction" onClick={() => setManualReviewerEditing((current) => ({ ...current, [reviewerEditKey]: true }))}>Koreksi manual</Button>}
         </>}
         {group.kind === 'Rekan kerja' && peerReviewerMinimum > 1 && <small className="assessment-reviewer-context-note">Minimal {peerReviewerMinimum} reviewer diperlukan untuk menjaga agregat anonim.</small>}
         {group.kind === 'Rekan lintas divisi' && <small className="assessment-reviewer-context-note">Hanya reviewer dari divisi berbeda yang dapat dipilih.</small>}
         {peerSuggestions.length > 0 && <div className="assessment-reviewer-suggestions"><span>Saran dari {suggestions.length ? 'tim yang sama' : 'departemen yang sama'} · belum ditambahkan</span>{peerSuggestions.map((person) => <Button key={person.id} variant="outline" disabled={assignedElsewhere.includes(person.id)} onClick={() => addManualReviewer(group, targetId, person.id)}>+ {person.name}</Button>)}</div>}
          {reviewerValidationAttempted && groupIssues.length > 0 && <div className="assessment-reviewer-group-errors" id={`assessment-reviewer-error-${group.id}`}>{groupIssues.map((issue) => <p className="assessment-reviewer-inline-issue" key={issue.message} role="alert">{issue.message}</p>)}</div>}
        </div>}
       </article>
      })}
      {requiresKpiReviewer && (() => {
       const targetId = targets[0] ?? ''
       const kpiReviewerId = getKpiReviewerId(draft, targetId)
       const kpiReviewer = employeeById(kpiReviewerId)
       const kpiReviewerIssues = reviewerAssignmentIssues.filter((issue) => issue.groupId === KPI_REVIEWER_GROUP_ID && (!issue.targetId || issue.targetId === targetId))
       const hasExplicitAssignment = Object.prototype.hasOwnProperty.call(draft.kpiReviewerByTarget ?? {}, targetId)
       const targetEmployee = employeeById(targetId)
       const isManagerDefault = !hasExplicitAssignment && Boolean(kpiReviewerId && kpiReviewerId === targetEmployee?.managerId)
       const kpiReviewerOptions = assessmentDirectoryEmployees.filter((person) => person.id !== targetId).map((person) => { const department = assessmentDepartments.find((item) => item.id === person.departmentId)?.name ?? person.departmentId; return { value: person.id, label: person.name, description: `${person.id} · ${person.position} · ${department}`, searchText: `${person.name} ${person.id} ${person.position} ${department}` } })
       const expanded = Boolean(expandedReviewerGroups[KPI_REVIEWER_GROUP_ID])
       return <article className={`assessment-reviewer-accordion${expanded ? ' is-expanded' : ''}${kpiReviewerIssues.length ? ' has-attention' : ''}`} id={`assessment-reviewer-group-${KPI_REVIEWER_GROUP_ID}`} key={KPI_REVIEWER_GROUP_ID}>
        <button type="button" className="assessment-reviewer-accordion-trigger" aria-expanded={expanded} aria-controls="assessment-reviewer-panel-kpi" onClick={() => setExpandedReviewerGroups((current) => ({ ...current, [KPI_REVIEWER_GROUP_ID]: !current[KPI_REVIEWER_GROUP_ID] }))}>
         <span className="assessment-reviewer-accordion-copy"><strong>Penilai KPI</strong><small>{isManagerDefault || !hasExplicitAssignment ? 'Dari data organisasi' : 'Dipilih manual'} · {kpiReviewer ? '1 reviewer' : '0 reviewer'}</small></span><span className="assessment-reviewer-accordion-meta"><span className={`performance-status ${kpiReviewerIssues.length ? 'performance-status--draft' : 'performance-status--active'}`}><i aria-hidden="true" />{kpiReviewerIssues.length ? (kpiReviewer ? 'Perlu ditinjau' : 'Perlu penugasan') : 'Siap'}</span><span className="assessment-reviewer-accordion-count">{kpiReviewer ? '1' : '0'} / min. 1</span></span><ChevronDown size={17} aria-hidden="true" />
        </button>
        {expanded && <div className="assessment-reviewer-accordion-panel" id="assessment-reviewer-panel-kpi"><p className="assessment-reviewer-source-detail">{isManagerDefault ? 'Atasan langsung berdasarkan data organisasi.' : hasExplicitAssignment ? 'Reviewer ditentukan oleh HR.' : 'Belum ada atasan langsung yang dapat ditentukan dari data organisasi.'} Penilai KPI mengisi aktual dan bukti pada tugas setelah publikasi.</p><div className="assessment-reviewer-picker"><FormField label="Pilih Penilai KPI"><SelectField searchable floating clearable avoidBottomSelector=".assessment-wizard-footer" maxMenuHeight={280} value={kpiReviewerId} options={kpiReviewerOptions} onValueChange={(value) => setDraft((current) => ({ ...current, kpiReviewerByTarget: { ...current.kpiReviewerByTarget, [targetId]: value } }))} ariaLabel={`Penilai KPI untuk ${employeeName(targetId)}`} searchPlaceholder="Cari nama, ID, jabatan, atau departemen" invalid={Boolean(kpiReviewerIssues.length)} ariaDescribedBy={kpiReviewerIssues.length ? `assessment-kpi-reviewer-error-${targetId}` : undefined} /></FormField></div>{kpiReviewer && <div className="assessment-reviewer-people"><div className="assessment-reviewer-person"><AssessmentEmployeeAvatar employee={kpiReviewer} /><span><strong>{kpiReviewer.name}</strong><small>{kpiReviewer.position} · {assessmentDepartments.find((item) => item.id === kpiReviewer.departmentId)?.name ?? kpiReviewer.departmentId}</small></span></div></div>}{reviewerValidationAttempted && kpiReviewerIssues.map((issue) => <p className="assessment-reviewer-inline-issue" id={`assessment-kpi-reviewer-error-${targetId}`} key={issue.message} role="alert">{issue.message}</p>)}</div>}
       </article>
      })()}
     </div>
    </div> : kpiTemplateSelections.length ? <p className="assessment-reviewer-prerequisite" role="status">KPI dikelola melalui nilai aktual dan verifikasi KPI. Template KPI tidak membuat tugas reviewer atau formulir kuesioner.</p> : <p className="assessment-reviewer-prerequisite" role="status">Pilih Performance Template berbasis form pada langkah sebelumnya untuk melihat kelompok reviewer yang diperlukan.</p>}
     {reviewerValidationAttempted && reviewerAssignmentIssues.length > 0 && <div className="assessment-validation assessment-reviewer-validation" role="status"><strong>{reviewerIssueGroups.length ? `${reviewerIssueGroups.length} kelompok reviewer perlu diperbaiki.` : 'Periksa penugasan reviewer.'}</strong><span>Pesan detail tampil pada kelompok yang terkait.</span>{reviewerIssueGroups.length > 0 && <div className="assessment-reviewer-validation-links">{reviewerIssueGroups.map((issue) => <Button key={issue.groupId} variant="link" onClick={() => focusReviewerIssue(issue)}>Buka {issue.groupLabel || 'kelompok'}</Button>)}</div>}</div>}
    {reviewerValidationAttempted && errors.some((error) => !reviewerAssignmentIssues.some((issue) => issue.message === error)) && <div className="assessment-validation" role="alert"><strong>Periksa target dan template yang diperlukan.</strong><ul>{errors.filter((error) => !reviewerAssignmentIssues.some((issue) => issue.message === error)).map((error) => <li key={error}>{error}</li>)}</ul></div>}
   </section>}

   {step === 2 && <section className="assessment-form-step assessment-template-setup-step" aria-labelledby="assessment-step-heading"><h2 id="assessment-step-heading">Template Penilaian dan Bobot</h2><p className="assessment-section-help">Pilih template KPI untuk indikator dan template Performance Form untuk pertanyaan serta reviewer. Bobot siklus menunjukkan kontribusi setiap komponen terhadap total penilaian 100%.</p>
    {templatesNeedingReview.length > 0 && <div className="assessment-config-note" role="status">{templatesNeedingReview.length} template aktif masih memiliki tipe komponen ambigu. Nilai tujuan lama disimpan apa adanya; tinjau dan konfirmasi tipe di editor template sebelum memakainya pada siklus baru.</div>}
    {hasRatingUnavailableTemplates && <div className="assessment-config-note" role="status">Beberapa template aktif belum memenuhi kesiapan komponen, form, atau konfigurasi scoring. Template yang belum valid tidak dapat dipilih untuk siklus baru.</div>}
    {showKpiTemplateSection && <section className="assessment-subsection kpi-cycle-template-section"><header className="assessment-section-header"><div><h3>Template KPI</h3><p>Indikator dan target yang disediakan template KPI; bobot internal indikator tetap terpisah dari bobot siklus.</p></div></header>
     <div className="assessment-template-selector-controls"><FormField label="Cari dan pilih template KPI"><MultiSelectField className="assessment-template-multiselect" value={kpiTemplateSelections.filter((selection) => kpiTemplateOptions.some((option) => option.value === selection.templateId)).map((selection) => selection.templateId)} options={kpiTemplateOptions} onValueChange={updateKpiTemplateSelections} ariaLabel="Pilih template KPI" searchPlaceholder="Cari nama, job family, indikator, atau deskripsi" selectionLabel="template KPI" showSelectedItems={false} closeOnSelect maxMenuHeight={300} avoidBottomSelector=".assessment-wizard-footer" /></FormField><SelectField className="assessment-template-status-filter" value={kpiStatusFilter} options={['Aktif', 'Semua status', 'Draft', 'Nonaktif'].map((status) => ({ value: status, label: status === 'Aktif' ? 'Status: Aktif' : 'Status: ' + status }))} onValueChange={setKpiStatusFilter} ariaLabel="Filter status template KPI" /></div><div className="kpi-template-catalog-view" role="group" aria-label="Filter rekomendasi template KPI"><span className="kpi-template-recommendation-label">Tampilkan:</span><Button variant="outline" aria-pressed={recommendedKpiOnly} disabled={!recommendedKpiTemplates.length} onClick={() => setRecommendedKpiOnly(true)}>Direkomendasikan</Button><Button variant="outline" aria-pressed={!recommendedKpiOnly} onClick={() => setRecommendedKpiOnly(false)}>Semua yang kompatibel</Button></div>{recommendedKpiOnly && recommendedKpiTemplates.length === 0 && <p className="assessment-config-note" role="status">{recommendedKpiFamilies.size ? 'Semua template KPI yang direkomendasikan sudah dipilih.' : 'Belum ada template yang cocok dengan job family karyawan terpilih.'} Tampilkan semua template kompatibel untuk melihat pilihan lain.</p>}
     <section className="kpi-template-selected-summary" aria-labelledby="kpi-template-selected-heading"><header><div><h4 id="kpi-template-selected-heading">Terpilih</h4></div></header>
      {kpiTemplateSelections.filter((selection) => selection.snapshot.scope === 'Individu').length ? <div className="kpi-template-selected-list">{kpiTemplateSelections.filter((selection) => selection.snapshot.scope === 'Individu').map((selection) => {
       const indicatorWeightTotal = selection.snapshot.indicators.reduce((sum, indicator) => sum + indicator.weight, 0)
       return <article className="assessment-cycle-template-row" key={selection.templateId}><div className="assessment-cycle-template-copy"><strong title={selection.snapshot.name}>{selection.snapshot.name}</strong><small title={(getKpiTemplateJobFamily({ id: selection.templateId, name: selection.snapshot.name }) || 'Job family tidak ditentukan') + ' | Bobot internal ' + indicatorWeightTotal + '%'}>{getKpiTemplateJobFamily({ id: selection.templateId, name: selection.snapshot.name }) || 'Job family tidak ditentukan'} | {selection.snapshot.indicators.length} indikator</small></div><FormField className="assessment-cycle-template-weight" label="Bobot siklus"><span className="assessment-cycle-template-weight-control"><TextField className="assessment-weight-input" type="number" min="1" max="100" value={selection.weight} onChange={(event) => updateKpiTemplateWeight(selection.templateId, Number(event.currentTarget.value))} aria-label={'Bobot siklus ' + selection.snapshot.name} /><span>%</span></span></FormField><Button variant="outline" className="assessment-cycle-template-remove" onClick={() => removeKpiTemplateSelection(selection.templateId)}>Hapus</Button>
        <details className="kpi-template-selected-details"><summary>Atur target dan lihat definisi indikator per karyawan</summary><div className="kpi-template-selected-indicators">{selection.snapshot.indicators.map((indicator) => <article key={indicator.id}><strong>{indicator.name}</strong><small>{indicator.description}</small><span>Bobot internal indikator: {indicator.weight}% · {indicator.direction} · {indicator.unit}</span></article>)}</div>{targets.map((targetId) => { const records = selectedKpiRecords(selection, targetId); const employee = assessmentDirectoryEmployees.find((person) => person.id === targetId); return <section className="kpi-template-selected-target" key={targetId}><header><strong>{employee?.name ?? targetId}</strong><small>{formatAssessmentDate(periodDateRange[0])} – {formatAssessmentDate(periodDateRange[1])} · {records.some((record) => record.targetSource === 'Backfill saat setup') ? 'Target diisi saat setup assessment' : 'Target dari rencana KPI periode'}</small></header><div className="kpi-template-selected-target-fields">{selection.snapshot.indicators.map((indicator) => { const record = records.find((item) => item.indicatorId === indicator.id); return <FormField key={indicator.id} label={`${indicator.name} · target periode (${indicator.unit})`}><TextField type="number" step="any" value={record?.targetValue ?? ''} onChange={(event) => record && updateSelectedKpiRecord(selection, targetId, record.id, { targetValue: event.currentTarget.value === '' ? undefined : Number(event.currentTarget.value) })} aria-label={`Target ${indicator.name} untuk ${employee?.name ?? targetId}`} /><small>Bobot internal indikator: {indicator.weight}%</small></FormField> })}</div></section>})}</details>
       </article>
      })}</div> : <p className="assessment-template-empty-selection">Belum ada template KPI dipilih.</p>}
     </section>
    </section>}
    <section className="assessment-subsection assessment-question-template-section"><div className="assessment-step-section-heading"><div><h3>Performance Form</h3><p className="assessment-section-help">Pilih form dan kelompok reviewer yang digunakan pada penilaian.</p></div></div><FormField label="Cari dan pilih Performance Form"><MultiSelectField className="assessment-template-multiselect" value={draft.assessmentTemplates.filter((selection) => availableAssessmentTemplates.some((template) => template.id === selection.templateId)).map((selection) => selection.templateId)} options={assessmentTemplateOptions} onValueChange={updateAssessmentTemplateSelections} ariaLabel="Pilih Performance Form" searchPlaceholder="Cari template, tipe, reviewer, atau nama form" selectionLabel="template form" showSelectedItems={false} closeOnSelect maxMenuHeight={300} avoidBottomSelector=".assessment-wizard-footer" /></FormField>
    {draft.assessmentTemplates.length > 0 ? <div className="assessment-template-picker-list">
      <div className="assessment-template-selected-header" aria-hidden="true"><span>Template dan konteks</span><span>Bobot siklus</span><span>Aksi</span></div>
      <div className="assessment-template-options">{draft.assessmentTemplates.map((selected) => {
       const template = selected.snapshot
       const activeTemplate = activeAssessmentTemplates.find((item) => item.id === selected.templateId)
       const unavailable = !activeTemplate || !isAssessmentTemplateUsable(activeTemplate)
       const includedForms = template.reviewerGroups.flatMap((group) => group.forms)
       const groupSummary = template.reviewerGroups.map((group) => group.label).join(', ')
       const expanded = Boolean(expandedAssessmentTemplates[template.id])
       return <Fragment key={template.id}>
        <div className={"assessment-cycle-template-row assessment-template-selected-row " + (unavailable ? 'is-unavailable' : '')}><div className="assessment-cycle-template-copy assessment-template-option-copy"><strong title={template.name}>{template.name} | v{template.version ?? 1}</strong><small>{template.componentType ?? 'Belum dikonfirmasi'} | {groupSummary || 'Reviewer belum ditentukan'} | {includedForms.length} form</small>{unavailable && <small className="assessment-inline-note">Template ini perlu ditinjau ulang atau tidak lagi dapat digunakan.</small>}</div><FormField className="assessment-cycle-template-weight" label="Bobot siklus"><span className="assessment-cycle-template-weight-control"><TextField className="assessment-weight-input" type="number" min="0" max="100" step="1" value={selected.weight} aria-label={'Bobot siklus ' + template.name} aria-invalid={selected.weight <= 0 || selected.weight > 100 || !Number.isInteger(selected.weight)} onChange={(event) => updateAssessmentTemplateWeight(template.id, Number(event.target.value))} /><span>%</span></span></FormField>
          <div className="assessment-template-row-actions"><Button variant="outline" className="assessment-template-remove" onClick={() => toggleAssessmentTemplate(template)}><Trash2 size={15} />Hapus</Button><Button variant="icon" className="assessment-template-disclosure" aria-label={`${expanded ? 'Tutup' : 'Lihat'} rincian ${template.name}`} aria-expanded={expanded} onClick={() => setExpandedAssessmentTemplates((current) => ({ ...current, [template.id]: !current[template.id] }))}><ChevronDown size={16} aria-hidden="true" /></Button></div>
        </div>
        {expanded && <div className="assessment-template-details"><p className="assessment-template-details-label">Snapshot internal template (read-only). Bobot siklus di atas dikalikan setelah skor internal dihitung.</p>{template.componentType === 'KPI' ? <div className="assessment-template-details-group"><strong>Indikator KPI · {template.kpiVerificationReviewerKind ?? 'Manajer'} memverifikasi aktual</strong><ul>{template.reviewerGroups.flatMap((group) => group.forms.map((assignment) => { const form = templates.find((item) => item.id === assignment.formId); return <li key={assignment.formId}><span>{form?.title ?? 'Form tidak tersedia'} · {form?.sections.flatMap((section) => section.questions).filter((question) => question.type === 'kpi').map((question) => question.title).join(', ')}</span><span>{assignment.weight}%</span></li> }))}</ul><p>Verifikasi hanya validasi aktual dan tidak dihitung sebagai skor reviewer tambahan.</p></div> : template.reviewerGroups.map((group) => <div className="assessment-template-details-group" key={group.id}><strong>{group.label} · bobot reviewer {group.weight ?? 0}%</strong>{group.forms.length ? <ul>{group.forms.map((assignment) => <li key={assignment.formId}><span>{templates.find((form) => form.id === assignment.formId)?.title ?? 'Form tidak tersedia'}</span><span>{assignment.weight}%</span></li>)}</ul> : <p className="assessment-option-empty">Belum ada form yang dipetakan.</p>}</div>)}</div>}
       </Fragment>
      })}</div>
    </div> : <p className="assessment-template-empty-selection">Belum ada Performance Form dipilih.</p>}
    {draft.assessmentTemplates.some((selection) => selection.snapshot.componentType === 'KPI') && <section className="assessment-subsection"><h3>Target KPI per karyawan</h3><p className="assessment-section-help">Target dengan metode “per karyawan” ditetapkan untuk setiap orang di siklus ini. Target form tetap menjadi nilai bawaan.</p>{draft.assessmentTemplates.filter((selection) => selection.snapshot.componentType === 'KPI').flatMap((selection) => selection.snapshot.reviewerGroups.flatMap((group) => group.forms.map((assignment) => ({ template: selection.snapshot, form: templates.find((candidate) => candidate.id === assignment.formId) })))).map(({ template, form }) => form && <div className="assessment-template-details-group" key={`${template.id}:${form.id}`}><strong>{template.name} · {form.title}</strong>{targets.map((targetId) => <div className="assessment-kpi-target-row" key={targetId}><strong>{employeeName(targetId)}</strong>{form.sections.flatMap((section) => section.questions).filter((question) => question.type === 'kpi' && question.kpiTargetMode === 'Per employee').map((question) => <FormField key={question.id} label={`${question.title} (${question.kpiUnit ?? 'unit'})`}><TextField type="number" step="any" value={draft.kpiTargetsByTarget?.[targetId]?.[question.id] ?? ''} onChange={(event) => updateKpiTarget(targetId, question.id, event.currentTarget.value === '' ? undefined : Number(event.currentTarget.value))} /></FormField>)}</div>)}</div>)}</section>}
    </section>
    <div className={`assessment-form-assignment-total assessment-cycle-weight-total${templateWeightTotal === 100 ? ' is-complete' : templateWeightTotal < 100 ? ' is-underweight' : ' is-overweight'}`} aria-live="polite"><div><strong>Total bobot siklus</strong><span className={`performance-status ${templateWeightTotal === 100 ? 'performance-status--active' : 'performance-status--draft'}`}><i aria-hidden="true" />{templateWeightTotal === 100 ? 'Valid' : templateWeightTotal < 100 ? 'Belum 100%' : 'Melebihi 100%'}</span></div><strong className="assessment-cycle-weight-value">{templateWeightTotal}% <small>/ 100%</small></strong><span>Jumlahkan bobot siklus KPI dan Performance Form. {templateWeightTotal === 100 ? 'Total sudah valid.' : templateWeightTotal < 100 ? `Tambahkan ${100 - templateWeightTotal}%.` : `Kurangi ${templateWeightTotal - 100}%.`}</span></div>
    {templateStructuralErrors.length > 0 && <div className="assessment-validation" role="status"><strong>Periksa pilihan template berikut.</strong><ul>{templateStructuralErrors.map((error) => <li key={error}>{error}</li>)}</ul></div>}
   </section>}

   {step === 4 && <section className="assessment-form-step" aria-labelledby="assessment-step-heading"><h2 id="assessment-step-heading">Tinjau dan Publikasi</h2><p className="assessment-section-help">Pratinjau konfigurasi sebelum dipublikasikan. Nilai aktual KPI, respons reviewer, dan verifikasi dikerjakan pada tugas penilaian setelah siklus diterbitkan.</p>
    <div className="assessment-review-summary"><dl><div><dt>Nama penilaian</dt><dd>{draft.name || 'Belum diisi'}</dd></div><div><dt>Tujuan penilaian</dt><dd>{draft.purpose ?? 'Tinjauan kinerja berkala'}</dd></div><div><dt>Periode dan tahun</dt><dd>{formatAssessmentPeriod(draft.period, draft.periodYear)}{draft.period === 'Kustom' && draft.performanceStartDate && draft.performanceEndDate ? ` · ${formatAssessmentDate(draft.performanceStartDate)} – ${formatAssessmentDate(draft.performanceEndDate)}` : ''}</dd></div>{draft.period === 'Kustom' && <><div><dt>Tanggal mulai kinerja</dt><dd>{draft.performanceStartDate ? formatAssessmentDate(draft.performanceStartDate) : 'Belum diisi'}</dd></div><div><dt>Tanggal akhir kinerja</dt><dd>{draft.performanceEndDate ? formatAssessmentDate(draft.performanceEndDate) : 'Belum diisi'}</dd></div></>}<div><dt>Mulai pengisian reviewer</dt><dd>{draft.startDate ? formatAssessmentDate(draft.startDate) : 'Belum diisi'}</dd></div><div><dt>Tenggat reviewer</dt><dd>{draft.deadline ? formatAssessmentDate(draft.deadline) : 'Belum diisi'}</dd></div><div><dt>Deskripsi siklus</dt><dd>{draft.description || '—'}</dd></div></dl></div>
    <div className="assessment-subsection"><h3>Karyawan yang dinilai</h3><div className="assessment-review-targets">{targets.map((id) => { const employee = employeeById(id); return <span key={id}>{employee?.name ?? id}<small>{id} · {employee?.position ?? 'Jabatan belum tersedia'} · {assessmentDepartments.find((item) => item.id === employee?.departmentId)?.name ?? employee?.departmentId ?? 'Departemen belum tersedia'}</small></span> })}</div></div>
    {isContractRenewalAssessment && !kpiTemplateSelections.length && <section className="assessment-subsection assessment-kpi-review" aria-labelledby="assessment-kpi-review-heading"><div className="assessment-step-section-heading"><div><h3 id="assessment-kpi-review-heading">Target KPI kontrak</h3><p className="assessment-section-help">Target dan bobot yang dikonfigurasi akan digunakan setelah penilaian dimulai.</p></div></div>{targets.map((targetId) => { const records = kpiRowsForTarget(targetId); return <div className="assessment-review-group" key={targetId}><h4>{employeeName(targetId)} · {records[0]?.contractPeriodLabel ?? 'Periode kontrak'}</h4><div className="assessment-table-wrap"><table className="assessment-table"><thead><tr><th>Indikator</th><th>Deskripsi</th><th>Target</th><th>Bobot</th><th>Status hasil</th></tr></thead><tbody>{records.map((record) => <tr key={record.id}><td><strong>{record.name || 'KPI belum dinamai'}</strong></td><td>{record.description || '—'}</td><td>{Number.isFinite(record.targetValue) ? `${record.targetValue} ${record.unit}` : 'Belum diisi'}</td><td>{record.weight}%</td><td>Belum dimulai</td></tr>)}{!records.length && <tr><td colSpan={5}>Belum ada KPI yang dikonfigurasi.</td></tr>}</tbody></table></div></div>})}</section>}
    {kpiTemplateSelections.length > 0 && <section className="assessment-subsection assessment-kpi-review" aria-labelledby="assessment-kpi-review-heading"><div className="assessment-step-section-heading"><div><h3 id="assessment-kpi-review-heading">Template KPI terpilih</h3><p className="assessment-section-help">Target dan bobot berikut merupakan konfigurasi; hasil KPI dimulai setelah publikasi.</p></div></div>{kpiTemplateSelections.map((selection) => { const targetIds = selection.snapshot.scope === 'Individu' ? targets : draft.scopeUnitIds; return <div className="assessment-review-group" key={selection.templateId}><h4>{selection.snapshot.name} · Bobot komponen {selection.weight}%</h4>{targetIds.map((targetId) => { const records = selectedKpiRecords(selection, targetId); const recordByIndicator = new Map(records.map((record) => [record.indicatorId, record])); const targetLabel = selection.snapshot.scope === 'Individu' ? employeeName(targetId) : [...assessmentTeams, ...assessmentDepartments].find((unit) => unit.id === targetId)?.name ?? targetId; return <div className="assessment-template-review-group" key={targetId}><strong>{targetLabel}</strong><p>Penilai KPI: {employeeById(getKpiReviewerId(draft, targetId))?.name ?? 'Belum ditetapkan'}</p><div className="assessment-table-wrap"><table className="assessment-table"><thead><tr><th>Indikator</th><th>Target</th><th>Bobot internal</th><th>Hasil KPI</th></tr></thead><tbody>{selection.snapshot.indicators.map((indicator) => { const record = recordByIndicator.get(indicator.id); return <tr key={indicator.id}><td><strong>{indicator.name}</strong><small>{indicator.description}</small></td><td>{record && Number.isFinite(record.targetValue) ? `${record.targetValue} ${indicator.unit}` : 'Belum diisi'}</td><td>{indicator.weight}%</td><td>Belum dimulai</td></tr> })}</tbody></table></div></div>})}</div>})}</section>}
    {draft.assessmentTemplates.length > 0 && <div className="assessment-subsection"><h3>Template penilaian, reviewer, dan form</h3>{draft.assessmentTemplates.map((selection) => { const template = selection.snapshot; return <section className="assessment-review-group" key={selection.templateId}><h4>{template.name} · {selection.weight}% dari siklus</h4><p><strong>Tipe komponen:</strong> {template.componentType ?? 'Belum dikonfirmasi'}</p>{template.componentType === 'KPI' ? <div className="assessment-template-review-group"><strong>Penugasan KPI</strong>{targets.map((targetId) => { const verifierGroup = draft.reviewerGroups.find((group) => group.kind === (template.kpiVerificationReviewerKind ?? 'Manajer')); const verifierNames = verifierGroup ? getEligibleReviewers(targetId, verifierGroup).map((person) => person.name).join(', ') : ''; const kpiReviewer = employeeById(getKpiReviewerId(draft, targetId)); return <p key={targetId}>{employeeName(targetId)} · Pengisi aktual: {kpiReviewer?.name ?? 'Belum ditetapkan'} · Verifikator: {verifierNames || 'Belum ditetapkan'}</p> })}{template.reviewerGroups.map((group) => <div key={group.id}><strong>{group.label} · bobot reviewer {group.weight ?? 100}%</strong><ul>{group.forms.map((assignment) => { const form = templates.find((item) => item.id === assignment.formId); const questions = form?.sections.flatMap((section) => section.questions).filter((question) => question.type === 'kpi' && (assignment.questionIds === undefined || assignment.questionIds.includes(question.id))) ?? []; return <li key={assignment.formId}><span>{form?.title ?? 'Form tidak tersedia'} · bobot form {assignment.weight}%{questions.length > 0 && <small>{questions.map((question) => `${question.title}: target ${question.kpiTargetMode === 'Per employee' ? 'per karyawan' : `${question.targetValue ?? 'Belum diisi'} ${question.kpiUnit ?? ''}`} · bobot ${question.weight}%`).join(' · ')}</small>}</span></li> })}</ul></div>)}</div> : template.reviewerGroups.map((recipeGroup) => { const reviewerGroup = draft.reviewerGroups.find((group) => group.kind === recipeGroup.kind); return <div className="assessment-template-review-group" key={recipeGroup.id}><strong>{recipeGroup.label}{recipeGroup.weight !== undefined ? ` · bobot reviewer ${recipeGroup.weight}%` : ''}</strong>{targets.map((targetId) => { const reviewers = reviewerGroup ? getEligibleReviewers(targetId, reviewerGroup).map((person) => person.name).join(', ') : ''; return <p key={targetId}>{employeeName(targetId)} · Penilai: {reviewers || 'Belum ditetapkan'}</p> })}<ul>{recipeGroup.forms.map((assignment) => <li key={assignment.formId}><span>{templates.find((form) => form.id === assignment.formId)?.title ?? 'Form tidak tersedia'} · bobot form {assignment.weight}%</span></li>)}</ul></div>})}</section>})}</div>}
    <p className="assessment-config-note" role="status">Ini adalah pratinjau setup. Publikasi akan membuat tugas berdasarkan konfigurasi di atas; aktual KPI, respons reviewer, dan verifikasi dilakukan pada tugas setelah publikasi.</p>
   </section>}
   {errors.length > 0 && step === 4 && <div className="assessment-validation" role="alert"><strong>Periksa kembali sebelum melanjutkan.</strong><ul>{errors.map((error) => <li key={error}>{error}</li>)}</ul></div>}
   <PresenceGate show={Boolean(pendingEmployeeSelection)}>{pendingEmployeeSelection && pendingEmployee && createPortal(<div className="po-create-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setPendingEmployeeSelection(null) }}><ConfirmationDialog actionTone="warning" icon={<Users size={30} />} title={`Ganti karyawan menjadi ${pendingEmployee.name}?`} description={`Penilaian ini hanya dapat memiliki satu karyawan. Mengganti pilihan akan mengganti penugasan dan data yang tersimpan untuk target lain${pendingEmployeeImpactSummary ? ` (${pendingEmployeeImpactSummary})` : ''}. Data KPI target baru akan dimuat dari rencana KPI miliknya; data penilaian yang sudah diterbitkan tidak berubah.`} confirmLabel="Ganti karyawan" cancelLabel="Batal" onCancel={() => setPendingEmployeeSelection(null)} onConfirm={() => { applyEmployeeSelection(pendingEmployeeSelection); setPendingEmployeeSelection(null) }} /></div>, document.body)}</PresenceGate>
   <footer className="form-action-bar performance-editor-footer assessment-editor-footer"><div>{step > 1 && <Button variant="outline" onClick={() => setStepRoute(step - 1)}><ArrowLeft size={16} />Kembali</Button>}<Button variant="outline" onClick={saveAsDraft}><Save size={16} />Simpan sebagai draf</Button></div><div><Button variant="outline" onClick={() => onNavigate(assessmentListRoute)}>Batal</Button>{step < 4 ? <Button variant="primary" disabled={step === 2 && templateStepErrors.length > 0} onClick={next}>Lanjutkan</Button> : <Button variant="primary" onClick={publish}><Check size={16} />Publikasikan</Button>}</div></footer>
  </main>
}

type DetailProps = PageProps & { cycle?: AssessmentCycle; onCloseCycle: (cycle: AssessmentCycle) => void; published?: boolean; canManageHrReview?: boolean }
export function PerformanceAssessmentDetailPage({ cycle, onNavigate, onCloseCycle, published = false, canManageHrReview = false }: DetailProps) {
  const [confirmClose, setConfirmClose] = useState(false)
  const [activeTaskAction, setActiveTaskAction] = useState<string | null>(null)
  const taskActionRef = useRef<HTMLDivElement>(null)
  if (!cycle) return <main className="content performance-content assessment-content"><Surface><EmptyState title="Penilaian tidak ditemukan" text="Siklus ini mungkin telah dihapus atau tautannya tidak valid." /></Surface></main>
  if (cycle.scope !== 'Individu') return <main className="content performance-content assessment-content"><Surface><EmptyState title="Siklus tidak tersedia" text="MVP ini hanya mendukung siklus dengan target karyawan individu." /></Surface></main>
  const targets = getTargetsForDraft(cycle)
  const closeCycle = () => {
   if (cycle.status !== 'Aktif') return
   setConfirmClose(true)
  }
  const confirmCycleClose = () => {
   onCloseCycle({ ...cycle, status: 'Ditutup', updatedAt: new Date().toISOString() })
   setConfirmClose(false)
  }
  return <main className="content performance-content assessment-content">
   <div className="area-heading assessment-heading"><div><div className="eyebrow">PERFORMA · PENILAIAN </div><h1>{cycle.name}</h1><p>{formatAssessmentPeriod(cycle.period, cycle.periodYear)}{cycle.period === 'Kustom' && cycle.performanceStartDate && cycle.performanceEndDate ? ` · ${formatAssessmentDate(cycle.performanceStartDate)} – ${formatAssessmentDate(cycle.performanceEndDate)}` : ''} · {cycle.scope} · Tenggat pengumpulan reviewer {formatAssessmentDate(cycle.deadline)}</p></div><div className="assessment-heading-actions"><span className={`performance-status ${assessmentCycleStatusClass(cycle.status)}`}><i />{cycle.status}</span>{cycle.status === 'Aktif' && <Button variant="outline" onClick={closeCycle}>Tutup penilaian</Button>}</div></div>
   {published && <div className="assessment-published-notice" role="status"><Check size={17} />Penilaian berhasil dipublikasikan. Tugas evaluasi sudah dibuat.</div>}
   <div className="assessment-detail-metrics"><Surface><span>Karyawan yang dinilai</span><strong>{targets.length === 1 ? employeeName(targets[0]) : `${targets.length} karyawan`}</strong><small>{targets.length === 1 ? `${targets[0]} · ${employeeById(targets[0])?.position ?? 'Jabatan belum tersedia'}` : 'Data historis dipertahankan'}</small></Surface><Surface><span>Tugas reviewer selesai</span><strong>{completionCount(cycle)} / {cycle.tasks.length}</strong><small>{cycle.tasks.length ? `${Math.round(completionCount(cycle) / cycle.tasks.length * 100)}% selesai` : 'Belum ada tugas'}</small></Surface><Surface><span>Status siklus</span><strong>{cycle.status}</strong><small>{cycle.description || 'Tanpa deskripsi'}</small></Surface></div>
   <Surface className="assessment-list-surface"><header className="assessment-section-header"><div><h2>Tugas penilaian</h2><p>Setiap tugas menggunakan snapshot template yang dipilih saat siklus dipublikasikan.</p></div><Button variant="outline" onClick={() => onNavigate(`${assessmentListRoute}/${encodeURIComponent(cycle.id)}/results`)}>Lihat hasil</Button></header>
   <div className="assessment-table-wrap"><SharedDataTable dataCount={cycle.tasks.length} caption="Tugas dalam siklus penilaian"><table className="assessment-table assessment-detail-task-table"><thead><tr><th>Karyawan dinilai</th><th>Penilai</th><th>Kelompok</th><th>Template Penilaian</th><th>Form Performance</th><th>Status</th><th className="action-cell">Aksi</th></tr></thead><tbody>
      {cycle.tasks.map((task) => { const currentStatus = task.status === 'Terverifikasi' ? 'Verified' : taskStatus(task, cycle); const isSelf = task.assessmentTemplateSnapshot.componentType === 'Self-assessment'; const hrStatus = task.selfAssessmentHrEvaluation?.status === 'Submitted' ? 'Selesai dinilai HR' : task.selfAssessmentHrEvaluation?.status === 'Draft' ? 'Draf penilaian HR' : 'Menunggu penilaian HR'; const isReadOnly = taskIsComplete(task.status) || cycle.status !== 'Aktif'; const responseAction = { label: isReadOnly ? 'Lihat respons' : task.status === 'Dalam Proses' ? 'Lanjutkan' : 'Buka tugas', icon: <Eye size={16} />, onSelect: () => onNavigate(`${assessmentListRoute}/${encodeURIComponent(cycle.id)}/tasks/${encodeURIComponent(task.id)}`) }; const actions = [responseAction, ...(isSelf && taskIsComplete(task.status) && canManageHrReview ? [{ label: task.selfAssessmentHrEvaluation?.status === 'Submitted' ? 'Lihat penilaian HR' : 'Tinjau dan beri nilai', icon: <ClipboardList size={16} />, onSelect: () => onNavigate(`${assessmentListRoute}/${encodeURIComponent(cycle.id)}/hr-review/${encodeURIComponent(task.id)}`) }] : []), ...(task.reviewerLink ? [{ label: 'Buka tautan reviewer', icon: <Link2 size={16} />, onSelect: () => onNavigate(`/performa/review/${encodeURIComponent(task.reviewerLink!.token)}`) }] : [])]; return <tr key={task.id}><td><strong><EmployeeNameCell employeeId={task.targetId} name={employeeName(task.targetId)} /></strong><small>{employeeById(task.targetId)?.position}{employeeById(task.targetId)?.isDemo ? ' · Data demo' : ''}</small></td><td><EmployeeNameCell employeeId={task.reviewerId} name={employeeName(task.reviewerId)} /><small>{task.reviewerLink?.deliveryStatus ?? 'Belum dikirim'}</small></td><td>{task.reviewerGroupLabel}</td><td>{task.assessmentTemplateName}</td><td>{task.templateSnapshot.title}{isSelf && <small>Bobot komponen {task.assessmentTemplateWeight}%</small>}</td><td><span className={`performance-status ${statusClass(currentStatus)}`}><i />{currentStatus}</span>{isSelf && taskIsComplete(task.status) && <small className="assessment-hr-task-status">{hrStatus}{task.selfAssessmentHrEvaluation?.score !== undefined ? ` · ${task.selfAssessmentHrEvaluation.score}/${cycle.ratingConfigurationSnapshot?.scoreCap ?? 100}` : ''}</small>}</td><td className="action-cell"><div className="candidate-action-control" ref={activeTaskAction === task.id ? taskActionRef : undefined}><Button variant="icon" className="more-action" onClick={() => setActiveTaskAction(activeTaskAction === task.id ? null : task.id)} aria-expanded={activeTaskAction === task.id} aria-haspopup="menu" aria-label={`Aksi ${employeeName(task.targetId)} · ${employeeName(task.reviewerId)}`}><MoreHorizontal size={21} /></Button><ActionPopover open={activeTaskAction === task.id} anchorRef={taskActionRef} label={`Aksi tugas ${employeeName(task.targetId)} · ${employeeName(task.reviewerId)}`} onClose={() => setActiveTaskAction(null)} actions={actions} /></div></td></tr> })}
      {!cycle.tasks.length && <tr><td colSpan={7}><EmptyState className="empty-state--table" title={cycle.kpiTemplateSelections?.length ? 'Tidak ada tugas reviewer KPI' : 'Belum ada tugas penilaian'} text={cycle.kpiTemplateSelections?.length ? 'Nilai aktual KPI dan verifikasi disimpan terpisah dari tugas form berbasis reviewer.' : 'Tugas akan muncul setelah siklus dipublikasikan dengan target, penilai, dan template aktif.'} /></td></tr>}
    </tbody></table></SharedDataTable></div>
   </Surface>
   <PresenceGate show={confirmClose && cycle.status === 'Aktif'}>{confirmClose && cycle.status === 'Aktif' && createPortal(<AssessmentLifecycleConfirmation cycle={cycle} action="close" onCancel={() => setConfirmClose(false)} onConfirm={confirmCycleClose} />, document.body)}</PresenceGate>
  </main>
}

type SelfAssessmentHrReviewProps = PageProps & {
 cycle?: AssessmentCycle
 task?: AssessmentTask
 onUpdate: (cycle: AssessmentCycle) => void
 evaluatorName: string
 canManage: boolean
}

export function SelfAssessmentHrReviewPage({ cycle, task, onNavigate, onUpdate, evaluatorName, canManage }: SelfAssessmentHrReviewProps) {
 const existing = task?.selfAssessmentHrEvaluation
 const [scoreValue, setScoreValue] = useState(existing?.score === undefined ? '' : String(existing.score))
 const [rationale, setRationale] = useState(existing?.rationale ?? '')
 const [errors, setErrors] = useState<string[]>([])
 const [saved, setSaved] = useState(false)
 if (!cycle || !task || task.assessmentTemplateSnapshot.componentType !== 'Self-assessment' || !taskIsComplete(task.status)) return <main className="content performance-content assessment-content"><Surface><EmptyState title="Respons Self-assessment belum tersedia" text="HR dapat memberi nilai setelah karyawan mengirim Self-assessment." /></Surface></main>
 if (!canManage) return <main className="content performance-content assessment-content"><Surface><EmptyState title="Akses penilaian HR tidak tersedia" text="Hanya pengguna HR yang berwenang dapat membaca dan memberi nilai pada halaman ini." /></Surface></main>
 const configuration = cycle.ratingConfigurationSnapshot ?? defaultPerformanceScoringConfiguration
 const submitted = task.selfAssessmentHrEvaluation?.status === 'Submitted'
 const answers = task.templateSnapshot.sections.map((section) => ({ ...section, questions: section.questions.map((question) => ({ question, answer: task.responses[question.id] })) }))
 const saveEvaluation = (status: 'Draft' | 'Submitted') => {
  const score = scoreValue.trim() === '' ? undefined : Number(scoreValue)
  const nextErrors = status === 'Submitted'
   ? [
      score === undefined || !Number.isFinite(score) ? 'Masukkan skor HR untuk Self-assessment.' : score < 0 || score > configuration.scoreCap ? `Skor harus berada pada rentang 0–${configuration.scoreCap}.` : '',
      !rationale.trim() ? 'Catatan evaluasi HR wajib diisi sebelum mengirim skor.' : '',
     ].filter(Boolean)
   : []
  setErrors(nextErrors)
  if (nextErrors.length || submitted) return
  const now = new Date().toISOString()
  const evaluation = {
   status,
   ...(score !== undefined && Number.isFinite(score) ? { score } : {}),
   ...(rationale.trim() ? { rationale: rationale.trim() } : {}),
   evaluatorName,
   savedAt: now,
   ...(status === 'Submitted' ? { evaluatedAt: now } : {}),
  } as const
  onUpdate({ ...cycle, tasks: cycle.tasks.map((item) => item.id === task.id ? { ...item, selfAssessmentHrEvaluation: evaluation } : item), updatedAt: now, auditEvents: [...(cycle.auditEvents ?? []), { actor: evaluatorName, action: status === 'Submitted' ? 'Self-assessment HR score submitted' : 'Self-assessment HR evaluation draft saved', detail: `${employeeName(task.targetId)} · ${task.assessmentTemplateName}`, occurredAt: now }] })
  setSaved(status === 'Draft')
  if (status === 'Submitted') onNavigate(`${assessmentListRoute}/${encodeURIComponent(cycle.id)}`)
 }
 const formatTimestamp = (value?: string) => value ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : 'Belum tercatat'
 return <main className="content performance-content assessment-content assessment-hr-review-page">
  <div className="area-heading assessment-heading"><div><div className="eyebrow">PERFORMA · PENILAIAN</div><h1>Penilaian HR Self-assessment</h1><p>Tinjau jawaban karyawan dan tetapkan satu skor keseluruhan untuk komponen ini.</p></div><span className={`performance-status ${submitted ? 'performance-status--active' : 'performance-status--draft'}`}><i />{submitted ? 'Selesai dinilai HR' : existing?.status === 'Draft' ? 'Draf penilaian HR' : 'Menunggu penilaian HR'}</span></div>
  <section className="assessment-hr-review-context" aria-label="Konteks penilaian"><div><span>Nama penilaian</span><strong>{cycle.name}</strong></div><div><span>Karyawan</span><strong>{employeeName(task.targetId)}</strong><small>{employeeById(task.targetId)?.position}</small></div><div><span>Periode</span><strong>{formatAssessmentPeriod(cycle.period, cycle.periodYear)}{cycle.period === 'Kustom' && cycle.performanceStartDate && cycle.performanceEndDate ? ` · ${formatAssessmentDate(cycle.performanceStartDate)} – ${formatAssessmentDate(cycle.performanceEndDate)}` : ''}</strong></div><div><span>Template Self-assessment</span><strong>{task.templateSnapshot.title}</strong><small>Dikirim {formatTimestamp(task.submittedAt)}</small></div><div><span>Bobot siklus</span><strong>{task.assessmentTemplateWeight}%</strong></div></section>
  <section className="assessment-hr-review-answers" aria-labelledby="assessment-hr-answers-heading"><header className="assessment-section-header"><div><h2 id="assessment-hr-answers-heading">Jawaban karyawan</h2><p>Respons ditampilkan apa adanya dan tidak dapat diubah oleh HR.</p></div></header>{answers.map((section) => <section className="assessment-hr-answer-section" key={section.id}><h3>{section.title}</h3>{section.description && <p>{section.description}</p>}{section.questions.map(({ question, answer }) => <article key={question.id}><strong>{question.title}</strong>{answer?.text?.trim() ? <p>{answer.text}</p> : answer?.ratingLabel || answer?.ratingScore !== undefined ? <p>{answer.ratingLabel ?? answer.ratingScore}</p> : answer?.numericValue !== undefined ? <p>{answer.numericValue}</p> : <p className="assessment-hr-answer-empty">Tidak ada jawaban tersimpan.</p>}</article>)}</section>)}</section>
  <section className="assessment-hr-evaluation" aria-labelledby="assessment-hr-evaluation-heading"><header className="assessment-section-header"><div><h2 id="assessment-hr-evaluation-heading">Evaluasi HR</h2><p>Jawaban Self-assessment tidak dinilai otomatis. HR menetapkan satu skor setelah meninjau respons.</p></div></header>{submitted ? <div className="assessment-hr-evaluation-readonly"><div><span>Skor HR</span><strong>{task.selfAssessmentHrEvaluation?.score} / {configuration.scoreCap}</strong></div><div><span>Catatan evaluasi</span><p>{task.selfAssessmentHrEvaluation?.rationale}</p></div><div><span>Dievaluasi oleh</span><strong>{task.selfAssessmentHrEvaluation?.evaluatorName ?? 'Tidak tercatat'}</strong></div><div><span>Waktu penilaian</span><strong>{formatTimestamp(task.selfAssessmentHrEvaluation?.evaluatedAt)}</strong></div></div> : <><div className="assessment-hr-evaluation-fields"><FormField label={`Skor keseluruhan HR * (0–${configuration.scoreCap})`}><TextField type="number" min={0} max={configuration.scoreCap} step="any" value={scoreValue} onChange={(event) => { setScoreValue(event.currentTarget.value); setSaved(false) }} aria-invalid={errors.some((error) => error.includes('skor'))} aria-describedby="assessment-hr-score-help" /><small id="assessment-hr-score-help">Gunakan skala skor pada konfigurasi siklus ini. Skor dikalikan dengan bobot Self-assessment sebesar {task.assessmentTemplateWeight}%.</small></FormField><FormField label="Catatan evaluasi HR *" className="assessment-hr-rationale-field"><TextAreaField value={rationale} onChange={(event) => { setRationale(event.currentTarget.value); setSaved(false) }} rows={4} placeholder="Tuliskan alasan singkat berdasarkan jawaban yang ditinjau." aria-invalid={errors.some((error) => error.includes('Catatan'))} /></FormField></div>{errors.length > 0 && <ul className="assessment-hr-review-errors" role="alert">{errors.map((error) => <li key={error}>{error}</li>)}</ul>}{saved && <p className="assessment-save-notice" role="status">Draf penilaian HR tersimpan.</p>}</>}</section>
  <footer className="form-action-bar performance-editor-footer assessment-editor-footer"><div><Button variant="outline" onClick={() => onNavigate(`${assessmentListRoute}/${encodeURIComponent(cycle.id)}`)}><ArrowLeft size={16} />Kembali ke penilaian</Button></div><div>{!submitted && <><Button variant="outline" onClick={() => saveEvaluation('Draft')}><Save size={16} />Simpan draf</Button><Button variant="primary" onClick={() => saveEvaluation('Submitted')}>Kirim skor HR</Button></>}</div></footer>
 </main>
}

type TaskPageProps = PageProps & { cycle?: AssessmentCycle; task?: AssessmentTask; onUpdate: (cycle: AssessmentCycle) => void }
export function PerformanceAssessmentTaskPage({ cycle, task, onNavigate, onUpdate, reviewerLinkMode = false }: TaskPageProps & { reviewerLinkMode?: boolean }) {
  const [errors, setErrors] = useState<string[]>([])
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false)
  const [reviewerSubmitted, setReviewerSubmitted] = useState(() => Boolean(task && taskIsComplete(task.status)))
  const [draftSaved, setDraftSaved] = useState(false)
  if (!cycle || !task) return <main className="content performance-content assessment-content"><Surface><EmptyState title="Tugas tidak ditemukan" text="Tugas ini mungkin telah dihapus atau tautannya tidak valid." /></Surface></main>
  if (cycle.scope !== 'Individu' || !cycle.targetIds.includes(task.targetId)) return <main className="content performance-content assessment-content"><Surface><EmptyState title="Tugas tidak tersedia" text="MVP ini hanya mendukung tugas untuk target karyawan individu." /></Surface></main>
  const updateAnswer = (questionId: string, response: TaskResponse) => {
   if (taskIsComplete(task.status) || cycle.status !== 'Aktif') return
   const responseHistory = task.status === 'Dikembalikan' ? [...(task.responseHistory ?? []), { responses: clone(task.responses), reason: task.returnReason ?? 'Dikembalikan HR', actor: employeeName(task.reviewerId), occurredAt: new Date().toISOString() }] : task.responseHistory ?? []
   const nextTask = { ...task, status: 'Dalam Proses' as const, returnReason: undefined, responseHistory, responses: { ...task.responses, [questionId]: response } }
   onUpdate({ ...cycle, tasks: cycle.tasks.map((item) => item.id === task.id ? nextTask : item), updatedAt: new Date().toISOString() })
    setDraftSaved(false)
  }
  const ratingConfiguration = cycle.ratingConfigurationSnapshot ?? companyRatingConfiguration
  const questions = task.templateSnapshot.sections.flatMap((section) => section.questions.map((question) => ({ section, question })))
  const relatedKpiSubmission = task.taskPurpose === 'KPI actual verification' ? cycle.tasks.find((candidate) => candidate.targetId === task.targetId && candidate.assessmentTemplateId === task.assessmentTemplateId && candidate.taskPurpose === 'KPI actual submission') : undefined
  const kpiSubmissionReady = Boolean(relatedKpiSubmission && taskIsComplete(relatedKpiSubmission.status))
  const submit = () => {
   const nextErrors: string[] = []
   if (task.taskPurpose === 'KPI actual verification' && !kpiSubmissionReady) nextErrors.push('Karyawan harus mengirim aktual KPI terlebih dahulu sebelum verifikasi dapat dikirim.')
   for (const { question } of questions) {
    const response = task.responses[question.id]
    const isRating = (question.type ?? 'rating') === 'rating'
    const isNumeric = question.type === 'numeric'
    if (question.type === 'kpi') {
     if (task.taskPurpose === 'KPI actual submission' && (!Number.isFinite(response?.numericValue) || question.kpiEvidenceRequired && !response?.evidence?.trim())) nextErrors.push(`Isi aktual${question.kpiEvidenceRequired ? ' dan bukti' : ''} untuk KPI “${question.title}”.`)
     if (task.taskPurpose === 'KPI actual verification' && (!Number.isFinite(response?.verifiedValue) || !response?.verificationNote?.trim())) nextErrors.push(`Isi nilai terverifikasi dan catatan untuk KPI “${question.title}”.`)
     if (task.taskPurpose === 'KPI actual verification' && relatedKpiSubmission?.responses[question.id]?.numericValue !== response?.verifiedValue && !response?.discrepancyReason?.trim()) nextErrors.push(`Jelaskan alasan selisih nilai KPI “${question.title}”.`)
     continue
    }
    if (isRating && !ratingConfiguration) nextErrors.push(`Pertanyaan “${question.title}” memerlukan skala rating perusahaan yang belum tersedia.`)
    else if (question.required !== false && !(isRating ? response?.ratingLabel || response?.ratingScore !== undefined : isNumeric ? Number.isFinite(response?.numericValue) : response?.text?.trim())) nextErrors.push(`Jawab pertanyaan “${question.title}”.`)
   }
   setErrors(nextErrors)
   if (nextErrors.length) return
   const updatedTask = { ...task, status: task.taskPurpose === 'KPI actual verification' ? 'Terverifikasi' as const : 'Terkirim' as const, submittedAt: new Date().toISOString() }
   const updatedTasks = cycle.tasks.map((item) => item.id === task.id ? updatedTask : item)
   const isComplete = updatedTasks.length > 0 && updatedTasks.every((item) => taskIsComplete(item.status))
    onUpdate({ ...cycle, tasks: updatedTasks, status: isComplete ? 'Selesai' : cycle.status, updatedAt: new Date().toISOString() })
    if (reviewerLinkMode) setReviewerSubmitted(true)
    else onNavigate(`${assessmentListRoute}/${encodeURIComponent(cycle.id)}`)
  }
  const readOnly = taskIsComplete(task.status) || cycle.status !== 'Aktif'
   const saveDraft = () => {
    if (readOnly) return
    const savedAt = new Date().toISOString()
    const hasResponses = Object.keys(task.responses).length > 0
    onUpdate({ ...cycle, tasks: cycle.tasks.map((item) => item.id === task.id ? { ...task, status: hasResponses ? 'Dalam Proses' : 'Menunggu', lastSavedAt: savedAt } : item), updatedAt: savedAt })
    setDraftSaved(true)
   }
  if (task.taskPurpose === 'KPI actual assessment' && task.kpiTemplateSnapshot) return <KpiReviewerTaskPage cycle={cycle} task={task} onUpdate={onUpdate} />
  return <main className="content performance-content assessment-content">
    <div className="performance-editor-heading"><div><div className="eyebrow">{reviewerLinkMode ? 'Tugas reviewer · Review perpanjangan kontrak' : cycle.name}</div><h1>Isi penilaian</h1><p>{reviewerLinkMode ? `${task.templateSnapshot.title} · Periode ${formatAssessmentDate(cycle.performanceStartDate ?? cycle.startDate)}–${formatAssessmentDate(cycle.performanceEndDate ?? cycle.deadline)} · Tenggat ${formatAssessmentDate(task.dueDate ?? cycle.deadline)}` : `Formulir ${task.templateSnapshot.title} · Batas ${formatAssessmentDate(cycle.deadline)}`}</p></div><span className={`performance-status ${statusClass(taskStatus(task, cycle))}`}><i />{taskStatus(task, cycle)}</span></div>
   <div className="assessment-task-intro"><div><span>Dinilai</span><strong>{employeeName(task.targetId)}</strong><small>{employeeById(task.targetId)?.position}{employeeById(task.targetId)?.isDemo ? ' · Data demo' : ''}</small></div><div><span>Penilai</span><strong>{employeeName(task.reviewerId)}</strong><small>{task.reviewerGroupLabel}</small>{reviewerLinkMode && <small>{task.reviewerLink?.deliveryStatus}</small>}</div></div>
    {reviewerLinkMode && reviewerSubmitted ? <Surface className="assessment-kpi-reviewer-success" role="status"><CircleCheck size={30} /><div><h2>Penilaian berhasil dikirim</h2><p>Respons Anda tersimpan untuk tugas {task.templateSnapshot.title}. Hasil keseluruhan penilaian tetap dikelola oleh HR dan tidak ditampilkan melalui tautan reviewer ini.</p></div></Surface> : <>
   {task.returnReason && <div className="assessment-config-note" role="status"><strong>Tugas dikembalikan HR</strong><span>Alasan: {task.returnReason}. Perbarui respons ini lalu kirim ulang.</span></div>}
   {task.taskPurpose === 'KPI actual verification' && !kpiSubmissionReady && <div className="assessment-config-note" role="status"><strong>Menunggu aktual karyawan</strong><span>Kirim verifikasi setelah karyawan melaporkan nilai dan bukti indikator KPI.</span></div>}
   {task.taskPurpose === 'KPI actual verification' && <Surface className="assessment-kpi-verification-reference"><h2>Aktual yang dilaporkan karyawan</h2><p>Bandingkan nilai dan bukti sumber ini, lalu masukkan aktual terverifikasi pada setiap metrik. Verifikasi mengonfirmasi data KPI dan tidak menambahkan skor reviewer.</p><ul>{questions.filter(({ question }) => question.type === 'kpi').map(({ question }) => <li key={question.id}><strong>{question.title}</strong><span>{relatedKpiSubmission?.responses[question.id]?.numericValue ?? 'Belum diisi'} {question.kpiUnit} · target {question.targetValue ?? (question.kpiTargetMode === 'Per employee' ? 'ditetapkan untuk siklus' : 'belum ditetapkan')}{question.kpiEvidenceRequired ? ` · bukti: ${relatedKpiSubmission?.responses[question.id]?.evidence || 'Belum dilampirkan'}` : ''}</span></li>)}</ul></Surface>}
    {reviewerLinkMode && draftSaved && <p className="assessment-save-notice" role="status">Draf tersimpan. Anda dapat membuka kembali tautan reviewer yang sama untuk melanjutkan.</p>}
   <section className="assessment-form-step assessment-response-form"><h2>{task.templateSnapshot.title}</h2><p className="assessment-section-help">{task.templateSnapshot.description}</p>
    {task.templateSnapshot.sections.map((section, sectionIndex) => (
      <section className="assessment-response-section" key={section.id}>
       <h3>{section.title || `Bagian ${sectionIndex + 1}`}</h3>
       {section.description && <p>{section.description}</p>}
       {section.questions.map((question, questionIndex) => {
        const isRating = (question.type ?? 'rating') === 'rating'
        return <article className="assessment-response-question" key={question.id}>
          <FormField label={`${question.title}${question.required !== false ? ' *' : ''}`}>
           {question.guidance && <small className="assessment-question-guidance">{question.guidance}</small>}
           {question.type === 'kpi'
            ? task.taskPurpose === 'KPI actual verification'
              ? <div className="assessment-kpi-verification-fields"><p>Nilai yang dikirim: {relatedKpiSubmission?.responses[question.id]?.numericValue ?? 'Belum diisi'} {question.kpiUnit}</p><FormField label={`Nilai terverifikasi (${question.kpiUnit ?? 'unit'}) *`}><TextField type="number" step="any" value={task.responses[question.id]?.verifiedValue ?? ''} onChange={(event) => updateAnswer(question.id, { ...task.responses[question.id], verifiedValue: event.currentTarget.value === '' ? undefined : Number(event.currentTarget.value) })} disabled={readOnly} /></FormField><FormField label="Catatan verifikasi *"><TextAreaField rows={2} value={task.responses[question.id]?.verificationNote ?? ''} onChange={(event) => updateAnswer(question.id, { ...task.responses[question.id], verificationNote: event.currentTarget.value })} placeholder="Sumber dan alasan nilai dikonfirmasi" disabled={readOnly} /></FormField><FormField label="Alasan selisih (jika berbeda)"><TextAreaField rows={2} value={task.responses[question.id]?.discrepancyReason ?? ''} onChange={(event) => updateAnswer(question.id, { ...task.responses[question.id], discrepancyReason: event.currentTarget.value })} placeholder="Jelaskan perbedaan antara laporan dan verifikasi" disabled={readOnly} /></FormField></div>
              : <div className="assessment-kpi-actual-fields"><p>Target: {question.targetValue ?? (question.kpiTargetMode === 'Per employee' ? 'akan diatur pada siklus' : 'belum ditetapkan')} {question.kpiUnit}</p><TextField type="number" step="any" value={task.responses[question.id]?.numericValue ?? ''} onChange={(event) => updateAnswer(question.id, { ...task.responses[question.id], numericValue: event.currentTarget.value === '' ? undefined : Number(event.currentTarget.value) })} aria-label={`Aktual ${sectionIndex + 1}.${questionIndex + 1}`} placeholder={`Aktual (${question.kpiUnit ?? 'unit'})`} disabled={readOnly} />{question.kpiEvidenceRequired && <TextField value={task.responses[question.id]?.evidence ?? ''} onChange={(event) => updateAnswer(question.id, { ...task.responses[question.id], evidence: event.currentTarget.value })} aria-label={`Bukti ${sectionIndex + 1}.${questionIndex + 1}`} placeholder="Tautan atau referensi bukti" disabled={readOnly} />}</div>
            : question.type === 'numeric'
            ? <TextField type="number" value={task.responses[question.id]?.numericValue ?? ''} onChange={(event) => updateAnswer(question.id, { ...task.responses[question.id], numericValue: event.currentTarget.value === '' ? undefined : Number(event.currentTarget.value) })} aria-label={`Nilai ${sectionIndex + 1}.${questionIndex + 1}`} disabled={readOnly} />
            : isRating
            ? ratingConfiguration
              ? <SelectField searchable value={task.responses[question.id]?.ratingLabel ?? ''} options={ratingConfiguration.ratingScale.map((rating) => ({ value: rating.label, label: `${rating.value} · ${rating.label}` }))} onValueChange={(value) => { const rating = ratingConfiguration?.ratingScale.find((item) => item.label === value); updateAnswer(question.id, { ...task.responses[question.id], ratingLabel: value, ...(rating ? { ratingScore: rating.value } : {}) }) }} ariaLabel={`Jawaban ${sectionIndex + 1}.${questionIndex + 1}`} disabled={readOnly} />
              : <div className="assessment-config-note" role="status">Skala rating perusahaan belum dikonfigurasi. Pertanyaan rating ini belum dapat dijawab atau dinilai.</div>
            : <TextAreaField rows={3} value={task.responses[question.id]?.text ?? ''} onChange={(event) => updateAnswer(question.id, { ...task.responses[question.id], text: event.target.value })} placeholder="Tuliskan jawaban" aria-label={`Jawaban ${sectionIndex + 1}.${questionIndex + 1}`} disabled={readOnly} />}
          </FormField>
        </article>
       })}
      </section>
    ))}
   </section>
   {errors.length > 0 && <div className="assessment-validation" role="alert"><strong>Tugas belum dapat dikirim.</strong><ul>{errors.map((error) => <li key={error}>{error}</li>)}</ul></div>}
     {reviewerLinkMode ? <footer className="form-action-bar performance-editor-footer assessment-editor-footer"><div><Button variant="outline" onClick={saveDraft} disabled={readOnly}><Save size={16} />Simpan draf</Button></div><div><Button variant="primary" disabled={readOnly || task.taskPurpose === 'KPI actual verification' && !kpiSubmissionReady} onClick={() => { setErrors([]); setConfirmSubmitOpen(true) }}>Kirim penilaian</Button></div></footer> : <footer className="form-action-bar performance-editor-footer assessment-editor-footer"><div><Button variant="outline" onClick={() => onNavigate(`${assessmentListRoute}/${encodeURIComponent(cycle.id)}`)}><ArrowLeft size={16} />Kembali ke penilaian</Button></div><div><Button variant="primary" disabled={readOnly || task.taskPurpose === 'KPI actual verification' && !kpiSubmissionReady} onClick={submit}>Kirim penilaian</Button></div></footer>}
    {reviewerLinkMode && confirmSubmitOpen && <div className="po-create-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setConfirmSubmitOpen(false) }}><ConfirmationDialog title="Kirim penilaian?" description="Setelah dikirim, tugas ini akan dikunci. Respons Anda hanya tersimpan pada tugas reviewer ini." confirmLabel="Konfirmasi dan kirim" cancelLabel="Periksa lagi" onCancel={() => setConfirmSubmitOpen(false)} onConfirm={() => { setConfirmSubmitOpen(false); submit() }} /></div>}
    </>}
  </main>
}

type KpiReviewerStage = 'form' | 'review' | 'complete'
function KpiReviewerTaskPage({ cycle, task, onUpdate }: { cycle: AssessmentCycle; task: AssessmentTask; onUpdate: (cycle: AssessmentCycle) => void }) {
  const snapshot = task.kpiTemplateSnapshot as KpiTemplateSnapshot
  const readOnly = taskIsComplete(task.status) || cycle.status !== 'Aktif'
  const [stage, setStage] = useState<KpiReviewerStage>(() => taskIsComplete(task.status) ? 'complete' : 'form')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [saveNotice, setSaveNotice] = useState('')
  const isIndividual = snapshot.scope === 'Individu'
  const records = (isIndividual ? cycle.kpiRecordsByTarget?.[task.targetId] : cycle.kpiRecordsByScope?.[task.targetId])?.filter((record) => record.templateId === task.assessmentTemplateId) ?? []
  const recordFor = (indicatorId: string) => records.find((record) => record.indicatorId === indicatorId)
  const employee = employeeById(task.targetId)
  const targetLabel = isIndividual ? employee?.name ?? task.targetId : [...assessmentTeams, ...assessmentDepartments].find((unit) => unit.id === task.targetId)?.name ?? task.targetId
  const periodRecord = records[0]
  const responseIsComplete = (indicator: KpiTemplateSnapshot['indicators'][number]) => {
    const response = task.responses[indicator.id]
    const unit = indicator.unit.trim().toLocaleLowerCase('id-ID')
    const actual = response?.numericValue
    return Number.isFinite(actual) && (actual as number) >= 0 && (!(unit === '%' || unit === 'persentase (%)') || (actual as number) <= 100) && resolveKpiIndicatorValue(indicator, actual as number) !== undefined && (!indicator.evidenceGuidance.trim() || Boolean(response?.evidence?.trim()))
  }
  const completionCount = snapshot.indicators.filter(responseIsComplete).length
  const ratingConfig = cycle.ratingConfigurationSnapshot
  const canPreviewScore = Boolean(ratingConfig && !validatePerformanceScoringConfiguration(ratingConfig).length)
  const updatedAtLabel = (value?: string) => value ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : ''
  const safeEvidenceUrl = (value: string) => {
    try {
      const url = new URL(value)
      return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : undefined
    } catch { return undefined }
  }
  const updateTask = (nextTask: AssessmentTask) => onUpdate({ ...cycle, tasks: cycle.tasks.map((item) => item.id === task.id ? nextTask : item), updatedAt: new Date().toISOString() })
  const updateResponse = (indicatorId: string, patch: Partial<TaskResponse>) => {
    if (readOnly || stage !== 'form') return
    const nextTask: AssessmentTask = {
      ...task, status: 'Dalam Proses', lastSavedAt: undefined,
      responses: { ...task.responses, [indicatorId]: { ...task.responses[indicatorId], ...patch } },
    }
    updateTask(nextTask)
    setErrors((current) => { const next = { ...current }; delete next[`${indicatorId}-actual`]; delete next[`${indicatorId}-evidence`]; return next })
    setSaveNotice('Perubahan tersimpan di draf tugas ini.')
  }
  const validateForReview = () => {
    const nextErrors: Record<string, string> = {}
    if (!records.length) nextErrors.plan = 'Rencana KPI periode ini tidak tersedia. Hubungi HR sebelum melanjutkan.'
    for (const indicator of snapshot.indicators) {
      const actual = task.responses[indicator.id]?.numericValue
      const unit = indicator.unit.trim().toLocaleLowerCase('id-ID')
      if (!Number.isFinite(actual) || (actual as number) < 0) nextErrors[`${indicator.id}-actual`] = 'Isi aktual dengan angka nol atau lebih.'
      else if ((unit === '%' || unit === 'persentase (%)') && (actual as number) > 100) nextErrors[`${indicator.id}-actual`] = 'Nilai persentase harus antara 0 dan 100.'
      else if (resolveKpiIndicatorValue(indicator, actual as number) === undefined) nextErrors[`${indicator.id}-actual`] = indicator.valueHandling === 'threshold' ? 'Hasil pengukuran ini tidak termasuk dalam ambang indikator yang dikonfigurasi.' : 'Nilai indikator tidak valid.'
      if (indicator.evidenceGuidance.trim() && !task.responses[indicator.id]?.evidence?.trim()) nextErrors[`${indicator.id}-evidence`] = 'Tambahkan tautan atau referensi bukti sesuai panduan.'
    }
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    setStage('review')
    setSaveNotice('')
  }
  const saveDraft = () => {
    if (readOnly) return
    const savedAt = new Date().toISOString()
    updateTask({ ...task, status: completionCount ? 'Dalam Proses' : task.status, lastSavedAt: savedAt })
    setSaveNotice(`Draf tersimpan ${updatedAtLabel(savedAt)}. Buka kembali tautan yang sama untuk melanjutkan.`)
  }
  const submitTask = () => {
    const submittedAt = new Date().toISOString()
    const verified = task.suppliesVerifiedActuals === true
    const updateRecords = (items: AssessmentKpiRecord[] | undefined) => (items ?? []).map((record) => {
      const indicator = snapshot.indicators.find((item) => item.id === record.indicatorId)
      const response = record.indicatorId ? task.responses[record.indicatorId] : undefined
      if (!indicator || !response || !Number.isFinite(response.numericValue)) return record
      const indicatorValue = resolveKpiIndicatorValue(indicator, response.numericValue!)
      if (indicatorValue === undefined) return record
      const comment = response.text?.trim() ?? ''
      const verificationNote = verified ? comment || `Aktual dan bukti ditinjau oleh ${employeeName(task.reviewerId)}.` : undefined
      return {
        ...record,
        actualValue: indicatorValue,
        evidence: response.evidence?.trim() ?? '',
        verificationStatus: verified ? 'Terverifikasi' as const : 'Menunggu verifikasi' as const,
        verifiedActualValue: verified ? indicatorValue : undefined,
        verifier: verified ? employeeName(task.reviewerId) : undefined,
        verificationTimestamp: verified ? submittedAt : undefined,
        verificationTaskId: verified ? task.id : undefined,
        verificationNote,
        auditTrail: [...record.auditTrail, { actor: employeeName(task.reviewerId), action: verified ? 'Aktual KPI dinilai dan diverifikasi melalui tautan reviewer' : 'Aktual KPI dikirim melalui tautan reviewer; menunggu verifikasi', occurredAt: submittedAt }],
      }
    })
    const nextTask = { ...task, status: verified ? 'Terverifikasi' as const : 'Terkirim' as const, submittedAt, lastSavedAt: submittedAt }
    const updatedCycle: AssessmentCycle = {
      ...cycle,
      tasks: cycle.tasks.map((item) => item.id === task.id ? nextTask : item),
      ...(isIndividual
        ? { kpiRecordsByTarget: { ...cycle.kpiRecordsByTarget, [task.targetId]: updateRecords(cycle.kpiRecordsByTarget?.[task.targetId]) } }
        : { kpiRecordsByScope: { ...cycle.kpiRecordsByScope, [task.targetId]: updateRecords(cycle.kpiRecordsByScope?.[task.targetId]) } }),
      updatedAt: submittedAt,
    }
    onUpdate(updatedCycle)
    setConfirmOpen(false)
    setStage('complete')
  }
  const cycleStatus = task.status === 'Terverifikasi' ? 'Terverifikasi' : taskStatus(task, cycle)
  const reviewerStatusClass = cycleStatus === 'Terlambat' ? 'performance-status--archived' : taskIsComplete(task.status) ? 'performance-status--active' : 'performance-status--draft'

  return <main className="content performance-content assessment-content assessment-kpi-reviewer-page">
    <div className="page-container assessment-kpi-reviewer-content">
    <div className="performance-editor-heading"><div><div className="eyebrow">Tinjauan KPI kontrak</div><h1>Isi hasil KPI</h1><p>Isi hasil KPI selama periode kontrak yang sedang ditinjau.</p></div><span className={`performance-status ${reviewerStatusClass}`}><i />{cycleStatus}</span></div>
    <ProgressStepper steps={[{ id: 'input', label: 'Isi KPI' }, { id: 'review', label: 'Tinjau' }, { id: 'submitted', label: 'Terkirim' }]} currentStep={stage === 'form' ? 1 : stage === 'review' ? 2 : 3} ariaLabel="Tahap tugas KPI" />
    <div className="assessment-task-intro assessment-kpi-reviewer-context">
      <div><span>Karyawan</span><strong>{targetLabel}</strong><small>{employee?.position ?? 'Target kelompok'}</small></div>
      <div><span>Tujuan penilaian</span><strong>{cycle.purpose === 'Tinjauan perpanjangan kontrak' ? 'Review perpanjangan kontrak' : cycle.purpose ?? cycle.name}</strong><small>Periode kinerja: {formatAssessmentDate(cycle.performanceStartDate ?? periodRecord?.actualsPeriodStart ?? '')} – {formatAssessmentDate(cycle.performanceEndDate ?? periodRecord?.actualsPeriodEnd ?? '')}</small></div>
      <div><span>Penilai</span><strong>{employeeName(task.reviewerId)}</strong><small>{task.reviewerGroupLabel}</small></div>
      <div><span>Periode kontrak</span><strong>{formatAssessmentDate(periodRecord?.contractStartDate ?? '')} – {formatAssessmentDate(periodRecord?.contractEndDate ?? '')}</strong><small>{periodRecord?.contractPeriodLabel ?? 'Periode kontrak yang sedang ditinjau'}</small></div>
      <div><span>Tenggat tugas reviewer</span><strong>{formatAssessmentDate(task.dueDate ?? cycle.deadline)}</strong><small>Status tugas · {taskStatus(task, cycle)}</small></div>
      <div><span>Template KPI</span><strong>{snapshot.name}</strong><small>Versi {snapshot.version}</small></div>
    </div>
    <section className="assessment-kpi-reviewer-instructions" aria-labelledby="kpi-reviewer-instructions-title">
      <div><h2 id="kpi-reviewer-instructions-title">Tugas pengukuran KPI</h2><p>Anda meninjau hasil KPI untuk periode penilaian yang ditampilkan. Untuk setiap indikator, masukkan hasil aktual terukur dari periode tersebut, cantumkan sumber data atau bukti, dan tambahkan konteks bila perlu. Jangan ubah target.</p><p className="assessment-kpi-reviewer-instructions-note">Ini adalah tugas pengukuran KPI, bukan rating subjektif 1–5 atau keputusan perpanjangan kontrak.</p></div>
      <ol><li>Tinjau definisi KPI dan target.</li><li>Masukkan hasil aktual untuk periode penilaian.</li><li>Tambahkan sumber data atau bukti pendukung.</li><li>Tinjau dan kirim jawaban.</li></ol>
    </section>
    <div className="assessment-kpi-reviewer-progress"><div><strong>{completionCount} dari {snapshot.indicators.length} indikator selesai</strong><span>{stage === 'complete' ? 'Tugas telah dikirim.' : 'Isi aktual dan lampirkan bukti sesuai panduan.'}</span></div><div className="assessment-kpi-reviewer-progress-track" role="progressbar" aria-label="Progres indikator KPI" aria-valuemin={0} aria-valuemax={snapshot.indicators.length} aria-valuenow={completionCount}><span style={{ width: `${snapshot.indicators.length ? completionCount / snapshot.indicators.length * 100 : 0}%` }} /></div></div>
    {task.returnReason && <div className="assessment-config-note" role="status"><strong>Tugas dikembalikan untuk koreksi</strong><span>{task.returnReason}</span></div>}
    {errors.plan && <div className="assessment-validation" role="alert"><strong>Data rencana KPI tidak tersedia.</strong><p>{errors.plan}</p></div>}
    {stage === 'form' && snapshot.indicators.map((indicator, index) => {
      const record = recordFor(indicator.id)
      const guidance = reviewerKpiGuidance[indicator.id] ?? { name: indicator.name, definition: indicator.description, calculation: indicator.description, evidence: indicator.evidenceGuidance || 'Lampirkan laporan atau sumber sistem yang dapat memverifikasi nilai.', example: 'Gunakan data aktual yang tercatat selama periode penilaian.' }
      const unitLabel = reviewerKpiUnitLabel(indicator.unit)
      const response = task.responses[indicator.id] ?? {}
      const indicatorValue = Number.isFinite(response.numericValue) ? resolveKpiIndicatorValue(indicator, response.numericValue!) : undefined
      const preview = canPreviewScore && indicatorValue !== undefined && record?.targetValue !== undefined
        ? calculateAssessmentKpiAchievement(indicatorValue, record.targetValue, indicator.direction, ratingConfig!)
        : null
      const evidenceHref = response.evidence ? safeEvidenceUrl(response.evidence.trim()) : undefined
      const requiredEvidence = Boolean(indicator.evidenceGuidance.trim())
      return <article className="assessment-kpi-reviewer-indicator" key={indicator.id}>
        <header><div><span>Indikator {index + 1}</span><h2>{guidance.name}</h2><p>{guidance.definition}</p><p className="assessment-kpi-reviewer-calculation"><strong>Cara menghitung:</strong> {guidance.calculation}</p></div><div className="assessment-kpi-reviewer-indicator-meta"><strong>{indicator.weight}% <span>Bobot indikator</span></strong><small>{unitLabel}</small></div></header>
        <div className="assessment-kpi-reviewer-readonly"><div><span>Target periode (tetap)</span><strong>{record?.targetValue ?? 'Target tidak tersedia'} {record?.unit ?? indicator.unit}</strong></div><div><span>Arah pencapaian</span><strong>{indicator.direction === 'Lebih tinggi lebih baik' ? 'Semakin tinggi semakin baik' : 'Semakin rendah semakin baik'}</strong></div></div>
        {indicator.valueHandling === 'threshold' && <div className="assessment-kpi-threshold-ranges"><strong>Ambang indikator</strong><ul>{(indicator.thresholds ?? []).map((threshold) => <li key={threshold.id}>{formatKpiMeasurement(threshold.minimum, indicator.unit)}–{formatKpiMeasurement(threshold.maximum, indicator.unit)} <span>→ Nilai {threshold.value}</span></li>)}</ul></div>}
        <p className="assessment-kpi-reviewer-guidance"><strong>Sumber bukti yang dapat digunakan:</strong> {guidance.evidence}</p>
        {!record && <div className="assessment-validation" role="alert">Target indikator ini tidak ditemukan pada snapshot rencana KPI.</div>}
        <div className="assessment-kpi-reviewer-fields">
          <FormField label={`${indicator.valueHandling === 'threshold' ? 'Hasil pengukuran' : 'Nilai indikator'} periode ini (${unitLabel}) *`}>
            <TextField type="number" min="0" max={indicator.unit === '%' ? 100 : undefined} step="any" value={response.numericValue ?? ''} onChange={(event) => updateResponse(indicator.id, { numericValue: event.currentTarget.value === '' ? undefined : Number(event.currentTarget.value) })} disabled={readOnly} aria-invalid={Boolean(errors[`${indicator.id}-actual`])} aria-describedby={errors[`${indicator.id}-actual`] ? `${indicator.id}-actual-error` : undefined} placeholder={`Masukkan aktual dalam ${indicator.unit}`} />
            {errors[`${indicator.id}-actual`] && <small id={`${indicator.id}-actual-error`} className="assessment-field-error" role="alert">{errors[`${indicator.id}-actual`]}</small>}
            <small className="po-help-text">{indicator.valueHandling === 'threshold' ? 'Nilai indikator ditentukan dari rentang ambang yang cocok.' : 'Angka yang dimasukkan menjadi nilai indikator apa adanya.'} {reviewerKpiFormatHelp(indicator.unit)} Contoh: {guidance.example}</small>
            {indicator.valueHandling === 'threshold' && <small className="assessment-kpi-threshold-result" role="status">Nilai indikator hasil pemetaan: {indicatorValue !== undefined ? formatKpiMeasurement(indicatorValue, indicator.unit) : 'Belum ada rentang yang cocok'}</small>}
          </FormField>
          <FormField label={`Sumber data atau bukti${requiredEvidence ? ' *' : ''}`}>
            <TextField value={response.evidence ?? ''} onChange={(event) => updateResponse(indicator.id, { evidence: event.currentTarget.value })} disabled={readOnly} aria-invalid={Boolean(errors[`${indicator.id}-evidence`])} aria-describedby={errors[`${indicator.id}-evidence`] ? `${indicator.id}-evidence-error` : undefined} placeholder="Tempel tautan laporan atau tulis nama sumber data" />
            {errors[`${indicator.id}-evidence`] && <small id={`${indicator.id}-evidence-error`} className="assessment-field-error" role="alert">{errors[`${indicator.id}-evidence`]}</small>}
            <small className="po-help-text">{guidance.evidence}</small>
            {evidenceHref && <a className="assessment-kpi-reviewer-evidence-link" href={evidenceHref} target="_blank" rel="noreferrer">Buka bukti di tab baru</a>}
          </FormField>
          <FormField label="Komentar atau konteks (opsional)" className="assessment-kpi-reviewer-comment">
            <TextAreaField rows={2} value={response.text ?? ''} onChange={(event) => updateResponse(indicator.id, { text: event.currentTarget.value })} disabled={readOnly} placeholder="Tambahkan konteks atau catatan penilaian" />
          </FormField>
        </div>
        {preview !== null && <p className="assessment-kpi-reviewer-preview" role="status">Preview pencapaian: {preview} / {ratingConfig?.scoreCap} · belum diverifikasi dan belum masuk hasil akhir.</p>}
      </article>
    })}
    {stage === 'review' && <section className="assessment-kpi-reviewer-review" aria-labelledby="kpi-review-confirm-title"><h2 id="kpi-review-confirm-title">Tinjau hasil sebelum dikirim</h2><p>Pastikan aktual dan bukti untuk setiap indikator sudah benar. Target, bobot, template, dan periode tetap mengikuti snapshot penilaian.</p>
      {snapshot.indicators.map((indicator) => { const response = task.responses[indicator.id] ?? {}; const evidenceHref = response.evidence ? safeEvidenceUrl(response.evidence.trim()) : undefined; const guidance = reviewerKpiGuidance[indicator.id]; const indicatorValue = Number.isFinite(response.numericValue) ? resolveKpiIndicatorValue(indicator, response.numericValue!) : undefined; return <article key={indicator.id}><div><strong>{guidance?.name ?? indicator.name}</strong><small>Target {recordFor(indicator.id)?.targetValue ?? '—'} {indicator.unit} · bobot {indicator.weight}%</small></div><div><strong>{indicator.valueHandling === 'threshold' ? `Pengukuran ${formatKpiMeasurement(response.numericValue ?? '—', indicator.unit)} · nilai indikator ${indicatorValue !== undefined ? formatKpiMeasurement(indicatorValue, indicator.unit) : 'Belum ada rentang yang cocok'}` : `Nilai indikator ${indicatorValue !== undefined ? formatKpiMeasurement(indicatorValue, indicator.unit) : '—'}`}</strong>{response.evidence && (evidenceHref ? <a href={evidenceHref} target="_blank" rel="noreferrer">Lihat bukti</a> : <span>{response.evidence}</span>)}{response.text?.trim() && <small>{response.text}</small>}</div></article> })}
    </section>}
    {stage === 'complete' && <Surface className="assessment-kpi-reviewer-success" role="status"><CircleCheck size={30} /><div><h2>{task.status === 'Terverifikasi' ? 'Hasil KPI terkirim dan terverifikasi' : 'Hasil KPI berhasil dikirim'}</h2><p>{task.status === 'Terverifikasi' ? `Aktual dan bukti tersimpan sebagai hasil terverifikasi oleh ${employeeName(task.reviewerId)} pada ${updatedAtLabel(task.submittedAt)}. HR dapat melanjutkan proses peninjauan kontrak.` : 'Aktual tersimpan dan menunggu verifikasi yang berwenang. Hasil akhir akan dihitung setelah verifikasi.'}</p><p>Respons ini tidak menampilkan atau merilis hasil keseluruhan penilaian.</p></div></Surface>}
    {saveNotice && stage !== 'complete' && <p className="assessment-save-notice" role="status">{saveNotice}</p>}
    {Object.keys(errors).length > 0 && errors.plan === undefined && <div className="assessment-validation" role="alert"><strong>Lengkapi indikator sebelum melanjutkan.</strong><ul>{Object.entries(errors).filter(([key]) => key !== 'plan').map(([key, message]) => <li key={key}>{message}</li>)}</ul></div>}
    </div>
    {stage !== 'complete' && <footer className="form-action-bar performance-editor-footer assessment-editor-footer assessment-kpi-reviewer-footer"><div className="assessment-kpi-reviewer-footer-inner"><div>{stage === 'review' ? <Button variant="outline" onClick={() => setStage('form')}>Kembali ke KPI</Button> : <Button variant="outline" onClick={saveDraft} disabled={readOnly}><Save size={16} />Simpan draf</Button>}</div><div>{stage === 'form' ? <Button variant="primary" onClick={validateForReview} disabled={readOnly}>Tinjau jawaban</Button> : <Button variant="primary" onClick={() => setConfirmOpen(true)}>Kirim KPI</Button>}</div></div></footer>}
    {confirmOpen && <div className="po-create-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setConfirmOpen(false) }}><ConfirmationDialog className="assessment-kpi-submit-confirmation" icon={null} title="Kirim hasil KPI?" description="Setelah dikirim, tugas ini tidak dapat diedit lagi. Target dan bobot KPI tetap tersimpan pada snapshot rencana." confirmLabel="Konfirmasi dan kirim" cancelLabel="Periksa lagi" onCancel={() => setConfirmOpen(false)} onClose={() => setConfirmOpen(false)} onConfirm={submitTask} /></div>}
  </main>
}

type ResultsProps = {
  cycle?: AssessmentCycle
  onUpdate: (cycle: AssessmentCycle) => void
  onNavigate: (route: string) => void
  targetId?: string
  currentScoreGrades?: ScoreGrade[]
}
export function PerformanceAssessmentResultsPage(props: ResultsProps) {
  if (props.cycle && props.cycle.scope !== 'Individu') return <main className="content performance-content assessment-content"><Surface><EmptyState title="Hasil tidak tersedia" text="MVP ini hanya mendukung hasil penilaian per karyawan individu." /></Surface></main>
  return <StandardPerformanceAssessmentResultsPage {...props} />
}

function StandardPerformanceAssessmentResultsPage({ cycle, onUpdate, targetId, currentScoreGrades }: ResultsProps) {
  const [returnReason, setReturnReason] = useState('')
  const [showReturnField, setShowReturnField] = useState(false)
  const [approvalModalOpen, setApprovalModalOpen] = useState(false)
  const [resultConfirmation, setResultConfirmation] = useState<'approve' | 'release' | 'return' | null>(null)
  const resultApprovalDialogRef = useRef<HTMLElement>(null)
  const exportAnchorRef = useRef<HTMLDivElement>(null)
  const [exportMenuOpen, setExportMenuOpen] = useState(false)
  const [exportingFormat, setExportingFormat] = useState<'excel' | 'csv' | 'pdf' | null>(null)
  const [exportError, setExportError] = useState('')
  const [exportToast, setExportToast] = useState<ToastMessage | null>(null)
  useEffect(() => {
   const dialog = resultApprovalDialogRef.current
   if (!approvalModalOpen || resultConfirmation || !dialog) return
   const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
   const focusable = () => Array.from(dialog.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'));
   (focusable()[0] ?? dialog).focus()
   const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') { event.preventDefault(); setApprovalModalOpen(false); return }
    if (event.key !== 'Tab') return
    const items = focusable()
    if (!items.length) { event.preventDefault(); dialog.focus(); return }
    if (event.shiftKey && document.activeElement === items[0]) { event.preventDefault(); items[items.length - 1].focus() }
    else if (!event.shiftKey && document.activeElement === items[items.length - 1]) { event.preventDefault(); items[0].focus() }
   }
   document.addEventListener('keydown', onKeyDown)
   return () => { document.removeEventListener('keydown', onKeyDown); if (previousFocus?.isConnected) previousFocus.focus() }
  }, [approvalModalOpen, resultConfirmation])
  if (!cycle) return <main className="content performance-content assessment-content"><Surface><EmptyState title="Penilaian tidak ditemukan" text="Siklus ini mungkin telah dihapus atau tautannya tidak valid." /></Surface></main>
  const scoringConfig = cycle.ratingConfigurationSnapshot ?? defaultPerformanceScoringConfiguration
  const scoringConfigIssues = cycle.ratingConfigurationSnapshot ? validatePerformanceScoringConfiguration(cycle.ratingConfigurationSnapshot) : ['Snapshot konfigurasi skor siklus tidak tersedia.']
  const scoringConfigReady = scoringConfigIssues.length === 0
  const allTargets = getTargetsForDraft(cycle)
  const targets = targetId ? allTargets.filter((id) => id === targetId) : allTargets
  const resultTasks = targetId ? cycle.tasks.filter((task) => task.targetId === targetId) : cycle.tasks
  if (targetId && !targets.length) return <main className="content performance-content assessment-content"><Surface><EmptyState title="Hasil karyawan tidak ditemukan" text="Karyawan ini bukan target dalam siklus penilaian." /></Surface></main>
  const completedPeerReviewerCount = (targetId: string) => new Set(cycle.tasks.filter((task) => task.targetId === targetId && task.reviewerGroupKind === 'Rekan kerja' && taskIsComplete(task.status)).map((task) => task.reviewerId)).size
  const peerTasks = cycle.tasks.filter((task) => task.reviewerGroupKind === 'Rekan kerja').length
  const allTasksComplete = cycle.tasks.length > 0 && cycle.tasks.every((task) => taskIsComplete(task.status))
  const peerTargets = targets.filter((targetId) => cycle.tasks.some((task) => task.targetId === targetId && task.reviewerGroupKind === 'Rekan kerja'))
  const peerTargetsMissing = peerTargets.filter((targetId) => completedPeerReviewerCount(targetId) < scoringConfig.minimumPeerResponses)
  const peerAggregateReady = peerTargetsMissing.length === 0
  const auditResultAction = (action: string, changes: Partial<AssessmentCycle>, reason?: string) => {
   const now = new Date().toISOString()
   onUpdate({ ...cycle, ...changes, updatedAt: now, auditEvents: [...(cycle.auditEvents ?? []), { actor: 'Admin HR Demo', action, ...(reason ? { detail: reason } : {}), occurredAt: now }] })
  }
  const finalizeResult = () => {
   if (!canFinalize) return
   const now = new Date().toISOString()
   const version = (cycle.resultVersion ?? 0) + 1
   const resultVersions = [...(cycle.resultVersions ?? []), { version, resultStatus: 'Final' as const, score: aggregateScore, grade: aggregateGrade, taskSnapshot: clone(cycle.tasks), approvedAt: now }]
   auditResultAction('Result approved and finalized', { resultStatus: 'Final', resultVersion: version, resultVersions, approvals: [...(cycle.approvals ?? []), { actor: 'Admin HR Demo', action: 'Approved', occurredAt: now }] })
  }
  const returnResult = () => {
   const reason = returnReason.trim()
   if (!reason) return
   const now = new Date().toISOString()
   const oldFinal = cycle.resultStatus === 'Final' && cycle.resultVersion && !cycle.resultVersions?.some((item) => item.version === cycle.resultVersion) ? [{ version: cycle.resultVersion, resultStatus: 'Final' as const, score: aggregateScore, grade: aggregateGrade, taskSnapshot: clone(cycle.tasks), approvedAt: [...(cycle.approvals ?? [])].reverse().find((entry) => entry.action === 'Approved')?.occurredAt ?? now, ...(cycle.releaseStatus === 'Dirilis' ? { releasedAt: [...(cycle.approvals ?? [])].reverse().find((entry) => entry.action === 'Released')?.occurredAt ?? now } : {}) }] : []
   const tasks = cycle.tasks.map((task) => taskIsComplete(task.status) ? { ...task, status: 'Dikembalikan' as const, returnReason: reason, responseHistory: [...(task.responseHistory ?? []), { responses: clone(task.responses), reason, actor: 'Admin HR Demo', occurredAt: now }], ...(task.selfAssessmentHrEvaluation?.status === 'Submitted' ? { selfAssessmentHrEvaluation: { ...task.selfAssessmentHrEvaluation, status: 'Draft' as const, evaluatedAt: undefined, savedAt: now } } : {}) } : task)
   auditResultAction('Result returned for correction', { status: 'Aktif', tasks, resultStatus: 'Provisional', releaseStatus: 'Belum Dirilis', showResults: false, showComments: false, resultVersions: [...(cycle.resultVersions ?? []), ...oldFinal], approvals: [...(cycle.approvals ?? []), { actor: 'Admin HR Demo', action: 'Returned', reason, occurredAt: now }] }, reason)
   setReturnReason('')
   setShowReturnField(false)
  }
  const updateVisibility = (key: 'showResults' | 'showComments', value: boolean) => auditResultAction(`Employee ${key === 'showResults' ? 'result' : 'comment'} visibility ${value ? 'enabled' : 'disabled'}`, { [key]: value })
  const releaseResult = () => {
   if (cycle.resultStatus !== 'Final' || cycle.releaseStatus === 'Dirilis') return
   const now = new Date().toISOString()
   auditResultAction('Final result released', { releaseStatus: 'Dirilis', approvals: [...(cycle.approvals ?? []), { actor: 'Admin HR Demo', action: 'Released', occurredAt: now }] })
  }
  const confirmResultAction = () => {
   if (resultConfirmation === 'approve') finalizeResult()
   else if (resultConfirmation === 'release') releaseResult()
   else if (resultConfirmation === 'return') returnResult()
   setResultConfirmation(null)
   setApprovalModalOpen(false)
  }
  const submittedTasks = resultTasks.filter((task) => taskIsComplete(task.status))
  const submittedTargets = new Set(submittedTasks.map((task) => task.targetId))
  const groupBreakdown = resultTasks.reduce<Array<{ key: string; assessmentTemplate: string; templateWeight: number; group: string; form: string; formWeight: number; complete: number; total: number; score: number | null }>>((items, task) => {
   const formName = task.templateSnapshot.title
   const key = `${task.assessmentTemplateId}:${task.reviewerGroupId}:${task.templateId}`
   const item = items.find((entry) => entry.key === key)
   if (item) { item.total += 1; if (taskIsComplete(task.status)) item.complete += 1 }
   else {
    const matchingTasks = resultTasks.filter((candidate) => candidate.assessmentTemplateId === task.assessmentTemplateId && candidate.reviewerGroupId === task.reviewerGroupId && candidate.templateId === task.templateId && taskIsComplete(candidate.status))
    const scores = matchingTasks.map((candidate) => getSubmittedTaskScore(candidate, scoringConfig)).filter((score): score is number => score !== null)
    items.push({ key, assessmentTemplate: task.assessmentTemplateName, templateWeight: task.assessmentTemplateWeight, group: task.reviewerGroupLabel, form: formName, formWeight: task.formWeight, complete: taskIsComplete(task.status) ? 1 : 0, total: 1, score: scores.length ? scores.reduce((sum, score) => sum + score, 0) / scores.length : null })
   }
   return items
  }, [])
  for (const item of groupBreakdown) {
   const scores = resultTasks.filter((task) => `${task.assessmentTemplateId}:${task.reviewerGroupId}:${task.templateId}` === item.key && taskIsComplete(task.status)).map((task) => getSubmittedTaskScore(task, scoringConfig)).filter((score): score is number => score !== null)
   item.score = scores.length ? scores.reduce((sum, score) => sum + score, 0) / scores.length : null
  }
  const targetResults = targets.map((targetId) => ({ targetId, result: scoringConfigReady ? calculateTargetResult(cycle, targetId, scoringConfig, currentScoreGrades) : { score: null, grade: null, responseCount: 0 } as NumericResult }))
  const selfAssessmentReviewTasks = resultTasks.filter((task) => task.assessmentTemplateSnapshot.componentType === 'Self-assessment' && task.taskPurpose === 'Assessment')
  let availableTargetScores = targetResults.map((item) => item.result.score).filter((score): score is number => score !== null)
  let aggregateScore = availableTargetScores.length ? availableTargetScores.reduce((sum, score) => sum + score, 0) / availableTargetScores.length : null
  let aggregateGrade = aggregateScore === null ? null : classifyPerformanceScore(aggregateScore, currentScoreGrades ? { ...scoringConfig, grades: currentScoreGrades } : scoringConfig)
  const groupKpiSelections = (cycle.kpiTemplateSelections ?? []).filter((selection) => selection.snapshot.scope === 'Kelompok')
  const groupKpiResults = groupKpiSelections.flatMap((selection) => cycle.scopeUnitIds.map((scopeId) => {
   const records = (cycle.kpiRecordsByScope?.[scopeId] ?? []).filter((record) => record.templateId === selection.templateId)
   const score = calculateAssessmentKpiScore(records, scoringConfig)
   const scopeName = [...assessmentTeams, ...assessmentDepartments].find((item) => item.id === scopeId)?.name ?? scopeId
   return { selection, scopeId, scopeName, records, score, contribution: score === null ? null : score * selection.weight / 100 }
  }))
  const allGroupKpisScored = groupKpiResults.every((item) => item.score !== null)
  const hasIndividualComponents = Boolean(cycle.assessmentTemplates.length || (cycle.kpiTemplateSelections ?? []).some((selection) => selection.snapshot.scope === 'Individu') || !(cycle.kpiTemplateSelections ?? []).some((selection) => selection.snapshot.scope === 'Kelompok'))
  const allTargetsScored = hasIndividualComponents ? targetResults.length > 0 && targetResults.every((item) => item.result.score !== null) : groupKpiResults.length > 0 && allGroupKpisScored
  if (!hasIndividualComponents && groupKpiResults.length && allGroupKpisScored) {
   const groupScores = cycle.scopeUnitIds.map((scopeId) => groupKpiResults.filter((item) => item.scopeId === scopeId).reduce((sum, item) => sum + (item.score ?? 0) * item.selection.weight / 100, 0))
   availableTargetScores = groupScores
   aggregateScore = groupScores.length ? groupScores.reduce((sum, score) => sum + score, 0) / groupScores.length : null
   aggregateGrade = aggregateScore === null ? null : classifyPerformanceScore(aggregateScore, currentScoreGrades ? { ...scoringConfig, grades: currentScoreGrades } : scoringConfig)
  }
  const canFinalize = scoringConfigReady && allTasksComplete && peerAggregateReady && allTargetsScored && allGroupKpisScored && cycle.resultStatus !== 'Final'
  const canReturnForCorrection = cycle.tasks.some((task) => taskIsComplete(task.status))
  const targetReadinessMessage = (targetId: string, result: NumericResult) => {
   if (!scoringConfigReady) return `Konfigurasi scoring siklus tidak valid: ${scoringConfigIssues[0]}`
   const tasks = cycle.tasks.filter((task) => task.targetId === targetId)
   const remaining = tasks.filter((task) => !taskIsComplete(task.status)).length
   if (remaining) return `${remaining} tugas wajib belum terkirim. Selesaikan tugas yang masih menunggu atau dalam proses.`
   if (peerTargetsMissing.includes(targetId)) return `Agregat Peer belum memenuhi minimum ${scoringConfig.minimumPeerResponses} reviewer unik.`
   if (result.score === null) {
    const missingKpi = (cycle.kpiTemplateSelections ?? []).some((selection) => selection.snapshot.scope === 'Individu' && !(cycle.kpiRecordsByTarget?.[targetId] ?? []).some((record) => record.templateId === selection.templateId && record.verificationStatus === 'Terverifikasi')) || Boolean(cycle.kpiRecordsByTarget?.[targetId]?.length && calculateAssessmentKpiScore(cycle.kpiRecordsByTarget[targetId] ?? [], scoringConfig) === null)
    if (missingKpi) return 'Komponen KPI belum memiliki data aktual lengkap dan terverifikasi sesuai snapshot.'
    const noScoredResponse = tasks.find((task) => taskIsComplete(task.status) && (task.taskPurpose ?? 'Assessment') === 'Assessment' && getSubmittedTaskScore(task, scoringConfig) === null)
    if (noScoredResponse?.assessmentTemplateSnapshot.componentType === 'Self-assessment') return `Self-assessment ${noScoredResponse.templateSnapshot.title} sudah dikirim dan menunggu penilaian HR.`
    if (noScoredResponse) return `${noScoredResponse.reviewerGroupLabel} · ${noScoredResponse.templateSnapshot.title}: jawaban numerik wajib belum lengkap atau valid.`
    return 'Komponen wajib belum menghasilkan skor valid dari data dan bobot snapshot siklus.'
   }
   return ''
  }
  const feedbackByTarget = targets.map((targetId) => ({
   targetId,
   feedback: submittedTasks.filter((task) => task.targetId === targetId && (task.reviewerGroupKind !== 'Rekan kerja' || completedPeerReviewerCount(targetId) >= scoringConfig.minimumPeerResponses)).flatMap((task) => task.templateSnapshot.sections.flatMap((section) => section.questions.map((question) => ({ question, answer: task.responses[question.id], task }))).filter(({ answer }) => Boolean(answer?.text?.trim()))),
  })).filter(({ feedback }) => feedback.length > 0)
  const exportTargetId = targetId ?? (targets.length === 1 ? targets[0] : undefined)
  const exportTargetResult = targetResults.find((item) => item.targetId === exportTargetId)?.result
  const exportEmployee = exportTargetId ? employeeById(exportTargetId) : undefined
  const exportEligible = Boolean(exportTargetResult?.score !== null && exportTargetResult?.score !== undefined && cycle.resultStatus === 'Final' && cycle.releaseStatus === 'Dirilis')
  const exportPeriod = cycle.period === 'Kustom' && cycle.performanceStartDate && cycle.performanceEndDate
   ? `${formatAssessmentDate(cycle.performanceStartDate)} - ${formatAssessmentDate(cycle.performanceEndDate)}`
   : formatAssessmentPeriod(cycle.period, cycle.periodYear)
  const exportDocument = (() => {
   if (!exportTargetId || !exportTargetResult) return null
   const employee = exportEmployee ?? { id: exportTargetId, name: employeeName(exportTargetId), position: 'Posisi tidak tersedia' }
   const rows: Array<{ section: string; label: string; value: string | number; notes?: string }> = []
   const pdfBlocks: AssessmentPdfBlock[] = []
   const add = (section: string, label: string, value: string | number, notes?: string, pdf?: { section: AssessmentPdfBlock['section']; group: string; context?: string; title: string }) => {
    const row = { section, label, value, ...(notes ? { notes } : {}) }
    rows.push(row)
    if (pdf) {
     let block = pdfBlocks.find((item) => item.section === pdf.section && item.group === pdf.group && item.context === pdf.context && item.title === pdf.title)
     if (!block) { block = { ...pdf, rows: [] }; pdfBlocks.push(block) }
     block.rows.push(row)
    }
   }
   add('Identitas karyawan', 'Nama', employee.name)
   add('Identitas karyawan', 'ID karyawan', employee.id)
   add('Identitas karyawan', 'Posisi', employee.position)
   add('Penilaian', 'Nama penilaian', cycle.name)
   add('Penilaian', 'Tujuan penilaian', cycle.purpose ?? cycle.name)
   add('Penilaian', 'Periode', exportPeriod)
   add('Penilaian', 'Cakupan', cycle.scope)
   add('Penilaian', 'Status siklus', cycle.status)
   add('Penilaian', 'Status hasil', cycle.resultStatus ?? 'Provisional')
   add('Penilaian', 'Status publikasi', cycle.releaseStatus ?? 'Belum Dirilis')
   add('Hasil akhir', 'Skor akhir', exportTargetResult.score ?? 'Belum tersedia', exportTargetResult.grade ?? undefined)
   if (exportTargetResult.grade) add('Hasil akhir', 'Grade', exportTargetResult.grade)
   const employeeTasks = cycle.tasks.filter((task) => task.targetId === exportTargetId)
   const employeeSubmittedTasks = employeeTasks.filter((task) => taskIsComplete(task.status)).length
   add('Hasil akhir', 'Tugas selesai', `${employeeSubmittedTasks} dari ${employeeTasks.length}`)
   if (exportTargetResult.components?.length && !targetReadinessMessage(exportTargetId, exportTargetResult)) {
    for (const component of exportTargetResult.components) add('Komponen penilaian', component.label, component.score, `Bobot ${component.weight}% · Kontribusi ${component.contribution.toFixed(2)}`)
   }
   const responseTasks = employeeTasks.filter((task) => taskIsComplete(task.status) && (task.taskPurpose ?? 'Assessment') === 'Assessment')
   for (const task of responseTasks) {
    const reviewer = task.reviewerGroupKind === 'Rekan kerja' ? 'Penilai anonim' : employeeName(task.reviewerId)
    const pdfSection: AssessmentPdfBlock['section'] = task.assessmentTemplateSnapshot.componentType === 'Self-assessment' ? 'Self-assessment' : '360 Review'
    const pdfGroup = `${task.reviewerGroupLabel} · ${reviewer}`
    for (const section of task.templateSnapshot.sections) {
     const sectionName = `Jawaban · ${task.assessmentTemplateName} · ${task.reviewerGroupLabel} · ${reviewer} · ${task.templateSnapshot.title} · ${section.title}`
     const pdfContext = section.title
     if (section.description) add(sectionName, 'Deskripsi bagian', section.description, undefined, { section: pdfSection, group: pdfGroup, context: pdfContext, title: 'Keterangan bagian' })
     for (const question of section.questions) {
      const response = task.responses[question.id]
      const answerParts = [
       response?.ratingLabel ? `Rating: ${response.ratingLabel}` : undefined,
       response?.ratingScore !== undefined ? `Skor rating: ${response.ratingScore}` : undefined,
       response?.numericValue !== undefined ? `Jawaban numerik: ${response.numericValue}` : undefined,
       response?.text?.trim() ? `Jawaban/umpan balik: ${response.text.trim()}` : undefined,
       response?.verifiedValue !== undefined ? `Nilai terverifikasi: ${response.verifiedValue}` : undefined,
      ].filter((value): value is string => Boolean(value))
      const answer = answerParts.join('\n') || 'Tidak ada jawaban tersimpan'
      const notes = [
       `Status tugas: ${task.status}`,
       response?.evidence?.trim() ? `Bukti: ${response.evidence.trim()}` : undefined,
       response?.verificationNote?.trim() ? `Catatan verifikasi: ${response.verificationNote.trim()}` : undefined,
      ].filter((value): value is string => Boolean(value)).join(' · ')
      add(sectionName, question.title, answer, notes || undefined, { section: pdfSection, group: pdfGroup, context: pdfContext, title: question.title })
     }
    }
   }
   const selfEvaluation = employeeTasks.find((task) => task.assessmentTemplateSnapshot.componentType === 'Self-assessment')?.selfAssessmentHrEvaluation
   if (selfEvaluation?.status === 'Submitted') {
    const pdfEvaluation = { section: 'Self-assessment' as const, group: 'Evaluasi HR', context: 'Penilaian keseluruhan', title: 'Evaluasi HR' }
    add('Evaluasi HR · Self-assessment', 'Skor keseluruhan HR', selfEvaluation.score ?? 'Belum tersedia', undefined, pdfEvaluation)
    if (selfEvaluation.rationale?.trim()) add('Evaluasi HR · Self-assessment', 'Catatan evaluasi HR', selfEvaluation.rationale.trim(), undefined, pdfEvaluation)
    if (selfEvaluation.evaluatorName) add('Evaluasi HR · Self-assessment', 'Evaluator', selfEvaluation.evaluatorName, undefined, pdfEvaluation)
   }
   const kpiAssessmentSelections = (cycle.assessmentTemplates ?? []).filter((selection) => selection.snapshot.componentType === 'KPI')
   for (const selection of kpiAssessmentSelections) {
    const submission = employeeTasks.find((task) => task.assessmentTemplateId === selection.templateId && task.taskPurpose === 'KPI actual submission' && taskIsComplete(task.status))
    const verification = employeeTasks.find((task) => task.assessmentTemplateId === selection.templateId && task.taskPurpose === 'KPI actual verification' && taskIsComplete(task.status))
    const sourceTask = verification ?? submission
    if (!sourceTask) continue
    const actualTask = submission ?? sourceTask
    const questions = sourceTask.templateSnapshot.sections.flatMap((section) => section.questions.map((question) => ({ section, question }))).filter(({ question }) => question.type === 'kpi')
    for (const { section, question } of questions) {
     const actual = actualTask.responses[question.id]?.numericValue
     const verifiedActual = verification?.responses[question.id]?.verifiedValue
     const target = question.targetValue ?? cycle.kpiTargetsByTarget?.[exportTargetId]?.[question.id]
     const weight = question.weight
     const pdfKpi = { section: 'KPI' as const, group: `${selection.snapshot.name} · ${sourceTask.reviewerGroupLabel} · ${employeeName(sourceTask.reviewerId)}`, context: sourceTask.templateSnapshot.title, title: question.title }
     const direction = question.kpiDirection
     let achievement: number | undefined
     if (verifiedActual !== undefined && target !== undefined && weight !== undefined) {
      const cap = scoringConfig.scoreCap
      if (direction === 'Lower is better') achievement = verifiedActual <= target ? cap : target === 0 ? 0 : Math.max(0, target / verifiedActual * cap)
      else if (direction === 'Target range' && question.kpiTargetMax !== undefined) achievement = verifiedActual < target ? Math.max(0, target === 0 ? cap : verifiedActual / target * cap) : verifiedActual > question.kpiTargetMax ? Math.max(0, question.kpiTargetMax / verifiedActual * cap) : cap
      else if (direction !== 'Target range') achievement = target === 0 ? verifiedActual >= 0 ? cap : 0 : Math.min(cap, Math.max(0, verifiedActual / target * cap))
     }
     const indicatorScore = achievement !== undefined && weight !== undefined ? achievement * weight / 100 : undefined
     const sectionName = `KPI · ${selection.snapshot.name} · ${sourceTask.reviewerGroupLabel} · Penilai ${employeeName(sourceTask.reviewerId)} · ${sourceTask.templateSnapshot.title} · ${section.title} · ${question.title}`
     if (question.guidance) add(sectionName, 'Deskripsi', question.guidance, undefined, pdfKpi)
     if (target !== undefined) add(sectionName, 'Target', `${target} ${question.kpiUnit ?? ''}`.trim(), undefined, pdfKpi)
     if (actual !== undefined) add(sectionName, 'Aktual dilaporkan karyawan', `${actual} ${question.kpiUnit ?? ''}`.trim(), undefined, pdfKpi)
     if (verifiedActual !== undefined) add(sectionName, 'Aktual terverifikasi', `${verifiedActual} ${question.kpiUnit ?? ''}`.trim(), undefined, pdfKpi)
     if (weight !== undefined) add(sectionName, 'Bobot internal', `${weight}%`, undefined, pdfKpi)
     if (achievement !== undefined) add(sectionName, 'Pencapaian', `${achievement.toFixed(2)}%`, undefined, pdfKpi)
     if (indicatorScore !== undefined) add(sectionName, 'Skor indikator', indicatorScore.toFixed(2), undefined, pdfKpi)
     if (indicatorScore !== undefined) add(sectionName, 'Kontribusi berbobot ke hasil akhir', (indicatorScore * selection.weight / 100).toFixed(2), `Bobot siklus ${selection.weight}%`, pdfKpi)
     const submittedResponse = actualTask.responses[question.id]
     const verifiedResponse = verification?.responses[question.id]
     if (submittedResponse?.evidence?.trim()) add(sectionName, 'Bukti aktual karyawan', submittedResponse.evidence.trim(), undefined, pdfKpi)
     if (submittedResponse?.text?.trim()) add(sectionName, 'Catatan karyawan', submittedResponse.text.trim(), undefined, pdfKpi)
     if (verifiedResponse?.verificationNote?.trim()) add(sectionName, 'Catatan verifikasi', verifiedResponse.verificationNote.trim(), undefined, pdfKpi)
     if (verifiedResponse?.discrepancyReason?.trim()) add(sectionName, 'Alasan perbedaan aktual', verifiedResponse.discrepancyReason.trim(), undefined, pdfKpi)
    }
   }
   const individualSelections = (cycle.kpiTemplateSelections ?? []).filter((selection) => selection.snapshot.scope === 'Individu')
   if (individualSelections.length) {
    for (const selection of individualSelections) {
     const records = (cycle.kpiRecordsByTarget?.[exportTargetId] ?? []).filter((record) => record.templateId === selection.templateId)
     const score = calculateAssessmentKpiScore(records, scoringConfig)
     add('KPI', selection.snapshot.name, score === null ? 'Menunggu verifikasi' : score, `Versi ${selection.snapshot.version} · Bobot siklus ${selection.weight}% · Kontribusi ${score === null ? '—' : (score * selection.weight / 100).toFixed(2)}`)
     for (const indicator of selection.snapshot.indicators) {
      const record = records.find((item) => item.indicatorId === indicator.id)
      const achievement = record?.verificationStatus === 'Terverifikasi' ? calculateAssessmentKpiAchievement(record.verifiedActualValue, record.targetValue, record.direction, scoringConfig) : null
      const section = `KPI · ${selection.snapshot.name} · ${indicator.name}`
      const pdfKpi = { section: 'KPI' as const, group: selection.snapshot.name, context: 'Indikator KPI', title: indicator.name }
      add(section, 'Deskripsi', indicator.description, undefined, pdfKpi)
      if (record?.targetValue !== undefined) add(section, 'Target', `${record.targetValue} ${indicator.unit}`, undefined, pdfKpi)
      if (record?.actualValue !== undefined) add(section, 'Aktual dilaporkan karyawan', `${record.actualValue} ${indicator.unit}`, undefined, pdfKpi)
      if (record?.verifiedActualValue !== undefined) add(section, 'Aktual terverifikasi', `${record.verifiedActualValue} ${indicator.unit}`, undefined, pdfKpi)
      add(section, 'Bobot internal', `${indicator.weight}%`, undefined, pdfKpi)
      if (record?.verificationStatus) add(section, 'Status verifikasi', record.verificationStatus, undefined, pdfKpi)
      if (achievement !== null) {
       const indicatorScore = achievement * indicator.weight / 100
       add(section, 'Pencapaian', `${achievement.toFixed(2)}%`, undefined, pdfKpi)
       add(section, 'Skor indikator', indicatorScore.toFixed(2), undefined, pdfKpi)
       add(section, 'Kontribusi berbobot ke hasil akhir', (indicatorScore * selection.weight / 100).toFixed(2), `Bobot siklus ${selection.weight}%`, pdfKpi)
      }
      if (record?.verifier) add(section, 'Verifikator', record.verifier, record.verificationNote, pdfKpi)
      if (record?.evidence) add(section, 'Referensi bukti', record.evidence, undefined, pdfKpi)
     }
    }
   } else {
    const records = cycle.kpiRecordsByTarget?.[exportTargetId] ?? []
    for (const record of records) {
     const achievement = record.verificationStatus === 'Terverifikasi' ? calculateAssessmentKpiAchievement(record.verifiedActualValue, record.targetValue, record.direction, scoringConfig) : null
     const indicatorScore = achievement === null ? undefined : achievement * record.weight / 100
     const section = `KPI · ${record.name}`
     const pdfKpi = { section: 'KPI' as const, group: 'KPI', context: 'Indikator KPI', title: record.name }
     add(section, 'Deskripsi', record.description, undefined, pdfKpi)
     if (record.targetValue !== undefined) add(section, 'Target', `${record.targetValue} ${record.unit}`, undefined, pdfKpi)
     if (record.actualValue !== undefined) add(section, 'Aktual dilaporkan karyawan', `${record.actualValue} ${record.unit}`, undefined, pdfKpi)
     if (record.verifiedActualValue !== undefined) add(section, 'Aktual terverifikasi', `${record.verifiedActualValue} ${record.unit}`, undefined, pdfKpi)
     add(section, 'Bobot internal', `${record.weight}%`, undefined, pdfKpi)
     add(section, 'Status verifikasi', record.verificationStatus, undefined, pdfKpi)
     if (achievement !== null && indicatorScore !== undefined) {
      add(section, 'Pencapaian', `${achievement.toFixed(2)}%`, undefined, pdfKpi)
      add(section, 'Skor indikator', indicatorScore.toFixed(2), undefined, pdfKpi)
      add(section, 'Kontribusi berbobot ke hasil akhir', (indicatorScore * (scoringConfig.formWeights.KPI / 100)).toFixed(2), `Bobot komponen KPI ${scoringConfig.formWeights.KPI}%`, pdfKpi)
     }
     if (record.verifier) add(section, 'Verifikator', record.verifier, record.verificationNote, pdfKpi)
     if (record.evidence) add(section, 'Referensi bukti', record.evidence, undefined, pdfKpi)
    }
   }
   const gradeCategory = (currentScoreGrades ?? scoringConfig.grades).find((grade) => grade.label === exportTargetResult.grade)
   const pdfSummary = exportTargetResult.score === null ? undefined : {
    assessmentName: cycle.name,
    purpose: cycle.purpose ?? cycle.name,
    employeeName: employee.name,
    employeeId: employee.id,
    position: employee.position,
    period: exportPeriod,
    scope: cycle.scope,
    cycleStatus: cycle.status,
    resultStatus: cycle.resultStatus ?? 'Provisional',
    releaseStatus: cycle.releaseStatus ?? 'Belum Dirilis',
    finalScore: exportTargetResult.score,
    grade: exportTargetResult.grade ?? undefined,
    gradeColor: gradeCategory?.color,
    completedTasks: employeeSubmittedTasks,
    totalTasks: employeeTasks.length,
    components: exportTargetResult.components ?? [],
   }
   return { title: 'Hasil Penilaian', subtitle: `${cycle.name} · ${exportPeriod} · ${employee.name}`, rows, pdfSummary, pdfBlocks }
  })()
  const handleExport = async (format: 'excel' | 'csv' | 'pdf') => {
   setExportMenuOpen(false)
   setExportError('')
   setExportToast(null)
   if (!exportDocument || !exportTargetId || !exportEligible) {
    setExportError('Ekspor tersedia setelah skor final dihasilkan dan hasil dirilis.')
    return
   }
   setExportingFormat(format)
   try {
    await new Promise<void>((resolve) => window.setTimeout(resolve, 80))
    const employeeNamePart = (exportEmployee?.name ?? employeeName(exportTargetId)).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('id-ID').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    const periodPart = exportPeriod.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('id-ID').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    const extension = format === 'excel' ? 'xlsx' : format
    downloadAssessmentResult(exportDocument, format, `fixwork-hasil-penilaian-${employeeNamePart}-${periodPart}.${extension}`)
    setExportToast({ id: Date.now(), text: `File ${format === 'excel' ? 'Excel' : format.toUpperCase()} hasil penilaian berhasil dibuat.` })
   } catch {
    setExportError('File gagal dibuat. Coba lagi, atau pilih format ekspor lain.')
   } finally {
    setExportingFormat(null)
   }
  }
  return <main className="content performance-content assessment-content assessment-results-content">
   <div className="area-heading assessment-heading assessment-results-heading"><div><h1>{cycle.name}</h1><p>{formatAssessmentPeriod(cycle.period, cycle.periodYear)}{cycle.period === 'Kustom' && cycle.performanceStartDate && cycle.performanceEndDate ? ` · ${formatAssessmentDate(cycle.performanceStartDate)} – ${formatAssessmentDate(cycle.performanceEndDate)}` : ''} · {cycle.scope} · Hasil {cycle.resultStatus ?? 'Provisional'} · {cycle.releaseStatus ?? 'Belum Dirilis'}</p></div><div className="assessment-results-heading-actions"><div className={`assessment-results-export-control${exportEligible ? '' : ' is-unavailable'}`} ref={exportAnchorRef}><Button variant="outline" className="assessment-results-export-trigger" aria-haspopup="menu" aria-expanded={exportMenuOpen && exportEligible} aria-controls={exportMenuOpen && exportEligible ? 'assessment-results-export-menu' : undefined} aria-describedby={!exportEligible ? 'assessment-results-export-help' : undefined} title={!exportEligible ? 'Ekspor tersedia setelah skor final dihasilkan dan hasil dirilis.' : undefined} aria-busy={Boolean(exportingFormat)} disabled={Boolean(exportingFormat) || !exportEligible} onClick={() => setExportMenuOpen((open) => !open)}>{exportingFormat ? <LoaderCircle size={16} className="assessment-export-spinner" aria-hidden="true" /> : <Download size={16} aria-hidden="true" />}{exportingFormat ? 'Menyiapkan…' : 'Ekspor'}</Button>{!exportEligible && <small id="assessment-results-export-help" className="assessment-results-export-help">Tersedia setelah hasil final dirilis.</small>}<ActionPopover id="assessment-results-export-menu" anchorRef={exportAnchorRef} open={exportMenuOpen && exportEligible} label="Format ekspor hasil penilaian" onClose={() => setExportMenuOpen(false)} actions={[{ label: 'Excel', icon: <FileSpreadsheet size={16} />, disabled: Boolean(exportingFormat), onSelect: () => void handleExport('excel') }, { label: 'CSV', icon: <FileText size={16} />, disabled: Boolean(exportingFormat), onSelect: () => void handleExport('csv') }, { label: 'PDF', icon: <FileText size={16} />, disabled: Boolean(exportingFormat), onSelect: () => void handleExport('pdf') }]} /></div><Button variant="outline" className="assessment-results-approval-trigger" onClick={() => setApprovalModalOpen(true)}>Persetujuan &amp; Publikasi</Button></div></div>
   {exportError && <p className="assessment-results-export-error" role="alert">{exportError}</p>}
   <Toast message={exportToast} onClose={() => setExportToast(null)} />
   <Surface className="assessment-results-summary-panel">
   <section className="assessment-overall-results" aria-label="Ringkasan hasil keseluruhan">
    <div className="assessment-overall-grid">{targetResults.map(({ targetId, result }) => {
     const tasks = cycle.tasks.filter((task) => task.targetId === targetId)
     const submitted = tasks.filter((task) => taskIsComplete(task.status)).length
     const inProgress = tasks.filter((task) => task.status === 'Dalam Proses').length
     const remaining = Math.max(0, tasks.length - submitted)
     const blocker = targetReadinessMessage(targetId, result)
     const ready = !blocker && result.score !== null
     const employee = employeeById(targetId) ?? { id: targetId, name: targetId, position: 'Posisi tidak tersedia', teamId: '', departmentId: '', divisionId: '' }
     return <article className="assessment-overall-card" key={targetId}>
      <div className="assessment-overall-header">
       <div className="assessment-overall-person">
        <AssessmentEmployeeAvatar employee={employee} large />
        <div className="assessment-overall-identity"><strong>{employee.name}</strong><small>{employee.position}</small></div>
       </div>
       <span className={`performance-status ${ready ? 'performance-status--active' : 'performance-status--draft'}`}><i />{ready ? 'Skor siap' : result.score === null ? 'Skor belum tersedia' : 'Hasil belum final'}</span>
      </div>
      <div className="assessment-overall-details">
       <div className="assessment-overall-score-panel">
        <div className="assessment-overall-final-score" aria-label="Skor akhir">
         <span className="assessment-overall-score-label">Skor akhir</span>
         {ready ? <div className="assessment-overall-final-score-content"><div className="assessment-overall-score"><strong>{result.score!.toFixed(2)}</strong><span>/ 100</span></div>{result.grade && <span className="assessment-overall-grade" style={scoreGradeBadgeStyle(currentScoreGrades?.find((grade) => grade.label === result.grade))}>{result.grade}</span>}</div> : <strong className="assessment-overall-score-unavailable">{result.score === null ? 'Skor belum tersedia' : 'Hasil belum final'}</strong>}
        </div>
        <div className="assessment-overall-completion"><strong>{submitted} dari {tasks.length} tugas selesai</strong>{inProgress > 0 && <span>{inProgress} dalam proses</span>}{remaining > 0 && <span>{remaining} menunggu</span>}{!ready && blocker && <p className="assessment-overall-blocker" role="status">{blocker}</p>}</div>
       </div>
       {ready && result.components?.length ? <div className="assessment-overall-components" role="table" aria-label="Rincian kontribusi komponen penilaian">
        <div className="assessment-overall-component-row assessment-overall-component-heading" role="row"><span role="columnheader">Komponen</span><span role="columnheader">Skor × bobot siklus</span><span role="columnheader">Kontribusi</span></div>
        {result.components.map((item) => <div className="assessment-overall-component-row" role="row" key={item.label}><strong role="cell">{item.label}</strong><span role="cell">{item.score.toFixed(2)} × {item.weight}%</span><strong role="cell">{item.contribution.toFixed(2)}</strong></div>)}
       </div> : null}
      </div>
     </article>
    })}{!targetResults.length && <article className="assessment-overall-card"><strong>Hasil belum final</strong><p>Belum ada karyawan target dan tugas yang dapat dihitung.</p></article>}</div>
   </section>
   </Surface>
   <PresenceGate show={approvalModalOpen}>{approvalModalOpen && createPortal(<div className="workflow-dialog-backdrop assessment-result-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setApprovalModalOpen(false) }}>
    <section ref={resultApprovalDialogRef} className="workflow-dialog assessment-result-modal" role="dialog" aria-modal="true" aria-labelledby="assessment-result-modal-title" aria-describedby="assessment-result-modal-description" onMouseDown={(event) => event.stopPropagation()}>
     <header className="workflow-dialog-title-header"><div><h2 id="assessment-result-modal-title">Persetujuan dan publikasi</h2><p id="assessment-result-modal-description">Kelola pengesahan, rilis, dan visibilitas hasil penilaian.</p></div><Button variant="icon" className="assessment-result-modal-close" aria-label="Tutup persetujuan dan publikasi" onClick={() => setApprovalModalOpen(false)}><X size={19} /></Button></header>
     <div className="assessment-result-modal-body">
      <div className="assessment-result-modal-statuses">
       <div><span>Status hasil</span><strong><span className={`performance-status ${cycle.resultStatus === 'Final' ? 'performance-status--active' : 'performance-status--draft'}`}><i />{cycle.resultStatus ?? 'Provisional'}</span></strong>{cycle.resultVersion ? <small>Versi {cycle.resultVersion}</small> : <small>Belum ada versi final</small>}</div>
       <div><span>Status publikasi</span><strong><span className={`performance-status ${cycle.releaseStatus === 'Dirilis' ? 'performance-status--active' : 'performance-status--draft'}`}><i />{cycle.releaseStatus ?? 'Belum Dirilis'}</span></strong>{cycle.releaseStatus === 'Dirilis' ? <small>Hasil sudah dipublikasikan</small> : <small>Hasil belum tersedia bagi karyawan</small>}</div>
      </div>
      {!canFinalize && cycle.resultStatus !== 'Final' && <small className="assessment-result-control-help">{!allTasksComplete ? (cycle.tasks.length - submittedTasks.length) + ' tugas masih belum terkirim.' : peerTasks && !peerAggregateReady ? 'Agregat Peer anonim belum memenuhi minimum ' + scoringConfig.minimumPeerResponses + ' reviewer pada ' + peerTargetsMissing.length + ' target.' : !allTargetsScored ? 'Masih ada target tanpa skor yang dapat dihitung dari data dan snapshot komponen.' : 'Belum ada tugas yang dapat disahkan.'}</small>}
      {cycle.resultStatus === 'Final' && <div className="assessment-result-visibility">
       <strong>Visibilitas hasil</strong>
       <label><Checkbox checked={cycle.showResults ?? false} onChange={(event) => updateVisibility('showResults', event.currentTarget.checked)} />Tampilkan hasil</label>
       <label><Checkbox checked={cycle.showComments ?? false} onChange={(event) => updateVisibility('showComments', event.currentTarget.checked)} />Tampilkan komentar</label>
       <small>Konten employee mengikuti pilihan visibilitas ini. Perubahan dicatat pada riwayat.</small>
      </div>}
      {canReturnForCorrection && <div className="assessment-result-return">
       {!showReturnField ? <Button variant="outline" onClick={() => setShowReturnField(true)}><RotateCcw size={16} />Kembalikan untuk koreksi</Button> : <><strong>Kembalikan untuk koreksi</strong><TextAreaField value={returnReason} onChange={(event) => setReturnReason(event.target.value)} rows={3} placeholder="Alasan pengembalian wajib dicatat" aria-label="Alasan pengembalian hasil" /><Button variant="outline" disabled={!returnReason.trim()} onClick={() => setResultConfirmation('return')}>Lanjutkan pengembalian</Button></>}
      </div>}
     </div>
     <footer className="workflow-dialog-footer action-footer"><Button variant="outline" onClick={() => setApprovalModalOpen(false)}>Tutup</Button>{canFinalize ? <Button variant="primary" onClick={() => setResultConfirmation('approve')}>Sahkan hasil final</Button> : cycle.resultStatus === 'Final' && cycle.releaseStatus !== 'Dirilis' ? <Button variant="primary" onClick={() => setResultConfirmation('release')}>Rilis hasil</Button> : null}</footer>
    </section>
   </div>, document.body)}</PresenceGate>
   {resultConfirmation && createPortal(<div className="po-create-backdrop assessment-result-action-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setResultConfirmation(null) }}><ConfirmationDialog className="assessment-result-action-confirmation" icon={null} title={resultConfirmation === 'approve' ? 'Sahkan hasil final?' : resultConfirmation === 'release' ? 'Rilis hasil penilaian?' : 'Kembalikan hasil untuk koreksi?'} description={resultConfirmation === 'approve' ? 'Status hasil akan menjadi Final dan versi hasil akan disimpan.' : resultConfirmation === 'release' ? 'Hasil final akan dipublikasikan sesuai pengaturan visibilitas saat ini.' : 'Tugas selesai akan dikembalikan kepada reviewer. Alasan yang dicatat akan disertakan.'} confirmLabel={resultConfirmation === 'approve' ? 'Sahkan hasil' : resultConfirmation === 'release' ? 'Rilis hasil' : 'Kembalikan hasil'} cancelLabel="Periksa lagi" onCancel={() => setResultConfirmation(null)} onClose={() => setResultConfirmation(null)} onConfirm={confirmResultAction} confirmDisabled={resultConfirmation === 'return' && !returnReason.trim()} /></div>, document.body)}
   {cycle.kpiRecordsByTarget && !cycle.kpiTemplateSelections?.length && <Surface className="assessment-list-surface"><header className="assessment-section-header"><div><h2>KPI yang dinilai</h2><p>Snapshot target kontrak, aktual karyawan, aktual terverifikasi, dan kontribusi KPI ke hasil akhir.</p></div></header><div className="assessment-table-wrap"><table className="assessment-table"><thead><tr><th>Karyawan dan kontrak</th><th>KPI</th><th>Target</th><th>Aktual karyawan</th><th>Aktual terverifikasi</th><th>Verifikasi</th><th>Bobot</th></tr></thead><tbody>{targets.flatMap((targetId) => (cycle.kpiRecordsByTarget?.[targetId] ?? []).map((record) => <tr key={record.id}><td><strong><EmployeeNameCell employeeId={targetId} name={employeeName(targetId)} /></strong><small>{record.contractPeriodLabel} · {record.contractStartDate} – {record.contractEndDate}</small></td><td><strong>{record.name}</strong><small>{record.description}</small></td><td>{record.targetValue ?? '—'} {record.unit}</td><td>{record.actualValue ?? '—'} {record.unit}</td><td>{record.verifiedActualValue ?? '—'} {record.unit}</td><td>{record.verificationStatus}{record.verifier ? <small>{record.verifier} · {record.verificationNote}</small> : null}</td><td>{record.weight}%</td></tr>))}</tbody></table></div><div className="assessment-kpi-result-contributions">{targetResults.filter((item) => item.result.kpiScore !== undefined).map(({ targetId, result }) => <div key={targetId}><span>{employeeName(targetId)} · skor KPI</span><strong>{result.kpiScore == null ? 'Menunggu verifikasi' : `${result.kpiScore.toFixed(2)} / 100`}</strong><span>Kontribusi akhir · bobot konfigurasi {cycle.ratingConfigurationSnapshot?.formWeights.KPI ?? 0}%</span><strong>{result.kpiContribution == null ? '—' : result.kpiContribution.toFixed(2)}</strong></div>)}</div></Surface>}
   {(cycle.kpiTemplateSelections ?? []).length > 0 && <Surface className="assessment-list-surface"><header className="assessment-section-header"><div><h2>Hasil template KPI</h2><p>Snapshot template dan rencana periode yang sama dipakai saat setup dan perhitungan hasil.</p></div></header>
    {cycle.kpiTemplateSelections?.map((selection) => {
     const targetIds = selection.snapshot.scope === 'Individu' ? targets : cycle.scopeUnitIds
     return <section className="assessment-kpi-result-template" key={selection.templateId}>
      {targetIds.map((targetId) => {
       const records = (selection.snapshot.scope === 'Individu' ? cycle.kpiRecordsByTarget?.[targetId] : cycle.kpiRecordsByScope?.[targetId])?.filter((record) => record.templateId === selection.templateId) ?? []
       const score = calculateAssessmentKpiScore(records, scoringConfig)
       const label = selection.snapshot.scope === 'Individu' ? employeeName(targetId) : [...assessmentTeams, ...assessmentDepartments].find((item) => item.id === targetId)?.name ?? targetId
       return <div className="assessment-kpi-result-target" key={targetId} aria-label={`${selection.snapshot.name} untuk ${label}`}>
        <header className="assessment-kpi-result-template-heading">
         <div><strong>{selection.snapshot.name} · v{selection.snapshot.version}</strong><small>Bobot siklus {selection.weight}%</small></div>
         <div className="assessment-kpi-result-template-scores">
          <span><small>Skor template</small><strong>{score === null ? 'Menunggu verifikasi' : `${score.toFixed(2)} / 100`}</strong></span>
          <span><small>Kontribusi hasil · {selection.weight}%</small><strong>{score === null ? '—' : (score * selection.weight / 100).toFixed(2)}</strong></span>
         </div>
        </header>
        <div className="assessment-kpi-result-indicators">
         {selection.snapshot.indicators.map((indicator) => {
          const record = records.find((item) => item.indicatorId === indicator.id)
          const achievement = record?.verificationStatus === 'Terverifikasi' ? calculateAssessmentKpiAchievement(record.verifiedActualValue, record.targetValue, record.direction, scoringConfig) : null
          const verificationStatus = record?.verificationStatus ?? 'Menunggu verifikasi'
          return <article className="assessment-kpi-result-indicator" key={indicator.id}>
           <div className="assessment-kpi-result-indicator-identity">
            <strong>{indicator.name}</strong><small>{indicator.description}</small>
            <span className={`performance-status ${verificationStatus === 'Terverifikasi' ? 'performance-status--active' : 'performance-status--draft'}`}><i />{verificationStatus}</span>
           </div>
           <div className="assessment-kpi-result-metrics" aria-label={`Nilai ${indicator.name}`}>
            <div><span>Target</span><strong>{record?.targetValue ?? '—'} {indicator.unit}</strong></div>
            <div><span>Aktual karyawan</span><strong>{record?.actualValue ?? '—'} {indicator.unit}</strong></div>
            <div><span>Aktual terverifikasi</span><strong>{record?.verifiedActualValue ?? '—'} {indicator.unit}</strong></div>
            <div><span>Pencapaian</span><strong>{achievement === null ? 'Menunggu verifikasi' : `${achievement.toFixed(2)}%`}</strong></div>
            <div><span>Bobot internal</span><strong>{indicator.weight}%</strong></div>
            <div><span>Skor indikator</span><strong>{achievement === null ? '—' : (achievement * indicator.weight / 100).toFixed(2)}</strong></div>
           </div>
           <details className="assessment-kpi-result-verification">
            <summary>Detail verifikasi</summary>
            <div>
             <p><span>Verifier</span><strong>{record?.verifier || 'Belum tercatat'}</strong></p>
             <p><span>Catatan verifikasi</span><strong>{record?.verificationNote || 'Tidak ada catatan verifikasi.'}</strong></p>
             <p><span>Referensi bukti</span><strong>{record?.evidence || 'Tidak ada bukti tersimpan.'}</strong></p>
            </div>
           </details>
          </article>
         })}
        </div>
       </div>
      })}
     </section>
    })}
   </Surface>}
   {peerTargetsMissing.length > 0 && <div className="assessment-config-note assessment-results-score-note" role="status"><strong>Umpan balik Peer disembunyikan untuk {peerTargetsMissing.length} target</strong><span>Komentar Peer dibuka per target setelah minimal {scoringConfig.minimumPeerResponses} reviewer unik mengirim respons selesai. Form tambahan dari reviewer yang sama tidak menambah jumlah peserta.</span></div>}
   {selfAssessmentReviewTasks.length > 0 && <Surface className="assessment-list-surface"><header className="assessment-section-header"><div><h2>Penilaian HR Self-assessment</h2><p>Skor HR disimpan terpisah dari jawaban karyawan dan berkontribusi sesuai bobot siklus Self-assessment.</p></div></header><div className="assessment-hr-result-list">{selfAssessmentReviewTasks.map((task) => { const evaluation = task.selfAssessmentHrEvaluation; const hasScore = evaluation?.status === 'Submitted' && typeof evaluation.score === 'number'; const contribution = hasScore ? evaluation.score! * task.assessmentTemplateWeight / 100 : null; return <article key={task.id}><header><div><strong>{employeeName(task.targetId)} · {task.templateSnapshot.title}</strong><small>{task.assessmentTemplateName} · Bobot siklus {task.assessmentTemplateWeight}%</small></div><span className={`performance-status ${hasScore ? 'performance-status--active' : 'performance-status--draft'}`}><i />{hasScore ? 'Selesai dinilai HR' : evaluation?.status === 'Draft' ? 'Draf penilaian HR' : taskIsComplete(task.status) ? 'Menunggu penilaian HR' : 'Menunggu respons karyawan'}</span></header>{hasScore ? <><p className="assessment-hr-result-contribution">HR score <strong>{evaluation.score}</strong> × cycle weight <strong>{task.assessmentTemplateWeight}%</strong> = contribution <strong>{contribution!.toFixed(2)}</strong></p><dl><div><dt>Catatan HR</dt><dd>{evaluation.rationale}</dd></div><div><dt>Dievaluasi oleh</dt><dd>{evaluation.evaluatorName ?? 'Tidak tercatat'}</dd></div><div><dt>Waktu penilaian</dt><dd>{evaluation.evaluatedAt ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(evaluation.evaluatedAt)) : 'Tidak tercatat'}</dd></div></dl></> : <p className="assessment-hr-result-pending">Jawaban karyawan sudah dikirim. Skor ini belum masuk ke hasil keseluruhan, sehingga hasil tetap menunggu penilaian HR.</p>}</article>})}</div></Surface>}
   <Surface className="assessment-list-surface"><header className="assessment-section-header"><div><h2>Rincian template, form, dan kelompok penilai</h2><p>Respons dikelompokkan per template assessment, form Performance, dan kelompok penilai.</p></div></header><div className="assessment-table-wrap"><SharedDataTable dataCount={groupBreakdown.length} caption="Rincian respons per template assessment, form, dan kelompok penilai"><table className="assessment-table"><thead><tr><th>Template Penilaian</th><th>Bobot siklus</th><th>Kelompok penilai</th><th>Form Performance</th><th>Bobot form</th><th>Respons</th><th>Skor form</th></tr></thead><tbody>{groupBreakdown.map((item) => <tr key={item.key}><td>{item.assessmentTemplate}</td><td>{item.templateWeight}%</td><td>{item.group}</td><td>{item.form}</td><td>{item.formWeight}%</td><td>{item.complete} / {item.total} terkirim</td><td>{item.score === null ? companyRatingConfiguration ? 'Belum ada skor' : 'Belum tersedia' : item.score.toFixed(2)}</td></tr>)}{!groupBreakdown.length && <EmptyState asTableRow colSpan={7} title="Belum ada penugasan" text="Rincian template, form, dan penilai tampil setelah penilaian dipublikasikan." />}</tbody></table></SharedDataTable></div></Surface>
   {cycle.scope !== 'Individu' && hasIndividualComponents && <Surface className="assessment-list-surface"><header className="assessment-section-header"><div><h2>Ringkasan {cycle.scope === 'Tim' ? 'tim' : 'departemen'}</h2><p>Populasi dan metode agregasi hasil penilaian individual.</p></div></header><div className="assessment-rollup-summary"><div><span>Skor agregat</span><strong>{aggregateScore === null ? 'Belum tersedia' : aggregateScore.toFixed(2)}</strong></div><div><span>Metode agregasi</span><p>Rata-rata skor akhir individual dari respons yang dapat dinilai. Target tanpa respons numerik tidak dihitung sebagai nilai nol.</p></div><small>Populasi: {targets.length} karyawan · {submittedTargets.size} memiliki respons · {availableTargetScores.length} memiliki skor yang dapat dihitung.</small>{aggregateScore === null && <div className="assessment-rollup-empty" role="status"><strong>{!companyRatingConfiguration ? 'Konfigurasi rating perusahaan belum tersedia' : submittedTasks.length ? 'Belum ada skor numerik yang dapat dihitung' : 'Belum cukup respons untuk ringkasan'}</strong><p>{!companyRatingConfiguration ? 'Ringkasan skor tersedia setelah skala rating perusahaan dikonfigurasi.' : submittedTasks.length ? 'Respons yang diterima belum menghasilkan nilai numerik.' : 'Ringkasan akan tersedia setelah penilai mengirimkan respons.'}</p></div>}</div></Surface>}
   {hasIndividualComponents && <Surface className="assessment-list-surface"><header className="assessment-section-header"><div><h2>Hasil per karyawan</h2><p>Hasil menggabungkan komponen yang siap dinilai, termasuk skor HR untuk Self-assessment.</p></div></header><div className="assessment-table-wrap"><SharedDataTable dataCount={targets.length} caption="Hasil penilaian per karyawan"><table className="assessment-table"><thead><tr><th>Karyawan</th><th>Respons diterima</th><th>Skor akhir</th><th>Grade</th></tr></thead><tbody>{targetResults.map(({ targetId, result }) => { const count = submittedTasks.filter((task) => task.targetId === targetId).length; const grade = currentScoreGrades?.find((item) => item.label === result.grade); return <tr key={targetId}><td><strong><EmployeeNameCell employeeId={targetId} name={employeeName(targetId)} /></strong><small>{employeeById(targetId)?.position}</small></td><td>{count} respons</td><td>{result.score === null ? count ? 'Skor belum tersedia' : 'Menunggu respons' : result.score.toFixed(2)}</td><td>{result.grade ? <span className="assessment-overall-grade" style={scoreGradeBadgeStyle(grade)}>{result.grade}</span> : result.score === null ? '—' : 'Belum dipetakan'}</td></tr> })}</tbody></table></SharedDataTable></div></Surface>}
   <Surface className="assessment-list-surface"><header className="assessment-section-header"><div><h2>Umpan balik tertulis</h2><p>Jawaban ditampilkan apa adanya; ringkasan otomatis tidak tersedia.</p></div></header>
    {feedbackByTarget.length ? <div className="assessment-feedback-list">{feedbackByTarget.map(({ targetId, feedback }) => <section className="assessment-feedback-target" key={targetId} aria-label={`Umpan balik untuk ${employeeName(targetId)}`}><h3>{employeeName(targetId)}<small>{employeeById(targetId)?.position}</small></h3>{feedback.map(({ task, question, answer }, index) => <article key={`${task.id}:${question.id}:${index}`}><div><strong>{task.reviewerGroupKind === 'Rekan kerja' ? 'Penilai anonim' : employeeName(task.reviewerId)}</strong><span>{task.reviewerGroupLabel} · {task.templateSnapshot.title}</span></div><h4>{question.title}</h4><p>{answer?.text}</p></article>)}</section>)}</div>
      : <EmptyState className="empty-state--compact assessment-results-feedback-empty" title="Belum ada umpan balik tertulis" text={submittedTasks.length ? 'Tugas yang terkirim belum memuat jawaban tertulis.' : 'Hasil akan terisi ketika penilai mengirimkan tugasnya.'} icon={<FileText size={25} />} />}
   </Surface>
   {((cycle.resultVersions?.length ?? 0) > 0 || (cycle.auditEvents?.length ?? 0) > 0) && <Surface className="assessment-list-surface"><header className="assessment-section-header"><div><h2>Persetujuan, revisi, dan aktivitas</h2><p>Riwayat demo mempertahankan versi hasil sebelumnya dan alasan tindakan HR.</p></div></header><div className="assessment-history-list">{(cycle.resultVersions ?? []).map((version) => { const versionGrade = version.score === null ? undefined : currentScoreGrades ? currentScoreGrades.find((item) => { const visibleScore = roundHalfUp(Math.min(scoringConfig.scoreCap, version.score!)); return visibleScore >= item.min && visibleScore <= item.max }) : undefined; const gradeLabel = versionGrade?.label ?? version.grade; return <article key={`version-${version.version}`}><strong>Hasil versi {version.version}{version.releasedAt ? ' · dirilis' : ' · belum dirilis'}</strong><span>{version.score === null ? 'Skor belum tersedia' : <>{version.score.toFixed(2)}{gradeLabel ? <> · <span className="assessment-overall-grade" style={scoreGradeBadgeStyle(versionGrade)}>{gradeLabel}</span></> : ''}</>} · disahkan {formatAssessmentDate(version.approvedAt.slice(0, 10))} · snapshot {version.taskSnapshot.length} tugas</span></article> })}{[...(cycle.auditEvents ?? [])].reverse().map((event, index) => <article key={`${event.action}-${index}`}><strong>{event.action}</strong><span>{event.actor} · {formatAssessmentDate(event.occurredAt.slice(0, 10))}{event.detail ? ` · ${event.detail}` : ''}</span></article>)}</div></Surface>}
  </main>
}


