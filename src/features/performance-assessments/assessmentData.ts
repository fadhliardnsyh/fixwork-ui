import type { PerformanceFormTemplate } from '../performance-forms/types'
import { initialPerformanceForms } from '../performance-forms/performanceFormData'
import type { AssessmentCycle, AssessmentDraft, AssessmentKpiRecord, AssessmentStatus, AssessmentTask, KpiPeriodPlan, KpiTemplateSnapshot, ReviewerGroup, TaskResponse } from './types'
import type { AssessmentTemplate } from './types'
import { createAssessmentCycleTemplateDemoData } from './assessmentTemplateData'
import type { PerformanceScoringConfiguration } from './scoring'
import { defaultPerformanceScoringConfiguration } from './scoring'
import { initialKpiTemplates, snapshotKpiTemplate } from './kpiTemplateData'
import { altaAssessmentDemoForms, altaDemoEmployee } from './altaAssessmentDemoData'

export type AssessmentEmployee = {
  id: string
  name: string
  position: string
  photoUrl?: string
  teamId: string
  departmentId: string
  divisionId: string
  managerId?: string
  isBoardMember?: boolean
  isDemo?: boolean
}

/** Fictional people used only by this browser-session demo workflow. */
export const assessmentEmployees: AssessmentEmployee[] = [
  { id: 'EMP-0101', name: 'Nadia Putri', position: 'People Operations Lead', teamId: 'TEAM-HR', departmentId: 'DEPT-PEOPLE', divisionId: 'DIV-CORPORATE', isBoardMember: true },
  { id: 'EMP-0102', name: 'Raka Pratama', position: 'People Partner', teamId: 'TEAM-HR', departmentId: 'DEPT-PEOPLE', divisionId: 'DIV-CORPORATE', managerId: 'EMP-0101' },
  { id: 'EMP-0103', name: 'Intan Larasati', position: 'Talent Development Specialist', teamId: 'TEAM-HR', departmentId: 'DEPT-PEOPLE', divisionId: 'DIV-CORPORATE', managerId: 'EMP-0101' },
  { id: 'EMP-0104', name: 'Dimas Prabowo', position: 'People & Culture Manager', teamId: 'TEAM-HR', departmentId: 'DEPT-PEOPLE', divisionId: 'DIV-CORPORATE' },
  { id: 'EMP-0201', name: 'Bima Mahendra', position: 'Engineering Manager', teamId: 'TEAM-ENG', departmentId: 'DEPT-TECH', divisionId: 'DIV-TECH', isBoardMember: true },
  { id: 'EMP-0202', name: 'Salsa Aulia', position: 'Frontend Engineer', teamId: 'TEAM-ENG', departmentId: 'DEPT-TECH', divisionId: 'DIV-TECH', managerId: 'EMP-0201' },
  { id: 'EMP-0203', name: 'Damar Wicaksono', position: 'Backend Engineer', teamId: 'TEAM-ENG', departmentId: 'DEPT-TECH', divisionId: 'DIV-TECH', managerId: 'EMP-0201' },
  { id: 'EMP-0204', name: 'Keisha Anindya', position: 'Quality Engineer', teamId: 'TEAM-ENG', departmentId: 'DEPT-TECH', divisionId: 'DIV-TECH', managerId: 'EMP-0201' },
  { id: 'EMP-0301', name: 'Fajar Nugroho', position: 'Commercial Lead', teamId: 'TEAM-SALES', departmentId: 'DEPT-COMMERCIAL', divisionId: 'DIV-BUSINESS', isBoardMember: true },
  { id: 'EMP-0302', name: 'Maya Kirana', position: 'Account Executive', teamId: 'TEAM-SALES', departmentId: 'DEPT-COMMERCIAL', divisionId: 'DIV-BUSINESS', managerId: 'EMP-0301' },
  { id: 'EMP-0303', name: 'Yoga Firmansyah', position: 'Customer Success Specialist', teamId: 'TEAM-SALES', departmentId: 'DEPT-COMMERCIAL', divisionId: 'DIV-BUSINESS', managerId: 'EMP-0301' },
  { id: 'EMP-0304', name: 'Cinthya Ruhanto', position: 'HR Business Partner', teamId: 'TEAM-HR', departmentId: 'DEPT-PEOPLE', divisionId: 'DIV-CORPORATE' },
  { id: 'EMP-0401', name: 'Laras Puspita', position: 'Finance Manager', teamId: 'TEAM-FIN', departmentId: 'DEPT-FINANCE', divisionId: 'DIV-CORPORATE', isBoardMember: true },
  { id: 'EMP-0402', name: 'Rizky Adinata', position: 'Finance Analyst', teamId: 'TEAM-FIN', departmentId: 'DEPT-FINANCE', divisionId: 'DIV-CORPORATE', managerId: 'EMP-0401' },
  { id: 'EMP-0403', name: 'Andi Wijaya', position: 'Board Member', teamId: 'TEAM-FIN', departmentId: 'DEPT-FINANCE', divisionId: 'DIV-CORPORATE', isBoardMember: true },
]

/** Demo-only cycle target. Kept separate from the employee master fixtures above. */
export const assessmentDemoEmployees: AssessmentEmployee[] = [altaDemoEmployee]
export const assessmentDirectoryEmployees: AssessmentEmployee[] = [...assessmentEmployees, ...assessmentDemoEmployees]

export const assessmentTeams = [
  { id: 'TEAM-HR', name: 'People Operations' },
  { id: 'TEAM-ENG', name: 'Product Engineering' },
  { id: 'TEAM-SALES', name: 'Commercial' },
  { id: 'TEAM-FIN', name: 'Finance' },
]
export const assessmentDepartments = [
  { id: 'DEPT-PEOPLE', name: 'People & Culture' },
  { id: 'DEPT-TECH', name: 'Technology' },
  { id: 'DEPT-COMMERCIAL', name: 'Commercial' },
  { id: 'DEPT-FINANCE', name: 'Finance' },
]

export const parseAssessmentPeriod = (value: string, year?: string): { period: string; year?: string } => {
  const rawPeriod = value.trim()
  const match = rawPeriod.match(/^(Q[1-4]|H1|H2|Semester\s*[12]|Tahunan|Kustom)(?:\s+(\d{4}))?$/i)
  const selectedPeriod = (match?.[1] ?? rawPeriod).replace(/\s+/g, ' ')
  const period = selectedPeriod.toLocaleLowerCase('id-ID') === 'h1' ? 'Semester 1'
    : selectedPeriod.toLocaleLowerCase('id-ID') === 'h2' ? 'Semester 2'
      : selectedPeriod.replace(/^semester\s*([12])$/i, 'Semester $1').replace(/^q([1-4])$/i, 'Q$1')
  const selectedYear = year?.trim() || match?.[2]
  return { period, ...(selectedYear ? { year: selectedYear } : {}) }
}

export const formatAssessmentPeriod = (period: string, year?: string) => {
  const parsed = parseAssessmentPeriod(period, year)
  if (!parsed.period) return '—'
  return parsed.year ? `${parsed.period} ${parsed.year}` : parsed.period
}

type AssessmentDemoSeed = {
  name: string
  period: string
  targetId: string
  purpose: AssessmentDraft['purpose']
  description: string
}

/** Stable demo cycle recipes; each generated cycle has exactly one employee target. */
const shuffleDemoValues = <T,>(values: T[], seed: number): T[] => {
  const shuffled = [...values]
  let state = seed >>> 0
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    state = (state * 1664525 + 1013904223) >>> 0
    const swapIndex = state % (index + 1)
    ;[shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]]
  }
  return shuffled
}

// These 45 general cases plus five focused HR Self-assessment cases below make exactly 50.
const demoAssessmentStatuses: AssessmentStatus[] = shuffleDemoValues([
  ...Array<AssessmentStatus>(10).fill('Draft'),
  ...Array<AssessmentStatus>(15).fill('Aktif'),
  ...Array<AssessmentStatus>(12).fill('Selesai'),
  ...Array<AssessmentStatus>(8).fill('Ditutup'),
], 20261113)

