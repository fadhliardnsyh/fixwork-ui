import { useEffect, useState } from 'react'
import { Check, Save } from 'lucide-react'
import { Button, FormField, SelectField, Surface, TextField } from '../../components/ui'
import type { PerformanceScoringConfiguration } from './scoring'
import { classifyPerformanceScore, validatePerformanceScoringConfiguration } from './scoring'

type Props = {
  configuration: PerformanceScoringConfiguration
  canEdit: boolean
  onSave: (configuration: PerformanceScoringConfiguration) => void
}

const clone = (value: PerformanceScoringConfiguration) => JSON.parse(JSON.stringify(value)) as PerformanceScoringConfiguration

export function ScoringConfigurationPanel({ configuration, canEdit, onSave }: Props) {
  const [draft, setDraft] = useState(() => clone(configuration))
  const [notice, setNotice] = useState('')
  useEffect(() => { setDraft(clone(configuration)) }, [configuration.version])

  const errors = validatePerformanceScoringConfiguration(draft)
  const sampleScore = 88.5
  const fixtureGrade = classifyPerformanceScore(sampleScore, draft)
  const update = (patch: Partial<PerformanceScoringConfiguration>) => setDraft((current) => ({ ...current, ...patch }))
  const updateGrade = (index: number, patch: Partial<PerformanceScoringConfiguration['grades'][number]>) => setDraft((current) => ({ ...current, grades: current.grades.map((grade, itemIndex) => itemIndex === index ? { ...grade, ...patch } : grade) }))
  const save = () => {
    if (!canEdit || errors.length) return
    const next = { ...clone(draft), version: configuration.version + 1, status: 'Aktif' as const, updatedAt: new Date().toISOString() }
    onSave(next)
    setDraft(clone(next))
    setNotice(`Konfigurasi perusahaan versi ${next.version} tersimpan. Template dan siklus yang sudah ada tetap memakai snapshot masing-masing.`)
  }

  return <div className="assessment-company-scoring-flow">
    <Surface className="assessment-scoring-section"><header className="assessment-section-header"><div><h3>Aturan respons Peer</h3><p>Persyaratan minimum dan anonimitas diperiksa pada kesiapan siklus dan saat hasil dirilis, ketika jumlah peserta dan respons sudah diketahui.</p></div></header><p className="assessment-scoring-total">Minimum respons Peer anonim <TextField className="assessment-scoring-inline" type="number" min="3" disabled={!canEdit} value={draft.minimumPeerResponses} onChange={(event) => update({ minimumPeerResponses: Number(event.target.value) })} /> respons selesai</p></Surface>

    <Surface className="assessment-scoring-section"><header className="assessment-section-header"><div><h3>Skala dan pemetaan nilai</h3><p>Atur cara skala rating dikonversi ke rentang angka 0–100. Respons tertulis tidak diberi skor otomatis.</p></div></header><div className="assessment-fields-grid assessment-scoring-scale-type"><FormField label="Jenis skala"><SelectField disabled={!canEdit} value={draft.scaleType ?? 'Numerik 1–5'} options={[{ value: 'Numerik 1–5', label: 'Numerik 1–5' }, { value: 'Kualitatif', label: 'Kualitatif dengan pemetaan angka' }]} onValueChange={(value) => update({ scaleType: value as PerformanceScoringConfiguration['scaleType'] })} ariaLabel="Jenis skala perusahaan" /></FormField><FormField label="Batas skor akhir"><TextField type="number" min="1" max="100" disabled={!canEdit} value={draft.scoreCap} onChange={(event) => update({ scoreCap: Number(event.target.value) })} /></FormField><FormField label="Jawaban N/A"><SelectField disabled={!canEdit} value={draft.allowNotApplicable ? 'enabled' : 'disabled'} options={[{ value: 'disabled', label: 'Nonaktif' }, { value: 'enabled', label: 'Diizinkan dengan alasan dan persetujuan HR' }]} onValueChange={(value) => update({ allowNotApplicable: value === 'enabled' })} ariaLabel="Aturan jawaban N/A" /></FormField></div>
      {draft.scaleType === 'Kualitatif' && <div className="assessment-company-mapping-list"><div className="assessment-template-selected-header"><span>Label skala</span><span>Nilai 0–100</span></div>{draft.ratingScale.map((rating) => <div className="assessment-template-selected-row" key={rating.label}><strong>{rating.label}</strong><TextField type="number" min="0" max="100" disabled={!canEdit} value={draft.qualitativeMapping[rating.label] ?? ''} aria-label={`Nilai untuk ${rating.label}`} onChange={(event) => update({ qualitativeMapping: { ...draft.qualitativeMapping, [rating.label]: event.target.value === '' ? Number.NaN : Number(event.target.value) } })} /></div>)}</div>}
      <p className="assessment-scoring-total">Skala aktif: <strong>{draft.ratingScale.map((item) => `${item.value} · ${item.label}`).join(' / ')}</strong></p>
    </Surface>

    <Surface className="assessment-scoring-section"><header className="assessment-section-header"><div><h3>Rentang grade perusahaan</h3><p>Rentang menutup skor 0 sampai batas skor tanpa celah atau tumpang tindih.</p></div></header><div className="assessment-grade-grid">{draft.grades.map((grade, index) => <div className="assessment-grade-row" key={grade.label}><strong>{grade.label}</strong><FormField label="Skor minimum"><TextField type="number" min="0" max="100" disabled={!canEdit} value={grade.min} onChange={(event) => updateGrade(index, { min: Number(event.target.value) })} /></FormField><FormField label="Skor maksimum"><TextField type="number" min="0" max="100" step="0.01" disabled={!canEdit} value={grade.max} onChange={(event) => updateGrade(index, { max: Number(event.target.value) })} /></FormField></div>)}</div></Surface>

    <Surface className="assessment-scoring-section"><header className="assessment-section-header"><div><h3>Preview skala perusahaan</h3><p>Template menghitung skor internal dan siklus menerapkan bobot komponen. Konfigurasi perusahaan mengonversi nilai dan menentukan grade tanpa menambahkan bobot lain.</p></div></header><div className="assessment-scoring-fixture"><span>Contoh skor masuk · grade {fixtureGrade ?? '—'}</span><strong>{sampleScore.toFixed(2)}</strong><small>Grade memakai versi konfigurasi perusahaan {draft.version}.</small></div></Surface>

    {errors.length > 0 && <div className="assessment-validation" role="alert"><strong>Konfigurasi belum valid.</strong><ul>{errors.map((error) => <li key={error}>{error}</li>)}</ul></div>}
    {notice && <div className="performance-notice" role="status"><Check size={16} />{notice}</div>}
    {canEdit && <div className="assessment-company-save-row"><p>Simpan akan membuat versi perusahaan baru dan mempertahankan snapshot template serta siklus yang sudah ada.</p><Button variant="outline" disabled={errors.length > 0} onClick={save}><Save size={16} />Simpan versi perusahaan</Button></div>}
  </div>
}
