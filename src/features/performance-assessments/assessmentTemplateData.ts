import type { PerformanceFormTemplate } from '../performance-forms/types'
import type { AssessmentTemplate, ReviewerGroup } from './types'
import type { PerformanceScoringConfiguration } from './scoring'
import { defaultPerformanceScoringConfiguration } from './scoring'

const demoTemplates: Array<Pick<AssessmentTemplate, 'id' | 'name' | 'description' | 'status' | 'updatedAt' | 'reviewerGroups' | 'componentType' | 'kpiIndicators' | 'kpiVerificationReviewerKind'>> = [
  { id: 'AT-DEMO-001', name: 'Ulasan 360 Derajat', description: 'Refleksi kontribusi dari manajer dan rekan kerja.', componentType: '360 Review', status: 'Aktif', updatedAt: '2026-10-20', reviewerGroups: [{ id: 'ATG-001-MGR', kind: 'Manajer', label: 'Manajer', weight: 60, forms: [{ formId: 'PF-2026-001', weight: 100 }] }, { id: 'ATG-001-PEER', kind: 'Rekan kerja', label: 'Rekan kerja', weight: 40, forms: [{ formId: 'PF-2026-001', weight: 100 }] }] },
  { id: 'AT-DEMO-002', name: 'Tinjauan Rekan Proyek', description: 'Masukan rekan yang bekerja bersama pada proyek atau sasaran lintas fungsi.', componentType: '360 Review', status: 'Aktif', updatedAt: '2026-10-18', reviewerGroups: [{ id: 'ATG-002-PEER', kind: 'Rekan kerja', label: 'Rekan kerja', weight: 100, forms: [{ formId: 'PF-2026-001', weight: 100 }] }] },
  { id: 'AT-DEMO-003', name: 'Refleksi Kinerja Mandiri', description: 'Panduan bagi karyawan untuk merangkum kontribusi dan peluang pengembangan.', componentType: 'Self-assessment', status: 'Aktif', updatedAt: '2026-10-15', reviewerGroups: [{ id: 'ATG-003-SELF', kind: 'Diri sendiri', label: 'Diri sendiri', weight: 100, forms: [{ formId: 'PF-2026-002', weight: 100 }] }] },
  { id: 'AT-DEMO-004', name: 'Evaluasi Manajer Langsung', description: 'Tinjauan kinerja dan perilaku kerja berdasarkan observasi manajer.', componentType: '360 Review', status: 'Aktif', updatedAt: '2026-10-12', reviewerGroups: [{ id: 'ATG-004-MGR', kind: 'Manajer', label: 'Manajer', weight: 100, forms: [{ formId: 'PF-2026-001', weight: 100 }] }] },
  { id: 'AT-DEMO-005', name: 'Pengembangan Kepemimpinan', description: 'Masukan pengembangan dari bawahan langsung.', componentType: '360 Review', status: 'Draft', updatedAt: '2026-10-09', reviewerGroups: [{ id: 'ATG-005-REPORT', kind: 'Bawahan langsung', label: 'Bawahan langsung', weight: 100, forms: [{ formId: 'PF-2026-001', weight: 100 }] }] },
  { id: 'AT-DEMO-360-COLLAB', name: '360 Review — Perilaku & Kolaborasi', description: 'Form berbeda untuk Peer, Manager/Head, HR, dan BoD.', componentType: '360 Review', status: 'Aktif', updatedAt: '2026-10-22', reviewerGroups: [
    { id: 'ATG-360-PEER', kind: 'Rekan kerja', label: 'Peer', weight: 40, forms: [{ formId: 'PF-DEMO-360-PEER', weight: 100 }] },
    { id: 'ATG-360-HEAD', kind: 'Manajer', label: 'Manager / Head', weight: 30, forms: [{ formId: 'PF-DEMO-360-HEAD', weight: 100 }] },
    { id: 'ATG-360-HR', kind: 'HR', label: 'HR', weight: 20, forms: [{ formId: 'PF-DEMO-360-HR', weight: 100 }] },
    { id: 'ATG-360-BOD', kind: 'Direksi', label: 'BoD', weight: 10, forms: [{ formId: 'PF-DEMO-360-BOD', weight: 100 }] },
  ] },
  { id: 'AT-DEMO-SELF-COMPONENT', name: 'Self-assessment', description: 'Refleksi kinerja dan tujuan pengembangan yang diisi karyawan.', componentType: 'Self-assessment', status: 'Aktif', updatedAt: '2026-10-22', reviewerGroups: [{ id: 'ATG-SELF-COMP', kind: 'Diri sendiri', label: 'Diri sendiri', weight: 100, forms: [{ formId: 'PF-2026-002', weight: 100 }] }] },
]