const cycleEmployees = assessmentDirectoryEmployees.map((employee) => employee.id)
const cyclePeriods = ['Q1 2026', 'Q2 2026', 'Q3 2026', 'Q4 2026', 'Semester 1 2026', 'Semester 2 2026', 'Tahunan 2025', 'Q4 2025', 'Kustom']
const finalizedCyclePeriods = ['Q1 2026', 'Q2 2026', 'Q3 2026', 'Semester 1 2026', 'Tahunan 2025', 'Q4 2025']
const assessmentDemoSeeds: AssessmentDemoSeed[] = Array.from({ length: 45 }, (_, index) => {
  const targetId = index === 12 ? 'EMP-0303' : cycleEmployees[(index * 7 + 3) % cycleEmployees.length]
  const employee = assessmentDirectoryEmployees.find((item) => item.id === targetId)!
  const scenario = index === 12 ? 'Tinjauan Kinerja Q3' : index % 9 === 0 ? 'Tinjauan Masa Percobaan' : index % 7 === 0 ? 'Tinjauan Kinerja Tahunan' : index % 4 === 0 ? 'Tinjauan Kinerja Semesteran' : 'Tinjauan Kinerja ' + ['Q1', 'Q2', 'Q3', 'Q4'][index % 4]
  const purpose: AssessmentDraft['purpose'] = scenario.includes('Percobaan') ? 'Tinjauan masa percobaan' : 'Tinjauan kinerja berkala'
  const isFinalized = ['Selesai', 'Ditutup'].includes(demoAssessmentStatuses[index])
  const period = index === 12 ? 'Kustom' : isFinalized ? finalizedCyclePeriods[index % finalizedCyclePeriods.length] : cyclePeriods[index % cyclePeriods.length]
  return { name: scenario + ' \u2014 ' + employee.name, period, targetId, purpose, description: scenario + ' untuk ' + employee.position + '; hasil dan penugasan disimpan terpisah per karyawan.' }
})

const demoResponseData = (task: AssessmentTask): AssessmentTask['responses'] => Object.fromEntries(
  task.templateSnapshot.sections.flatMap((section) => section.questions.flatMap((question, questionIndex): Array<[string, TaskResponse]> => {
    const type = question.type ?? 'rating'
    if (type === 'text') return [[question.id, { text: `Contoh respons ${questionIndex + 1}: kontribusi dan tindak lanjut sudah disepakati bersama.` }]]
    if (type === 'rating') return [[question.id, { ratingScore: 4, ratingLabel: 'Melampaui harapan' }]]
    if (type === 'numeric') return [[question.id, { numericValue: 82 + questionIndex % 15 }]]
    if (type === 'kpi') {
      const target = question.targetValue ?? 100
      const actual = Number((target * (question.kpiDirection === 'Lower is better' ? 0.92 : 1.04)).toFixed(2))
      return [[question.id, { numericValue: actual, verifiedValue: actual, evidence: `Bukti KPI ${question.id}: laporan sumber periode penilaian`, verificationNote: 'Nilai dicocokkan dengan sumber KPI dan diverifikasi.' }]]
    }
    return []
  })),
)

const demoDateOffset = (offset: number) => {
  const date = new Date()
  date.setUTCHours(0, 0, 0, 0)
  date.setUTCDate(date.getUTCDate() + offset)
  return date.toISOString().slice(0, 10)
}

const createDemoReviewerGroups = (cycleId: string, recipe: AssessmentTemplate | undefined, targetIds: string[]): ReviewerGroup[] => {
  if (!recipe) return []
  return recipe.reviewerGroups.map((recipeGroup): ReviewerGroup => {
    const reviewersByTarget: Record<string, string[]> = {}
    for (const targetId of targetIds) {
      const target = assessmentDirectoryEmployees.find((employee) => employee.id === targetId)
      if (!target) continue
      const peers = assessmentDirectoryEmployees.filter((employee) => employee.teamId === target.teamId && employee.id !== target.id).slice(0, 3).map((employee) => employee.id)
      const crossFunctional = assessmentDirectoryEmployees.find((employee) => employee.divisionId !== target.divisionId && employee.id !== target.id)
      const hrReviewer = assessmentDirectoryEmployees.find((employee) => employee.departmentId === 'DEPT-PEOPLE' && employee.id !== target.id)
      let selected: string[] = []
      if (recipeGroup.kind === 'Diri sendiri') selected = [target.id]
      else if (recipeGroup.kind === 'Manajer' && target.managerId) selected = [target.managerId]
      else if (recipeGroup.kind === 'Rekan kerja') selected = peers
      else if (recipeGroup.kind === 'HR' && hrReviewer) selected = [hrReviewer.id]
      else if (recipeGroup.kind === 'Rekan lintas divisi' && crossFunctional) selected = [crossFunctional.id]
      reviewersByTarget[targetId] = selected
    }
    return {
      id: `${cycleId}-RG-${recipeGroup.kind.replace(/\W/g, '').toUpperCase()}`,
      kind: recipeGroup.kind, label: recipeGroup.label, reviewersByTarget,
    }
  })
}

const employeeKpiFamily = (employeeId: string) => {
  const position = assessmentDirectoryEmployees.find((person) => person.id === employeeId)?.position.toLocaleLowerCase('id-ID') ?? ''
  if (position.includes('customer success')) return 'SUPPORT'
  if (position.includes('engineer') || position.includes('quality')) return 'ENGINEERING'
  if (position.includes('finance') || position.includes('accounting')) return 'FINANCE'
  if (position.includes('commercial') || position.includes('account executive')) return 'SALES'
  if (position.includes('talent') || position.includes('development')) return 'TALENT'
  if (position.includes('manager') || position.includes('board') || position.includes('lead')) return 'LEADERSHIP'
  return 'PEOPLE'
}

const periodDates = (period: string, year: string | undefined, index: number) => {
  const resolvedYear = Number(year ?? '2026')
  const quarter = period.match(/^Q([1-4])$/)?.[1]
  if (quarter) {
    const startMonth = (Number(quarter) - 1) * 3 + 1
    const endMonth = startMonth + 2
    return [`${resolvedYear}-${String(startMonth).padStart(2, '0')}-01`, `${resolvedYear}-${String(endMonth).padStart(2, '0')}-${new Date(resolvedYear, endMonth, 0).getDate()}`]
  }
  if (period === 'Semester 1') return [`${resolvedYear}-01-01`, `${resolvedYear}-06-30`]
  if (period === 'Semester 2') return [`${resolvedYear}-07-01`, `${resolvedYear}-12-31`]
  if (period === 'Tahunan') return [`${resolvedYear}-01-01`, `${resolvedYear}-12-31`]
  return [demoDateOffset(-90 - index), demoDateOffset(-30 - index)]
}

