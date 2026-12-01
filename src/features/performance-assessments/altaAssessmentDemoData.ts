import type { PerformanceFormTemplate, PerformanceQuestion } from '../performance-forms/types'
import type { AssessmentTemplate, ReviewerGroup } from './types'
import { defaultPerformanceScoringConfiguration } from './scoring'

/** Kept as a stable legacy route identifier; no assessment cycle is seeded for this ID. */
export const altaAssessmentDemoId = 'AS-DEMO-ALTA-2026'
export const altaDemoEmployee = {
  id: 'ALT-DEMO-001', name: 'Alta Waluyo', position: 'Customer Support Specialist',
  teamId: 'TEAM-SALES', departmentId: 'DEPT-COMMERCIAL', divisionId: 'DIV-BUSINESS', isDemo: true,
} as const

const question = (id: string, title: string, type: PerformanceQuestion['type'], weight?: number): PerformanceQuestion => ({ id, title, guidance: '', type, required: true, ...(weight === undefined ? {} : { weight }) })
const reviewerForms: Array<{ kind: ReviewerGroup['kind']; label: string; formId: string }> = [
  { kind: 'Rekan kerja', label: 'Peer', formId: 'PF-DEMO-ALTA-360-PEER' },
  { kind: 'Manajer', label: 'Atasan/Manager', formId: 'PF-DEMO-ALTA-360-MANAGER' },
  { kind: 'HR', label: 'HR', formId: 'PF-DEMO-ALTA-360-HR' },
  { kind: 'Direksi', label: 'BoD', formId: 'PF-DEMO-ALTA-360-BOD' },
]

/** Existing question-based demo forms remain available unchanged. */
export const altaAssessmentDemoForms: PerformanceFormTemplate[] = [
  ...reviewerForms.map((group): PerformanceFormTemplate => ({
    id: group.formId, title: `360 Review — ${group.label}`, description: `Form khusus untuk kelompok reviewer ${group.label}.`,
    assessmentType: '360 Review', assessmentFocus: 'Perilaku kerja', reviewers: [group.label],
    sections: [{ id: `${group.formId}-SECTION`, title: 'Perilaku dan kolaborasi', description: '', questions: [
      question(`${group.formId}-COLLAB`, 'Kolaborasi dan komunikasi', 'numeric', 50),
      question(`${group.formId}-ACCOUNTABILITY`, 'Akuntabilitas dan konsistensi', 'numeric', 50),
      question(`${group.formId}-FEEDBACK`, 'Umpan balik tertulis', 'text'),
    ] }], status: 'Aktif', updatedAt: '2026-10-01',
  })),
  {
    id: 'PF-DEMO-ALTA-SELF', title: 'Refleksi Kinerja Mandiri', description: 'Refleksi karyawan yang dinilai.',
    assessmentType: 'Self-assessment', assessmentFocus: 'Tujuan pengembangan', reviewers: ['Diri sendiri'],
    sections: [{ id: 'PF-DEMO-ALTA-SELF-SECTION', title: 'Kinerja dan refleksi', description: '', questions: [
      question('ALTA-SELF-CONTRIBUTION-SCORE', 'Pencapaian dan kontribusi', 'numeric', 50),
      question('ALTA-SELF-GROWTH-SCORE', 'Pembelajaran dan pengembangan', 'numeric', 50),
      question('ALTA-SELF-IMPACT', 'Apa kontribusi kerja yang paling berdampak selama periode ini?', 'text'),
      question('ALTA-SELF-IMPROVE', 'Apa area yang ingin Anda tingkatkan?', 'text'),
    ] }], status: 'Aktif', updatedAt: '2026-10-01',
  },
]

const configSnapshot = structuredClone(defaultPerformanceScoringConfiguration)
const formAssignment = (formId: string) => ({ formId, weight: 100, questionIds: altaAssessmentDemoForms.find((item) => item.id === formId)?.sections.flatMap((section) => section.questions.map((item) => item.id)) ?? [] })

/** Reusable question-based templates; legacy KPI result snapshots are no longer seeded. */
export const altaAssessmentDemoTemplates: AssessmentTemplate[] = [
  { id: 'AT-DEMO-ALTA-360', name: '360 Review — Perilaku & Kolaborasi', description: 'Paket 360 dengan form khusus dan pertanyaan berbeda untuk setiap kelompok reviewer.', componentType: '360 Review', version: 1, reviewerGroups: reviewerForms.map((group, index) => ({ id: `ATG-DEMO-ALTA-${group.kind}`, kind: group.kind, label: group.label, weight: [40, 30, 20, 10][index], forms: [formAssignment(group.formId)] })), scoringConfigurationSnapshot: structuredClone(configSnapshot), status: 'Aktif', updatedAt: '2026-10-01' },
  { id: 'AT-DEMO-ALTA-SELF', name: 'Refleksi Kinerja Mandiri', description: 'Refleksi pencapaian dan rencana pengembangan yang diisi karyawan.', componentType: 'Self-assessment', version: 1, reviewerGroups: [{ id: 'ATG-DEMO-ALTA-SELF', kind: 'Diri sendiri', label: 'Diri sendiri', weight: 100, forms: [formAssignment('PF-DEMO-ALTA-SELF')] }], scoringConfigurationSnapshot: structuredClone(configSnapshot), status: 'Aktif', updatedAt: '2026-10-01' },
]