/** Safe one-to-one migration for legacy KPI indicators into the shared Performance Form model. */
export const createLegacyKpiPerformanceForm = (template: AssessmentTemplate): PerformanceFormTemplate | null => {
  const indicators = template.kpiIndicators ?? []
  if (!indicators.length || indicators.some((item) => !item.id || !item.name.trim() || !item.unit.trim() || !Number.isFinite(Number(item.target)) || !Number.isFinite(item.weight) || !['Lebih tinggi lebih baik', 'Lebih rendah lebih baik', 'Rentang target'].includes(item.direction) || item.direction === 'Rentang target' && (!Number.isFinite(Number(item.targetMax)) || Number(item.targetMax) < Number(item.target))) || indicators.reduce((sum, item) => sum + item.weight, 0) !== 100) return null
  return {
    id: `PF-MIGRATED-${template.id}-V${template.version ?? 1}`,
    title: template.name,
    description: `${template.description} Struktur KPI dimigrasikan dari template versi ${template.version ?? 1}.`,
    assessmentType: 'KPI', assessmentFocus: 'Pencapaian KPI atau sasaran', reviewers: ['Diri sendiri'], status: template.status === 'Aktif' ? 'Aktif' : 'Draft', updatedAt: template.updatedAt,
    sections: [{ id: `SEC-MIGRATED-${template.id}`, title: 'Metrik KPI', description: 'Karyawan melaporkan aktual dan bukti; Manager / Head memverifikasi hasil.', questions: indicators.map((item) => ({ id: item.id, title: item.name, guidance: `Arah hasil: ${item.direction}.`, type: 'kpi' as const, required: true, weight: item.weight, targetValue: Number(item.target), kpiUnit: item.unit, kpiDirection: item.direction === 'Lebih rendah lebih baik' ? 'Lower is better' as const : item.direction === 'Rentang target' ? 'Target range' as const : 'Higher is better' as const, kpiTargetMode: 'Fixed' as const, ...(item.targetMax ? { kpiTargetMax: Number(item.targetMax) } : {}), kpiEvidenceRequired: item.evidenceRequired })) }],
  }
}

const legacyCycleTemplateIds = new Set(['AT-DEMO-001', 'AT-DEMO-003', 'AT-DEMO-360-COLLAB'])

/** Old template snapshots remain available only to seed their existing assessment-cycle snapshots. */
export const createAssessmentCycleTemplateDemoData = (forms: PerformanceFormTemplate[]): AssessmentTemplate[] => demoTemplates
  .filter((template) => legacyCycleTemplateIds.has(template.id))
  .map((template) => ({
    ...template,
    componentType: template.componentType ?? '360 Review',
    version: 1,
    kpiIndicators: [],
    kpiVerificationReviewerKind: 'Manajer',
    reviewerGroups: template.reviewerGroups.map((group) => ({
      ...group,
      weight: group.weight ?? (template.reviewerGroups.length === 1 ? 100 : 0),
      forms: group.forms.filter((assignment) => forms.some((form) => form.id === assignment.formId)),
    })),
    scoringConfigurationSnapshot: JSON.parse(JSON.stringify(defaultPerformanceScoringConfiguration)) as PerformanceScoringConfiguration,
  }))

