import { useEffect, useMemo, useRef, useState } from 'react'
import { ActionPopover, Button, Checkbox, ConfirmationDialog, EmptyState, FormField, ProgressStepper, RadioGroup, SelectField, Surface, TextAreaField, TextField } from '../../components/ui'
import { SharedDataTable } from '../../components/SharedDataTable'
import { ChevronDown, MoreHorizontal, Plus, Search, Trash2 } from 'lucide-react'
import type { PerformanceFormTemplate } from '../performance-forms/types'
import { reviewerKinds } from './assessmentData'
import { createAssessmentTemplate, createAssessmentTemplateReviewerGroup, getTemplateFormWeightIssues, getTemplateGroupFormWeightTotal, getTemplateReviewerWeightIssues, getTemplateReviewerWeightTotal, getUsablePerformanceForms, migrateAssessmentTemplate } from './assessmentTemplateData'
import type { AssessmentComponentType, AssessmentCycle, AssessmentTemplate, ReviewerGroup } from './types'
import type { PerformanceScoringConfiguration } from './scoring'
import { validatePerformanceScoringConfiguration } from './scoring'
import { ScoringConfigurationPanel } from './ScoringConfigurationPanel'

type Props = { templates: AssessmentTemplate[]; performanceForms: PerformanceFormTemplate[]; onChange: (templates: AssessmentTemplate[]) => void; onNavigate: (path: string, replace?: boolean) => void }
type ListProps = Props & { assessmentCycles?: AssessmentCycle[] }
const root = '/performa/template-penilaian'
const componentTypeOptions: AssessmentComponentType[] = ['360 Review', 'Self-assessment']
const reviewerKindLabels: Record<ReviewerGroup['kind'], string> = { 'Diri sendiri': 'Diri sendiri (Self)', 'Manajer': 'Manajer (Manager)', 'Rekan kerja': 'Rekan kerja (Peer)', 'Rekan lintas divisi': 'Rekan lintas divisi (Cross-functional peer)', 'Bawahan langsung': 'Bawahan langsung (Direct reports)', HR: 'HR', 'Direksi': 'Direksi (BoD)', Kustom: 'Kustom' }
const templateSteps = [{ id: 'info', label: 'Informasi Template' }, { id: 'groups', label: 'Kelompok Penilai dan Form' }, { id: 'scoring', label: 'Scoring dan Preview' }, { id: 'review', label: 'Tinjau dan Simpan' }]
const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T
const dateLabel = (date: string) => date ? new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${date}T00:00:00`)) : '—'

export function AssessmentTemplateListPage({ templates, performanceForms, assessmentCycles = [], onChange, onNavigate }: ListProps) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('Semua status')
  const [activeId, setActiveId] = useState<string | null>(null)
  const [selected, setSelected] = useState<AssessmentTemplate | null>(null)
  const [action, setAction] = useState<'delete' | 'activate' | 'deactivate' | null>(null)
  const actionRef = useRef<HTMLButtonElement>(null)
  const rows = useMemo(() => templates.map((item) => migrateAssessmentTemplate(item, performanceForms)).filter((item) => `${item.name} ${item.componentType ?? ''} ${item.description}`.toLocaleLowerCase('id-ID').includes(query.trim().toLocaleLowerCase('id-ID')) && (status === 'Semua status' || item.status === status)), [templates, performanceForms, query, status])
  const current = templates.find((item) => item.id === activeId)
  const selectedIsUsed = selected ? assessmentCycles.some((cycle) => cycle.assessmentTemplates.some((selection) => selection.templateId === selected.id || selection.snapshot.id === selected.id) || cycle.tasks.some((task) => task.assessmentTemplateId === selected.id || task.assessmentTemplateSnapshot.id === selected.id) || cycle.resultVersions?.some((version) => version.taskSnapshot.some((task) => task.assessmentTemplateId === selected.id || task.assessmentTemplateSnapshot.id === selected.id))) : false
  const confirmAction = () => {
    if (!selected || !action) return
    if (action === 'delete' && selectedIsUsed) onChange(templates.map((item) => item.id === selected.id ? { ...item, status: 'Nonaktif', updatedAt: new Date().toISOString().slice(0, 10) } : item))
    else if (action === 'delete') onChange(templates.filter((item) => item.id !== selected.id))
    else onChange(templates.map((item) => item.id === selected.id ? { ...item, status: action === 'activate' ? 'Aktif' : 'Nonaktif', updatedAt: new Date().toISOString().slice(0, 10) } : item))
    setSelected(null); setAction(null)
  }
  const rowActions = (item: AssessmentTemplate) => [
    { label: 'Edit template', onSelect: () => { setActiveId(null); onNavigate(`${root}/${encodeURIComponent(item.id)}/edit`) } },
    { label: item.status === 'Aktif' ? 'Nonaktifkan' : 'Aktifkan', onSelect: () => { setActiveId(null); setSelected(item); setAction(item.status === 'Aktif' ? 'deactivate' : 'activate') } },
    { label: 'Hapus template', icon: <Trash2 size={15} />, onSelect: () => { setActiveId(null); setSelected(item); setAction('delete') } },
  ]
  return <main className="content performance-content assessment-content">
    <div className="area-heading assessment-heading"><div><div className="eyebrow">PERFORMA</div><h1>Template Penilaian</h1><p>Kelola resep penilaian yang dapat digunakan kembali dalam berbagai siklus.</p></div></div>
    <Surface className="assessment-list-surface assessment-template-list-surface">
      <div className="assessment-toolbar"><TextField className="search-field" leading={<Search size={15} aria-hidden="true" />} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari nama, tipe komponen, atau fokus" aria-label="Cari template penilaian berdasarkan nama, tipe, atau fokus" /><SelectField searchable className="assessment-status-filter" value={status} options={['Semua status', 'Draft', 'Aktif', 'Nonaktif'].map((value) => ({ value, label: value }))} onValueChange={setStatus} ariaLabel="Filter status template" /><Button variant="primary" onClick={() => onNavigate(`${root}/new?step=1`)}><Plus size={16} />Buat Template Penilaian</Button></div>
      <SharedDataTable dataCount={rows.length} caption="Daftar template penilaian" initialPageSize={10} pageSizeOptions={[10, 20, 25]} resetKey={`${query}|${status}`} stickyActionColumn>
        <table className="assessment-table assessment-template-table assessment-performance-template-list-table"><colgroup><col style={{ width: '21%' }} /><col style={{ width: '18%' }} /><col style={{ width: '27%' }} /><col style={{ width: '13%' }} /><col style={{ width: '13%' }} /><col style={{ width: '8%' }} /></colgroup><thead><tr><th>Nama template</th><th>Tipe komponen</th><th>Form / penilai</th><th>Status</th><th>Diperbarui</th><th>Aksi</th></tr></thead><tbody>{rows.map((item) => <tr key={item.id}><td className="assessment-template-name-cell" tabIndex={0} title={`${item.name}\n${item.description}`} aria-label={`${item.name}. ${item.description}`}><strong>{item.name}</strong><small>{item.description}</small></td><td><strong>{item.componentType}</strong>{item.legacyComponentTypeReviewRequired && <small>Perlu konfirmasi tipe</small>}{item.legacyKpiMigrationIssue && <small>{item.legacyKpiMigrationIssue}</small>}{item.legacyPurpose && <small>Label lama disimpan: {item.legacyPurpose}</small>}{item.assessmentFocus && <small>Fokus template lama disimpan: {item.assessmentFocus}</small>}</td><td>{item.componentType === 'KPI' ? `Verifikasi: ${item.kpiVerificationReviewerKind ?? 'Manajer'}` : item.reviewerGroups.map((group) => group.label).join(', ') || 'Belum diatur'}</td><td><span className={`performance-status performance-status--${item.status === 'Aktif' ? 'active' : item.status === 'Draft' ? 'draft' : 'archived'}`}>{item.status}</span></td><td>{dateLabel(item.updatedAt)}</td><td><Button variant="icon" aria-label={`Aksi untuk ${item.name}`} aria-expanded={activeId === item.id} onClick={(event) => { actionRef.current = event.currentTarget; setActiveId(activeId === item.id ? null : item.id) }}><MoreHorizontal size={18} /></Button></td></tr>)}{!rows.length && <EmptyState asTableRow colSpan={6} title="Template tidak ditemukan" text={templates.length ? 'Ubah pencarian atau filter status.' : 'Buat template pertama untuk menggunakannya pada siklus penilaian.'} />}</tbody></table>
      </SharedDataTable>
      {current && <ActionPopover anchorRef={actionRef} actions={rowActions(current)} label={`Aksi template ${current.name}`} onClose={() => setActiveId(null)} />}
    </Surface>
    {selected && action && <div className="po-create-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) { setSelected(null); setAction(null) } }}><ConfirmationDialog icon={null} title={action === 'delete' ? `Hapus template ${selected.name}?` : `${action === 'activate' ? 'Aktifkan' : 'Nonaktifkan'} template ${selected.name}?`} description={action === 'delete' ? selectedIsUsed ? 'Template ini sudah digunakan dalam siklus. Template akan dinonaktifkan untuk siklus baru, sementara snapshot dan hasil historis tetap tersimpan.' : 'Template ini akan dihapus dari daftar dan tidak tersedia untuk siklus baru.' : 'Perubahan status berlaku untuk pemilihan template pada siklus baru.'} confirmLabel={action === 'delete' ? selectedIsUsed ? 'Nonaktifkan template' : 'Hapus template' : action === 'activate' ? 'Aktifkan template' : 'Nonaktifkan template'} cancelLabel="Batal" actionTone={action === 'delete' ? 'destructive' : 'primary'} onCancel={() => { setSelected(null); setAction(null) }} onClose={() => { setSelected(null); setAction(null) }} onConfirm={confirmAction} /></div>}
  </main>
}

type EditorProps = Props & { templateId?: string; routeStep?: number; scoringConfiguration: PerformanceScoringConfiguration; scoringConfigurationVersions: PerformanceScoringConfiguration[]; onSaveScoringConfiguration: (configuration: PerformanceScoringConfiguration) => void; canEditCompanyScoring: boolean }

export function AssessmentTemplateEditorPage({ templates, performanceForms, onChange, onNavigate, templateId, routeStep = 1, scoringConfiguration, scoringConfigurationVersions, onSaveScoringConfiguration, canEditCompanyScoring }: EditorProps) {
  const existing = templateId ? templates.find((item) => item.id === templateId) : undefined
  const [draft, setDraft] = useState<AssessmentTemplate>(() => existing ? migrateAssessmentTemplate(existing, performanceForms) : createAssessmentTemplate(scoringConfiguration))
  const [templateScoringConfiguration, setTemplateScoringConfiguration] = useState<PerformanceScoringConfiguration>(() => clone(existing?.scoringConfigurationSnapshot ?? scoringConfiguration))
  const [step, setStep] = useState(Math.max(1, Math.min(4, routeStep)))
  const [query, setQuery] = useState('')
  const [expandedReviewerGroupId, setExpandedReviewerGroupId] = useState<string | null>(() => existing?.reviewerGroups[0]?.id ?? null)
  const [activeFormPickerGroupId, setActiveFormPickerGroupId] = useState<string | null>(null)
  const formPickerRef = useRef<HTMLDivElement>(null)
  const [reviewerGroupTouched, setReviewerGroupTouched] = useState<Record<string, Partial<Record<'kind' | 'weight' | 'customLabel', boolean>>>>({})
  const [setupValidationAttempted, setSetupValidationAttempted] = useState(false)
  const [error, setError] = useState('')
  const usableForms = getUsablePerformanceForms(performanceForms)
  useEffect(() => {
    if (!activeFormPickerGroupId) return
    const frame = window.requestAnimationFrame(() => {
      const trigger = formPickerRef.current?.querySelector<HTMLButtonElement>('.field-select > button')
      if (trigger) { trigger.focus(); trigger.click() }
    })
    return () => window.cancelAnimationFrame(frame)
  }, [activeFormPickerGroupId])
  const displayForms = performanceForms.filter((form) => usableForms.some((item) => item.id === form.id) || draft.reviewerGroups.some((group) => group.forms.some((assignment) => assignment.formId === form.id)))
  const formWeightIssues = getTemplateFormWeightIssues(draft)
  const reviewerWeightIssues = getTemplateReviewerWeightIssues(draft)
  const selectedKpiQuestions = draft.reviewerGroups.flatMap((group) => group.forms.flatMap((assignment) => performanceForms.find((form) => form.id === assignment.formId)?.sections.flatMap((section) => section.questions.filter((question) => question.type === 'kpi' && (assignment.questionIds === undefined || assignment.questionIds.includes(question.id)))) ?? []))
  const kpiQuestionIssues = draft.componentType === 'KPI' ? [
    ...(!selectedKpiQuestions.length ? ['Pilih minimal satu Performance Form dengan pertanyaan KPI.'] : []),
    ...(selectedKpiQuestions.some((question) => !question.kpiUnit?.trim() || !question.kpiDirection || question.kpiTargetMode !== 'Per employee' && !Number.isFinite(question.targetValue) || !Number.isFinite(question.weight)) ? ['Lengkapi unit, arah, target, dan bobot semua pertanyaan KPI pada Performance Form.'] : []),
    ...(selectedKpiQuestions.length && selectedKpiQuestions.reduce((sum, question) => sum + (question.weight ?? 0), 0) !== 100 ? [`Total bobot pertanyaan KPI harus 100% (saat ini ${selectedKpiQuestions.reduce((sum, question) => sum + (question.weight ?? 0), 0)}%).`] : []),
  ] : []
  const templateScoringIssues = validatePerformanceScoringConfiguration(templateScoringConfiguration)
  const scoringStepIssues = [...reviewerWeightIssues, ...formWeightIssues, ...kpiQuestionIssues, ...templateScoringIssues]
  const scoringStepValid = scoringStepIssues.length === 0
  const selectedCount = draft.reviewerGroups.reduce((count, group) => count + group.forms.length, 0)
  const templateSetupIssues = [
    ...(!draft.name.trim() ? ['Nama template belum diisi.'] : []),
    ...(!draft.componentType ? ['Tipe komponen belum dipilih.'] : []),
  ]
  const reviewerGroupsConfigured = draft.reviewerGroups.every((group) => reviewerKinds.includes(group.kind) && (group.kind !== 'Kustom' || Boolean(group.label.trim())))
  const selectedStandardKinds = draft.reviewerGroups.map((group) => group.kind).filter((kind) => reviewerKinds.includes(kind) && kind !== 'Kustom')
  const reviewerGroupsUnique = new Set(selectedStandardKinds).size === selectedStandardKinds.length
  const componentSetupValid = draft.componentType === 'KPI'
    ? draft.reviewerGroups.length === 1 && draft.reviewerGroups[0]?.kind === 'Diri sendiri' && selectedCount > 0 && !formWeightIssues.length && !reviewerWeightIssues.length && !kpiQuestionIssues.length
    : draft.componentType === 'Self-assessment'
      ? draft.reviewerGroups.length === 1 && draft.reviewerGroups[0]?.kind === 'Diri sendiri' && selectedCount > 0 && !formWeightIssues.length && !reviewerWeightIssues.length
      : draft.componentType === '360 Review' && draft.reviewerGroups.length > 0 && reviewerGroupsConfigured && reviewerGroupsUnique && draft.reviewerGroups.every((group) => group.kind !== 'Diri sendiri') && selectedCount > 0 && !formWeightIssues.length && !reviewerWeightIssues.length
  const templateScorePreview = useMemo(() => {
    if (draft.componentType === 'KPI') return formWeightIssues.length ? null : 84
    if (formWeightIssues.length || reviewerWeightIssues.length) return null
    const reviewerScores = draft.reviewerGroups.map((group, groupIndex) => {
      const groupScore = group.forms.reduce((sum, assignment, formIndex) => sum + (82 + ((groupIndex * 3 + formIndex * 2) % 15)) * assignment.weight / 100, 0)
      return groupScore * (group.weight ?? 0) / 100
    })
    return reviewerScores.reduce((sum, value) => sum + value, 0)
  }, [draft.reviewerGroups, formWeightIssues.length, reviewerWeightIssues.length])
  useEffect(() => { setStep(Math.max(1, Math.min(4, routeStep))) }, [routeStep])
  useEffect(() => { setDraft(existing ? migrateAssessmentTemplate(existing, performanceForms) : createAssessmentTemplate(scoringConfiguration)); setTemplateScoringConfiguration(clone(existing?.scoringConfigurationSnapshot ?? scoringConfiguration)) }, [templateId, existing?.id])

  const update = (patch: Partial<AssessmentTemplate>) => {
    setDraft((current) => ({ ...current, ...patch }))
    if ('name' in patch || 'componentType' in patch) setError('')
  }
  const updateGroup = (id: string, patch: Partial<AssessmentTemplate['reviewerGroups'][number]>) => setDraft((current) => ({ ...current, reviewerGroups: current.reviewerGroups.map((group) => group.id === id ? { ...group, ...patch } : group) }))
  const touchReviewerGroupField = (id: string, field: 'kind' | 'weight' | 'customLabel') => setReviewerGroupTouched((current) => ({ ...current, [id]: { ...current[id], [field]: true } }))
  const gotoStep = (nextStep: number) => { setStep(nextStep); setError(''); onNavigate(`${root}/${templateId ? `${encodeURIComponent(templateId)}/edit` : 'new'}?step=${nextStep}`) }
  const validate = (target: number) => {
    if (target >= 2 && templateSetupIssues.length) { setSetupValidationAttempted(true); setError(''); gotoStep(1); return false }
    const reviewerSetupInvalid = draft.componentType === 'KPI'
      ? draft.reviewerGroups.length !== 1 || draft.reviewerGroups[0]?.kind !== 'Diri sendiri' || !selectedCount
      : draft.componentType === '360 Review'
      ? !draft.reviewerGroups.length || !selectedCount || !reviewerGroupsConfigured || !reviewerGroupsUnique || draft.reviewerGroups.some((group) => group.kind === 'Diri sendiri')
      : draft.componentType === 'Self-assessment'
        ? draft.reviewerGroups.length !== 1 || draft.reviewerGroups[0]?.kind !== 'Diri sendiri' || !selectedCount
        : false
    if (target >= 3 && (reviewerSetupInvalid || formWeightIssues.length || reviewerWeightIssues.length || kpiQuestionIssues.length || draft.reviewerGroups.some((group) => group.kind === 'Kustom' && !group.label.trim()))) { setError(kpiQuestionIssues[0] ?? formWeightIssues[0] ?? reviewerWeightIssues[0] ?? 'Atur form dan kelompok penilai yang sesuai dengan tipe komponen.'); return false }
    if (target >= 4 && validatePerformanceScoringConfiguration(templateScoringConfiguration).length) { setError('Konfigurasi scoring yang dipakai template belum valid. Perbaiki bobot dan rentang grade sebelum menyimpan.'); return false }
    return true
  }
  const save = (activate: boolean) => {
    if (!validate(activate ? 4 : 1)) return
    if (activate && (formWeightIssues.length || reviewerWeightIssues.length)) { setStep(2); setError(formWeightIssues[0] ?? reviewerWeightIssues[0] ?? 'Template belum memenuhi validasi komponen.'); return }
    const nextVersion = existing ? (existing.version ?? 1) + 1 : draft.version ?? 1
    const versionHistory = existing ? [...(existing.versionHistory ?? []), { version: existing.version ?? 1, savedAt: existing.updatedAt, name: existing.name, description: existing.description, purpose: existing.purpose, purposeOther: existing.purposeOther, componentType: existing.componentType, assessmentFocus: existing.assessmentFocus, assessmentFocusOther: existing.assessmentFocusOther, legacyPurpose: existing.legacyPurpose, legacyComponentTypeReviewRequired: existing.legacyComponentTypeReviewRequired, reviewerGroups: clone(existing.reviewerGroups), legacyReviewerGroups: clone(existing.legacyReviewerGroups), kpiIndicators: clone(existing.kpiIndicators ?? []), kpiVerificationReviewerKind: existing.kpiVerificationReviewerKind, scoringConfigurationSnapshot: clone(existing.scoringConfigurationSnapshot ?? scoringConfiguration), status: existing.status }] : draft.versionHistory ?? []
    const saved = { ...clone(draft), ...(draft.componentType === 'KPI' && draft.reviewerGroups.some((group) => group.forms.length) ? { kpiIndicators: [] } : {}), version: nextVersion, versionHistory, legacyComponentTypeReviewRequired: false, scoringConfigurationSnapshot: clone(templateScoringConfiguration), status: activate ? 'Aktif' as const : 'Draft' as const, updatedAt: new Date().toISOString().slice(0, 10) }
    onChange(templates.some((item) => item.id === saved.id) ? templates.map((item) => item.id === saved.id ? saved : item) : [saved, ...templates])
    onNavigate(root)
  }
  const addReviewerGroup = () => {
    const group = { ...createAssessmentTemplateReviewerGroup('Kustom'), kind: '' as ReviewerGroup['kind'], label: '', weight: undefined }
    setExpandedReviewerGroupId(group.id)
    setDraft((current) => ({ ...current, reviewerGroups: [...current.reviewerGroups, group] }))
  }
  const setReviewerGroupKind = (groupId: string, kind: ReviewerGroup['kind']) => {
    const otherGroups = draft.reviewerGroups.filter((group) => group.id !== groupId)
    const group = draft.reviewerGroups.find((item) => item.id === groupId)
    if (!group) return
    if (kind !== 'Kustom' && kind !== group.kind && otherGroups.some((item) => item.kind === kind)) return
    const hasSelfGroup = otherGroups.some((group) => group.kind === 'Diri sendiri')
    if (draft.componentType === 'Self-assessment' && kind !== 'Diri sendiri' || draft.componentType === '360 Review' && kind === 'Diri sendiri' && group?.kind !== kind || kind === 'Diri sendiri' && hasSelfGroup && group?.kind !== kind) return
    const configuredGroupCount = otherGroups.filter((item) => reviewerKinds.includes(item.kind)).length
    updateGroup(groupId, {
      kind,
      label: kind === 'Kustom' ? (group.kind === 'Kustom' ? group.label : '') : kind,
      weight: group.weight ?? (configuredGroupCount === 0 ? 100 : 0),
    })
  }
  const removeReviewerGroup = (groupId: string) => {
    const remainingGroups = draft.reviewerGroups.filter((group) => group.id !== groupId)
    setDraft((current) => ({ ...current, reviewerGroups: current.reviewerGroups.filter((group) => group.id !== groupId) }))
    setExpandedReviewerGroupId((expanded) => expanded === groupId ? remainingGroups[0]?.id ?? null : expanded)
  }
  const selectGroupForms = (groupId: string, formIds: string[]) => setDraft((current) => ({
    ...current,
    reviewerGroups: current.reviewerGroups.map((group) => {
      if (group.id !== groupId) return group
      const previous = new Map(group.forms.map((assignment) => [assignment.formId, assignment]))
      const forms = formIds.flatMap((formId) => {
        const saved = previous.get(formId)
        if (saved) return [{ ...saved, questionIds: undefined }]
        const form = performanceForms.find((candidate) => candidate.id === formId)
        if (!form) return []
        return [{ formId, weight: group.forms.length ? 0 : 100 }]
      })
      return { ...group, forms }
    }),
  }))
  const toggleForm = (groupId: string, formId: string) => setDraft((current) => ({ ...current, reviewerGroups: current.reviewerGroups.map((group) => {
    if (group.id !== groupId) return group
    const selected = group.forms.some((item) => item.formId === formId)
    const form = performanceForms.find((item) => item.id === formId)
    const questionIds = form?.sections.flatMap((section) => section.questions.map((question) => question.id)) ?? []
    return { ...group, forms: selected ? group.forms.filter((item) => item.formId !== formId) : [...group.forms, { formId, weight: group.forms.length ? 0 : 100, questionIds }] }
  }) }))
  const weightStatus = (total: number) => total === 100 ? '100% · Valid' : total < 100 ? `Kurang ${Number((100 - total).toFixed(2))}%` : `Lebih ${Number((total - 100).toFixed(2))}%`
  const formGroupValid = (group: AssessmentTemplate['reviewerGroups'][number]) => Boolean(group.forms.length) && getTemplateGroupFormWeightTotal(group) === 100 && group.forms.every((form) => Number.isFinite(form.weight) && form.weight >= 0 && form.weight <= 100 && form.questionIds?.length !== 0)
  const formGroupStatus = (group: AssessmentTemplate['reviewerGroups'][number]) => !group.forms.length ? 'Pilih minimal satu form' : group.forms.some((form) => form.questionIds?.length === 0) ? 'Pilih minimal satu aspek' : group.forms.some((form) => !Number.isFinite(form.weight) || form.weight < 0 || form.weight > 100) ? 'Periksa bobot form (0–100%)' : weightStatus(getTemplateGroupFormWeightTotal(group))
  const reviewerTotalStatus = draft.componentType === 'KPI' ? 'Tidak berlaku; bobot indikator KPI dipakai.' : reviewerWeightIssues.length && getTemplateReviewerWeightTotal(draft) === 100 ? 'Periksa setiap bobot reviewer (0–100%)' : weightStatus(getTemplateReviewerWeightTotal(draft))
  const groupPreviewScore = (group: AssessmentTemplate['reviewerGroups'][number], groupIndex: number) => group.forms.reduce((sum, assignment, formIndex) => sum + (82 + ((groupIndex * 3 + formIndex * 2) % 15)) * assignment.weight / 100, 0)

  return <main className="content performance-content assessment-content assessment-template-editor">
    <div className="performance-editor-heading"><div><h1>{templateId ? 'Edit Template Penilaian' : 'Buat Template Penilaian'}</h1><p>Atur informasi, cakupan penilai, form, dan scoring dalam satu alur template.</p></div><span className={`performance-status performance-status--${draft.status === 'Aktif' ? 'active' : 'draft'}`}>{draft.status}</span></div>
    <ProgressStepper steps={templateSteps} currentStep={step} ariaLabel="Langkah template penilaian" />
    {step === 1 && setupValidationAttempted && templateSetupIssues.length > 0 && <div className="assessment-validation" role="alert"><strong>Lengkapi informasi template.</strong><ul>{templateSetupIssues.map((issue) => <li key={issue}>{issue}</li>)}</ul></div>}
    {step === 2 && templateSetupIssues.length > 0 && <div className="assessment-validation" role="alert"><strong>Informasi template perlu dilengkapi.</strong><ul>{templateSetupIssues.map((issue) => <li key={issue}>{issue}</li>)}</ul><Button variant="outline" onClick={() => { setSetupValidationAttempted(true); gotoStep(1) }}>Kembali ke Informasi Template</Button></div>}
    {step === 1 && <section className="assessment-form-step"><h2>Informasi Template</h2><p className="assessment-section-help">Template adalah paket komponen yang dapat digunakan ulang. Tujuan, periode, target, tenggat, dan bobot siklus diatur saat membuat siklus.</p>{draft.legacyPurpose && <div className="assessment-template-migration-note" role="status"><strong>Label tujuan lama dipertahankan untuk referensi.</strong><span>“{draft.legacyPurpose}” disimpan apa adanya dan tidak digunakan untuk menebak komponen atau kelompok reviewer. Snapshot siklus yang sudah terbit tidak berubah.</span></div>}{draft.legacyComponentTypeReviewRequired && <div className="assessment-template-migration-note" role="status"><strong>Tipe komponen perlu dikonfirmasi.</strong><span>Data lama tidak cukup untuk menentukan apakah ini KPI, 360 Review, atau Self-assessment. Pilih tipe yang benar sebelum template dapat diaktifkan.</span></div>}<div className="assessment-fields-grid"><FormField label="Nama template *" className="assessment-field-wide"><TextField value={draft.name} onChange={(event) => update({ name: event.target.value })} placeholder="Contoh: Leadership 360 Review" required /></FormField><RadioGroup className="assessment-field-wide assessment-component-type-field" name="assessment-component-type" legend="Tipe komponen *" value={draft.componentType ?? ''} options={componentTypeOptions.map((value) => ({ value, label: value }))} required onValueChange={(value) => update({ componentType: value as AssessmentComponentType, legacyComponentTypeReviewRequired: false })} /><FormField label="Deskripsi (opsional)" className="assessment-field-wide"><TextAreaField value={draft.description} onChange={(event) => update({ description: event.target.value })} placeholder="Jelaskan cakupan komponen yang dapat digunakan kembali." rows={3} /></FormField></div></section>}
    {step === 2 && <section className="assessment-form-step assessment-template-reviewer-step">
      <h2>{draft.componentType === 'KPI' ? 'Indikator KPI dan Verifikasi' : 'Kelompok Penilai dan Form'}</h2>
      <p className="assessment-section-help">{draft.componentType === 'KPI' ? 'Atur indikator yang dinilai dan bobot internalnya. Karyawan mengirim aktual; penilai verifikasi memvalidasi aktual dan tidak menambahkan skor reviewer kedua.' : 'Tambahkan accordion untuk setiap kelompok penilai, lalu pilih kelompok, atur bobot, dan tentukan Performance Form di dalamnya.'}</p>
      {draft.componentType === 'KPI' ? <>
        <div className="assessment-config-note"><strong>Form KPI dan alur verifikasi</strong><span>Pilih form Performance aktif berisi pertanyaan metrik KPI. Karyawan mengisi aktual dan bukti; Manager / Head memverifikasi aktual terpisah tanpa menjadi respons reviewer kedua.</span></div>
        <FormField label="Pemeriksa aktual KPI *"><SelectField value={draft.kpiVerificationReviewerKind ?? 'Manajer'} options={['Manajer', 'HR', 'Direksi'].map((value) => ({ value, label: value === 'Manajer' ? 'Manager / Head' : value === 'Direksi' ? 'BoD' : value }))} onValueChange={(value) => update({ kpiVerificationReviewerKind: value as ReviewerGroup['kind'] })} ariaLabel="Kelompok pemeriksa aktual KPI" /></FormField>
        <div className="assessment-template-group-choices"><label><Checkbox checked={draft.reviewerGroups.some((group) => group.kind === 'Diri sendiri')} onChange={() => { if (!draft.reviewerGroups.some((group) => group.kind === 'Diri sendiri')) setDraft((current) => ({ ...current, reviewerGroups: [{ ...createAssessmentTemplateReviewerGroup('Diri sendiri'), weight: 100 }] })) }} /><span>Form KPI diisi karyawan yang dinilai</span></label></div>
        {draft.reviewerGroups.map((group) => <section className="assessment-template-editor-group" key={group.id}><div className="assessment-step-section-heading"><div><h3>Form KPI</h3><p className="assessment-section-help">Pilih form KPI aktif yang sama dengan form penilaian lainnya.</p></div></div>{displayForms.filter((form) => form.sections.some((section) => section.questions.some((question) => question.type === 'kpi'))).map((form) => { const chosen = group.forms.find((assignment) => assignment.formId === form.id); const kpiCount = form.sections.flatMap((section) => section.questions).filter((question) => question.type === 'kpi').length; return <label className="assessment-template-form-row" key={form.id}><Checkbox checked={Boolean(chosen)} onChange={() => toggleForm(group.id, form.id)} /><span><strong>{form.title}</strong><small>{form.assessmentFocus || 'Form KPI'} · {kpiCount} metrik KPI</small></span>{chosen && <span className="assessment-inline-note">Bobot indikator ditetapkan di Performance Form.</span>}</label>})}<div className={`assessment-form-assignment-total ${formGroupValid(group) ? 'is-complete' : 'is-incomplete'}`}><strong>Total form KPI: {getTemplateGroupFormWeightTotal(group)}%</strong><span>{formGroupStatus(group)}</span></div></section>)}
      </> : <>
        <section className="assessment-reviewer-group-config">
          {!draft.reviewerGroups.length ? <Surface className="assessment-list-surface assessment-reviewer-empty-surface"><EmptyState className="empty-state--compact" title="Belum ada kelompok penilai" text="Tambahkan kelompok pertama untuk mengatur bobot dan Performance Form." action={<Button variant="outline" onClick={addReviewerGroup}><Plus size={15} />Tambah kelompok penilai</Button>} /></Surface> : <div className="assessment-reviewer-accordion-list">{draft.reviewerGroups.map((group) => {
            const groupSelected = reviewerKinds.includes(group.kind)
            const groupLabel = !groupSelected ? 'Kelompok baru' : group.kind === 'Kustom' ? group.label || 'Kelompok baru' : reviewerKindLabels[group.kind]
            const expanded = expandedReviewerGroupId === group.id
            const groupWeightValid = Number.isFinite(group.weight) && (group.weight ?? 0) >= 0 && (group.weight ?? 0) <= 100
            const formsValid = formGroupValid(group)
            const customLabelValid = group.kind !== 'Kustom' || Boolean(group.label.trim())
            const showKindValidation = Boolean(reviewerGroupTouched[group.id]?.kind)
            const showWeightValidation = Boolean(reviewerGroupTouched[group.id]?.weight)
            const showCustomLabelValidation = Boolean(reviewerGroupTouched[group.id]?.customLabel)
            const groupReady = groupSelected && customLabelValid && groupWeightValid && formsValid && !reviewerWeightIssues.length && reviewerGroupsUnique
            const statusLabel = groupReady ? 'Siap' : 'Belum dikonfigurasi'
            const allowedKinds = draft.componentType === 'Self-assessment' ? ['Diri sendiri'] as ReviewerGroup['kind'][] : reviewerKinds.filter((kind) => kind !== 'Diri sendiri')
            const availableKinds = [...new Set([...allowedKinds, ...(groupSelected && !allowedKinds.includes(group.kind) ? [group.kind] : [])])].filter((kind) => kind === 'Kustom' || kind === group.kind || !draft.reviewerGroups.some((other) => other.id !== group.id && other.kind === kind))
            const groupFormOptions = displayForms.filter((form) => usableForms.some((item) => item.id === form.id) || group.forms.some((assignment) => assignment.formId === form.id)).map((form) => ({ value: form.id, label: form.title, description: form.assessmentFocus || form.description, searchText: `${form.description} ${form.assessmentType ?? ''} ${form.assessmentFocusOther ?? ''}` }))
            const availableGroupFormOptions = groupFormOptions.filter((option) => !group.forms.some((assignment) => assignment.formId === option.value))
            const duplicateSelected = group.kind !== 'Kustom' && reviewerKinds.includes(group.kind) && draft.reviewerGroups.some((other) => other.id !== group.id && other.kind === group.kind)
            const reviewerWeightsAreValid = draft.reviewerGroups.every((item) => Number.isFinite(item.weight) && (item.weight ?? 0) >= 0 && (item.weight ?? 0) <= 100)
            const reviewerWeightTotal = getTemplateReviewerWeightTotal(draft)
            const reviewerWeightTotalNeedsAdjustment = reviewerGroupsConfigured && reviewerGroupsUnique && reviewerWeightsAreValid && reviewerWeightTotal !== 100
            return <article className={`kpi-indicator-accordion-item assessment-reviewer-accordion${expanded ? ' is-expanded' : ''}`} key={group.id}>
              <header className="kpi-indicator-accordion-header assessment-reviewer-accordion-heading"><button type="button" className="kpi-indicator-accordion-trigger assessment-reviewer-accordion-trigger" aria-expanded={expanded} aria-controls={`reviewer-group-panel-${group.id}`} onClick={() => { setActiveFormPickerGroupId(null); setExpandedReviewerGroupId((current) => current === group.id ? null : group.id) }}><span className="kpi-indicator-accordion-title assessment-reviewer-accordion-title"><strong>{groupLabel}</strong><small>{group.weight === undefined ? 'Bobot belum diatur' : `Bobot kelompok ${group.weight}%`}</small></span><span className={`kpi-indicator-accordion-summary assessment-reviewer-accordion-summary${groupReady ? ' is-complete' : ' is-incomplete'}`}>{statusLabel}</span><ChevronDown size={17} aria-hidden="true" /></button></header>
              <div className="kpi-indicator-accordion-content assessment-reviewer-accordion-content" id={`reviewer-group-panel-${group.id}`} hidden={!expanded}>
                <div className="assessment-reviewer-group-controls">
                  <div className="assessment-reviewer-group-control" onFocusCapture={() => touchReviewerGroupField(group.id, 'kind')} onClickCapture={() => touchReviewerGroupField(group.id, 'kind')}><FormField label="Kelompok penilai *"><SelectField value={groupSelected ? group.kind : ''} options={availableKinds.map((kind) => ({ value: kind, label: reviewerKindLabels[kind] }))} onValueChange={(value) => setReviewerGroupKind(group.id, value as ReviewerGroup['kind'])} ariaLabel={`Pilih kelompok penilai untuk accordion ${groupLabel}`} placeholder="Pilih kelompok penilai" invalid={showKindValidation && (!groupSelected || duplicateSelected)} /></FormField>
                    {showKindValidation && !groupSelected && <p className="assessment-inline-field-error" role="alert">Pilih kelompok penilai.</p>}
                    {showKindValidation && duplicateSelected && <p className="assessment-inline-field-error" role="alert">Kelompok ini sudah digunakan. Pilih kelompok lain.</p>}
                  </div>
                  <div className="assessment-reviewer-group-control" onFocusCapture={() => touchReviewerGroupField(group.id, 'weight')}><FormField label="Bobot *"><label className="assessment-template-weight assessment-reviewer-group-weight"><TextField type="number" min="0" max="100" value={group.weight ?? ''} aria-label={`Bobot ${groupLabel}`} aria-invalid={showWeightValidation && !groupWeightValid} onChange={(event) => { touchReviewerGroupField(group.id, 'weight'); updateGroup(group.id, { weight: event.target.value === '' ? undefined : Number(event.target.value) }) }} /><span>%</span></label></FormField>
                    {showWeightValidation && !groupWeightValid && <p className="assessment-inline-field-error" role="alert">{group.weight === undefined ? 'Masukkan bobot.' : 'Masukkan bobot antara 0% dan 100%.'}</p>}
                    {showWeightValidation && groupSelected && groupWeightValid && reviewerWeightTotalNeedsAdjustment && <p className="assessment-inline-field-error" role="status">Total bobot kelompok {reviewerWeightTotal}%; sesuaikan hingga 100%.</p>}
                  </div>
                </div>
                {group.kind === 'Kustom' && <div onFocusCapture={() => touchReviewerGroupField(group.id, 'customLabel')}><FormField label="Nama kelompok kustom *"><TextField value={group.label} aria-invalid={showCustomLabelValidation && !group.label.trim()} onChange={(event) => { touchReviewerGroupField(group.id, 'customLabel'); updateGroup(group.id, { label: event.target.value }) }} placeholder="Contoh: Mitra proyek" />{showCustomLabelValidation && !group.label.trim() && <small className="assessment-inline-field-error" role="alert">Masukkan nama kelompok kustom.</small>}</FormField></div>}
                <FormField label="Form Performance *"><div className="assessment-reviewer-form-list">
                  {!group.forms.length ? <EmptyState className="empty-state--compact assessment-reviewer-form-empty" title="Belum ada form dipilih" text="Tambahkan Performance Form untuk kelompok ini." action={<Button variant="outline" disabled={!availableGroupFormOptions.length} onClick={() => setActiveFormPickerGroupId((current) => current === group.id ? null : group.id)}><Plus size={15} />Tambah form</Button>} /> : <div className="assessment-selected-forms">{group.forms.map((assignment) => {
                  const form = performanceForms.find((item) => item.id === assignment.formId)
                  const questions = form?.sections.flatMap((section) => section.questions) ?? []
                  return <article className="assessment-selected-form" key={assignment.formId}>
                    <div className="assessment-selected-form-header"><div><strong>{form?.title ?? 'Form tidak tersedia'}</strong><small>{form?.assessmentFocus || form?.description || 'Fokus belum ditentukan'} · {questions.length} aspek disertakan</small></div><label className="assessment-template-weight"><span>Bobot form</span><TextField type="number" min="0" max="100" value={assignment.weight} aria-label={`Bobot form ${form?.title ?? assignment.formId} untuk ${groupLabel}`} onChange={(event) => updateGroup(group.id, { forms: group.forms.map((item) => item.formId === assignment.formId ? { ...item, weight: Number(event.target.value) } : item) })} /><span>%</span></label><Button variant="ghost" className="assessment-selected-form-remove" aria-label={`Hapus form ${form?.title ?? assignment.formId} dari ${groupLabel}`} onClick={() => updateGroup(group.id, { forms: group.forms.filter((item) => item.formId !== assignment.formId) })}><Trash2 size={14} /></Button></div>
                  </article>
                })}</div>}
                  {group.forms.length > 0 && <Button variant="outline" className="assessment-reviewer-add-form" disabled={!availableGroupFormOptions.length} onClick={() => setActiveFormPickerGroupId((current) => current === group.id ? null : group.id)}><Plus size={15} />Tambah form</Button>}
                  {activeFormPickerGroupId === group.id && <div className="assessment-reviewer-form-picker" ref={formPickerRef}><FormField label="Pilih Performance Form"><SelectField searchable floating avoidBottomSelector=".assessment-wizard-footer" value="" options={availableGroupFormOptions} onValueChange={(formId) => { selectGroupForms(group.id, [...group.forms.map((assignment) => assignment.formId), formId]); setActiveFormPickerGroupId(null) }} ariaLabel={`Pilih Performance Form untuk ${groupLabel}`} searchPlaceholder="Cari nama, deskripsi, atau fokus form" placeholder="Cari dan pilih form" /></FormField></div>}
                </div></FormField>
                <div className={`assessment-form-assignment-total ${formsValid ? 'is-complete' : 'is-incomplete'}`}><strong>Total bobot form: {getTemplateGroupFormWeightTotal(group)}%</strong><span>{formsValid ? 'Valid · form kelompok ini berjumlah 100%.' : formGroupStatus(group)}</span></div>
                <div className="assessment-reviewer-accordion-actions"><Button variant="ghost" onClick={() => removeReviewerGroup(group.id)}><Trash2 size={14} />Hapus kelompok</Button></div>
              </div>
            </article>
          })}<Button variant="outline" className="assessment-reviewer-add-bottom" disabled={draft.componentType === 'Self-assessment'} onClick={addReviewerGroup}><Plus size={15} />Tambah kelompok penilai</Button></div>}
        </section>
      </>}
    </section>}
    {step === 3 && <section className="assessment-form-step assessment-scoring-step">
      <header className="assessment-step-section-heading assessment-scoring-intro">
        <div><h2>Scoring dan Preview Template</h2><p className="assessment-section-help">Template menyimpan bobot internal komponen. Bobot gabungan template ditentukan per siklus saat dipakai, dan tidak disimpan di sini.</p><div className="assessment-scoring-purpose-line"><span><small>Tipe komponen</small><strong>{draft.componentType}</strong></span><span><small>Form / indikator</small><strong>{draft.componentType === 'KPI' ? `${selectedKpiQuestions.length} pertanyaan KPI` : `${draft.reviewerGroups.reduce((sum, group) => sum + group.forms.length, 0)} form`}</strong></span></div></div>
        <span className="performance-status performance-status--active">Template memakai versi {templateScoringConfiguration.version}</span>
      </header>

      <div className="assessment-scoring-summary" aria-label="Ringkasan validasi scoring">
        <Surface className={draft.componentType === 'KPI' ? formWeightIssues.length ? 'assessment-scoring-summary-card is-invalid' : 'assessment-scoring-summary-card is-valid' : reviewerWeightIssues.length ? 'assessment-scoring-summary-card is-invalid' : 'assessment-scoring-summary-card is-valid'}><span>{draft.componentType === 'KPI' ? 'Total bobot indikator KPI' : 'Total bobot reviewer'}</span><strong>{draft.componentType === 'KPI' ? `${selectedKpiQuestions.reduce((sum, question) => sum + (question.weight ?? 0), 0)}%` : `${getTemplateReviewerWeightTotal(draft)}%`}</strong><small>{draft.componentType === 'KPI' ? formWeightIssues.join(' ') || 'Bobot pertanyaan KPI harus berjumlah 100%.' : reviewerTotalStatus}</small></Surface>
        <Surface className={formWeightIssues.length ? 'assessment-scoring-summary-card is-invalid' : 'assessment-scoring-summary-card is-valid'}><span>{draft.componentType === 'KPI' ? 'Verifikasi aktual' : 'Total form per kelompok'}</span><strong>{draft.componentType === 'KPI' ? draft.kpiVerificationReviewerKind ?? 'Manajer' : draft.reviewerGroups.length ? `${draft.reviewerGroups.filter(formGroupValid).length}/${draft.reviewerGroups.length} valid` : 'Belum diatur'}</strong><small>{draft.componentType === 'KPI' ? 'Memvalidasi bukti dan aktual; tidak dihitung sebagai reviewer score kedua.' : draft.reviewerGroups.map((group) => `${group.label}: ${formGroupStatus(group)}`).join(' · ') || 'Pilih kelompok dan form di langkah sebelumnya.'}</small></Surface>
        <Surface className={scoringStepValid ? 'assessment-scoring-summary-card is-valid' : 'assessment-scoring-summary-card is-invalid'}><span>Status konfigurasi</span><strong>{scoringStepValid ? 'Valid' : 'Perlu diperbaiki'}</strong><small>{scoringStepValid ? 'Bobot berjumlah 100% di setiap lapisan.' : scoringStepIssues[0]}</small></Surface>
      </div>

      {draft.componentType === 'KPI' && <Surface className="assessment-template-score-group"><header className="assessment-template-score-group-header"><div><h3>Preview indikator KPI</h3><span>Skor KPI memakai aktual yang sudah diverifikasi.</span></div><strong>{selectedKpiQuestions.reduce((sum, question) => sum + (question.weight ?? 0), 0)}%<small> bobot internal KPI</small></strong></header><ul>{selectedKpiQuestions.map((question) => <li key={question.id}>{question.title} · target {question.kpiTargetMode === 'Per employee' ? 'diatur per karyawan saat siklus' : `${question.targetValue} ${question.kpiUnit}`} · {question.weight}% · {question.kpiDirection}{question.kpiEvidenceRequired ? ' · bukti wajib' : ''}</li>)}</ul><p className="assessment-score-simulation">Alur skor: aktual karyawan → verifikasi {draft.kpiVerificationReviewerKind ?? 'Manajer'} → bobot indikator KPI → bobot siklus.</p></Surface>}
      <div className="assessment-template-score-groups">
        {draft.componentType !== 'KPI' && draft.reviewerGroups.map((group, groupIndex) => {
          const groupLabel = group.kind === 'Kustom' ? group.label : reviewerKindLabels[group.kind]
          const reviewerWeight = group.weight ?? 0
          const groupScore = groupPreviewScore(group, groupIndex)
          const groupContribution = groupScore * reviewerWeight / 100
          return <Surface className="assessment-template-score-group" key={group.id}>
            <header className="assessment-template-score-group-header"><div><h3>{groupLabel}</h3><span>{getTemplateGroupFormWeightTotal(group)}% bobot form digunakan dalam kelompok</span></div><strong>{reviewerWeight}%<small> bobot template</small></strong></header>
            {group.forms.length === 0 ? <p className="assessment-template-score-empty">Belum ada form yang dipilih. Tambahkan form di langkah sebelumnya.</p> : <div className="assessment-template-score-forms">
              {group.forms.map((assignment) => {
                const form = performanceForms.find((item) => item.id === assignment.formId)
                if (!form) return <div className="assessment-template-score-form" key={assignment.formId}><strong>Form tidak tersedia</strong><span>{assignment.weight}%</span></div>
                const appliedQuestionIds = assignment.questionIds
                const questionCount = form.sections.flatMap((section) => section.questions).filter((question) => appliedQuestionIds === undefined || appliedQuestionIds.includes(question.id)).length
                const pathShare = reviewerWeight * assignment.weight / 100
                return <div className="assessment-template-score-form" key={assignment.formId}>
                  <div className="assessment-template-score-form-main"><div><strong>{form.title}</strong><small>{questionCount} aspek berlaku untuk kelompok ini</small></div><span className="assessment-template-score-form-weight">{assignment.weight}%<small> dalam kelompok</small></span></div>
                  <p className="assessment-score-path">{reviewerWeight}% reviewer × {assignment.weight}% form = <strong>{pathShare.toFixed(2)}%</strong> bobot template</p>
                  <details className="assessment-template-form-preview"><summary>Lihat aspek dan pertanyaan</summary><ul>{form.sections.flatMap((section) => { const selected = section.questions.filter((question) => appliedQuestionIds === undefined || appliedQuestionIds.includes(question.id)); return selected.length ? [{ section, selected }] : [] }).map(({ section, selected }) => <li key={section.id}><strong>{section.title}</strong><ul>{selected.map((question) => <li key={question.id}>{question.title}</li>)}</ul></li>)}</ul></details>
                </div>
              })}
            </div>}
            {group.forms.length > 0 && <p className="assessment-score-simulation">Simulasi: nilai form berbobot {groupScore.toFixed(2)} × {reviewerWeight}% = <strong>{groupContribution.toFixed(2)} poin</strong> ke nilai template.</p>}
          </Surface>
        })}
      </div>

      <Surface className="assessment-template-score-preview"><div><span>Preview nilai internal komponen</span><small>{draft.componentType === 'KPI' ? 'Simulasi skor KPI 84 dengan bobot indikator tersimpan. Ini bukan hasil karyawan.' : 'Simulasi skor aspek 82–96, dihitung memakai bobot tersimpan. Ini bukan hasil karyawan.'}</small></div><strong>{templateScorePreview === null ? 'Belum valid' : `${templateScorePreview.toFixed(2)} / 100`}</strong><p>Nilai aktual dihitung dari respons atau aktual terverifikasi setelah template dipakai. Bobot siklus diterapkan satu kali setelah skor internal; skala dan grade perusahaan tidak menambahkan bobot.</p></Surface>

      <details className="assessment-company-config-disclosure">
        <summary><span><strong>Konfigurasi perusahaan — berlaku untuk semua template</strong><small>Versi aktif {scoringConfiguration.version} · skala {scoringConfiguration.scaleType ?? 'Numerik 1–5'} · {scoringConfiguration.grades.length} grade</small></span><span className="assessment-company-summary-action">{canEditCompanyScoring ? 'Lihat atau ubah' : 'Lihat konfigurasi'}</span></summary>
        <div className="assessment-company-config-compact"><div><span>Skala</span><strong>{scoringConfiguration.scaleType ?? 'Numerik 1–5'}</strong></div><div><span>Pemetaan</span><strong>{scoringConfiguration.scaleType === 'Kualitatif' ? scoringConfiguration.ratingScale.map((rating) => `${rating.label} ${scoringConfiguration.qualitativeMapping[rating.label] ?? '—'}`).join(' · ') : 'Rating 1–5 dikonversi ke skor 0–100'}</strong></div><div className="assessment-company-grade-summary"><span>Grade</span><div className="assessment-company-grade-list">{scoringConfiguration.grades.map((grade) => <span key={grade.label}><strong>{grade.label}</strong><span>{grade.min}–{grade.max}</span></span>)}</div></div></div>
        <p className="assessment-company-impact-note">{canEditCompanyScoring ? 'Perubahan di sini berlaku bagi perusahaan dan disimpan sebagai versi baru. Snapshot template dan siklus yang sudah ada tidak berubah.' : 'Pengaturan ini diwariskan dan hanya dapat dilihat. Snapshot yang sudah tersimpan tidak berubah.'}</p>
        <div className="assessment-template-company-config-heading"><span>Versi yang akan dipakai template: {templateScoringConfiguration.version}</span><Button variant="outline" disabled={templateScoringConfiguration.version === scoringConfiguration.version} onClick={() => setTemplateScoringConfiguration(clone(scoringConfiguration))}>Terapkan versi aktif {scoringConfiguration.version}</Button></div>
        <ScoringConfigurationPanel configuration={scoringConfiguration} canEdit={canEditCompanyScoring} onSave={onSaveScoringConfiguration} />
        <div className="assessment-config-version-list" aria-label="Versi konfigurasi tersimpan">{[...scoringConfigurationVersions].sort((a, b) => b.version - a.version).map((version) => <span key={version.version}>Versi {version.version}{version.version === templateScoringConfiguration.version ? ' · dipakai template ini' : ''}</span>)}</div>
      </details>
      {!scoringStepValid && <div className="assessment-validation" role="status"><strong>Perbaiki konfigurasi sebelum melanjutkan.</strong><ul>{scoringStepIssues.map((issue) => <li key={issue}>{issue}</li>)}</ul></div>}
    </section>}
    {step === 4 && <section className="assessment-form-step"><h2>Tinjau dan Simpan</h2><p className="assessment-section-help">Periksa paket komponen, form, bobot internal, dan konfigurasi perusahaan yang diwarisi.</p><dl className="assessment-template-review"><div><dt>Nama template</dt><dd>{draft.name || 'Belum diisi'} · v{draft.version ?? 1}</dd></div><div><dt>Tipe komponen</dt><dd>{draft.componentType}</dd></div>{draft.componentType === 'KPI' ? <><div><dt>Indikator KPI</dt><dd>{selectedKpiQuestions.map((question) => <span key={question.id}>{question.title} · {question.kpiTargetMode === 'Per employee' ? 'target per karyawan' : `target ${question.targetValue} ${question.kpiUnit}`} · bobot {question.weight}%{question.kpiEvidenceRequired ? ' · bukti wajib' : ''}</span>)}<strong>Form KPI · aktual karyawan, verifikasi {draft.kpiVerificationReviewerKind}; bobot indikator ditetapkan di Performance Form.</strong></dd></div></> : <div><dt>Kelompok reviewer, form, dan bobot internal</dt><dd>{draft.reviewerGroups.map((group) => <section key={group.id}><strong>{group.kind === 'Kustom' ? group.label : reviewerKindLabels[group.kind]} · reviewer {group.weight ?? 0}% · total form {getTemplateGroupFormWeightTotal(group)}%</strong>{group.forms.map((assignment) => { const form = performanceForms.find((item) => item.id === assignment.formId); const selectedSections = form?.sections.map((section) => ({ ...section, questions: section.questions.filter((question) => assignment.questionIds === undefined || assignment.questionIds.includes(question.id)) })).filter((section) => section.questions.length); return <span key={assignment.formId}>{form?.title ?? 'Form tidak tersedia'} · {assignment.weight}% · {selectedSections?.flatMap((section) => section.questions.map((question) => question.title)).join(', ')}</span> })}</section>)}</dd></div>}<div><dt>Konfigurasi perusahaan</dt><dd>Versi {templateScoringConfiguration.version} · skala {templateScoringConfiguration.scaleType ?? 'Numerik 1–5'} · {templateScoringConfiguration.grades.length} grade · berlaku lintas template</dd></div></dl><div className={`assessment-form-assignment-total ${formWeightIssues.length || reviewerWeightIssues.length ? 'is-incomplete' : 'is-complete'}`}><strong>Validasi bobot internal</strong><span>{[...reviewerWeightIssues, ...formWeightIssues].join(' ') || (draft.componentType === 'KPI' ? 'Bobot pertanyaan KPI pada form berjumlah 100%.' : 'Bobot reviewer template dan form per kelompok masing-masing berjumlah 100%.')}</span></div><p className="assessment-config-note">Bobot siklus belum diatur. HR menetapkannya saat memilih komponen ini pada Assessment Cycle.</p></section>}
    {error && <p className="assessment-validation" role="alert">{error}</p>}
    <footer className="form-action-bar assessment-wizard-footer"><Button onClick={() => step === 1 ? onNavigate(root) : gotoStep(step - 1)}>{step === 1 ? 'Batal' : 'Kembali'}</Button><div><Button variant="outline" onClick={() => save(false)}>Simpan sebagai draft</Button>{step < 4 ? <Button variant="primary" disabled={step === 2 && !componentSetupValid || step === 3 && !scoringStepValid} onClick={() => { if (validate(step + 1)) gotoStep(step + 1) }}>Lanjutkan</Button> : <Button variant="primary" onClick={() => save(true)}>Publikasikan versi {draft.version ?? 1}</Button>}</div></footer>
  </main>
}
