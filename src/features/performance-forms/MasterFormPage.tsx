import { useEffect, useMemo, useRef, useState } from 'react'
import { Archive, ClipboardList, Edit3, MoreHorizontal, Power, Trash2, X } from 'lucide-react'
import { createPortal } from 'react-dom'
import { ActionPopover, Button, ConfirmationDialog, EmptyState, PresenceGate, SegmentedTabs, SelectField, Surface, TextField } from '../../components/ui'
import { SharedDataTable } from '../../components/SharedDataTable'
import type { PerformanceFormTemplate } from './types'
import type { QuestionnaireRecord, QuestionnaireStatus, QuestionnaireType } from './questionnaireDemoData'

export type MasterFormTab = 'quiz' | 'interview' | 'test'
export type QuestionnaireListState = { search: string; typeFilter: string; statusFilter: string; page: number; pageSize: number }
const tabOptions: { value: MasterFormTab; label: string }[] = [
  { value: 'quiz', label: 'Kuesioner' }, { value: 'interview', label: 'Interview' }, { value: 'test', label: 'Test' },
]
const typeTone: Record<QuestionnaireType, string> = { Psychotest: 'blue', LMS: 'green', Performance: 'purple' }
const statusTone: Record<QuestionnaireStatus, string> = { Aktif: 'performance-status--active', Draft: 'performance-status--draft', Diarsipkan: 'performance-status--archived' }
const questionnaireTypes: QuestionnaireType[] = ['Psychotest', 'LMS', 'Performance']

function QuestionnaireTypeDialog({ value, onChange, onContinue, onClose }: { value: QuestionnaireType; onChange: (type: QuestionnaireType) => void; onContinue: () => void; onClose: () => void }) {
  const dialogRef = useRef<HTMLElement>(null)
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    dialog.querySelector<HTMLElement>('[aria-checked="true"]')?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); onClose(); return }
      if (event.key !== 'Tab') return
      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'))
      if (!focusable.length) return
      const first = focusable[0], last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => { document.removeEventListener('keydown', onKeyDown); if (previousFocus?.isConnected) previousFocus.focus() }
  }, [onClose])
  return createPortal(<div className="po-create-backdrop questionnaire-type-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <section ref={dialogRef} className="workflow-dialog questionnaire-type-dialog" role="dialog" aria-modal="true" aria-labelledby="questionnaire-type-title" aria-describedby="questionnaire-type-description" onMouseDown={(event) => event.stopPropagation()}>
      <header className="workflow-dialog-title-header"><div><h2 id="questionnaire-type-title">Pilih jenis kuesioner</h2><p id="questionnaire-type-description">Pilih jenis untuk melanjutkan ke alur pembuatan yang sesuai.</p></div><Button variant="icon" aria-label="Tutup pilihan jenis kuesioner" onClick={onClose}><X size={19} /></Button></header>
      <div className="questionnaire-type-options" role="radiogroup" aria-label="Jenis kuesioner">
        {questionnaireTypes.map((type) => <button key={type} type="button" role="radio" aria-checked={value === type} className={`questionnaire-type-option${value === type ? ' is-selected' : ''}`} onClick={() => onChange(type)} onKeyDown={(event) => { if (event.key === 'ArrowDown' || event.key === 'ArrowRight' || event.key === 'ArrowUp' || event.key === 'ArrowLeft') { event.preventDefault(); const index = questionnaireTypes.indexOf(type); onChange(questionnaireTypes[(index + (event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : 2)) % questionnaireTypes.length]) } }}><span className="questionnaire-type-name">{type}</span><span className="questionnaire-type-description">{type === 'Performance' ? 'Buat formulir evaluasi kinerja yang dapat digunakan kembali.' : type === 'LMS' ? 'Buat kuesioner pembelajaran dan pemeriksaan pemahaman.' : 'Buat kuesioner untuk pengukuran kemampuan dan penalaran.'}</span><i aria-hidden="true" /></button>)}
      </div>
      <footer><Button variant="outline" onClick={onClose}>Batal</Button><Button variant="primary" onClick={onContinue}>Lanjutkan</Button></footer>
    </section>
  </div>, document.body)
}
type MasterFormPageProps = {
  activeTab: MasterFormTab
  templates: PerformanceFormTemplate[]
  questionnaires: QuestionnaireRecord[]
  onTabChange: (tab: MasterFormTab) => void; onNavigate: (path: string) => void
  onQuestionnaireStatusChange: (record: QuestionnaireRecord, status: QuestionnaireStatus) => void
  onQuestionnaireDelete: (record: QuestionnaireRecord) => void
  listState: QuestionnaireListState
  onListStateChange: (update: (current: QuestionnaireListState) => QuestionnaireListState) => void
}