const demoTemplateNames = [
  'Evaluasi Kinerja Semester', 'Tinjauan Kontribusi Tim', 'Ulasan Kolaborasi Proyek', 'Evaluasi Kompetensi Peran',
  'Tinjauan Kinerja Kuartalan', 'Evaluasi Kepemimpinan', 'Tinjauan Pengembangan Profesional', 'Evaluasi Masa Percobaan',
  'Tinjauan Pencapaian Sasaran', 'Evaluasi Kualitas Layanan', 'Ulasan Efektivitas Operasional', 'Tinjauan Kinerja Lintas Fungsi',
  'Evaluasi Perilaku dan Kolaborasi', 'Tinjauan Kesiapan Peran', 'Evaluasi Dampak Kontribusi', 'Refleksi Kinerja Mandiri',
  'Tinjauan Pengalaman Pelanggan', 'Evaluasi Akuntabilitas', 'Ulasan Kinerja dan Potensi', 'Tinjauan Target dan Hasil',
  'Evaluasi Kemampuan Adaptasi', 'Tinjauan Kinerja Divisi', 'Evaluasi Komunikasi dan Kerja Sama', 'Refleksi Pencapaian Periode',
  'Tinjauan Kualitas Eksekusi',
]
const demoTemplateContexts = [
  'Menilai pencapaian sasaran, kualitas hasil, dan konsistensi kontribusi selama periode berjalan.',
  'Mengumpulkan masukan terstruktur tentang kolaborasi, komunikasi, serta dukungan terhadap prioritas tim.',
  'Membantu atasan dan rekan kerja meninjau perilaku kerja berdasarkan contoh yang dapat diamati.',
  'Meninjau kompetensi inti, tanggung jawab peran, dan area pengembangan yang relevan untuk siklus berikutnya.',
  'Menyediakan refleksi karyawan dan umpan balik lintas kelompok untuk mendukung percakapan kinerja yang seimbang.',
]
const demoGroupKinds: ReviewerGroup['kind'][] = ['Manajer', 'Rekan kerja', 'Rekan lintas divisi', 'Bawahan langsung', 'HR', 'Direksi', 'Kustom']
const demoGroupLabels: Partial<Record<ReviewerGroup['kind'], string>> = { Manajer: 'Manager / Head', 'Rekan kerja': 'Peer', 'Rekan lintas divisi': 'Rekan lintas divisi', 'Bawahan langsung': 'Direct reports', Direksi: 'BoD', HR: 'HR' }
const demoFormChoices: Record<ReviewerGroup['kind'], string[]> = {
  'Diri sendiri': ['PF-DEMO-ALTA-SELF', 'PF-2026-001'],
  Manajer: ['PF-DEMO-360-HEAD', 'PF-DEMO-ALTA-360-MANAGER', 'PF-2026-001'],
  'Rekan kerja': ['PF-DEMO-360-PEER', 'PF-DEMO-ALTA-360-PEER', 'PF-2026-001'],
  'Rekan lintas divisi': ['PF-DEMO-003'],
  'Bawahan langsung': ['PF-DEMO-003'],
  HR: ['PF-DEMO-360-HR', 'PF-DEMO-ALTA-360-HR'],
  Direksi: ['PF-DEMO-360-BOD', 'PF-DEMO-ALTA-360-BOD'],
  Kustom: ['PF-DEMO-003'],
}
const makeShuffledStatuses = (): AssessmentTemplate['status'][] => {
  const statuses: AssessmentTemplate['status'][] = [
    ...Array.from({ length: 20 }, () => 'Aktif' as const),
    ...Array.from({ length: 15 }, () => 'Draft' as const),
    ...Array.from({ length: 15 }, () => 'Nonaktif' as const),
  ]
  // Deterministic shuffle keeps the source ordering mixed on every app start.
  let seed = 20261110
  for (let index = statuses.length - 1; index > 0; index -= 1) {
    seed = (seed * 9301 + 49297) % 233280
    const swapIndex = Math.floor(seed / 233280 * (index + 1))
    ;[statuses[index], statuses[swapIndex]] = [statuses[swapIndex], statuses[index]]
  }
  return statuses
}

const splitWeight = (total: number, parts: number) => {
  const weights = Array.from({ length: parts }, () => Math.floor(total / parts))
  for (let index = 0; index < total % parts; index += 1) weights[index] += 1
  return weights
}

