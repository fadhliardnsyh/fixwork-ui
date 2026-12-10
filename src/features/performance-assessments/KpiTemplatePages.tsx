import { useEffect, useMemo, useRef, useState } from 'react'
import { Archive, ArrowDown, ArrowUp, ChevronDown, Edit3, MoreHorizontal, Plus, Power, Search, Trash2 } from 'lucide-react'
import { ActionPopover, Button, ConfirmationDialog, EmptyState, FormField, ProgressStepper, SelectField, Surface, TextAreaField, TextField } from '../../components/ui'
import { SharedDataTable } from '../../components/SharedDataTable'
import type { AssessmentCycle, KpiPeriodPlan, KpiTemplate, KpiTemplateIndicator, KpiThreshold } from './types'
import { cloneKpiTemplate, createKpiIndicator, createKpiTemplate, snapshotKpiTemplate, validateKpiTemplate } from './kpiTemplateData'

const root = '/performa/key-performance-indicator'
const kpiTemplateSteps = [{ id: 'info', label: 'Informasi Template' }, { id: 'indicators', label: 'Indikator KPI' }, { id: 'review', label: 'Tinjau dan Simpan' }]
const customUnitValue = '__custom_unit__'
const kpiUnitOptions = [
  { value: '%', label: 'Persentase (%)' },
  { value: 'IDR', label: 'Rupiah (IDR)' },
  { value: 'jumlah/unit', label: 'Jumlah/unit' },
  { value: 'jam', label: 'Jam' },
  { value: 'hari', label: 'Hari' },
  { value: 'skor', label: 'Skor' },
  { value: customUnitValue, label: 'Lainnya' },
]
const unitAliases: Record<string, string> = { percent: '%', percentage: '%', persen: '%', '%': '%', rupiah: 'IDR', idr: 'IDR', rp: 'IDR', jumlah: 'jumlah/unit', unit: 'jumlah/unit', 'jumlah/unit': 'jumlah/unit', jam: 'jam', hour: 'jam', hours: 'jam', hari: 'hari', day: 'hari', days: 'hari', skor: 'skor', score: 'skor' }
const unitChoiceFor = (unit: string) => unit.trim() ? unitAliases[unit.trim().toLocaleLowerCase('id-ID')] ?? customUnitValue : ''
const formatKpiUnitValue = (value: string, unit: string) => unit === '%' ? `${value}%` : `${value} ${unit}`
const statusClass = (status: KpiTemplate['status']) => status === 'Aktif' ? 'performance-status--active' : status === 'Nonaktif' ? 'performance-status--archived' : 'performance-status--draft'
const dateLabel = (date: string) => date ? new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${date}T00:00:00`)) : '—'
const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T

export function KpiTemplateListPage({ templates, onChange, onNavigate, assessmentCycles = [], kpiPlans = [], loading = false, error = '' }: { templates: KpiTemplate[]; onChange: (items: KpiTemplate[]) => void; onNavigate: (path: string) => void; assessmentCycles?: AssessmentCycle[]; kpiPlans?: KpiPeriodPlan[]; loading?: boolean; error?: string }) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('Semua status')
  const [menuId, setMenuId] = useState<string | null>(null)
  const [selected, setSelected] = useState<KpiTemplate | null>(null)
  const [action, setAction] = useState<'delete' | 'activate' | 'deactivate' | null>(null)
  const actionRef = useRef<HTMLButtonElement>(null)
  const filtered = useMemo(() => templates.filter((item) => (status === 'Semua status' || item.status === status) && `${item.name} ${item.description}`.toLocaleLowerCase('id-ID').includes(query.trim().toLocaleLowerCase('id-ID'))).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)), [templates, status, query])
  const selectedIsUsed = selected ? kpiPlans.some((plan) => plan.templateId === selected.id) || assessmentCycles.some((cycle) => cycle.kpiTemplateSelections?.some((selection) => selection.templateId === selected.id) || cycle.kpiRecordsByTarget && Object.values(cycle.kpiRecordsByTarget).some((records) => records.some((record) => record.templateId === selected.id)) || cycle.kpiRecordsByScope && Object.values(cycle.kpiRecordsByScope).some((records) => records.some((record) => record.templateId === selected.id))) : false
  const selectedActivationIssues = selected && action === 'activate' ? validateKpiTemplate(selected) : []
  const closeConfirmation = () => { setSelected(null); setAction(null) }
  const confirmAction = () => {
    if (!selected || !action || action === 'activate' && validateKpiTemplate(selected).length) return
    if (action === 'delete' && selectedIsUsed) onChange(templates.map((item) => item.id === selected.id ? { ...item, status: 'Nonaktif', updatedAt: new Date().toISOString().slice(0, 10) } : item))
    else if (action === 'delete') onChange(templates.filter((item) => item.id !== selected.id))
    else onChange(templates.map((item) => item.id === selected.id ? { ...item, status: action === 'activate' ? 'Aktif' : 'Nonaktif', updatedAt: new Date().toISOString().slice(0, 10) } : item))
    closeConfirmation()
  }
  const rowActions = (template: KpiTemplate) => [
    { label: 'Edit template', icon: <Edit3 size={16} />, onSelect: () => onNavigate(`${root}/${encodeURIComponent(template.id)}/edit`) },
    { label: template.status === 'Aktif' ? 'Nonaktifkan' : 'Aktifkan', icon: template.status === 'Aktif' ? <Archive size={16} /> : <Power size={16} />, onSelect: () => { setSelected(template); setAction(template.status === 'Aktif' ? 'deactivate' : 'activate') } },
    { label: 'Hapus template', icon: <Trash2 size={16} />, onSelect: () => { setSelected(template); setAction('delete') } },
  ]
  return <main className="content performance-content assessment-content kpi-library-page">
    <div className="area-heading assessment-heading"><div><div className="eyebrow">PERFORMA</div><h1>Key Performance Indicator</h1><p>Kelola template KPI reusable terpisah dari Performance Form.</p></div></div>
    <p className="assessment-section-help">Template KPI untuk rencana dan hasil setiap karyawan.</p>
    <Surface className="performance-list-card kpi-library-surface">
      <div className="assessment-toolbar kpi-library-toolbar"><TextField className="search-field" leading={<Search size={15} aria-hidden="true" />} value={query} onChange={(event) => setQuery(event.currentTarget.value)} placeholder="Cari nama atau deskripsi template" aria-label="Cari template KPI" /><SelectField searchable className="assessment-status-filter" value={status} options={['Semua status', 'Draft', 'Aktif', 'Nonaktif'].map((value) => ({ value, label: value }))} onValueChange={setStatus} ariaLabel="Filter status KPI" /><Button variant="primary" onClick={() => onNavigate(`${root}/new`)}><Plus size={16} />Buat Template KPI</Button></div>
      {error && <div className="performance-validation kpi-library-error" role="alert"><strong>Template KPI tidak dapat dimuat.</strong><span>{error}</span></div>}
      <div className="performance-table-wrap"><SharedDataTable dataCount={filtered.length} caption="Daftar template KPI" loading={loading} loadingLabel="Memuat template KPI…" stickyActionColumn resetKey={`${query}|${status}`}><table className="assessment-table assessment-template-table kpi-template-table"><thead><tr><th>Nama template</th><th>Jumlah indikator</th><th>Status</th><th>Terakhir diperbarui</th><th className="action-cell">Aksi</th></tr></thead><tbody>
        {filtered.map((template) => <tr key={template.id}><td><button className="performance-title-link" type="button" onClick={() => onNavigate(`${root}/${encodeURIComponent(template.id)}/edit`)}>{template.name || 'Tanpa nama'}</button><small>{template.description}</small><small>Versi {template.version}</small></td><td>{template.indicators.length} indikator</td><td><span className={`performance-status ${statusClass(template.status)}`}>{template.status}</span></td><td>{dateLabel(template.updatedAt)}</td><td className="action-cell"><div className="candidate-action-control" ref={menuId === template.id ? (element) => { if (element) actionRef.current = element.querySelector('button') } : undefined}><Button variant="icon" className="more-action" aria-label={`Aksi template ${template.name}`} aria-haspopup="menu" aria-expanded={menuId === template.id} onClick={(event) => { setMenuId(menuId === template.id ? null : template.id); actionRef.current = event.currentTarget }}><MoreHorizontal size={20} /></Button><ActionPopover open={menuId === template.id} anchorRef={actionRef} label={`Aksi template ${template.name}`} onClose={() => setMenuId(null)} actions={rowActions(template)} /></div></td></tr>)}
        {!filtered.length && <EmptyState asTableRow colSpan={5} className="empty-state--table" title={error ? 'Data template tidak tersedia' : templates.length ? 'Tidak ada hasil pencarian' : 'Belum ada template KPI'} text={error ? 'Coba muat ulang halaman atau hubungi administrator.' : templates.length ? 'Ubah kata kunci atau filter status untuk melihat template lain.' : 'Buat template KPI pertama.'} />}
      </tbody></table></SharedDataTable></div>
    </Surface>
    {selected && action && <div className="po-create-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) closeConfirmation() }}><ConfirmationDialog icon={action === 'delete' ? <Trash2 size={30} /> : action === 'activate' ? <Power size={30} /> : <Archive size={30} />} title={action === 'delete' ? `Hapus template KPI ${selected.name}?` : `${action === 'activate' ? 'Aktifkan' : 'Nonaktifkan'} template KPI ${selected.name}?`} description={action === 'delete' ? selectedIsUsed ? 'Template ini sudah digunakan pada rencana KPI atau siklus penilaian. Template akan dinonaktifkan untuk penggunaan baru dan data historis tetap tersimpan.' : 'Template ini akan dihapus dari daftar dan tidak tersedia untuk penggunaan baru.' : action === 'activate' && selectedActivationIssues.length ? `Template belum dapat diaktifkan. ${selectedActivationIssues.join(' ')}` : 'Perubahan status berlaku untuk pemilihan template baru. Snapshot pada siklus yang sudah dibuat tidak berubah.'} confirmLabel={action === 'delete' ? selectedIsUsed ? 'Nonaktifkan template' : 'Hapus template' : action === 'activate' ? 'Aktifkan template' : 'Nonaktifkan template'} cancelLabel="Batal" actionTone={action === 'delete' ? 'destructive' : 'primary'} confirmDisabled={selectedActivationIssues.length > 0} onCancel={closeConfirmation} onClose={closeConfirmation} onConfirm={confirmAction} /></div>}
  </main>
}

function KpiIndicatorAccordionItem({ indicator, index, expanded, showErrors, canMoveUp, canMoveDown, onToggle, onChange, onMove, onRemove }: { indicator: KpiTemplateIndicator; index: number; expanded: boolean; showErrors: boolean; canMoveUp: boolean; canMoveDown: boolean; onToggle: () => void; onChange: (patch: Partial<KpiTemplateIndicator>) => void; onMove: (offset: -1 | 1) => void; onRemove: () => void }) {
  const nameRef = useRef<HTMLInputElement>(null)
  const [unitChoice, setUnitChoice] = useState(() => unitChoiceFor(indicator.unit))
  const sectionId = `kpi-indicator-section-${indicator.id}`
  const fieldError = (key: 'name' | 'description' | 'unit' | 'weight') => {
    if (!showErrors) return ''
    if (key === 'name' && !indicator.name.trim()) return 'Isi nama indikator.'
    if (key === 'description' && !indicator.description.trim()) return 'Isi deskripsi indikator KPI.'
    if (key === 'unit' && unitChoice === customUnitValue && indicator.unit.trim().length > 30) return 'Unit khusus maksimal 30 karakter.'
    if (key === 'unit' && !indicator.unit.trim()) return unitChoice === customUnitValue ? 'Isi unit khusus.' : 'Pilih unit pengukuran.'
    if (key === 'weight' && (!Number.isInteger(indicator.weight) || indicator.weight <= 0 || indicator.weight > 100)) return 'Bobot harus bilangan bulat antara 1% dan 100%.'
    return ''
  }
  const thresholds = indicator.thresholds ?? []
  const unitLabel = indicator.unit || 'unit'
  const addThreshold = () => onChange({ thresholds: [...thresholds, { id: `KPI-THR-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, minimum: '', maximum: '', value: '' }] })
  const updateThreshold = (id: string, patch: Partial<KpiThreshold>) => onChange({ thresholds: thresholds.map((item) => item.id === id ? { ...item, ...patch } : item) })
  const removeThreshold = (id: string) => onChange({ thresholds: thresholds.filter((item) => item.id !== id) })
  const thresholdError = (threshold: KpiThreshold) => {
    if (!showErrors) return ''
    const values = [threshold.minimum, threshold.maximum, threshold.value]
    if (!values.every((value) => value.trim() !== '' && Number.isFinite(Number(value)))) return 'Minimum, maksimum, dan Nilai harus berupa angka.'
    if (Number(threshold.minimum) > Number(threshold.maximum)) return 'Minimum tidak boleh lebih besar dari maksimum.'
    const overlaps = thresholds.some((other) => other.id !== threshold.id && other.minimum.trim() !== '' && other.maximum.trim() !== '' && Number.isFinite(Number(other.minimum)) && Number.isFinite(Number(other.maximum)) && Number(other.minimum) <= Number(other.maximum) && Number(threshold.minimum) <= Number(other.maximum) && Number(threshold.maximum) >= Number(other.minimum))
    return overlaps ? 'Rentang ini tumpang tindih dengan ambang lain.' : ''
  }
  useEffect(() => {
    if (!expanded) return
    nameRef.current?.focus()
    nameRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [expanded])
  return <article className={`kpi-indicator-accordion-item${expanded ? ' is-expanded' : ''}`}>
    <header className="kpi-indicator-accordion-header">
      <button type="button" className="kpi-indicator-accordion-trigger" aria-expanded={expanded} aria-controls={sectionId} onClick={onToggle}>
        <span className="kpi-indicator-accordion-title"><strong>Indikator {index + 1}</strong><small>{indicator.name || 'Nama belum diisi'}</small></span>
        <span className="kpi-indicator-accordion-summary"><span>{indicator.unit || 'Unit belum diisi'}</span><span>{indicator.direction}</span><strong>{indicator.weight || 0}%</strong></span>
        <ChevronDown size={17} aria-hidden="true" />
      </button>
    </header>
    <div className="kpi-indicator-accordion-content" id={sectionId} aria-label={`Edit Indikator ${index + 1}`} hidden={!expanded}>
      <div className="assessment-fields-grid">
        <FormField label="Nama indikator *"><TextField inputRef={nameRef} value={indicator.name} onChange={(event) => onChange({ name: event.currentTarget.value })} aria-invalid={Boolean(fieldError('name'))} aria-describedby={fieldError('name') ? `${indicator.id}-name-error` : undefined} />{fieldError('name') && <small className="assessment-field-error" id={`${indicator.id}-name-error`} role="alert">{fieldError('name')}</small>}</FormField>
        <FormField label="Unit pengukuran *"><SelectField searchable value={unitChoice} options={kpiUnitOptions} onValueChange={(value) => { setUnitChoice(value); onChange({ unit: value === customUnitValue ? unitChoice === customUnitValue ? indicator.unit : '' : value }) }} ariaLabel={`Unit pengukuran indikator ${index + 1}`} invalid={Boolean(fieldError('unit'))} ariaDescribedBy={fieldError('unit') ? `${indicator.id}-unit-error` : undefined} searchPlaceholder="Cari unit pengukuran" /><small className="po-help-text">Unit untuk mengukur target dan realisasi.</small>{fieldError('unit') && <small className="assessment-field-error" id={`${indicator.id}-unit-error`} role="alert">{fieldError('unit')}</small>}</FormField>
        {unitChoice === customUnitValue && <FormField className="assessment-field-wide" label="Unit khusus *"><TextField value={indicator.unit} maxLength={30} onChange={(event) => onChange({ unit: event.currentTarget.value })} placeholder="Contoh: insiden" aria-invalid={Boolean(fieldError('unit'))} aria-describedby={fieldError('unit') ? `${indicator.id}-custom-unit-error` : undefined} />{fieldError('unit') && <small className="assessment-field-error" id={`${indicator.id}-custom-unit-error`} role="alert">{fieldError('unit')}</small>}</FormField>}
        <FormField label="Arah pencapaian *"><SelectField value={indicator.direction} options={[{ value: 'Lebih tinggi lebih baik', label: 'Lebih tinggi lebih baik' }, { value: 'Lebih rendah lebih baik', label: 'Lebih rendah lebih baik' }]} onValueChange={(value) => onChange({ direction: value as KpiTemplateIndicator['direction'] })} ariaLabel={`Arah pencapaian indikator ${index + 1}`} /></FormField>
        <FormField label="Bobot internal (%) *"><TextField type="number" min="1" max="100" step="1" value={indicator.weight || ''} onChange={(event) => onChange({ weight: Number(event.currentTarget.value) })} aria-invalid={Boolean(fieldError('weight'))} aria-describedby={fieldError('weight') ? `${indicator.id}-weight-error` : undefined} />{fieldError('weight') && <small className="assessment-field-error" id={`${indicator.id}-weight-error`} role="alert">{fieldError('weight')}</small>}</FormField>
        <FormField className="assessment-field-wide" label="Penanganan nilai indikator *"><SelectField value={indicator.valueHandling ?? 'direct'} options={[{ value: 'direct', label: 'Nilai langsung' }, { value: 'threshold', label: 'Gunakan ambang indikator' }]} onValueChange={(value) => onChange({ valueHandling: value as NonNullable<KpiTemplateIndicator['valueHandling']> })} ariaLabel={`Penanganan nilai indikator ${index + 1}`} /><small className="po-help-text">Nilai langsung memakai angka yang dimasukkan. Ambang mengubah hasil pengukuran melalui pemetaan rentang ke Nilai.</small></FormField>
        <FormField className="assessment-field-wide" label="Deskripsi Indikator KPI *"><TextAreaField rows={3} value={indicator.description} onChange={(event) => onChange({ description: event.currentTarget.value })} placeholder="Jelaskan apa yang diukur oleh indikator KPI ini." aria-invalid={Boolean(fieldError('description'))} aria-describedby={fieldError('description') ? `${indicator.id}-description-error` : undefined} /><small className="po-help-text">Deskripsikan hal yang diukur oleh indikator KPI ini.</small>{fieldError('description') && <small className="assessment-field-error" id={`${indicator.id}-description-error`} role="alert">{fieldError('description')}</small>}</FormField>
        <FormField className="assessment-field-wide" label="Panduan bukti atau verifikasi (opsional)"><TextField value={indicator.evidenceGuidance} onChange={(event) => onChange({ evidenceGuidance: event.currentTarget.value })} placeholder="Contoh: laporan sumber yang perlu diperiksa" /></FormField>
      </div>
      {indicator.valueHandling === 'threshold' && <section className="kpi-threshold-section" aria-labelledby={`${indicator.id}-threshold-title`}>
        <header className="kpi-threshold-heading"><div><h3 id={`${indicator.id}-threshold-title`}>Ambang indikator</h3><p>Atur rentang {unitLabel} dan Nilai yang sesuai. Semua batas menggunakan unit pengukuran indikator.</p></div><Button variant="outline" onClick={addThreshold}><Plus size={15} />Tambah ambang</Button></header>
        {thresholds.length ? <div className="kpi-threshold-list">{thresholds.map((threshold, thresholdIndex) => <div className="kpi-threshold-row" key={threshold.id}>
          <FormField label={`Minimum (${unitLabel})`}><TextField type="number" step="any" value={threshold.minimum} onChange={(event) => updateThreshold(threshold.id, { minimum: event.currentTarget.value })} placeholder="0" aria-label={`Minimum ambang ${thresholdIndex + 1} (${unitLabel})`} aria-invalid={Boolean(thresholdError(threshold))} aria-describedby={thresholdError(threshold) ? `${threshold.id}-error` : undefined} /></FormField>
          <FormField label={`Maksimum (${unitLabel})`}><TextField type="number" step="any" value={threshold.maximum} onChange={(event) => updateThreshold(threshold.id, { maximum: event.currentTarget.value })} placeholder="25" aria-label={`Maksimum ambang ${thresholdIndex + 1} (${unitLabel})`} aria-invalid={Boolean(thresholdError(threshold))} aria-describedby={thresholdError(threshold) ? `${threshold.id}-error` : undefined} /></FormField>
          <FormField label="Nilai"><TextField type="number" step="any" value={threshold.value} onChange={(event) => updateThreshold(threshold.id, { value: event.currentTarget.value })} placeholder="Masukkan nilai" aria-label={`Nilai ambang ${thresholdIndex + 1}`} aria-invalid={Boolean(thresholdError(threshold))} aria-describedby={thresholdError(threshold) ? `${threshold.id}-error` : undefined} /></FormField>
          <Button variant="ghost" className="kpi-threshold-remove" aria-label={`Hapus ambang ${thresholdIndex + 1}`} onClick={() => removeThreshold(threshold.id)}><Trash2 size={15} />Hapus</Button>
          {thresholdError(threshold) && <small className="assessment-field-error kpi-threshold-row-error" id={`${threshold.id}-error`} role="alert">{thresholdError(threshold)}</small>}
          <small className="kpi-threshold-range-preview">{formatKpiUnitValue(threshold.minimum || '—', unitLabel)}–{formatKpiUnitValue(threshold.maximum || '—', unitLabel)}</small>
        </div>)}</div> : <p className="kpi-threshold-empty">Belum ada ambang. Tambahkan baris untuk mengatur rentang dan Nilai.</p>}
      </section>}
      <div className="kpi-indicator-accordion-actions"><Button variant="outline" disabled={!canMoveUp} onClick={() => onMove(-1)}><ArrowUp size={15} />Naikkan</Button><Button variant="outline" disabled={!canMoveDown} onClick={() => onMove(1)}><ArrowDown size={15} />Turunkan</Button><Button variant="ghost" onClick={onRemove}><Trash2 size={15} />Hapus indikator</Button></div>
    </div>
  </article>
}