const shiftIsoDate = (value: string, days: number) => {
  const date = new Date(`${value}T00:00:00.000Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

const createDemoKpiRecords = (cycleId: string, targetId: string, templateId: string, start: string, end: string, status: AssessmentStatus, reviewerId: string): AssessmentKpiRecord[] => {
  const template = initialKpiTemplates.find((item) => item.id === templateId)!
  const finalized = status === 'Selesai' || status === 'Ditutup'
  const targetValues = templateId === 'KPI-TPL-CUSTOMER-SUPPORT-01' ? [90, 75, 4, 4.2] : undefined
  return template.indicators.map((indicator, index) => {
    const targetValue = targetValues?.[index] ?? (indicator.unit === '%' ? 88 + (index % 5) : indicator.unit === 'skor' ? 4 : indicator.unit === 'jam' ? 6 : indicator.unit === 'hari' ? 5 : 12)
    const actualValue = finalized ? Number((targetValue * (indicator.direction === 'Lebih rendah lebih baik' ? 0.92 : 1.04)).toFixed(2)) : undefined
    return {
      id: `${cycleId}-KPI-${indicator.id}`, templateId, indicatorId: indicator.id, targetScope: 'Individu', targetId,
      employeeId: targetId, contractId: `DEMO-${targetId}-${start}`, contractPeriodLabel: `Periode ${start}–${end}`,
      contractStartDate: start, contractEndDate: end, actualsPeriodStart: start, actualsPeriodEnd: end,
      name: indicator.name, description: indicator.description, unit: indicator.unit, targetValue, actualValue,
      verifiedActualValue: finalized ? actualValue : undefined, direction: indicator.direction, weight: indicator.weight,
      evidence: finalized ? `Ringkasan sumber KPI periode ${start}–${end}` : '', verificationGuidance: indicator.evidenceGuidance,
      verificationStatus: finalized ? 'Terverifikasi' : 'Menunggu verifikasi', ...(finalized ? { verifier: assessmentDirectoryEmployees.find((person) => person.id === reviewerId)?.name ?? reviewerId, verificationTimestamp: `${end}T11:00:00.000Z`, verificationNote: 'Nilai dicocokkan dengan sumber data periode.' } : {}),
      targetSource: 'Rencana KPI', auditTrail: [{ actor: 'HR Demo', action: 'Target KPI ditetapkan untuk periode penilaian', occurredAt: `${start}T09:00:00.000Z` }],
    }
  })
}

export const createAssessmentDemoCycles = (templates: PerformanceFormTemplate[] = [...initialPerformanceForms, ...altaAssessmentDemoForms], assessmentTemplates = createAssessmentCycleTemplateDemoData(templates)): AssessmentCycle[] => {
  const cycles = assessmentDemoSeeds.map((seed, index): AssessmentCycle => {
    const id = `AS-DEMO-2026-${String(index + 1).padStart(3, '0')}`
    const status = demoAssessmentStatuses[index]
    const targetId = seed.targetId
    const finalized = status === 'Selesai' || status === 'Ditutup'
    const period = parseAssessmentPeriod(seed.period)
    const [performanceStartDate, performanceEndDate] = index === 12 ? ['2026-08-01', '2026-10-31'] : periodDates(period.period, period.year, index)
    const startDate = status === 'Draft' ? demoDateOffset(1 + index % 10) : status === 'Aktif' ? index === 12 ? demoDateOffset(0) : demoDateOffset(-Math.min(14, index % 14)) : shiftIsoDate(performanceEndDate, 1)
    const deadline = status === 'Draft' ? demoDateOffset(30 + index % 20) : status === 'Aktif' ? index === 12 ? demoDateOffset(14) : demoDateOffset(7 + index % 20) : shiftIsoDate(performanceEndDate, 21)
    const target = assessmentDirectoryEmployees.find((item) => item.id === targetId)!
    const usesKpi = index % 4 !== 1 || index === 12
    const uses360 = index % 5 !== 2 || index === 12
    const usesSelf = index % 3 !== 1 || index === 12 || (!usesKpi && !uses360)
    const kpiWeight = usesKpi ? uses360 && usesSelf ? 65 : uses360 ? 70 : usesSelf ? 80 : 100 : 0
    const formWeight = usesKpi ? uses360 && usesSelf ? 25 : uses360 ? 30 : usesSelf ? 20 : 0 : uses360 && usesSelf ? 75 : uses360 ? 100 : 100
    const selfWeight = usesKpi ? (usesSelf ? uses360 ? 10 : 20 : 0) : uses360 && usesSelf ? 25 : usesSelf ? 100 : 0
    const broad360 = index % 6 === 0 && index !== 12
    const chosenForms = [
      ...(uses360 ? [{ id: broad360 ? 'AT-DEMO-360-COLLAB' : 'AT-DEMO-001', weight: formWeight }] : []),
      ...(usesSelf ? [{ id: 'AT-DEMO-003', weight: selfWeight }] : []),
    ].flatMap(({ id: templateId, weight }) => {
      const item = assessmentTemplates.find((candidate) => candidate.id === templateId && candidate.status === 'Aktif')
      return item ? [{ templateId: item.id, weight, snapshot: JSON.parse(JSON.stringify(item)) as AssessmentTemplate }] : []
    })
    const reviewerGroups = createDemoReviewerGroups(id, chosenForms.find((item) => item.snapshot.componentType === '360 Review')?.snapshot, [targetId])
    if (index === 12) {
      const peerGroup = reviewerGroups.find((group) => group.kind === 'Rekan kerja')
      if (peerGroup) peerGroup.reviewersByTarget[targetId] = ['EMP-0302']
    }
    if ((usesSelf || usesKpi) && !reviewerGroups.some((group) => group.kind === 'Diri sendiri')) reviewerGroups.push({ id: `${id}-RG-SELF`, kind: 'Diri sendiri', label: 'Diri sendiri', reviewersByTarget: { [targetId]: [targetId] } })
    if (usesKpi && !reviewerGroups.some((group) => group.kind === 'Manajer')) reviewerGroups.push({ id: `${id}-RG-MANAGER`, kind: 'Manajer', label: 'Manajer KPI', reviewersByTarget: { [targetId]: [target.managerId ?? (targetId === 'EMP-0101' ? 'EMP-0102' : 'EMP-0101')] } })
    const managerGroup = reviewerGroups.find((group) => group.kind === 'Manajer')
    if (usesKpi && managerGroup && !(managerGroup.reviewersByTarget[targetId]?.length)) managerGroup.reviewersByTarget[targetId] = [target.managerId ?? (targetId === 'EMP-0101' ? 'EMP-0102' : 'EMP-0101')]
    const kpiFamily = employeeKpiFamily(targetId)
    const kpiVariant = (index % 5) + 1
    const kpiTemplateId = index === 12 || kpiFamily === 'SUPPORT' && kpiVariant === 1 ? 'KPI-TPL-CUSTOMER-SUPPORT-01' : `KPI-TPL-${kpiFamily}-${String(kpiVariant).padStart(2, '0')}`
    const kpiTemplate = usesKpi ? initialKpiTemplates.find((item) => item.id === kpiTemplateId) : undefined
    const kpiTemplateSelections = kpiTemplate ? [{ templateId: kpiTemplate.id, weight: kpiWeight, snapshot: snapshotKpiTemplate(kpiTemplate) }] : []
    const kpiReviewerId = managerGroup?.reviewersByTarget[targetId]?.[0] ?? target.managerId ?? 'EMP-0101'
    const kpiRecords = kpiTemplate ? createDemoKpiRecords(id, targetId, kpiTemplate.id, performanceStartDate, performanceEndDate, status, kpiReviewerId).map((record) => index === 12 ? { ...record, contractPeriodLabel: 'Kontrak 1 Mei–30 November 2026', contractStartDate: '2026-05-01', contractEndDate: '2026-11-30', targetSource: 'Rencana KPI' as const } : record) : []
    const draft: AssessmentDraft = {
      id, name: seed.name, purpose: seed.purpose, period: period.period, periodYear: period.year ?? '2026',
      ...(seed.period === 'Kustom' ? { performanceStartDate, performanceEndDate } : {}), startDate, deadline, scope: 'Individu',
      description: seed.description, targetIds: [targetId], scopeUnitIds: [], reviewerGroups, assessmentTemplates: chosenForms,
      kpiTemplateSelections, ...(kpiTemplate ? { kpiRecordsByTarget: { [targetId]: kpiRecords } } : {}),
    }
    const draftTasks = status === 'Draft' ? [] : buildAssessmentTasks(draft, templates, assessmentTemplates)
    const tasks = draftTasks.map((task, taskIndex) => {
      const done = finalized
      const returned = status === 'Aktif' && index % 4 === 0 && taskIndex === 0
      const submitted = status === 'Aktif' && index % 4 === 1 && taskIndex === 0
      const activeProgress = status === 'Aktif' && !returned && !submitted && taskIndex === index % Math.max(1, draftTasks.length)
      const completedAt = `${deadline}T${String(9 + taskIndex % 8).padStart(2, '0')}:00:00.000Z`
      const hasResponse = done || submitted || returned
      return {
        ...task, id: `${id}-TASK-${String(taskIndex + 1).padStart(2, '0')}`, cycleId: id,
        status: done ? 'Terverifikasi' as const : returned ? 'Dikembalikan' as const : submitted ? 'Terkirim' as const : activeProgress ? 'Dalam Proses' as const : 'Menunggu' as const,
        responses: hasResponse ? {
          ...demoResponseData(task),
          ...(task.taskPurpose === 'KPI actual assessment' ? Object.fromEntries(task.templateSnapshot.sections.flatMap((section) => section.questions.filter((question) => question.type === 'kpi').map((question) => {
            const record = kpiRecords.find((item) => item.indicatorId === question.id)
            const actual = record?.verifiedActualValue
            return [question.id, { numericValue: actual, verifiedValue: actual, evidence: record?.evidence ?? `Bukti KPI ${question.id}: laporan sumber periode penilaian`, verificationNote: record?.verificationNote ?? 'Nilai dicocokkan dengan sumber KPI dan diverifikasi.' }]
          }))) : {}),
        } : {}, submittedAt: done || submitted || returned ? completedAt : undefined, dueDate: deadline,
        ...(returned ? { returnReason: 'Mohon lengkapi bukti dan uraian hasil sebelum dikirim kembali.' } : {}),
        reviewerLink: { token: `${id.toLowerCase()}-${String(taskIndex + 1).padStart(2, '0')}`, deliveryStatus: 'Terkirim (simulasi)' as const },
      }
    })
    const completedKpiRecords = kpiRecords.map((record) => finalized ? { ...record, verificationTaskId: tasks.find((task) => task.taskPurpose === 'KPI actual assessment' && task.assessmentTemplateId === record.templateId)?.id } : record)
    const createdDay = finalized ? shiftIsoDate(startDate, -7) : demoDateOffset(-index)
    const createdAt = `${createdDay}T${String(10 + index % 10).padStart(2, '0')}:00:00.000Z`
    return {
      ...draft, ...(kpiTemplate ? { kpiRecordsByTarget: { [targetId]: completedKpiRecords } } : {}), status, tasks, ratingConfigurationSnapshot: status === 'Draft' ? null : JSON.parse(JSON.stringify(defaultPerformanceScoringConfiguration)) as PerformanceScoringConfiguration,
      createdAt, updatedAt: finalized ? `${deadline}T12:00:00.000Z` : createdAt,
      ...(status !== 'Draft' ? { publishedAt: `${startDate}T09:00:00.000Z` } : {}),
      ...(finalized ? { resultStatus: 'Final' as const, releaseStatus: 'Dirilis' as const, showResults: true, showComments: true, resultVersion: 1 } : status === 'Aktif' ? { resultStatus: 'Provisional' as const, releaseStatus: 'Belum Dirilis' as const, showResults: false, showComments: false, resultVersion: 0 } : {}),
    }
  })
  const expectedStatusCounts: Record<AssessmentStatus, number> = { Draft: 10, Aktif: 15, Selesai: 17, Ditutup: 8 }
  const selfReviewCases = createContractExtensionAssessmentCycles(templates, assessmentTemplates)
  const allCycles = [...cycles, ...selfReviewCases]
  if (selfReviewCases.length !== 5 || selfReviewCases.some((cycle) => {
    const targetId = cycle.targetIds[0]
    const selfEvaluation = cycle.tasks.find((task) => task.assessmentTemplateSnapshot.componentType === 'Self-assessment')?.selfAssessmentHrEvaluation
    const peerCount = new Set(cycle.tasks.filter((task) => task.reviewerGroupKind === 'Rekan kerja' && (task.status === 'Terkirim' || task.status === 'Terverifikasi')).map((task) => task.reviewerId)).size
    const records = cycle.kpiRecordsByTarget?.[targetId] ?? []
    return cycle.purpose !== 'Tinjauan perpanjangan kontrak' || cycle.status !== 'Selesai' || cycle.resultStatus !== 'Final' || cycle.releaseStatus !== 'Dirilis' || cycle.targetIds.length !== 1 || cycle.tasks.some((task) => task.status !== 'Terverifikasi') || selfEvaluation?.status !== 'Submitted' || typeof selfEvaluation.score !== 'number' || !selfEvaluation.rationale?.trim() || peerCount < defaultPerformanceScoringConfiguration.minimumPeerResponses || !records.length || records.some((record) => record.verificationStatus !== 'Terverifikasi' || record.targetValue === undefined || record.actualValue === undefined || record.verifiedActualValue === undefined || !record.verifier || !record.verificationNote) || records.reduce((sum, record) => sum + record.weight, 0) !== 100
  })) throw new Error('Contract-extension fixture must contain five completed, released employee assessments.')
  if (allCycles.length !== 50 || new Set(allCycles.map((cycle) => cycle.id)).size !== 50) throw new Error('Demo assessment seed must contain exactly 50 unique cycles.')
  const statusCounts = cycles.reduce((counts, cycle) => ({ ...counts, [cycle.status]: counts[cycle.status] + 1 }), { Draft: 0, Aktif: 0, Selesai: 0, Ditutup: 0 })
  for (const cycle of selfReviewCases) statusCounts[cycle.status] += 1
  if (Object.entries(expectedStatusCounts).some(([status, count]) => statusCounts[status as AssessmentStatus] !== count)) throw new Error('Assessment demo seed has an invalid status distribution.')
  const seededTasks = allCycles.flatMap((cycle) => cycle.tasks)
  const taskStatuses = ['Menunggu', 'Dalam Proses', 'Terkirim', 'Terverifikasi', 'Dikembalikan'] as const
  if (taskStatuses.some((status) => seededTasks.filter((task) => task.status === status).length < 2)) throw new Error('Assessment demo seed must cover each supported task status.')
  const supportedResultStatuses = new Set(['Provisional', 'Menunggu HR', 'Final'])
  if (allCycles.some((cycle) => cycle.resultStatus && !supportedResultStatuses.has(cycle.resultStatus))) throw new Error('Assessment demo seed contains an unsupported result status.')
  for (const cycle of allCycles) {
    const cycleWeight = cycle.assessmentTemplates.reduce((sum, item) => sum + item.weight, 0) + (cycle.kpiTemplateSelections ?? []).reduce((sum, item) => sum + item.weight, 0)
    if (cycle.scope !== 'Individu' || cycle.targetIds.length !== 1 || cycleWeight !== 100 || cycle.tasks.some((task) => !cycle.targetIds.includes(task.targetId))) throw new Error(`Assessment demo cycle ${cycle.id} has invalid target, task, or component-weight data.`)
    if ((cycle.kpiTemplateSelections ?? []).some((selection) => selection.snapshot.scope !== 'Individu' || selection.snapshot.indicators.reduce((sum, item) => sum + item.weight, 0) !== 100)) throw new Error(`Assessment demo cycle ${cycle.id} references an invalid KPI template.`)
    if (cycle.status === 'Draft' && (cycle.tasks.length || cycle.resultStatus)) throw new Error(`Draft cycle ${cycle.id} must remain unpublished without tasks or results.`)
    if (cycle.status === 'Aktif' && cycle.deadline <= new Date().toISOString().slice(0, 10)) throw new Error(`Active cycle ${cycle.id} has an expired reviewer deadline.`)
    if (cycle.status === 'Aktif' && cycle.kpiRecordsByTarget && Object.values(cycle.kpiRecordsByTarget).flat().some((record) => record.actualValue !== undefined || record.verifiedActualValue !== undefined || record.evidence || record.verifier)) throw new Error(`Active cycle ${cycle.id} must not contain submitted or verified KPI data.`)
  }
  return shuffleDemoValues(allCycles, 20261114)
}

const createContractExtensionAssessmentCycles = (forms: PerformanceFormTemplate[], availableTemplates: AssessmentTemplate[]): AssessmentCycle[] => {
  const selfTemplate = availableTemplates.find((item) => item.id === 'AT-DEMO-003')
  const reviewTemplate = availableTemplates.find((item) => item.id === 'AT-DEMO-360-COLLAB')
  const selfForm = forms.find((item) => item.id === 'PF-2026-002')
  if (!selfTemplate || !reviewTemplate || !selfForm) return []

  const cases = [
    { targetId: 'EMP-0101', period: 'Q1', selfScore: 92, ratingScore: 5, kpiPerformance: 1.07, answers: ['Saya menjaga kelancaran administrasi karyawan dan memastikan kebutuhan operasional tim People terselesaikan sesuai jadwal.', 'Saya memperbarui alur orientasi agar informasi bagi karyawan baru lebih konsisten.', 'Saya akan memperkuat analisis data tenaga kerja untuk mendukung perencanaan berikutnya.'], rationale: 'Kontribusi operasional dan perbaikan onboarding konsisten. Perlu melanjutkan penguatan analisis data untuk mendukung perencanaan tenaga kerja.' },
    { targetId: 'EMP-0201', period: 'Q1', selfScore: 86, ratingScore: 4, kpiPerformance: 1.02, answers: ['Saya menjaga prioritas engineering tetap selaras dengan sasaran produk dan memantau risiko delivery.', 'Saya mendampingi tim melalui review teknis dan pembahasan pengembangan yang teratur.', 'Saya akan meningkatkan pendelegasian agar kapasitas tim dapat digunakan lebih merata.'], rationale: 'Delivery dan pendampingan tim berjalan baik. Penguatan pendelegasian akan membantu menjaga kapasitas dan kesinambungan tim.' },
    { targetId: 'EMP-0202', period: 'Q2', selfScore: 78, ratingScore: 4, kpiPerformance: 0.96, answers: ['Saya menyelesaikan peningkatan antarmuka dan berkoordinasi dengan QA untuk menjaga kualitas rilis.', 'Saya menindaklanjuti temuan pengujian dan memperjelas dampak perubahan pada komponen terkait.', 'Saya akan meningkatkan ketepatan estimasi pada pekerjaan yang memiliki dependensi lintas fitur.'], rationale: 'Kualitas implementasi dan kolaborasi QA terlihat. Estimasi pekerjaan dengan dependensi perlu dibuat lebih konsisten.' },
    { targetId: 'EMP-0203', period: 'Q2', selfScore: 70, ratingScore: 3, kpiPerformance: 0.91, answers: ['Saya menyelesaikan perubahan API sesuai ruang lingkup dan mengikuti proses peninjauan kode.', 'Saya menambahkan pengujian untuk beberapa jalur penting dan memperbaiki temuan selama review.', 'Saya akan memperjelas kebutuhan lebih awal agar pekerjaan kompleks dapat diselesaikan lebih mandiri.'], rationale: 'Penyelesaian tugas dan tindak lanjut review sudah terlihat. Kemandirian dalam memperjelas kebutuhan dan cakupan pengujian menjadi fokus pengembangan.' },
    { targetId: 'EMP-0103', period: 'Q3', selfScore: 95, ratingScore: 5, kpiPerformance: 1.09, answers: ['Saya mengoordinasikan program mentoring dan memastikan peserta serta mentor mendapat dukungan selama program.', 'Saya mengumpulkan umpan balik peserta dan menggunakannya untuk menyempurnakan pelaksanaan berikutnya.', 'Saya akan memperluas pengukuran dampak program setelah kegiatan selesai.'], rationale: 'Koordinasi program dan tindak lanjut peserta kuat. Pengukuran dampak setelah program dapat diperluas pada periode berikutnya.' },
  ] as const
  const caseForms = forms
  return cases.map((item, index) => {
    const id = `AS-RENEWAL-2026-${String(index + 1).padStart(3, '0')}`
    const target = assessmentDirectoryEmployees.find((employee) => employee.id === item.targetId)!
    const start = periodDates(item.period, '2026', index)[0]
    const end = periodDates(item.period, '2026', index)[1]
    const deadline = shiftIsoDate(end, 21)
    const selectedTemplates = [
      { templateId: reviewTemplate.id, weight: defaultPerformanceScoringConfiguration.formWeights['360'], snapshot: JSON.parse(JSON.stringify(reviewTemplate)) as AssessmentTemplate },
      { templateId: selfTemplate.id, weight: defaultPerformanceScoringConfiguration.formWeights.Self, snapshot: JSON.parse(JSON.stringify(selfTemplate)) as AssessmentTemplate },
    ]
    const kpiTemplateId = `KPI-TPL-${employeeKpiFamily(item.targetId)}-0${index + 1}`
    const kpiTemplate = initialKpiTemplates.find((template) => template.id === kpiTemplateId)
    if (!kpiTemplate) throw new Error(`Missing KPI template ${kpiTemplateId} for contract-extension fixture.`)
    const managerId = target.managerId && target.managerId !== target.id ? target.managerId : (assessmentDirectoryEmployees.find((employee) => employee.id !== target.id && !employee.isBoardMember && /manager|lead/i.test(employee.position)) ?? assessmentDirectoryEmployees.find((employee) => employee.id !== target.id && /manager|lead/i.test(employee.position)))?.id
    const reviewerGroups = [...createDemoReviewerGroups(id, reviewTemplate, [item.targetId]), ...createDemoReviewerGroups(id, selfTemplate, [item.targetId])]
      .reduce<ReviewerGroup[]>((groups, group) => {
        if (!groups.some((candidate) => candidate.kind === group.kind)) groups.push(group)
        return groups
      }, [])
    const peerGroup = reviewerGroups.find((group) => group.kind === 'Rekan kerja')
    if (peerGroup) {
      const sameTeam = assessmentDirectoryEmployees.filter((employee) => employee.teamId === target.teamId && employee.id !== target.id)
      const additionalPeers = assessmentDirectoryEmployees.filter((employee) => employee.id !== target.id && !sameTeam.some((peer) => peer.id === employee.id))
      peerGroup.reviewersByTarget[item.targetId] = [...sameTeam, ...additionalPeers].slice(0, defaultPerformanceScoringConfiguration.minimumPeerResponses).map((employee) => employee.id)
    }
    for (const group of reviewerGroups) {
      if (group.kind === 'Manajer' && managerId) group.reviewersByTarget[item.targetId] = [managerId]
      if (group.kind === 'HR') group.reviewersByTarget[item.targetId] = [assessmentDirectoryEmployees.find((employee) => employee.id === 'EMP-0304')?.id ?? assessmentDirectoryEmployees.find((employee) => employee.departmentId === 'DEPT-PEOPLE' && employee.id !== item.targetId)!.id]
      if (group.kind === 'Direksi') group.reviewersByTarget[item.targetId] = [assessmentDirectoryEmployees.find((employee) => employee.isBoardMember && employee.id !== item.targetId)?.id ?? 'EMP-0101']
    }
    if (!reviewerGroups.some((group) => group.kind === 'Manajer') && managerId) reviewerGroups.push({ id: `${id}-RG-KPI`, kind: 'Manajer', label: 'Penilai KPI', reviewersByTarget: { [item.targetId]: [managerId] } })
    const kpiTemplateSelections = [{ templateId: kpiTemplate.id, weight: defaultPerformanceScoringConfiguration.formWeights.KPI, snapshot: snapshotKpiTemplate(kpiTemplate) }]
    const kpiRecords = createDemoKpiRecords(id, item.targetId, kpiTemplate.id, start, end, 'Selesai', managerId ?? 'EMP-0101').map((record, indicatorIndex) => {
      const multiplier = item.kpiPerformance + ((indicatorIndex % 2) * 0.015)
      const actual = Number((record.targetValue! * (record.direction === 'Lebih rendah lebih baik' ? 2 - multiplier : multiplier)).toFixed(2))
      return {
        ...record, contractId: `CTR-${id}`, contractPeriodLabel: `Kontrak ${start} sampai ${end}`,
        actualValue: actual, verifiedActualValue: actual, evidence: `Rekap sumber KPI untuk periode ${start} sampai ${end}.`,
        verificationStatus: 'Terverifikasi' as const, verifier: assessmentDirectoryEmployees.find((employee) => employee.id === (managerId ?? 'EMP-0101'))?.name ?? 'Penilai KPI',
        verificationTimestamp: `${end}T11:00:00.000Z`, verificationNote: 'Aktual dicocokkan dengan rekap sumber untuk periode penilaian.',
        auditTrail: [{ actor: 'HR', action: 'Target KPI disiapkan untuk penilaian perpanjangan kontrak', occurredAt: `${start}T09:00:00.000Z` }],
      }
    })
    const draft: AssessmentDraft = {
      id, name: `Tinjauan Perpanjangan Kontrak - ${target.name}`, purpose: 'Tinjauan perpanjangan kontrak', period: item.period, periodYear: '2026',
      performanceStartDate: start, performanceEndDate: end, startDate: start, deadline, scope: 'Individu',
      description: `Penilaian hasil kerja dan kesiapan melanjutkan kontrak ${target.position.toLocaleLowerCase('id-ID')}.`,
      targetIds: [item.targetId], scopeUnitIds: [], reviewerGroups,
      kpiReviewerByTarget: { [item.targetId]: managerId ?? 'EMP-0101' }, assessmentTemplates: selectedTemplates,
      kpiTemplateSelections, kpiRecordsByTarget: { [item.targetId]: kpiRecords },
    }
    const submittedAt = `${deadline}T10:00:00.000Z`
    const tasks = buildAssessmentTasks(draft, caseForms, availableTemplates).map((task, taskIndex) => {
      const isSelf = task.assessmentTemplateSnapshot.componentType === 'Self-assessment'
      const isKpi = task.taskPurpose === 'KPI actual assessment'
      const reviewer = assessmentDirectoryEmployees.find((employee) => employee.id === task.reviewerId)
      const responses = isSelf
        ? Object.fromEntries(task.templateSnapshot.sections.flatMap((section) => section.questions.map((question, questionIndex) => {
          const employeeRating = Math.max(1, Math.min(5, item.ratingScore - (questionIndex === 1 && index === 3 ? 1 : 0)))
          return [question.id, { ratingScore: employeeRating, ratingLabel: defaultPerformanceScoringConfiguration.ratingScale.find((rating) => rating.value === employeeRating)?.label, text: item.answers[questionIndex % item.answers.length] }]
        })) )
        : isKpi
          ? Object.fromEntries(kpiRecords.map((record) => [record.indicatorId!, { numericValue: record.actualValue, verifiedValue: record.verifiedActualValue, evidence: record.evidence, verificationNote: record.verificationNote }]))
          : Object.fromEntries(task.templateSnapshot.sections.flatMap((section) => section.questions.map((question, questionIndex) => {
            const score = Math.max(1, Math.min(5, item.ratingScore - (task.reviewerGroupKind === 'HR' && index === 3 ? 1 : 0)))
            if ((question.type ?? 'rating') === 'rating') return [question.id, { ratingScore: score, ratingLabel: defaultPerformanceScoringConfiguration.ratingScale.find((rating) => rating.value === score)?.label }]
            if (question.type === 'text') return [question.id, { text: `${reviewer?.name ?? task.reviewerGroupLabel} menilai kolaborasi dan tindak lanjut ${target.name} ${questionIndex % 2 ? 'berjalan konsisten dan membantu tim menjaga prioritas.' : 'terlihat dari penyelesaian pekerjaan serta koordinasi lintas peran.'}` }]
            return [question.id, demoResponseData(task)[question.id] ?? {}]
          })))
      return {
        ...task, id: `${id}-TASK-${String(taskIndex + 1).padStart(2, '0')}`, cycleId: id,
        status: 'Terverifikasi' as const, responses, submittedAt, dueDate: deadline,
        reviewerLink: { token: `${id.toLowerCase()}-${String(taskIndex + 1).padStart(2, '0')}`, deliveryStatus: 'Terkirim (simulasi)' as const },
        ...(isSelf ? { selfAssessmentHrEvaluation: { status: 'Submitted' as const, score: item.selfScore, rationale: item.rationale, evaluatorName: 'Cinthya Ruhanto', savedAt: `${deadline}T11:00:00.000Z`, evaluatedAt: `${deadline}T11:00:00.000Z` } } : {}),
      }
    })
    const kpiVerificationTask = tasks.find((task) => task.taskPurpose === 'KPI actual assessment')
    const completedKpiRecords = kpiRecords.map((record) => ({ ...record, verificationTaskId: kpiVerificationTask?.id }))
    const createdAt = `${start}T09:00:00.000Z`
    const approvedAt = `${deadline}T12:00:00.000Z`
    const releasedAt = `${deadline}T13:00:00.000Z`
    return {
      ...draft, kpiRecordsByTarget: { [item.targetId]: completedKpiRecords }, status: 'Selesai' as const, tasks,
      ratingConfigurationSnapshot: JSON.parse(JSON.stringify(defaultPerformanceScoringConfiguration)) as PerformanceScoringConfiguration,
      resultStatus: 'Final' as const, releaseStatus: 'Dirilis' as const, showResults: true, showComments: true, resultVersion: 1,
      approvals: [{ actor: 'Cinthya Ruhanto', action: 'Approved' as const, occurredAt: approvedAt }, { actor: 'Cinthya Ruhanto', action: 'Released' as const, occurredAt: releasedAt }],
      createdAt, updatedAt: releasedAt, publishedAt: createdAt,
    }
  })
}

/** Build period plans only from this current demo cycle set; results and actuals stay on cycle snapshots. */
export const createAssessmentDemoKpiPeriodPlans = (cycles: AssessmentCycle[]): KpiPeriodPlan[] => cycles.flatMap((cycle) => (cycle.kpiTemplateSelections ?? []).flatMap((selection) => {
  const targetId = cycle.targetIds[0]
  const records = cycle.kpiRecordsByTarget?.[targetId]?.filter((record) => record.templateId === selection.templateId) ?? []
  if (!records.length) return []
  return [{
    id: `KPI-PLAN-${cycle.id}-${selection.templateId}`, templateId: selection.templateId, templateSnapshot: selection.snapshot,
    scope: 'Individu' as const, targetId, periodStartDate: records[0].actualsPeriodStart ?? cycle.performanceStartDate ?? cycle.startDate,
    periodEndDate: records[0].actualsPeriodEnd ?? cycle.performanceEndDate ?? cycle.deadline, contractId: records[0].contractId,
    contractPeriodLabel: records[0].contractPeriodLabel, records: records.map((record) => ({
      ...record, actualValue: undefined, verifiedActualValue: undefined, evidence: '', verificationStatus: 'Menunggu verifikasi' as const,
      verifier: undefined, verificationTimestamp: undefined, verificationTaskId: undefined, verificationNote: undefined,
    })), updatedAt: cycle.createdAt.slice(0, 10),
  }]
}))
export const reviewerKinds = [
  'Diri sendiri', 'Manajer', 'Rekan kerja', 'Rekan lintas divisi', 'Bawahan langsung', 'HR', 'Direksi', 'Kustom',
] as const
export const manualReviewerKinds = new Set(['Rekan kerja', 'Rekan lintas divisi', 'HR', 'Kustom'])

export const createAssessmentDraft = (): AssessmentDraft => ({
  id: `AS-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
  name: '', purpose: 'Tinjauan kinerja berkala', period: '', periodYear: String(new Date().getFullYear()), startDate: '', deadline: '', scope: 'Individu', description: '',
  targetIds: [], scopeUnitIds: [], reviewerGroups: [], assessmentTemplates: [], kpiTemplateSelections: [],
})