const createCurrentDemoTemplates = (forms: PerformanceFormTemplate[]): AssessmentTemplate[] => {
  const usableFormIds = new Set(forms.filter((form) => form.status === 'Aktif' && form.sections.some((section) => section.questions.length > 0)).map((form) => form.id))
  const groupPatterns: ReviewerGroup['kind'][][] = [
    ['Manajer'], ['Rekan kerja'], ['Manajer', 'Rekan kerja'], ['Manajer', 'Rekan kerja', 'HR'],
    ['Manajer', 'Rekan kerja', 'Direksi'], ['Rekan lintas divisi', 'Manajer'], ['Bawahan langsung', 'Manajer'],
    ['Manajer', 'Rekan kerja', 'HR', 'Direksi'], ['Kustom', 'Manajer'], ['HR', 'Rekan kerja'],
  ]
  const statuses = makeShuffledStatuses()
  const templates = Array.from({ length: 50 }, (_, index): AssessmentTemplate => {
    const selfAssessment = index % 5 === 4
    const componentType: AssessmentTemplate['componentType'] = selfAssessment ? 'Self-assessment' : '360 Review'
    const id = `AT-DEMO-2026-${String(index + 1).padStart(3, '0')}`
    const topicIndex = (index * 7 + Math.floor(index / 5)) % demoTemplateNames.length
    const name = `${demoTemplateNames[topicIndex]} ${['2026', 'H1 2026', 'Q3 2026', 'untuk Tim', 'untuk Karyawan'][index % 5]}${index >= 25 ? ` · ${Math.floor(index / 25) + 1}` : ''}`
    const reviewerKinds = selfAssessment ? ['Diri sendiri' as const] : groupPatterns[Math.floor(index / 5) % groupPatterns.length]
    const reviewerWeights = splitWeight(100, reviewerKinds.length)
    const reviewerGroups = reviewerKinds.map((kind, groupIndex) => {
      const availableForms = demoFormChoices[kind].filter((formId) => usableFormIds.has(formId))
      if (!availableForms.length) throw new Error(`No active demo form is available for reviewer group ${kind}.`)
      const chosenFormIds = availableForms.length > 1 && (index + groupIndex) % 3 === 0 ? availableForms.slice(0, 2) : [availableForms[(index + groupIndex) % availableForms.length]]
      const formWeights = splitWeight(100, chosenFormIds.length)
      const label = kind === 'Kustom' ? ['Mitra proyek', 'Pemangku kepentingan', 'Kolaborator utama'][index % 3] : demoGroupLabels[kind] ?? kind
      return {
        id: `ATG-${id}-${groupIndex + 1}`,
        kind,
        label,
        weight: reviewerWeights[groupIndex],
        forms: chosenFormIds.map((formId, formIndex) => ({ formId, weight: formWeights[formIndex] })),
      }
    })
    return {
      id,
      name,
      description: `${demoTemplateContexts[index % demoTemplateContexts.length]} Paket ini ditujukan untuk ${selfAssessment ? 'refleksi karyawan atas' : 'peninjauan bersama atas'} kinerja dan pengembangan pada siklus ${['semester pertama', 'semester kedua', 'kuartal berjalan', 'evaluasi tahunan', 'periode kontrak'][index % 5]}.`,
      componentType,
      version: 1,
      reviewerGroups,
      scoringConfigurationSnapshot: JSON.parse(JSON.stringify(defaultPerformanceScoringConfiguration)) as PerformanceScoringConfiguration,
      status: statuses[index],
      updatedAt: `2026-${String(6 + index % 5).padStart(2, '0')}-${String(5 + (index * 3) % 23).padStart(2, '0')}`,
    }
  })

  const ids = new Set(templates.map((template) => template.id))
  if (templates.length !== 50 || ids.size !== 50) throw new Error('Performance Template demo data must contain exactly 50 unique records.')
  const statusCounts = templates.reduce((counts, template) => ({ ...counts, [template.status]: counts[template.status] + 1 }), { Draft: 0, Aktif: 0, Nonaktif: 0 })
  if (statusCounts.Draft !== 15 || statusCounts.Aktif !== 20 || statusCounts.Nonaktif !== 15) throw new Error('Performance Template demo data has an invalid status distribution.')
  for (const template of templates) {
    if (template.componentType !== '360 Review' && template.componentType !== 'Self-assessment') throw new Error(`Unsupported demo component type in ${template.id}.`)
    if (!template.reviewerGroups.length || template.reviewerGroups.reduce((sum, group) => sum + (group.weight ?? 0), 0) !== 100) throw new Error(`Reviewer-group weights are invalid in ${template.id}.`)
    if (template.componentType === 'Self-assessment' && (template.reviewerGroups.length !== 1 || template.reviewerGroups[0].kind !== 'Diri sendiri')) throw new Error(`Self-assessment reviewer groups are invalid in ${template.id}.`)
    for (const group of template.reviewerGroups) {
      if (!group.forms.length || group.forms.reduce((sum, assignment) => sum + assignment.weight, 0) !== 100 || group.forms.some((assignment) => !usableFormIds.has(assignment.formId))) throw new Error(`Form references or weights are invalid in ${template.id}/${group.label}.`)
    }
  }
  return templates
}