function KpiIndicatorReviewAccordionItem({ indicator, index, expanded, onToggle }: { indicator: KpiTemplateIndicator; index: number; expanded: boolean; onToggle: () => void }) {
  const sectionId = `kpi-review-indicator-${indicator.id}`
  return <article className={`kpi-indicator-accordion-item${expanded ? ' is-expanded' : ''}`}>
    <header className="kpi-indicator-accordion-header">
      <button type="button" className="kpi-indicator-accordion-trigger" aria-expanded={expanded} aria-controls={sectionId} onClick={onToggle}>
        <span className="kpi-indicator-accordion-title"><strong>Indikator {index + 1}</strong><small>{indicator.name || 'Tanpa nama'}</small></span>
        <span className="kpi-indicator-accordion-summary"><span>{indicator.unit || 'Unit belum diisi'}</span><span>{indicator.direction}</span><strong>{indicator.weight || 0}%</strong></span>
        <ChevronDown size={17} aria-hidden="true" />
      </button>
    </header>
    <div className="kpi-indicator-accordion-content kpi-indicator-review-content" id={sectionId} hidden={!expanded}>
      <dl className="kpi-indicator-review-details">
        <div><dt>Deskripsi Indikator KPI</dt><dd>{indicator.description || 'Belum diisi'}</dd></div>
        <div><dt>Penanganan nilai</dt><dd>{indicator.valueHandling === 'threshold' ? 'Gunakan ambang indikator' : 'Nilai langsung'}</dd></div>
        {indicator.valueHandling === 'threshold' && indicator.thresholds?.length ? <div><dt>Ambang ({indicator.unit})</dt><dd>{indicator.thresholds.map((threshold) => `${formatKpiUnitValue(threshold.minimum || '—', indicator.unit)}–${formatKpiUnitValue(threshold.maximum || '—', indicator.unit)} → Nilai ${threshold.value || '—'}`).join(' · ')}</dd></div> : null}
        {indicator.evidenceGuidance && <div><dt>Panduan bukti atau verifikasi</dt><dd>{indicator.evidenceGuidance}</dd></div>}
      </dl>
    </div>
  </article>
}