export const makeReviewerGroup = (kind: ReviewerGroup['kind']): ReviewerGroup => ({
  id: `RG-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  kind, label: kind, reviewersByTarget: {},
})

export const getTargetsForDraft = (draft: AssessmentDraft) => {
  if (draft.scope === 'Individu') return draft.targetIds
  if (draft.targetIds.length) return draft.targetIds
  const field = draft.scope === 'Tim' ? 'teamId' : 'departmentId'
  return assessmentDirectoryEmployees.filter((employee) => draft.scopeUnitIds.includes(employee[field])).map((employee) => employee.id)
}

export const hasKpiReviewerRequirement = (draft: AssessmentDraft) => Boolean(
  draft.kpiTemplateSelections?.length || draft.assessmentTemplates?.some((selection) => selection.snapshot?.componentType === 'KPI'),
)

/** An unset assignment uses a valid direct manager; an explicit empty value remains unassigned. */
export const getKpiReviewerId = (draft: AssessmentDraft, targetId: string) => {
  const assignments = draft.kpiReviewerByTarget ?? {}
  if (Object.prototype.hasOwnProperty.call(assignments, targetId)) return assignments[targetId] ?? ''
  const target = assessmentDirectoryEmployees.find((employee) => employee.id === targetId)
  const managerId = target?.managerId
  return managerId && managerId !== targetId && assessmentDirectoryEmployees.some((employee) => employee.id === managerId) ? managerId : ''
}

export const getEligibleReviewers = (targetId: string, group: ReviewerGroup): AssessmentEmployee[] => {
  const target = assessmentDirectoryEmployees.find((employee) => employee.id === targetId)
  if (!target) return []
  const selectedForTarget = (group.reviewersByTarget[targetId] ?? []).map((id) => assessmentDirectoryEmployees.find((employee) => employee.id === id)).filter((employee): employee is AssessmentEmployee => Boolean(employee))
  if (group.kind === 'Diri sendiri') return [target]
  if (manualReviewerKinds.has(group.kind) || selectedForTarget.length) return selectedForTarget
  if (group.kind === 'Manajer') return assessmentDirectoryEmployees.filter((employee) => employee.id === target.managerId)
  if (group.kind === 'Bawahan langsung') return assessmentDirectoryEmployees.filter((employee) => employee.managerId === target.id)
  if (group.kind === 'Direksi') return assessmentDirectoryEmployees.filter((employee) => employee.isBoardMember && employee.id !== target.id)
  return []
}

const createReviewerLinkToken = () => {
  const values = new Uint8Array(32)
  globalThis.crypto.getRandomValues(values)
  return Array.from(values, (value) => value.toString(16).padStart(2, '0')).join('')
}

export const buildAssessmentTasks = (draft: AssessmentDraft, templates: PerformanceFormTemplate[], assessmentTemplates: AssessmentTemplate[] = []): AssessmentTask[] => {
  const targetIds = getTargetsForDraft(draft)
  const tasks: AssessmentTask[] = []
  const seen = new Set<string>()
  for (const targetId of targetIds) {
    for (const selectedAssessmentTemplate of draft.assessmentTemplates ?? []) {
      const assessmentTemplate = selectedAssessmentTemplate.snapshot ?? assessmentTemplates.find((item) => item.id === selectedAssessmentTemplate.templateId)
      if (!assessmentTemplate) continue
      if (assessmentTemplate.componentType === 'KPI') {
        const kpiFormGroup = assessmentTemplate.reviewerGroups.find((item) => item.kind === 'Diri sendiri' && item.forms.length)
        if (kpiFormGroup) {
          const verifierKind = assessmentTemplate.kpiVerificationReviewerKind ?? 'Manajer'
          const verifierGroup = draft.reviewerGroups.find((item) => item.kind === verifierKind)
          for (const assignment of kpiFormGroup.forms) {
            const form = templates.find((item) => item.id === assignment.formId)
            if (!form) continue
            const formSnapshot = JSON.parse(JSON.stringify(form)) as PerformanceFormTemplate
            if (assignment.questionIds) {
              const selectedIds = new Set(assignment.questionIds)
              formSnapshot.sections = formSnapshot.sections.map((section) => ({ ...section, questions: section.questions.filter((question) => selectedIds.has(question.id)) }))
            }
            formSnapshot.sections = formSnapshot.sections.map((section) => ({ ...section, questions: section.questions.map((question) => question.type === 'kpi' && question.kpiTargetMode === 'Per employee' ? { ...question, targetValue: draft.kpiTargetsByTarget?.[targetId]?.[question.id] ?? question.targetValue } : question) }))
            if (!formSnapshot.sections.some((section) => section.questions.some((question) => question.type === 'kpi'))) continue
            const kpiReviewerId = getKpiReviewerId(draft, targetId)
            const kpiReviewerGroup: ReviewerGroup = { id: `${draft.id}-KPI-REVIEWER`, kind: 'Manajer', label: 'Penilai KPI', reviewersByTarget: { [targetId]: kpiReviewerId ? [kpiReviewerId] : [] } }
            const makeKpiTask = (reviewerId: string, group: ReviewerGroup, purpose: 'KPI actual submission' | 'KPI actual verification'): AssessmentTask => ({
              id: `${draft.id}-TASK-${tasks.length + 1}`, targetId, reviewerId, reviewerGroupId: group.id,
              reviewerGroupLabel: purpose === 'KPI actual submission' ? 'Penilai KPI' : 'Verifikator KPI', reviewerGroupKind: group.kind,
              assessmentTemplateId: assessmentTemplate.id, assessmentTemplateName: assessmentTemplate.name,
              assessmentTemplateWeight: selectedAssessmentTemplate.weight, assessmentTemplateSnapshot: JSON.parse(JSON.stringify(assessmentTemplate)) as AssessmentTemplate,
              templateId: form.id, templateSnapshot: JSON.parse(JSON.stringify(formSnapshot)) as PerformanceFormTemplate,
              formWeight: assignment.weight, taskPurpose: purpose, countsTowardScore: false, suppliesVerifiedActuals: purpose === 'KPI actual verification',
              status: 'Menunggu', responses: {},
            })
            if (kpiReviewerId && kpiReviewerId !== targetId) tasks.push(makeKpiTask(kpiReviewerId, kpiReviewerGroup, 'KPI actual submission'))
            if (verifierGroup) for (const reviewer of getEligibleReviewers(targetId, verifierGroup)) tasks.push(makeKpiTask(reviewer.id, verifierGroup, 'KPI actual verification'))
          }
          continue
        }
        const questions = (assessmentTemplate.kpiIndicators ?? []).flatMap((indicator) => { const targetValue = Number(indicator.target); const target = indicator.direction === 'Rentang target' ? `${indicator.target}–${indicator.targetMax}` : indicator.target; return [{ id: indicator.id, title: indicator.name, guidance: `${indicator.direction}. Target: ${target} ${indicator.unit}`, type: 'numeric' as const, required: true, weight: indicator.weight, targetValue: Number.isFinite(targetValue) ? targetValue : undefined }, ...(indicator.evidenceRequired ? [{ id: `${indicator.id}-EVIDENCE`, title: `Bukti untuk ${indicator.name}`, guidance: 'Masukkan tautan atau referensi bukti yang dapat diperiksa.', type: 'text' as const, required: true }] : [])] })
        const kpiForm: PerformanceFormTemplate = { id: `${assessmentTemplate.id}-KPI-FORM-v${assessmentTemplate.version ?? 1}`, title: assessmentTemplate.name, description: assessmentTemplate.description, assessmentType: 'KPI', assessmentFocus: 'Pencapaian KPI atau sasaran', sections: [{ id: `${assessmentTemplate.id}-KPI-SECTION`, title: 'Aktual indikator', description: 'Aktual yang dilaporkan dan diverifikasi.', questions }], status: 'Aktif', updatedAt: assessmentTemplate.updatedAt }
        const kpiReviewerId = getKpiReviewerId(draft, targetId)
        const kpiReviewerGroup: ReviewerGroup = { id: `${draft.id}-KPI-REVIEWER`, kind: 'Manajer', label: 'Penilai KPI', reviewersByTarget: { [targetId]: kpiReviewerId ? [kpiReviewerId] : [] } }
        const verifierKind = assessmentTemplate.kpiVerificationReviewerKind ?? 'Manajer'
        const verifierGroup = draft.reviewerGroups.find((item) => item.kind === verifierKind)
        if (kpiReviewerId && kpiReviewerId !== targetId) tasks.push({ id: `${draft.id}-TASK-${tasks.length + 1}`, targetId, reviewerId: kpiReviewerId, reviewerGroupId: kpiReviewerGroup.id, reviewerGroupLabel: 'Penilai KPI', reviewerGroupKind: kpiReviewerGroup.kind, assessmentTemplateId: assessmentTemplate.id, assessmentTemplateName: assessmentTemplate.name, assessmentTemplateWeight: selectedAssessmentTemplate.weight, assessmentTemplateSnapshot: JSON.parse(JSON.stringify(assessmentTemplate)) as AssessmentTemplate, templateId: kpiForm.id, templateSnapshot: JSON.parse(JSON.stringify(kpiForm)) as PerformanceFormTemplate, formWeight: 100, taskPurpose: 'KPI actual submission', countsTowardScore: false, status: 'Menunggu', responses: {} })
        if (verifierGroup) {
          for (const reviewer of getEligibleReviewers(targetId, verifierGroup)) tasks.push({ id: `${draft.id}-TASK-${tasks.length + 1}`, targetId, reviewerId: reviewer.id, reviewerGroupId: verifierGroup.id, reviewerGroupLabel: 'KPI actual verification', reviewerGroupKind: verifierGroup.kind, assessmentTemplateId: assessmentTemplate.id, assessmentTemplateName: assessmentTemplate.name, assessmentTemplateWeight: selectedAssessmentTemplate.weight, assessmentTemplateSnapshot: JSON.parse(JSON.stringify(assessmentTemplate)) as AssessmentTemplate, templateId: kpiForm.id, templateSnapshot: JSON.parse(JSON.stringify(kpiForm)) as PerformanceFormTemplate, formWeight: 100, taskPurpose: 'KPI actual verification', countsTowardScore: false, suppliesVerifiedActuals: true, status: 'Menunggu', responses: {} })
        }
        continue
      }
      for (const templateGroup of assessmentTemplate.reviewerGroups) {
        const group = draft.reviewerGroups.find((item) => item.kind === templateGroup.kind)
        if (!group) continue
        const reviewers = getEligibleReviewers(targetId, group)
        for (const reviewer of reviewers) for (const assignment of templateGroup.forms) {
          const form = templates.find((item) => item.id === assignment.formId)
          if (!form) continue
          const uniqueKey = `${targetId}:${reviewer.id}:${group.kind}:${assessmentTemplate.id}:${form.id}`
          if (seen.has(uniqueKey)) continue
          seen.add(uniqueKey)
          const formSnapshot = JSON.parse(JSON.stringify(form)) as PerformanceFormTemplate
          if (assignment.questionIds) {
            const applicableQuestions = new Set(assignment.questionIds)
            formSnapshot.sections = formSnapshot.sections.map((section) => ({ ...section, questions: section.questions.filter((question) => applicableQuestions.has(question.id)) }))
          }
          tasks.push({
            id: `${draft.id}-TASK-${tasks.length + 1}`,
            targetId, reviewerId: reviewer.id, reviewerGroupId: group.id,
            reviewerGroupLabel: templateGroup.label, reviewerGroupKind: group.kind, assessmentTemplateId: assessmentTemplate.id,
            assessmentTemplateName: assessmentTemplate.name, assessmentTemplateWeight: selectedAssessmentTemplate.weight,
            assessmentTemplateSnapshot: JSON.parse(JSON.stringify(assessmentTemplate)) as AssessmentTemplate,
            templateId: form.id, templateSnapshot: formSnapshot, taskPurpose: 'Assessment', countsTowardScore: true,
            formWeight: assignment.weight, status: 'Menunggu', responses: {},
          })
        }
      }
    }
  }
  for (const selection of draft.kpiTemplateSelections ?? []) {
    const snapshot = selection.snapshot
    const targetIdsForTemplate = snapshot.scope === 'Individu' ? targetIds : draft.scopeUnitIds
    const assessmentSnapshot: AssessmentTemplate = {
      id: selection.templateId, name: snapshot.name, description: snapshot.description, componentType: 'KPI', version: snapshot.version,
      reviewerGroups: [], kpiIndicators: snapshot.indicators.map((indicator) => ({
        id: indicator.id, name: indicator.name, target: '', direction: indicator.direction, unit: indicator.unit,
        weight: indicator.weight, evidenceRequired: Boolean(indicator.evidenceGuidance),
      })),
      scoringConfigurationSnapshot: JSON.parse(JSON.stringify(defaultPerformanceScoringConfiguration)) as PerformanceScoringConfiguration,
      status: 'Aktif', updatedAt: draft.startDate.slice(0, 10),
    }
    const kpiTemplateSnapshot: KpiTemplateSnapshot = JSON.parse(JSON.stringify(snapshot)) as KpiTemplateSnapshot
    const formSnapshot: PerformanceFormTemplate = {
      id: `${selection.templateId}-REVIEW-v${snapshot.version}`, title: snapshot.name, description: snapshot.description,
      assessmentType: 'KPI', assessmentFocus: 'Pencapaian KPI',
      sections: [{ id: `${selection.templateId}-REVIEW-SECTION`, title: 'Hasil KPI periode', description: '', questions: snapshot.indicators.map((indicator) => ({
        id: indicator.id, title: indicator.name, guidance: indicator.description, type: 'kpi' as const, required: true,
        weight: indicator.weight, kpiUnit: indicator.unit,
        kpiDirection: indicator.direction === 'Lebih rendah lebih baik' ? 'Lower is better' as const : 'Higher is better' as const,
        kpiTargetMode: 'Fixed' as const, kpiEvidenceRequired: Boolean(indicator.evidenceGuidance),
      })) }],
      status: 'Aktif', updatedAt: draft.startDate.slice(0, 10),
    }
    for (const targetId of targetIdsForTemplate) {
      const targetEmployeeIds = snapshot.scope === 'Individu' ? [targetId] : targetIds.filter((employeeId) => {
        const employee = assessmentDirectoryEmployees.find((candidate) => candidate.id === employeeId)
        return draft.scope === 'Tim' ? employee?.teamId === targetId : employee?.departmentId === targetId
      })
      const reviewers = snapshot.scope === 'Individu'
        ? [getKpiReviewerId(draft, targetId)].filter((id) => id && id !== targetId).map((id) => assessmentDirectoryEmployees.find((person) => person.id === id)).filter((person): person is AssessmentEmployee => Boolean(person))
        : targetEmployeeIds.flatMap((employeeId) => [getKpiReviewerId(draft, employeeId)].filter((id) => id && id !== employeeId).map((id) => assessmentDirectoryEmployees.find((person) => person.id === id)).filter((person): person is AssessmentEmployee => Boolean(person)))
      const reviewerGroup: ReviewerGroup = { id: `${draft.id}-KPI-REVIEWER`, kind: 'Manajer', label: 'Penilai KPI', reviewersByTarget: {} }
      for (const reviewer of [...new Map(reviewers.map((person) => [person.id, person])).values()]) {
        tasks.push({
          id: `${draft.id}-TASK-${tasks.length + 1}`, targetId, reviewerId: reviewer.id, reviewerGroupId: reviewerGroup.id,
          reviewerGroupLabel: 'Penilai KPI', reviewerGroupKind: reviewerGroup.kind,
          assessmentTemplateId: selection.templateId, assessmentTemplateName: snapshot.name, assessmentTemplateWeight: selection.weight,
          assessmentTemplateSnapshot: JSON.parse(JSON.stringify(assessmentSnapshot)) as AssessmentTemplate,
          templateId: formSnapshot.id, templateSnapshot: JSON.parse(JSON.stringify(formSnapshot)) as PerformanceFormTemplate,
          formWeight: 100, taskPurpose: 'KPI actual assessment', countsTowardScore: false, suppliesVerifiedActuals: true,
          kpiTemplateSnapshot: JSON.parse(JSON.stringify(kpiTemplateSnapshot)) as KpiTemplateSnapshot, dueDate: draft.deadline,
          reviewerLink: { token: createReviewerLinkToken(), deliveryStatus: 'Terkirim (simulasi)' },
          status: 'Menunggu', responses: {},
        })
      }
    }
  }
  return tasks
}

export const hasRatingQuestions = (template: PerformanceFormTemplate) => template.sections.some((section) => section.questions.some((question) => (question.type ?? 'rating') === 'rating'))

/** This workspace has no company-level rating/grade configuration source yet. */
export type CompanyRatingConfiguration = PerformanceScoringConfiguration
export const companyRatingConfiguration: CompanyRatingConfiguration | null = null

export const formatAssessmentDate = (value: string) => value
  ? new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${value}T00:00:00`))
  : '—'