/** Current list seed. Legacy v1 templates are kept only as cycle snapshot fixtures above. */
export const createAssessmentTemplateDemoData = (forms: PerformanceFormTemplate[]): AssessmentTemplate[] => createCurrentDemoTemplates(forms)

export const createAssessmentTemplate = (scoringConfiguration: PerformanceScoringConfiguration = defaultPerformanceScoringConfiguration): AssessmentTemplate => ({
  id: `AT-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
  name: '', description: '', componentType: '360 Review', version: 1, reviewerGroups: [], status: 'Draft', updatedAt: new Date().toISOString().slice(0, 10), kpiIndicators: [], kpiVerificationReviewerKind: 'Manajer',
  scoringConfigurationSnapshot: JSON.parse(JSON.stringify(scoringConfiguration)) as PerformanceScoringConfiguration,
})

export const migrateAssessmentTemplate = (template: AssessmentTemplate, forms: PerformanceFormTemplate[] = []): AssessmentTemplate => {
  const oldPurpose = template.purpose ? String(template.purpose) : ''
  const reviewerGroups = template.reviewerGroups.map((group) => {
    const normalized = group.kind === 'Kustom' && group.label.toLocaleLowerCase('id-ID') === 'hr' ? { ...group, kind: 'HR' as const, label: 'HR' } : group
    return template.componentType === 'KPI' ? normalized : { ...normalized, forms: normalized.forms.map((assignment) => ({ ...assignment, questionIds: undefined })) }
  })
  const onlySelf = reviewerGroups.length > 0 && reviewerGroups.every((group) => group.kind === 'Diri sendiri')
  const hasReviewerConfiguration = reviewerGroups.some((group) => group.forms.length > 0)
  const inferredComponentType = onlySelf ? 'Self-assessment' as const : hasReviewerConfiguration ? '360 Review' as const : '360 Review' as const
  const legacyKpiForm = template.componentType === 'KPI' ? createLegacyKpiPerformanceForm(template) : null
  const migratedKpiGroup = legacyKpiForm ? [{ id: `ATG-${template.id}-SELF`, kind: 'Diri sendiri' as const, label: 'Diri sendiri', weight: 100, forms: [{ formId: legacyKpiForm.id, weight: 100, questionIds: legacyKpiForm.sections.flatMap((section) => section.questions.map((question) => question.id)) }] }] : undefined
  return {
    ...template,
    componentType: template.componentType ?? inferredComponentType,
    version: template.version ?? 1,
    ...(!template.componentType ? { legacyComponentTypeReviewRequired: !onlySelf && !hasReviewerConfiguration } : {}),
    kpiIndicators: template.kpiIndicators ?? [],
    kpiVerificationReviewerKind: template.kpiVerificationReviewerKind ?? 'Manajer',
    reviewerGroups: template.componentType === 'KPI' && !reviewerGroups.length && migratedKpiGroup ? migratedKpiGroup : reviewerGroups,
    ...(template.componentType === 'KPI' && template.kpiIndicators?.length && !legacyKpiForm ? { legacyKpiMigrationIssue: 'Sebagian data indikator tidak dapat dimigrasikan otomatis dengan aman. Nilai lama dipertahankan; tinjau nama, unit, target, arah, rentang target, dan total bobotnya sebelum membuat ulang form KPI.' } : {}),
    ...(oldPurpose ? { legacyPurpose: template.legacyPurpose ?? oldPurpose } : {}),
  }
}

export const createAssessmentTemplateReviewerGroup = (kind: ReviewerGroup['kind']) => ({
  id: `ATG-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  kind, label: kind, weight: 0, forms: [] as Array<{ formId: string; weight: number }>,
})