export function KpiTemplateEditorPage({ templateId, templates, onChange, onNavigate }: { templateId?: string; templates: KpiTemplate[]; onChange: (items: KpiTemplate[]) => void; onNavigate: (path: string) => void }) {
  const existing = templateId ? templates.find((item) => item.id === templateId) : undefined
  const [draft, setDraft] = useState<KpiTemplate>(() => existing ? { ...cloneKpiTemplate(existing), scope: 'Individu' } : createKpiTemplate())
  const [step, setStep] = useState(1)
  const [errors, setErrors] = useState<string[]>([])
  const [expandedIndicatorIds, setExpandedIndicatorIds] = useState<Set<string>>(() => new Set())
  const [expandedReviewIndicatorIds, setExpandedReviewIndicatorIds] = useState<Set<string>>(() => new Set())
  const [showIndicatorErrors, setShowIndicatorErrors] = useState(false)
  const [removingIndicator, setRemovingIndicator] = useState<KpiTemplateIndicator | null>(null)
  const totalWeight = draft.indicators.reduce((sum, item) => sum + (Number.isFinite(item.weight) ? item.weight : 0), 0)
  const customUnitIssues = draft.indicators.flatMap((item, index) => unitChoiceFor(item.unit) === customUnitValue && item.unit.trim().length > 30 ? [`Indikator ${index + 1}: unit khusus maksimal 30 karakter.`] : [])
  const validationIssues = [...validateKpiTemplate(draft), ...customUnitIssues]
  const patchDraft = (patch: Partial<KpiTemplate>) => { setDraft((current) => ({ ...current, ...patch })); setErrors([]) }
  const updateIndicator = (id: string, patch: Partial<KpiTemplateIndicator>) => {
    setDraft((current) => ({ ...current, indicators: current.indicators.map((item) => item.id === id ? { ...item, ...patch } : item) }))
    setErrors([])
  }
  const addIndicator = () => {
    const indicator = createKpiIndicator()
    setDraft((current) => ({ ...current, indicators: [...current.indicators, indicator] }))
    setExpandedIndicatorIds((current) => new Set(current).add(indicator.id))
  }
  const toggleIndicator = (id: string) => setExpandedIndicatorIds((current) => {
    const next = new Set(current)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    return next
  })
  const toggleReviewIndicator = (id: string) => setExpandedReviewIndicatorIds((current) => {
    const next = new Set(current)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    return next
  })
  const moveIndicator = (id: string, offset: -1 | 1) => setDraft((current) => {
    const index = current.indicators.findIndex((item) => item.id === id)
    const target = index + offset
    if (index < 0 || target < 0 || target >= current.indicators.length) return current
    const indicators = [...current.indicators]
    ;[indicators[index], indicators[target]] = [indicators[target], indicators[index]]
    return { ...current, indicators }
  })
  const validateInfo = () => {
    const issues = [...(!draft.name.trim() ? ['Isi nama template KPI.'] : [])]
    setErrors(issues)
    return issues.length === 0
  }
  const commit = (activate: boolean) => {
    const issues = [...validateKpiTemplate(draft), ...customUnitIssues]
    if (activate && draft.status === 'Nonaktif' && existing?.version !== draft.version) issues.push('Simpan perubahan versi sebelum mengaktifkan template.')
    setErrors(issues)
    if (issues.length) return
    const priorSnapshot = existing ? snapshotKpiTemplate(existing) : undefined
    const nextVersion = existing && (draft.name !== existing.name || draft.description !== existing.description || draft.scope !== existing.scope || JSON.stringify(draft.indicators) !== JSON.stringify(existing.indicators)) ? existing.version + 1 : existing?.version ?? 1
    const saved: KpiTemplate = { ...clone(draft), scope: 'Individu', version: nextVersion, status: activate ? 'Aktif' : draft.status === 'Aktif' ? 'Aktif' : 'Draft', updatedAt: new Date().toISOString().slice(0, 10), versionHistory: existing?.versionHistory ?? [], ...(priorSnapshot && nextVersion > existing!.version ? { versionHistory: [...(existing?.versionHistory ?? []), priorSnapshot] } : {}) }
    onChange(existing ? templates.map((item) => item.id === saved.id ? saved : item) : [saved, ...templates])
    onNavigate(root)
  }
  const continueStep = () => {
    if (step === 1) {
      if (validateInfo()) { setErrors([]); setStep(2) }
      return
    }
    const issues = [...validateKpiTemplate(draft), ...customUnitIssues]
    setShowIndicatorErrors(true)
    if (issues.length) {
      setErrors(issues)
      const incompleteIds = draft.indicators.filter((item) => !item.name.trim() || !item.description.trim() || !item.unit.trim() || unitChoiceFor(item.unit) === customUnitValue && item.unit.trim().length > 30 || !Number.isInteger(item.weight) || item.weight <= 0 || item.weight > 100).map((item) => item.id)
      setExpandedIndicatorIds((current) => new Set([...current, ...incompleteIds]))
      return
    }
    setErrors([])
    setStep((current) => Math.min(3, current + 1))
  }
  const weightMessage = totalWeight === 100 ? 'Total bobot indikator sudah valid.' : totalWeight < 100 ? `Tambahkan ${100 - totalWeight}% agar totalnya 100%.` : `Kurangi ${totalWeight - 100}% agar totalnya tepat 100%.`
  return <main className="content performance-content assessment-content assessment-template-editor kpi-template-editor-page">
    <div className="performance-editor-heading"><div><h1>{existing ? 'Edit Template KPI' : 'Buat Template KPI'}</h1><p>Buat template reusable untuk target karyawan individu.</p></div><span className={`performance-status ${statusClass(draft.status)}`}>{draft.status}</span></div>
    <ProgressStepper steps={kpiTemplateSteps} currentStep={step} ariaLabel="Langkah template KPI" />
    {step === 1 && <section className="assessment-form-step" aria-labelledby="kpi-template-info-title"><h2 id="kpi-template-info-title">Informasi Template</h2><p className="assessment-section-help">Tentukan nama template KPI dan indikator yang digunakan.</p><div className="assessment-fields-grid"><FormField className="assessment-field-wide" label="Nama template *"><TextField value={draft.name} onChange={(event) => patchDraft({ name: event.currentTarget.value })} aria-label="Nama template KPI" /></FormField><FormField className="assessment-field-wide" label="Deskripsi"><TextAreaField rows={3} value={draft.description} onChange={(event) => patchDraft({ description: event.currentTarget.value })} placeholder="Jelaskan tujuan dan konteks template KPI ini." /></FormField></div></section>}
    {step === 2 && <section className="assessment-form-step kpi-indicator-step" aria-labelledby="kpi-template-indicators-title"><header className="assessment-step-section-heading kpi-indicator-step-heading"><div><h2 id="kpi-template-indicators-title">Indikator KPI</h2><p className="assessment-section-help">Tentukan indikator pembentuk template dan distribusikan bobot internalnya. Total semua indikator harus tepat 100%.</p></div></header>
      <div className={`assessment-form-assignment-total kpi-indicator-weight-summary ${totalWeight === 100 ? 'is-complete' : 'is-incomplete'}`} aria-live="polite"><strong>Total bobot internal</strong><span className="kpi-indicator-weight-value">{totalWeight}% / 100%</span><span>{weightMessage}</span></div>
      {errors.length > 0 && showIndicatorErrors && <div className="assessment-validation" role="alert"><strong>Lengkapi indikator sebelum melanjutkan.</strong><ul>{errors.map((issue) => <li key={issue}>{issue}</li>)}</ul></div>}
      {draft.indicators.length > 0 ? <><div className="kpi-indicator-accordion-list">{draft.indicators.map((item, index) => <KpiIndicatorAccordionItem key={item.id} indicator={item} index={index} expanded={expandedIndicatorIds.has(item.id)} showErrors={showIndicatorErrors} canMoveUp={index > 0} canMoveDown={index < draft.indicators.length - 1} onToggle={() => toggleIndicator(item.id)} onChange={(patch) => updateIndicator(item.id, patch)} onMove={(offset) => moveIndicator(item.id, offset)} onRemove={() => setRemovingIndicator(item)} />)}</div><div className="kpi-indicator-add-action"><Button variant="outline" onClick={addIndicator}><Plus size={15} />Tambah indikator</Button></div></> : <Surface className="assessment-list-surface kpi-indicator-empty-surface"><EmptyState className="empty-state--compact" title="Belum ada indikator KPI" text="Tambahkan indikator pertama untuk menyusun target dan bobot template." action={<Button variant="outline" onClick={addIndicator}><Plus size={15} />Tambah indikator</Button>} /></Surface>}
    </section>}
    {step === 3 && <section className="assessment-form-step kpi-template-review-step" aria-labelledby="kpi-template-review-title">
      <div className="kpi-review-section-heading"><div><h2 id="kpi-template-review-title">Tinjau dan Simpan</h2><p className="assessment-section-help">Periksa informasi template dan indikator sebelum menyimpan atau mengaktifkan.</p></div></div>
      <Surface className="kpi-template-info-preview">
        <h3>{draft.name || 'Belum diisi'}</h3>
        <p>{draft.description || 'Belum diisi'}</p>
        <div className="kpi-template-info-labels" aria-label="Status template">
          <span className={`performance-status ${statusClass(draft.status)}`}>Status: {draft.status}</span>
        </div>
      </Surface>
      <div className={`assessment-form-assignment-total kpi-indicator-weight-summary ${totalWeight === 100 ? 'is-complete' : 'is-incomplete'}`} aria-live="polite"><strong>Total bobot internal</strong><span className="kpi-indicator-weight-value">{totalWeight}% / 100%</span><span>{weightMessage}</span></div>
      <div className="kpi-review-indicators">
        <div className="kpi-review-section-heading"><div><h3>Pratinjau indikator KPI</h3><p className="assessment-section-help">Buka indikator untuk meninjau definisi dan panduan bukti.</p></div></div>
        {draft.indicators.length ? <div className="kpi-indicator-accordion-list">{draft.indicators.map((item, index) => <KpiIndicatorReviewAccordionItem key={item.id} indicator={item} index={index} expanded={expandedReviewIndicatorIds.has(item.id)} onToggle={() => toggleReviewIndicator(item.id)} />)}</div> : <Surface className="assessment-list-surface kpi-indicator-empty-surface"><EmptyState className="empty-state--compact" title="Belum ada indikator KPI" text="Kembali ke langkah Indikator KPI untuk menambahkan indikator." /></Surface>}
      </div>
      {errors.length > 0 && <div className="assessment-validation" role="alert"><strong>Template belum dapat disimpan. Lengkapi informasi sebelum menyimpan atau mengaktifkan.</strong><ul>{errors.map((issue) => <li key={issue}>{issue}</li>)}</ul></div>}
      {validationIssues.length > 0 && errors.length === 0 && <div className="assessment-inline-weight-errors" role="status"><strong>Perlu dilengkapi sebelum aktivasi</strong>{validationIssues.map((issue) => <p key={issue}>{issue}</p>)}</div>}
    </section>}
    <footer className="form-action-bar assessment-wizard-footer kpi-template-wizard-footer"><Button variant="outline" onClick={() => step === 1 ? onNavigate(root) : setStep((current) => current - 1)}>{step === 1 ? 'Batal' : 'Kembali'}</Button><div>{step < 3 ? <Button variant="primary" onClick={continueStep}>Lanjutkan</Button> : <><Button variant="outline" onClick={() => commit(false)}>Simpan sebagai draft</Button><Button variant="primary" disabled={validationIssues.length > 0} onClick={() => commit(true)}>Aktifkan template</Button></>}</div></footer>
    {removingIndicator && <div className="po-create-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setRemovingIndicator(null) }}><ConfirmationDialog actionTone="destructive" icon={<Trash2 size={30} />} title={`Hapus indikator ${removingIndicator.name || 'ini'}?`} description="Indikator ini akan dihapus dari template saat ini. Perubahan baru disimpan setelah menyimpan template." confirmLabel="Hapus indikator" cancelLabel="Batal" onCancel={() => setRemovingIndicator(null)} onConfirm={() => { setDraft((current) => ({ ...current, indicators: current.indicators.filter((item) => item.id !== removingIndicator.id) })); setExpandedIndicatorIds((current) => { const next = new Set(current); next.delete(removingIndicator.id); return next }); setRemovingIndicator(null) }} /></div>}
  </main>
}
