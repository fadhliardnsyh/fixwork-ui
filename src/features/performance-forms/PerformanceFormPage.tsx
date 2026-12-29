import { useEffect, useMemo, useState, type MutableRefObject } from 'react'
import { ArrowDown, ArrowLeft, ArrowUp, ClipboardList, CopyPlus, FilePlus2, Plus, Save, Trash2 } from 'lucide-react'
import { Button, Checkbox, EmptyState, FormField, ProgressStepper, SelectField, Surface, TextAreaField, TextField } from '../../components/ui'
import { createPerformanceForm } from './performanceFormData'
import type { PerformanceFormTemplate, PerformanceQuestion, PerformanceSection } from './types'
import { SharedDataTable } from '../../components/SharedDataTable'
import type { PerformanceScoringConfiguration } from '../performance-assessments/scoring'

const focusOptions = ['Perilaku kerja', 'Kinerja pekerjaan', 'Kompetensi', 'Pencapaian KPI atau sasaran', 'Nilai perusahaan', 'Kepemimpinan', 'Lainnya']
const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T
const dateLabel = (value: string) => value ? new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${value}T00:00:00`)) : '—'
const statusClass = (status: PerformanceFormTemplate['status']) => status === 'Aktif' ? 'performance-status--active' : status === 'Diarsipkan' ? 'performance-status--archived' : 'performance-status--draft'
const listRoute = '/master-data/master-form?tab=quiz'
type Props = { templateId?: string; templates: PerformanceFormTemplate[]; scoringConfiguration: PerformanceScoringConfiguration; onTemplatesChange: (update: (current: PerformanceFormTemplate[]) => PerformanceFormTemplate[]) => void; onNavigate: (path: string) => void; backHandlerRef?: MutableRefObject<((nextPath?: string) => boolean) | null>; navigationGuardRef?: MutableRefObject<((nextPath?: string) => boolean) | null> }

export function PerformanceFormPage({ templateId, templates, scoringConfiguration, onTemplatesChange, onNavigate, backHandlerRef, navigationGuardRef }: Props) {
  const companyRatingConfig = scoringConfiguration
  const [editing, setEditing] = useState<PerformanceFormTemplate | null>(null)
  const [baseline, setBaseline] = useState<PerformanceFormTemplate | null>(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('Semua status')
  const [errors, setErrors] = useState<string[]>([])
  const [notice, setNotice] = useState('')
  const [preview, setPreview] = useState(false)
  const [step, setStep] = useState<1 | 2>(1)

  useEffect(() => {
    if (!templateId) { setEditing(null); setBaseline(null); setErrors([]); setStep(1); return }
    const template = templateId === 'new' ? createPerformanceForm() : templates.find((item) => item.id === templateId)
    if (template) { setEditing(clone(template)); setBaseline(clone(template)); setErrors([]); setStep(1) }
    else { setEditing(null); setBaseline(null) }
  }, [templateId])
  const dirty = Boolean(editing && baseline && JSON.stringify(editing) !== JSON.stringify(baseline))
  const canNavigateAway = (nextPath = listRoute) => {
    if (dirty && !window.confirm('Perubahan yang belum disimpan akan hilang. Lanjutkan tanpa menyimpan?')) return false
    return true
  }
  const requestList = (nextPath = listRoute) => {
    if (!canNavigateAway(nextPath)) return false
    setNotice(''); onNavigate(nextPath); return true
  }
  useEffect(() => {
    if (backHandlerRef) backHandlerRef.current = templateId ? requestList : null
    if (navigationGuardRef) navigationGuardRef.current = templateId ? canNavigateAway : null
    return () => { if (backHandlerRef) backHandlerRef.current = null; if (navigationGuardRef) navigationGuardRef.current = null }
  })
  useEffect(() => {
    if (!templateId) return
    const warn = (event: BeforeUnloadEvent) => { if (dirty) { event.preventDefault(); event.returnValue = '' } }
    window.addEventListener('beforeunload', warn); return () => window.removeEventListener('beforeunload', warn)
  }, [dirty, templateId])
  const filtered = useMemo(() => templates.filter((t) => `${t.title} ${t.assessmentFocus ?? ''}`.toLocaleLowerCase('id-ID').includes(search.toLocaleLowerCase('id-ID')) && (statusFilter === 'Semua status' || t.status === statusFilter)), [search, statusFilter, templates])
  const update = (patch: Partial<PerformanceFormTemplate>) => setEditing((current) => current ? { ...current, ...patch } : current)
  const updateSection = (id: string, patch: Partial<PerformanceSection>) => update({ sections: editing?.sections.map((s) => s.id === id ? { ...s, ...patch } : s) ?? [] })
  const updateQuestion = (sectionId: string, questionId: string, patch: Partial<PerformanceQuestion>) => update({ sections: editing?.sections.map((s) => s.id === sectionId ? { ...s, questions: s.questions.map((q) => q.id === questionId ? { ...q, ...patch } : q) } : s) ?? [] })
  const validateDetails = (template: PerformanceFormTemplate) => {
    const result: string[] = []
    if (!template.title.trim()) result.push('Isi nama template.')
    if (!template.assessmentFocus?.trim() || (template.assessmentFocus === 'Lainnya' && !template.assessmentFocusOther?.trim())) result.push('Pilih fokus penilaian dan lengkapi fokus lainnya bila dipilih.')
    return result
  }
  const validate = (template: PerformanceFormTemplate, activate: boolean) => {
    const result = validateDetails(template)
    if (!template.sections.length || template.sections.some((s) => !s.title.trim() || !s.questions.length || s.questions.some((q) => !q.title.trim()))) result.push('Lengkapi judul setiap bagian dan minimal satu pertanyaan di dalamnya.')
    const kpiQuestions = template.sections.flatMap((section) => section.questions).filter((question) => question.type === 'kpi')
    if (kpiQuestions.some((question) => !question.kpiUnit?.trim() || !question.kpiDirection || (question.kpiTargetMode !== 'Per employee' && !Number.isFinite(question.targetValue)) || question.kpiDirection === 'Target range' && !Number.isFinite(question.kpiTargetMax) || !Number.isFinite(question.weight) || (question.weight ?? 0) < 0)) result.push('Lengkapi unit, arah, target, dan bobot setiap pertanyaan KPI.')
    if (kpiQuestions.length && kpiQuestions.reduce((sum, question) => sum + (question.weight ?? 0), 0) !== 100) result.push('Total bobot pertanyaan KPI dalam form harus tepat 100%.')
    if (activate && template.sections.some((s) => s.questions.some((q) => (q.type ?? 'rating') === 'rating')) && !companyRatingConfig) result.push('Skala penilaian perusahaan belum dikonfigurasi. Hubungi admin perusahaan sebelum mengaktifkan pertanyaan rating.')
    return result
  }
  const continueToQuestions = () => {
    if (!editing) return
    const nextErrors = validateDetails(editing)
    setErrors(nextErrors)
    if (!nextErrors.length) setStep(2)
  }
  const save = (activate: boolean) => {
    if (!editing) return
    const nextErrors = validate(editing, activate); setErrors(nextErrors)
    if (nextErrors.length) return
    const saved = { ...clone(editing), status: activate ? 'Aktif' as const : 'Draft' as const, updatedAt: new Date().toISOString().slice(0, 10) }
    onTemplatesChange((current) => current.some((item) => item.id === saved.id) ? current.map((item) => item.id === saved.id ? saved : item) : [saved, ...current])
    setEditing(saved); setBaseline(clone(saved)); setNotice(activate ? 'Template berhasil diaktifkan.' : 'Template berhasil disimpan sebagai draf.')
    if (templateId === 'new') onNavigate(listRoute)
  }
  const saveDraft = () => {
    if (!editing) return
    const nextErrors = validateDetails(editing); setErrors(nextErrors)
    if (nextErrors.length) return
    const saved = { ...clone(editing), status: 'Draft' as const, updatedAt: new Date().toISOString().slice(0, 10) }
    onTemplatesChange((current) => current.some((item) => item.id === saved.id) ? current.map((item) => item.id === saved.id ? saved : item) : [saved, ...current])
    setEditing(saved); setBaseline(clone(saved)); setNotice('Template berhasil disimpan sebagai draf.')
    if (templateId === 'new') onNavigate(listRoute)
  }
  const archive = (template: PerformanceFormTemplate) => {
    if (!window.confirm(`Arsipkan “${template.title}”?`)) return
    onTemplatesChange((current) => current.map((item) => item.id === template.id ? { ...item, status: 'Diarsipkan', updatedAt: new Date().toISOString().slice(0, 10) } : item))
  }
  if (!templateId) return <main className="content performance-content">
    <div className="area-heading performance-heading"><div><div className="eyebrow">MASTER DATA / MASTER FORM / KUESIONER</div><h1>Template Performance</h1><p>Buat formulir reusable untuk mengevaluasi kinerja.</p></div><Button variant="primary" onClick={() => { setNotice(''); onNavigate('/master-data/master-form/performance/new') }}><Plus size={18} />Buat template</Button></div>
    {notice && <div className="performance-notice" role="status">{notice}</div>}
    <Surface className="performance-list-card"><div className="performance-toolbar"><TextField className="search-field" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama atau fokus penilaian" aria-label="Cari template Performance" /><label className="performance-filter"><span>Filter status</span><SelectField value={statusFilter} options={['Semua status', 'Draft', 'Aktif', 'Diarsipkan'].map((v) => ({ value: v, label: v }))} onValueChange={setStatusFilter} ariaLabel="Filter status template" /></label><span className="performance-result-count">{filtered.length} template</span></div>
      <div className="performance-table-wrap"><SharedDataTable dataCount={filtered.length} caption="Daftar template Performance" stickyActionColumn><table className="performance-table"><thead><tr><th>Nama template</th><th>Fokus penilaian</th><th>Struktur</th><th>Status</th><th>Diperbarui</th><th><span className="sr-only">Aksi</span></th></tr></thead><tbody>
        {filtered.map((t) => <tr key={t.id}><td><button className="performance-title-link" type="button" onClick={() => onNavigate(`/master-data/master-form/performance/${encodeURIComponent(t.id)}`)}>{t.title || 'Tanpa nama'}</button></td><td>{t.assessmentFocus === 'Lainnya' ? t.assessmentFocusOther || 'Lainnya' : t.assessmentFocus || 'Belum ditentukan'}</td><td>{t.sections.length} bagian · {t.sections.reduce((n, s) => n + s.questions.length, 0)} pertanyaan</td><td><span className={`performance-status ${statusClass(t.status)}`}><i />{t.status}</span></td><td>{dateLabel(t.updatedAt)}</td><td>{t.status !== 'Diarsipkan' && <Button variant="outline" className="performance-archive-button" onClick={() => archive(t)}>Arsipkan</Button>}</td></tr>)}
        {!filtered.length && <tr><td colSpan={6}><EmptyState className="empty-state--table" title={templates.length ? 'Tidak ada template yang cocok' : 'Belum ada template Performance'} text={templates.length ? 'Ubah kata kunci atau filter status.' : 'Template yang dibuat akan tampil di sini.'} icon={<ClipboardList size={27} />} /></td></tr>}
      </tbody></table></SharedDataTable></div></Surface>
  </main>
  if (!editing) return <main className="content performance-content"><Surface><EmptyState title="Template tidak ditemukan" text="Template ini mungkin telah dihapus atau tautannya tidak valid." /></Surface></main>
  const move = <T,>(items: T[], index: number, delta: number, apply: (next: T[]) => void) => { const target = index + delta; if (target < 0 || target >= items.length) return; const next = [...items]; [next[index], next[target]] = [next[target], next[index]]; apply(next) }
  const addSection = () => update({ sections: [...editing.sections, { id: `section-${Date.now()}`, title: '', description: '', questions: [{ id: `question-${Date.now()}`, title: '', guidance: '', type: 'text', required: true }] }] })
  return <main className="content performance-content">
    <div className="performance-editor-heading"><div><h1>{templateId === 'new' ? 'Buat Form Performance' : 'Edit Form Performance'}</h1><p>Form Performance adalah template yang dapat digunakan kembali.</p></div><span className={`performance-status ${statusClass(editing.status)}`}><i />{editing.status}</span></div>
    {notice && <div className="performance-notice" role="status">{notice}</div>}
    <ProgressStepper steps={[{ id: 'details', label: 'Detail Formulir' }, { id: 'questions', label: 'Pertanyaan Performance' }]} currentStep={step} ariaLabel="Langkah formulir Performance" />
    {step === 1 ? <section className="performance-details-section" aria-labelledby="performance-details-title">
      <header className="performance-details-heading"><h2 id="performance-details-title">Informasi Umum</h2></header>
      <div className="performance-details-fields">
        <FormField label="Nama formulir *"><TextField value={editing.title} onChange={(e) => update({ title: e.target.value })} placeholder="Contoh: Kompetensi inti" aria-label="Nama formulir" aria-invalid={errors.some((error) => error.includes('nama template')) || undefined} /></FormField>
        <FormField label="Fokus penilaian *"><SelectField value={editing.assessmentFocus ?? ''} options={focusOptions.map((v) => ({ value: v, label: v }))} onValueChange={(value) => update({ assessmentFocus: value })} ariaLabel="Fokus penilaian" /></FormField>
        {editing.assessmentFocus === 'Lainnya' && <FormField label="Fokus lainnya *"><TextField value={editing.assessmentFocusOther ?? ''} onChange={(e) => update({ assessmentFocusOther: e.target.value })} placeholder="Tuliskan fokus penilaian" aria-label="Fokus penilaian lainnya" /></FormField>}
        <FormField label="Deskripsi (opsional)"><textarea className="performance-textarea" value={editing.description} onChange={(e) => update({ description: e.target.value })} placeholder="Jelaskan cakupan formulir ini." aria-label="Deskripsi formulir" /></FormField>
      </div>
    </section> : <div className="performance-editor-layout"><div className="performance-editor-main">
        <header className="performance-builder-heading"><div><h2>Bagian dan pertanyaan</h2><p>Kelompokkan pertanyaan berdasarkan topik penilaian.</p></div><Button variant="outline" onClick={addSection}><Plus size={16} />Tambah bagian</Button></header>
        <div className="performance-sections">{editing.sections.map((section, si) => <section className="performance-section-card" key={section.id}>
          <header className="performance-section-row-heading"><span className="performance-section-number">Bagian {si + 1}</span><div className="performance-reorder"><Button variant="icon" aria-label={`Pindahkan bagian ${si + 1} ke atas`} disabled={!si} onClick={() => move(editing.sections, si, -1, (sections) => update({ sections }))}><ArrowUp size={17} /></Button><Button variant="icon" aria-label={`Pindahkan bagian ${si + 1} ke bawah`} disabled={si === editing.sections.length - 1} onClick={() => move(editing.sections, si, 1, (sections) => update({ sections }))}><ArrowDown size={17} /></Button><Button variant="icon" aria-label={`Hapus bagian ${si + 1}`} onClick={() => update({ sections: editing.sections.filter((s) => s.id !== section.id) })}><Trash2 size={17} /></Button></div></header>
          <div className="performance-section-fields"><div className="performance-form-grid"><FormField label="Judul bagian *" className="performance-form-wide"><TextField value={section.title} onChange={(e) => updateSection(section.id, { title: e.target.value })} placeholder="Contoh: Kolaborasi" aria-label={`Judul bagian ${si + 1}`} /></FormField><FormField label="Deskripsi bagian (opsional)" className="performance-form-wide"><TextField value={section.description} onChange={(e) => updateSection(section.id, { description: e.target.value })} placeholder="Konteks untuk bagian ini" aria-label={`Deskripsi bagian ${si + 1}`} /></FormField></div>
            <div className="performance-question-list">{section.questions.map((q, qi) => <article className="performance-question-card" key={q.id}>
              <header className="performance-question-heading"><strong>Pertanyaan {si + 1}.{qi + 1}</strong><div className="performance-reorder"><Button variant="icon" aria-label={`Pindahkan pertanyaan ${qi + 1} ke atas`} disabled={!qi} onClick={() => move(section.questions, qi, -1, (questions) => updateSection(section.id, { questions }))}><ArrowUp size={16} /></Button><Button variant="icon" aria-label={`Pindahkan pertanyaan ${qi + 1} ke bawah`} disabled={qi === section.questions.length - 1} onClick={() => move(section.questions, qi, 1, (questions) => updateSection(section.id, { questions }))}><ArrowDown size={16} /></Button><Button variant="icon" aria-label={`Hapus pertanyaan ${qi + 1}`} onClick={() => updateSection(section.id, { questions: section.questions.filter((item) => item.id !== q.id) })}><Trash2 size={16} /></Button></div></header>
              <FormField label="Pertanyaan *"><TextField value={q.title} onChange={(e) => updateQuestion(section.id, q.id, { title: e.target.value })} placeholder="Tuliskan pertanyaan" aria-label={`Pertanyaan ${si + 1}.${qi + 1}`} /></FormField>
              <div className="performance-question-meta-row"><FormField label="Jenis pertanyaan"><SelectField value={q.type ?? 'rating'} options={[{ value: 'rating', label: 'Rating' }, { value: 'text', label: 'Jawaban tertulis' }, ...(q.type === 'kpi' ? [{ value: 'kpi', label: 'Metrik KPI (arsip)' }] : [])]} onValueChange={(value) => updateQuestion(section.id, q.id, { type: value as 'rating' | 'text' | 'kpi', ...(value === 'kpi' ? { required: true, kpiUnit: q.kpiUnit || '%', kpiDirection: q.kpiDirection || 'Higher is better', kpiTargetMode: q.kpiTargetMode || 'Fixed', weight: q.weight ?? 0, kpiEvidenceRequired: q.kpiEvidenceRequired ?? true } : {}) })} ariaLabel={`Jenis pertanyaan ${si + 1}.${qi + 1}`} /></FormField><label className="performance-required-option"><Checkbox checked={q.required ?? true} onChange={(event) => updateQuestion(section.id, q.id, { required: event.currentTarget.checked })} aria-label={`Wajib diisi untuk pertanyaan ${si + 1}.${qi + 1}`} /><span>Wajib diisi</span></label></div>
              <FormField label="Instruksi (opsional)"><TextAreaField className="performance-textarea" value={q.guidance} onChange={(e) => updateQuestion(section.id, q.id, { guidance: e.target.value })} placeholder="Tambahkan petunjuk untuk menjawab." aria-label={`Instruksi ${si + 1}.${qi + 1}`} /></FormField>
              {q.type === 'kpi' && <div className="performance-question-meta-row"><FormField label="Unit pengukuran *"><TextField value={q.kpiUnit ?? ''} onChange={(event) => updateQuestion(section.id, q.id, { kpiUnit: event.currentTarget.value })} placeholder="%, jam, jumlah" /></FormField><FormField label="Arah hasil *"><SelectField value={q.kpiDirection ?? 'Higher is better'} options={[{ value: 'Higher is better', label: 'Lebih tinggi lebih baik' }, { value: 'Lower is better', label: 'Lebih rendah lebih baik' }, { value: 'Target range', label: 'Rentang target' }]} onValueChange={(value) => updateQuestion(section.id, q.id, { kpiDirection: value as PerformanceQuestion['kpiDirection'] })} ariaLabel="Arah hasil KPI" /></FormField><FormField label="Target *"><SelectField value={q.kpiTargetMode ?? 'Fixed'} options={[{ value: 'Fixed', label: 'Target tetap di form' }, { value: 'Per employee', label: 'Ditentukan per karyawan di siklus' }]} onValueChange={(value) => updateQuestion(section.id, q.id, { kpiTargetMode: value as PerformanceQuestion['kpiTargetMode'] })} ariaLabel="Pengaturan target KPI" /></FormField>{(q.kpiTargetMode ?? 'Fixed') === 'Fixed' && <FormField label="Nilai target *"><TextField type="number" step="any" value={q.targetValue ?? ''} onChange={(event) => updateQuestion(section.id, q.id, { targetValue: event.currentTarget.value === '' ? undefined : Number(event.currentTarget.value) })} /></FormField>}{q.kpiDirection === 'Target range' && <FormField label="Batas atas target *"><TextField type="number" step="any" value={q.kpiTargetMax ?? ''} onChange={(event) => updateQuestion(section.id, q.id, { kpiTargetMax: event.currentTarget.value === '' ? undefined : Number(event.currentTarget.value) })} /></FormField>}<FormField label="Bobot indikator (%) *"><TextField type="number" min="0" max="100" value={q.weight ?? 0} onChange={(event) => updateQuestion(section.id, q.id, { weight: Number(event.currentTarget.value) })} /></FormField><label className="performance-required-option"><Checkbox checked={q.kpiEvidenceRequired ?? true} onChange={(event) => updateQuestion(section.id, q.id, { kpiEvidenceRequired: event.currentTarget.checked })} /><span>Bukti wajib</span></label></div>}
              {(q.type ?? 'rating') === 'rating' && <p className="performance-config-message" role="status">{companyRatingConfig ? 'Skala rating perusahaan diterapkan pada pertanyaan ini.' : 'Skala rating perusahaan belum dikonfigurasi. Hubungi admin perusahaan untuk mengaktifkan pertanyaan rating.'}</p>}
            </article>)}</div><Button variant="outline" className="performance-add-question" onClick={() => updateSection(section.id, { questions: [...section.questions, { id: `question-${Date.now()}`, title: '', guidance: '', type: 'text', required: true }] })}><CopyPlus size={16} />Tambah pertanyaan</Button>
          </div>
        </section>)}</div>
        <section className="performance-preview-section"><header className="performance-preview-heading"><div><h2>Pratinjau formulir</h2><p>Periksa pertanyaan sebelum menyimpan.</p></div><Button variant="outline" onClick={() => setPreview((v) => !v)}>{preview ? 'Tutup pratinjau' : 'Lihat pratinjau'}</Button></header>{preview && <div className="performance-preview"><h3>{editing.title || 'Nama formulir'}</h3><p>{editing.description || 'Deskripsi formulir'}</p>{editing.sections.map((s, i) => <section key={s.id}><h4>{s.title || `Bagian ${i + 1}`}</h4>{s.description && <p>{s.description}</p>}{s.questions.map((q, qi) => <div key={q.id}><strong>{q.title || `Pertanyaan ${i + 1}.${qi + 1}`}{q.required !== false ? ' *' : ''}</strong>{q.guidance && <p>{q.guidance}</p>}{q.type === 'kpi' ? <p>Metrik KPI · {q.kpiUnit || 'unit belum diatur'} · {q.kpiDirection || 'arah belum diatur'} · target {(q.kpiTargetMode ?? 'Fixed') === 'Per employee' ? 'diatur saat membuat siklus untuk tiap karyawan' : q.targetValue ?? 'belum ditentukan'} · bobot {q.weight ?? 0}% · aktual dan bukti oleh karyawan · verifikasi Manager / Head</p> : (q.type ?? 'rating') === 'rating' ? companyRatingConfig ? <ul>{companyRatingConfig.ratingScale.map((rating) => <li key={rating.value}>{rating.value} · {rating.label}</li>)}</ul> : <p className="performance-config-message" role="status">Skala rating perusahaan belum dikonfigurasi.</p> : <TextAreaField className="performance-textarea" aria-label="Contoh jawaban tertulis" placeholder="Jawaban tertulis" disabled />}</div>)}</section>)}</div>}</section>
      {errors.length > 0 && <div className="performance-validation" role="alert"><strong>Periksa kembali formulir sebelum menyimpan.</strong><ul>{errors.map((e) => <li key={e}>{e}</li>)}</ul></div>}
    </div><aside className="performance-editor-aside"><Surface className="performance-summary-card"><div className="performance-summary-icon"><FilePlus2 size={19} /></div><h2>Ringkasan template</h2><p>Ringkasan informasi dan struktur formulir.</p><dl><div><dt>Fokus</dt><dd>{editing.assessmentFocus === 'Lainnya' ? editing.assessmentFocusOther || 'Lainnya' : editing.assessmentFocus || 'Belum dipilih'}</dd></div><div><dt>Bagian</dt><dd>{editing.sections.length}</dd></div><div><dt>Pertanyaan</dt><dd>{editing.sections.reduce((n, s) => n + s.questions.length, 0)}</dd></div><div><dt>Rating</dt><dd>{companyRatingConfig ? 'Skala perusahaan tersedia' : 'Konfigurasi belum tersedia'}</dd></div></dl>{!companyRatingConfig && <p className="performance-config-message" role="status">Admin perusahaan perlu mengatur skala rating sebelum template dengan pertanyaan rating dapat diaktifkan.</p>}</Surface></aside></div>}
    {step === 1 && errors.length > 0 && <div className="performance-validation" role="alert"><strong>Lengkapi detail formulir sebelum melanjutkan.</strong><ul>{errors.map((e) => <li key={e}>{e}</li>)}</ul></div>}
    <footer className={`form-action-bar performance-editor-footer${step === 1 ? ' performance-editor-footer--details' : ''}`}>
      {step === 1 ? <><div><Button variant="outline" onClick={saveDraft}><Save size={16} />Simpan sebagai draf</Button></div><div><Button variant="outline" onClick={() => requestList()}>Batal</Button><Button variant="primary" onClick={continueToQuestions}>Lanjutkan</Button></div></> : <><div><Button variant="outline" onClick={() => { setStep(1); setErrors([]) }}><ArrowLeft size={16} />Kembali ke Detail Formulir</Button><span>{dirty ? 'Perubahan belum disimpan' : 'Semua perubahan tersimpan'}</span></div><div><Button variant="outline" onClick={() => save(false)}><Save size={16} />Simpan sebagai draf</Button><Button variant="primary" onClick={() => save(true)}>Aktifkan template</Button></div></>}
    </footer>
  </main>
}