export const getTemplateGroupFormWeightTotal = (group: AssessmentTemplate['reviewerGroups'][number]) => group.forms.reduce((sum, form) => sum + form.weight, 0)
export const getTemplateReviewerWeightTotal = (template: AssessmentTemplate) => template.reviewerGroups.reduce((sum, group) => sum + (group.weight ?? 0), 0)
export const getTemplateFormWeightIssues = (template: AssessmentTemplate) => {
  const legacyForms = template.reviewerGroups.flatMap((group) => group.forms)
  const legacyTemplateWeighting = template.reviewerGroups.every((group) => group.weight === undefined) && legacyForms.length > 0 && legacyForms.every((form) => Number.isFinite(form.weight) && form.weight >= 0 && form.weight <= 100) && legacyForms.reduce((sum, form) => sum + form.weight, 0) === 100
  if (legacyTemplateWeighting) return []
  return template.reviewerGroups.flatMap((group) => {
  const total = getTemplateGroupFormWeightTotal(group)
  if (template.componentType === 'KPI' && group.forms.some((form) => form.questionIds?.length === 0)) return [`${group.label}: pilih minimal satu aspek untuk setiap form.`]
  if (group.forms.some((form) => !Number.isFinite(form.weight) || form.weight < 0 || form.weight > 100)) return [`${group.label}: setiap bobot form harus berada di rentang 0–100%.`]
  return group.forms.length && total !== 100 ? [`${group.label}: total bobot form harus 100% (saat ini ${total}%).`] : group.forms.length ? [] : [`${group.label}: pilih minimal satu form.`]
  })
}
export const getTemplateReviewerWeightIssues = (template: AssessmentTemplate) => {
  if (template.reviewerGroups.every((group) => group.weight === undefined)) return template.reviewerGroups.flatMap((group) => group.forms).reduce((sum, form) => sum + form.weight, 0) === 100 ? [] : [`Total bobot kelompok penilai harus 100% (saat ini ${getTemplateReviewerWeightTotal(template)}%).`]
  if (template.reviewerGroups.some((group) => !Number.isFinite(group.weight) || (group.weight ?? 0) < 0 || (group.weight ?? 0) > 100)) return ['Setiap bobot kelompok reviewer harus berada di rentang 0–100%.']
  return getTemplateReviewerWeightTotal(template) === 100 ? [] : [`Total bobot kelompok penilai harus 100% (saat ini ${getTemplateReviewerWeightTotal(template)}%).`]
}

export const getKpiIndicatorTotal = (template: AssessmentTemplate) => (template.kpiIndicators ?? []).reduce((sum, indicator) => sum + indicator.weight, 0)
export const getKpiIndicatorIssues = (template: AssessmentTemplate) => {
  const indicators = template.kpiIndicators ?? []
  if (!indicators.length) return ['Tambahkan minimal satu indikator KPI.']
  if (indicators.some((indicator) => !indicator.name.trim() || !indicator.unit.trim() || !indicator.target.trim())) return ['Lengkapi nama, unit, dan target setiap indikator KPI.']
  if (indicators.some((indicator) => !Number.isFinite(Number(indicator.target)))) return ['Target setiap indikator KPI harus berupa angka.']
  if (indicators.some((indicator) => indicator.direction === 'Rentang target' && (!Number.isFinite(Number(indicator.targetMax)) || Number(indicator.targetMax) < Number(indicator.target)))) return ['Rentang target KPI harus memiliki batas atas numerik yang sama dengan atau lebih besar dari batas bawah.']
  if (indicators.some((indicator) => !Number.isFinite(indicator.weight) || indicator.weight < 0 || indicator.weight > 100)) return ['Bobot setiap indikator KPI harus berada pada rentang 0–100%.']
  const total = getKpiIndicatorTotal(template)
  return total === 100 ? [] : [`Total bobot indikator KPI harus 100% (saat ini ${total}%).`]
}

export const getUsablePerformanceForms = (forms: PerformanceFormTemplate[]) => forms.filter((form) => form.status === 'Aktif' && form.sections.some((section) => section.questions.length > 0))
