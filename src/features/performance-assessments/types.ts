import type { PerformanceFormTemplate } from '../performance-forms/types'
import type { PerformanceScoringConfiguration } from './scoring'

export type AssessmentStatus = 'Draft' | 'Aktif' | 'Selesai' | 'Ditutup'
export type AssessmentScope = 'Individu' | 'Tim' | 'Departemen'
export type ReviewerKind = 'Diri sendiri' | 'Manajer' | 'Rekan kerja' | 'Rekan lintas divisi' | 'Bawahan langsung' | 'HR' | 'Direksi' | 'Kustom'
export type ReviewerGroup = {
  id: string
  kind: ReviewerKind
  label: string
  reviewersByTarget: Record<string, string[]>
}
export type AssessmentTemplatePurpose = 'Tinjauan kinerja berkala' | 'Tinjauan perpanjangan kontrak' | 'Tinjauan masa percobaan' | 'Tinjauan promosi' | 'Pengembangan karyawan' | 'Tinjauan peran atau jabatan' | 'Lainnya'
export type AssessmentComponentType = 'KPI' | '360 Review' | 'Self-assessment'
export type KpiDirection = 'Lebih tinggi lebih baik' | 'Lebih rendah lebih baik' | 'Rentang target'
export type KpiIndicator = { id: string; name: string; unit: string; target: string; targetMax?: string; direction: KpiDirection; evidenceRequired: boolean; weight: number }
export type KpiTemplateScope = 'Individu' | 'Kelompok'
export type KpiThreshold = { id: string; minimum: string; maximum: string; value: string }
export type KpiTemplateIndicator = { id: string; name: string; description: string; unit: string; direction: 'Lebih tinggi lebih baik' | 'Lebih rendah lebih baik'; weight: number; evidenceGuidance: string; valueHandling?: 'direct' | 'threshold'; thresholds?: KpiThreshold[] }
export type KpiTemplateSnapshot = { version: number; name: string; description: string; scope: KpiTemplateScope; indicators: KpiTemplateIndicator[] }
export type KpiTemplate = KpiTemplateSnapshot & { id: string; status: 'Draft' | 'Aktif' | 'Nonaktif'; updatedAt: string; versionHistory: KpiTemplateSnapshot[] }
export type KpiTemplateSelection = { templateId: string; weight: number; snapshot: KpiTemplateSnapshot }
export type AssessmentTemplateVersionSnapshot = {
  version: number
  savedAt: string
  name: string
  description: string
  purpose?: AssessmentTemplatePurpose
  purposeOther?: string
  componentType?: AssessmentComponentType
  /** Legacy template-level focus retained in historical snapshots. New templates use form focus. */
  assessmentFocus?: string
  assessmentFocusOther?: string
  legacyPurpose?: string
  legacyComponentTypeReviewRequired?: boolean
  reviewerGroups: Array<{ id: string; kind: ReviewerGroup['kind']; label: string; weight?: number; forms: Array<{ formId: string; weight: number; questionIds?: string[] }> }>
  legacyReviewerGroups?: AssessmentTemplate['reviewerGroups']
  kpiIndicators?: KpiIndicator[]
  kpiVerificationReviewerKind?: ReviewerGroup['kind']
  legacyKpiMigrationIssue?: string
  scoringConfigurationSnapshot?: PerformanceScoringConfiguration
  status: 'Draft' | 'Aktif' | 'Nonaktif'
}
export type AssessmentTemplate = {
  id: string
  name: string
  description: string
  /** Legacy field retained when reading old saved templates; cycle purpose belongs to the cycle. */
  purpose?: AssessmentTemplatePurpose
  purposeOther?: string
  /** Legacy template-level focus retained when reading older template records. */
  assessmentFocus?: string
  assessmentFocusOther?: string
  /** Keeps the source label visible while a legacy reviewer-style purpose is being migrated. */
  legacyPurpose?: string
  /** Version published for reuse. Older saved templates are migrated to version 1 on edit. */
  version?: number
  componentType?: AssessmentComponentType
  /** Flags legacy templates whose component type could not be inferred safely. */
  legacyComponentTypeReviewRequired?: boolean
  /** Legacy reviewer mappings retained when converting a mixed template into a KPI component. */
  legacyReviewerGroups?: AssessmentTemplate['reviewerGroups']
  kpiIndicators?: KpiIndicator[]
  kpiVerificationReviewerKind?: ReviewerGroup['kind']
  legacyKpiMigrationIssue?: string
  versionHistory?: AssessmentTemplateVersionSnapshot[]
  reviewerGroups: Array<{
    id: string
    kind: ReviewerGroup['kind']
    label: string
    /** Template-specific share of the template score for this reviewer group. */
    weight?: number
    forms: Array<{ formId: string; weight: number; questionIds?: string[] }>
  }>
  /** Company scoring rules captured when this template configuration is explicitly saved. */
  scoringConfigurationSnapshot?: PerformanceScoringConfiguration
  status: 'Draft' | 'Aktif' | 'Nonaktif'
  updatedAt: string
}
export type AssessmentTemplateSelection = {
  templateId: string
  weight: number
  snapshot: AssessmentTemplate
}
/** KPI targets belong to an employee contract period and are snapshotted into the assessment. */
export type AssessmentKpiRecord = {
  id: string
  templateId?: string
  indicatorId?: string
  targetScope?: KpiTemplateScope
  targetId?: string
  employeeId: string
  contractId: string
  contractPeriodLabel: string
  contractStartDate: string
  contractEndDate: string
  actualsPeriodStart?: string
  actualsPeriodEnd?: string
  name: string
  description: string
  unit: string
  targetValue?: number
  actualValue?: number
  verifiedActualValue?: number
  direction: 'Lebih tinggi lebih baik' | 'Lebih rendah lebih baik'
  weight: number
  evidence: string
  verificationGuidance?: string
  verificationStatus: 'Menunggu verifikasi' | 'Terverifikasi'
  verifier?: string
  verificationTimestamp?: string
  verificationTaskId?: string
  verificationNote?: string
  enteredDuringAssessment?: boolean
  targetSource?: 'Rencana KPI' | 'Backfill saat setup'
  auditTrail: Array<{ actor: string; action: string; occurredAt: string }>
}
export type AssessmentDraft = {
  id: string
  name: string
  period: string
  purpose?: AssessmentTemplatePurpose
  /** Optional for compatibility with older cycles that stored the year in `period` or omitted it. */
  periodYear?: string
  /** Custom assessment period dates; kept separate from reviewer task scheduling dates. */
  performanceStartDate?: string
  performanceEndDate?: string
  startDate: string
  deadline: string
  scope: AssessmentScope
  description: string
  targetIds: string[]
  scopeUnitIds: string[]
  reviewerGroups: ReviewerGroup[]
  /** KPI entry assignee per target, separate from form reviewer groups. Missing keys use the direct-manager default. */
  kpiReviewerByTarget?: Record<string, string>
  assessmentTemplates: AssessmentTemplateSelection[]
  kpiTemplateSelections?: KpiTemplateSelection[]
  kpiRecordsByTarget?: Record<string, AssessmentKpiRecord[]>
  kpiRecordsByScope?: Record<string, AssessmentKpiRecord[]>
  kpiPeriodKey?: string
  /** Cycle-specific target values keyed by employee id, then KPI question id. */
  kpiTargetsByTarget?: Record<string, Record<string, number>>
}
export type TaskStatus = 'Menunggu' | 'Dalam Proses' | 'Terkirim' | 'Terverifikasi' | 'Dikembalikan'
export type TaskResponse = { text?: string; ratingLabel?: string; ratingScore?: number; numericValue?: number; evidence?: string; verifiedValue?: number; verificationNote?: string; discrepancyReason?: string }
export type SelfAssessmentHrEvaluation = {
  status: 'Draft' | 'Submitted'
  score?: number
  rationale?: string
  evaluatorName?: string
  savedAt?: string
  evaluatedAt?: string
}
export type AssessmentTask = {
  id: string
  cycleId?: string
  targetId: string
  reviewerId: string
  reviewerGroupId: string
  reviewerGroupLabel: string
  reviewerGroupKind: ReviewerGroup['kind']
  assessmentTemplateId: string
  assessmentTemplateName: string
  assessmentTemplateWeight: number
  assessmentTemplateSnapshot: AssessmentTemplate
  templateId: string
  templateSnapshot: PerformanceFormTemplate
  formWeight: number
  taskPurpose?: 'Assessment' | 'KPI actual submission' | 'KPI actual verification' | 'KPI actual assessment'
  countsTowardScore?: boolean
  suppliesVerifiedActuals?: boolean
  kpiTemplateSnapshot?: KpiTemplateSnapshot
  dueDate?: string
  lastSavedAt?: string
  status: TaskStatus
  responses: Record<string, TaskResponse>
  submittedAt?: string
  /** HR-only evaluation of a submitted text-only Self-assessment; employee responses remain unchanged. */
  selfAssessmentHrEvaluation?: SelfAssessmentHrEvaluation
  reviewerLink?: { token: string; deliveryStatus: 'Terkirim (simulasi)' }
  returnReason?: string
  responseHistory?: Array<{ responses: Record<string, TaskResponse>; reason: string; actor: string; occurredAt: string }>
}
export type AssessmentCycle = AssessmentDraft & {
  /** Version of the demo-only seed/migration applied to this cycle, when applicable. */
  demoDataVersion?: number
  status: AssessmentStatus
  tasks: AssessmentTask[]
  /** Future contract targets are kept apart from this completed cycle's KPI snapshot. */
  nextContractKpiTargets?: AssessmentKpiRecord[]
  kpiRecordsByScope?: Record<string, AssessmentKpiRecord[]>
  performanceStartDate?: string
  performanceEndDate?: string
  openedAt?: string
  publishedAt?: string
  ratingConfigurationSnapshot: PerformanceScoringConfiguration | null
  resultStatus?: 'Provisional' | 'Menunggu HR' | 'Final'
  releaseStatus?: 'Belum Dirilis' | 'Dirilis'
  hrRecommendation?: string
  hrDecisionNote?: string
  showResults?: boolean
  showComments?: boolean
  resultVersion?: number
  approvals?: Array<{ actor: string; action: 'Approved' | 'Returned' | 'Released' | 'Reopened'; reason?: string; occurredAt: string }>
  auditEvents?: Array<{ actor: string; action: string; detail?: string; occurredAt: string }>
  resultVersions?: Array<{ version: number; resultStatus: 'Final'; score: number | null; grade: string | null; taskSnapshot: AssessmentTask[]; approvedAt: string; releasedAt?: string }>
  createdAt: string
  updatedAt: string
}
export type KpiPeriodPlan = {
  id: string
  templateId: string
  templateSnapshot: KpiTemplateSnapshot
  scope: KpiTemplateScope
  targetId: string
  periodStartDate: string
  periodEndDate: string
  contractId?: string
  contractPeriodLabel?: string
  records: AssessmentKpiRecord[]
  updatedAt: string
}