export const taskIsComplete = (status: AssessmentTask['status']) => status === 'Terkirim' || status === 'Terverifikasi'
export const taskIsOverdue = (deadline: string, status: AssessmentTask['status']) => !taskIsComplete(status) && Boolean(deadline) && deadline < new Date().toISOString().slice(0, 10)

export type ReviewerAssignmentIssue = { targetId?: string; groupId?: string; targetName?: string; groupLabel: string; message: string }
export const KPI_REVIEWER_GROUP_ID = 'assessment-kpi-reviewer'

export const getReviewerAssignmentIssues = (draft: AssessmentDraft): ReviewerAssignmentIssue[] => {
  const targetIds = getTargetsForDraft(draft)
  const issues: ReviewerAssignmentIssue[] = []
  const requiresKpiReviewer = hasKpiReviewerRequirement(draft)
  if (!draft.reviewerGroups.length && !requiresKpiReviewer) return [{ groupLabel: 'Kelompok penilai', message: 'Pilih minimal satu kelompok penilai.' }]
  for (const group of draft.reviewerGroups) {
    if (group.kind === 'Kustom' && !group.label.trim()) issues.push({ groupId: group.id, groupLabel: group.label, message: 'Isi nama kelompok penilai Kustom.' })
  }
  for (const targetId of targetIds) {
    const targetName = assessmentDirectoryEmployees.find((person) => person.id === targetId)?.name ?? targetId
    const used = new Map<string, ReviewerGroup>()
    for (const group of draft.reviewerGroups) {
      const reviewers = getEligibleReviewers(targetId, group)
      if (!reviewers.length) issues.push({ targetId, groupId: group.id, targetName, groupLabel: group.label, message: `${group.label}: belum ada penilai untuk ${targetName}.` })
      for (const reviewer of reviewers) {
        if (reviewer.id === targetId && group.kind !== 'Diri sendiri') issues.push({ targetId, groupId: group.id, targetName, groupLabel: group.label, message: `${reviewer.name} tidak dapat menilai dirinya sendiri untuk kelompok ${group.label}.` })
        if (group.kind === 'Rekan lintas divisi' && reviewer.divisionId === assessmentDirectoryEmployees.find((person) => person.id === targetId)?.divisionId) issues.push({ targetId, groupId: group.id, targetName, groupLabel: group.label, message: `${reviewer.name} harus berasal dari divisi berbeda untuk target ${targetName}.` })
        if (used.has(reviewer.id)) issues.push({ targetId, groupId: group.id, targetName, groupLabel: group.label, message: `${reviewer.name} terpilih lebih dari sekali untuk ${targetName}.` })
        used.set(reviewer.id, group)
      }
    }
    if (requiresKpiReviewer) {
      const reviewerId = getKpiReviewerId(draft, targetId)
      const reviewer = assessmentDirectoryEmployees.find((person) => person.id === reviewerId)
      const target = assessmentDirectoryEmployees.find((person) => person.id === targetId)
      if (!reviewer) issues.push({ targetId, groupId: KPI_REVIEWER_GROUP_ID, targetName, groupLabel: 'Penilai KPI', message: `${targetName}: pilih Penilai KPI untuk mengisi aktual dan bukti.` })
      else if (reviewer.id === targetId) issues.push({ targetId, groupId: KPI_REVIEWER_GROUP_ID, targetName, groupLabel: 'Penilai KPI', message: `${targetName}: karyawan yang dinilai tidak dapat menjadi Penilai KPI untuk dirinya sendiri.` })
    }
  }
  return issues.filter((issue, index) => issues.findIndex((candidate) => candidate.message === issue.message) === index)
}

export const validateAssessmentAssignments = (draft: AssessmentDraft): string[] => {
  const errors = getTargetsForDraft(draft).length ? [] : ['Pilih minimal satu karyawan, tim, atau departemen sebagai target.']
  errors.push(...getReviewerAssignmentIssues(draft).map((issue) => issue.message))
  return [...new Set(errors)]
}