export function MasterFormPage({ activeTab, templates, questionnaires, onTabChange, onNavigate, onQuestionnaireStatusChange, onQuestionnaireDelete, listState, onListStateChange }: MasterFormPageProps) {
  const [showTypePicker, setShowTypePicker] = useState(false)
  const [questionnaireType, setQuestionnaireType] = useState<QuestionnaireType>('Psychotest')
  const [message, setMessage] = useState('')
  const [search, setSearch] = useState(listState.search)
  const [typeFilter, setTypeFilter] = useState(listState.typeFilter)
  const [statusFilter, setStatusFilter] = useState(listState.statusFilter)
  const [activeAction, setActiveAction] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<QuestionnaireRecord | null>(null)
  const actionMenuRef = useRef<HTMLDivElement>(null)
  const updateListState = (patch: Partial<QuestionnaireListState>) => onListStateChange((current) => Object.entries(patch).every(([key, value]) => current[key as keyof QuestionnaireListState] === value) ? current : { ...current, ...patch })
  const dateLabel = (value: string) => value ? new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${value}T00:00:00`)) : '—'
  const records = useMemo<QuestionnaireRecord[]>(() => [
    ...questionnaires,
    ...templates.map((template) => ({ id: template.id, name: template.title, type: 'Performance' as const, description: template.description, assessmentFocus: template.assessmentFocus === 'Lainnya' ? template.assessmentFocusOther ?? 'Lainnya' : template.assessmentFocus ?? '', questionCount: template.sections.reduce((count, section) => count + section.questions.length, 0), status: template.status, updatedAt: template.updatedAt })),
  ], [questionnaires, templates])
  const filteredRecords = useMemo(() => records.filter((record) => {
    const matchesSearch = `${record.name} ${record.description} ${record.assessmentFocus ?? ''}`.toLocaleLowerCase('id-ID').includes(search.toLocaleLowerCase('id-ID'))
    return matchesSearch && (typeFilter === 'Semua jenis' || record.type === typeFilter) && (statusFilter === 'Semua status' || record.status === statusFilter)
  }), [records, search, statusFilter, typeFilter])
  const unavailableTabs: Record<MasterFormTab, { title: string; text: string }> = {
    quiz: { title: 'Kuesioner', text: 'Pilih jenis kuesioner untuk melihat atau membuat template.' },
    interview: { title: 'Interview', text: 'Pengelolaan template Interview belum tersedia pada workspace ini.' },
    test: { title: 'Test', text: 'Pengelolaan template Test belum tersedia pada workspace ini.' },
  }
  return <div className="master-form-shell">
    <header className="content master-form-header">
      <div className="eyebrow">MASTER DATA</div><h1>Master Form</h1><p>Kelola template formulir untuk proses evaluasi dan seleksi.</p>
      <SegmentedTabs value={activeTab} onChange={onTabChange} options={tabOptions} ariaLabel="Jenis master form" className="master-form-tabs" />
    </header>
    {activeTab === 'quiz' ? <main className="content performance-content master-form-tab-content">
        {showTypePicker && <QuestionnaireTypeDialog value={questionnaireType} onChange={setQuestionnaireType} onClose={() => setShowTypePicker(false)} onContinue={() => { setShowTypePicker(false); onNavigate(`/master-data/master-form/${questionnaireType.toLocaleLowerCase('id-ID')}/new`) }} />}
        {message && <div className="performance-notice" role="status">{message}</div>}
        <Surface className="performance-list-card"><div className="questionnaire-toolbar"><TextField className="search-field" value={search} onChange={(event) => { setSearch(event.target.value); updateListState({ search: event.target.value, page: 1 }) }} placeholder="Cari nama atau deskripsi kuesioner" aria-label="Cari kuesioner" /><SelectField value={typeFilter} onValueChange={(value) => { setTypeFilter(value); updateListState({ typeFilter: value, page: 1 }) }} ariaLabel="Filter jenis kuesioner" options={['Semua jenis', 'Psychotest', 'LMS', 'Performance'].map((value) => ({ value, label: value }))} /><SelectField value={statusFilter} onValueChange={(value) => { setStatusFilter(value); updateListState({ statusFilter: value, page: 1 }) }} ariaLabel="Filter status kuesioner" options={['Semua status', 'Aktif', 'Draft', 'Diarsipkan'].map((value) => ({ value, label: value }))} /><Button variant="primary" className="po-create-button" onClick={() => { setMessage(''); setShowTypePicker((value) => !value) }}>Tambah Kuesioner</Button></div>
          <div className="questionnaire-table-wrap"><SharedDataTable dataCount={filteredRecords.length} caption="Daftar kuesioner" stickyActionColumn resetKey={`${search}-${typeFilter}-${statusFilter}`} initialPage={listState.page} initialPageSize={listState.pageSize} onPaginationChange={(page, pageSize) => updateListState({ page, pageSize })}><table className="questionnaire-table"><thead><tr><th>Nama kuesioner</th><th>Jenis</th><th>Fokus Performance</th><th>Jumlah soal</th><th>Status</th><th>Diperbarui</th><th className="action-cell"><span className="sr-only">Aksi</span></th></tr></thead><tbody>
            {filteredRecords.map((record) => {
              const toggleLabel = record.status === 'Aktif' ? 'Nonaktifkan' : 'Aktifkan'
              const toggleStatus: QuestionnaireStatus = record.status === 'Aktif' ? 'Diarsipkan' : 'Aktif'
              return <tr key={record.id}><td>{record.type === 'Performance' && !record.isDemo ? <button className="performance-title-link" type="button" onClick={() => onNavigate(`/master-data/master-form/performance/${encodeURIComponent(record.id)}`)}>{record.name || 'Tanpa nama'}</button> : <strong>{record.name}</strong>}<small>{record.description}</small></td><td><span className={`ui-badge ui-badge--${typeTone[record.type]}`}>{record.type}</span></td><td>{record.type === 'Performance' ? record.assessmentFocus || 'Belum ditentukan' : '—'}</td><td>{record.questionCount}</td><td><span className={`performance-status ${statusTone[record.status]}`}><i />{record.status}</span></td><td>{dateLabel(record.updatedAt)}</td><td className="action-cell"><div className="candidate-action-control" ref={activeAction === record.id ? actionMenuRef : undefined}><Button variant="icon" className="more-action" onClick={() => setActiveAction(activeAction === record.id ? null : record.id)} aria-expanded={activeAction === record.id} aria-haspopup="menu" aria-label={`Aksi kuesioner ${record.name}`}><MoreHorizontal size={21} /></Button><ActionPopover open={activeAction === record.id} anchorRef={actionMenuRef} label={`Aksi ${record.name}`} onClose={() => setActiveAction(null)} actions={[
                { label: 'Edit', icon: <Edit3 size={16} />, onSelect: () => onNavigate(record.isDemo ? `/master-data/master-form/${record.type.toLocaleLowerCase('id-ID')}/${encodeURIComponent(record.id)}/edit` : `/master-data/master-form/performance/${encodeURIComponent(record.id)}`) },
                { label: toggleLabel, icon: record.status === 'Aktif' ? <Archive size={16} /> : <Power size={16} />, onSelect: () => onQuestionnaireStatusChange(record, toggleStatus) },
                { label: 'Hapus', icon: <Trash2 size={16} />, onSelect: () => setDeleteTarget(record) },
              ]} /></div></td></tr>
            })}
            {!filteredRecords.length && <EmptyState asTableRow colSpan={7} className="empty-state--table" title={records.length ? 'Tidak ada kuesioner yang cocok' : 'Belum ada kuesioner'} text={records.length ? 'Coba ubah kata kunci atau filter yang dipilih.' : 'Kuesioner yang dibuat akan tampil di sini.'} icon={<ClipboardList size={27} />} />}
          </tbody></table></SharedDataTable></div>
        </Surface>
        <PresenceGate show={Boolean(deleteTarget)}>{deleteTarget && createPortal(<div className="po-create-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setDeleteTarget(null) }}><ConfirmationDialog actionTone="destructive" icon={<Trash2 size={30} />} title={`Hapus kuesioner "${deleteTarget.name}"?`} description="Kuesioner ini akan dihapus dari daftar dan tidak dapat dipulihkan." confirmLabel="Hapus kuesioner" cancelLabel="Batal" onCancel={() => setDeleteTarget(null)} onConfirm={() => { onQuestionnaireDelete(deleteTarget); setDeleteTarget(null) }} /></div>, document.body)}</PresenceGate>
      </main> : <main className="content master-form-placeholder master-form-tab-content"><Surface><EmptyState title={unavailableTabs[activeTab].title} text={unavailableTabs[activeTab].text} icon={<ClipboardList size={27} />} /></Surface></main>}
  </div>
}
