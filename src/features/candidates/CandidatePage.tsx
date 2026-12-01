import { useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { ChevronDown, CircleX, CloudDownload, Eye, FileSignature, FileText, MoreHorizontal, Search, Send, Upload, UsersRound, X } from 'lucide-react'
import { ActionPopover, Avatar, Button, ConfirmationDialog, EmptyState, FormField, PresenceGate, SegmentedTabs, SelectField, SourceBadge, StatusBadge, Surface, TabPanel, TextField } from '../../components/ui'
import { DatePicker } from '../../components/DatePicker'
import { latestApplication } from './data'
import type { ApplicationStatus, Candidate, CandidateTab } from './types'
import { SharedDataTable } from '../../components/SharedDataTable'
import { readPayrollComponents } from '../payroll/PayrollComponentsPage'
import { PayrollAssignmentFields } from '../payroll/PayrollAssignmentFields'
import { hasPayrollAssignmentErrors, readCandidateOfferPayrollAssignments, saveCandidateOfferPayrollAssignments, validatePayrollComponentAssignments } from '../payroll/payrollAssignmentData'
import type { PayrollComponentAssignment } from '../payroll/payrollAssignmentData'

type CandidatePageProps = {
  tab: CandidateTab
  candidates: Candidate[]
  onTabChange: (tab: CandidateTab) => void
  onViewApplications: (candidate: Candidate) => void
  onStartOnboarding: (candidate: Candidate) => void
  onExport: (rows: Candidate[]) => void
  onBankData: () => void
}

function CandidateTabs({ tab, onChange }: { tab: CandidateTab; onChange: (tab: CandidateTab) => void }) {
  return <SegmentedTabs value={tab} onChange={onChange} ariaLabel="Tahap kandidat" variant="pill" options={[{ value: 'list', label: 'List Kandidat' }, { value: 'finalization', label: 'Finalisasi Kandidat' }]} />
}

function ApplicationStatusFilter({ value, onChange }: { value: 'Semua' | ApplicationStatus; onChange: (value: 'Semua' | ApplicationStatus) => void }) {
  return <SelectField className="select-filter" value={value} onValueChange={(next) => onChange(next as 'Semua' | ApplicationStatus)} ariaLabel="Pilih status" options={[{ value: 'Semua', label: 'Pilih Status' }, { value: 'Accepted', label: 'Accepted' }, { value: 'Pending', label: 'Pending' }, { value: 'Archived', label: 'Archived' }]} />
}

function PositionFilter({ value, positions, onChange }: { value: string; positions: string[]; onChange: (value: string) => void }) {
  return <SelectField className="select-filter" value={value} onValueChange={onChange} ariaLabel="Pilih posisi" options={[{ value: '', label: 'Pilih Posisi' }, ...positions.map((position) => ({ value: position, label: position }))]} />
}

function OnboardingSource({ candidate }: { candidate: Candidate }) {
  if (candidate.source === 'Vendor') return <div className="onboarding-source onboarding-source--vendor"><SourceBadge source={candidate.source} /><div className="vendor-source-detail"><strong>{candidate.vendor}</strong><span className="po-token">{candidate.po}</span></div></div>
  return <div className="onboarding-source onboarding-source--organic"><SourceBadge source={candidate.source} /><span className="organic-source-detail">Rekrutmen internal</span></div>
}

function FulfillmentPosition({ candidate }: { candidate: Candidate }) {
  return <div className="fulfillment-position"><strong>{latestApplication(candidate).job}</strong><small>{candidate.contractType ?? 'PKWT'} · {candidate.grade ?? 'Staff'}</small></div>
}

function FinalizationStage({ candidate }: { candidate: Candidate }) {
  if (!candidate.finalizationStage) return <div className="finalization-stage"><span className="candidate-stage candidate-stage--none">Belum masuk finalisasi</span><small>Menunggu kandidat lolos seleksi</small></div>
  const copy = candidate.finalizationStatus ?? (candidate.finalizationStage === 'Offering' ? 'Belum membuat offering' : candidate.finalizationStage === 'Kontrak' ? 'Belum membuat kontrak' : 'Belum melakukan onboarding')
  return <div className="finalization-stage"><span className={`candidate-stage candidate-stage--${candidate.finalizationStage.toLowerCase()}`}>{candidate.finalizationStage}</span><small>{copy}</small></div>
}

type WorkflowAction = 'offer' | 'offer-response' | 'contract' | 'signed-contract' | 'cancel'

function WorkflowDialog({ candidate, action, initialAssignments, onClose, onConfirm }: { candidate: Candidate; action: WorkflowAction; initialAssignments: PayrollComponentAssignment[]; onClose: () => void; onConfirm: (action: WorkflowAction, assignments?: PayrollComponentAssignment[]) => void }) {
  const [salary, setSalary] = useState('Rp 6.500.000')
  const [benefit, setBenefit] = useState('BPJS Kesehatan, BPJS Ketenagakerjaan, uang makan')
  const [components] = useState(readPayrollComponents)
  const [assignments, setAssignments] = useState<PayrollComponentAssignment[]>(initialAssignments)
  const [showAssignmentErrors, setShowAssignmentErrors] = useState(false)
  const offer = action === 'offer'
  const data = action === 'offer' ? { eyebrow: candidate.finalizationStatus === 'Menunggu respons kandidat' ? 'PERUBAHAN OFFERING' : 'OFFERING KANDIDAT', title: candidate.finalizationStatus === 'Menunggu respons kandidat' ? 'Perbarui offering' : 'Buat offering', submit: 'Generate & kirim offering' } : action === 'offer-response' ? { eyebrow: 'KONFIRMASI OFFERING', title: 'Lanjutkan ke kontrak', submit: 'Upload dokumen & lanjutkan' } : action === 'contract' ? { eyebrow: 'PEMBUATAN KONTRAK', title: 'Buatkan kontrak kerja', submit: 'Generate kontrak' } : action === 'signed-contract' ? { eyebrow: 'KONTRAK DITANDATANGANI', title: 'Upload kontrak kandidat', submit: 'Upload & lanjutkan onboarding' } : { eyebrow: 'KONFIRMASI', title: 'Batalkan proses kandidat?', submit: 'Ya, batalkan proses' }
  if (action === 'cancel') return <div className="workflow-dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><ConfirmationDialog className="workflow-cancel-confirmation" actionTone="destructive" icon={<CircleX size={30} />} title={data.title} description={`Kandidat ${candidate.name} tidak akan melanjutkan tahapan finalisasi. Status kandidat akan berubah menjadi Batal join dan seluruh proses aktif dihentikan.`} confirmLabel={data.submit} onCancel={onClose} onConfirm={() => onConfirm(action)} /></div>
  const confirm = () => {
    if (offer) {
      const errors = validatePayrollComponentAssignments(assignments)
      setShowAssignmentErrors(true)
      if (hasPayrollAssignmentErrors(errors)) return
      onConfirm(action, assignments)
      return
    }
    onConfirm(action)
  }
  return <div className="workflow-dialog-backdrop"><section className={`workflow-dialog${offer ? ' workflow-dialog--offer' : ''}`} role="dialog" aria-modal="true" aria-labelledby="workflow-dialog-title"><header><div><span>{data.eyebrow}</span><h2 id="workflow-dialog-title">{data.title}</h2><p>{candidate.name} · {latestApplication(candidate).job}</p></div><Button variant="icon" aria-label="Tutup" onClick={onClose}><X size={18} /></Button></header><div className="workflow-dialog-body">
    {offer && <><FormField label="Gaji yang ditawarkan"><TextField value={salary} onChange={(event) => setSalary(event.target.value)} aria-label="Gaji yang ditawarkan" /></FormField><FormField label="Benefit"><TextField value={benefit} onChange={(event) => setBenefit(event.target.value)} aria-label="Benefit" /></FormField><FormField label="Tanggal efektif masuk"><DatePicker defaultValue="2026-10-12" ariaLabel="Tanggal efektif masuk" /></FormField><section className="workflow-payroll-assignments"><div><h3>Komponen payroll dalam offering</h3><p>Pilih durasi dan tanggal untuk setiap penugasan komponen dalam offering.</p></div><PayrollAssignmentFields components={components} assignments={assignments} onChange={setAssignments} showErrors={showAssignmentErrors} idPrefix={`candidate-${candidate.id}`} /></section><div className="workflow-note"><FileText size={17} />Dokumen offering akan digenerate dari data ini.</div></>}
    {action === 'offer-response' && <><p className="workflow-description">Unggah dokumen offering yang telah dikonfirmasi kandidat sebelum memulai pembuatan kontrak.</p><label className="workflow-upload"><Upload size={21} /><strong>Unggah dokumen offering</strong><span>PDF, maksimal 10 MB</span><input type="file" accept="application/pdf" /></label></>}
    {action === 'contract' && <><div className="workflow-document"><FileSignature size={22} /><div><strong>Kontrak siap dibuat otomatis</strong><span>Gaji, benefit, tanggal efektif, dan data kandidat dari offering akan terisi ke draft perjanjian kerja.</span></div></div><p className="workflow-description">Setelah dokumen terbentuk, kirimkan kontrak kepada kandidat untuk ditandatangani.</p></>}
    {action === 'signed-contract' && <><p className="workflow-description">Unggah kontrak yang telah ditandatangani kandidat. Kandidat akan otomatis masuk ke tahap onboarding setelah berhasil diunggah.</p><label className="workflow-upload"><Upload size={21} /><strong>Unggah kontrak bertanda tangan</strong><span>PDF, maksimal 10 MB</span><input type="file" accept="application/pdf" /></label></>}
  </div><footer className="action-footer"><Button variant="outline" onClick={onClose}>Kembali</Button><Button variant="primary" onClick={confirm}>{action === 'offer' ? <Send size={16} /> : action === 'signed-contract' || action === 'offer-response' ? <Upload size={16} /> : <FileSignature size={16} />}{data.submit}</Button></footer></section></div>
}

function CandidateTable({ rows, showOnboardingSource, emptyTitle, emptyText, onViewApplications, onStartOnboarding }: { rows: Candidate[]; showOnboardingSource: boolean; emptyTitle: string; emptyText: string; onViewApplications: (candidate: Candidate) => void; onStartOnboarding: (candidate: Candidate) => void }) {
  const [expandedId, setExpandedId] = useState<number | null>(rows[0]?.id ?? null)
  const [actionCandidate, setActionCandidate] = useState<Candidate | null>(null)
  const [workflow, setWorkflow] = useState<{ candidate: Candidate; action: WorkflowAction } | null>(null)
  const [finalizationUpdates, setFinalizationUpdates] = useState<Record<number, Partial<Candidate>>>({})
  const [candidateOfferAssignments, setCandidateOfferAssignments] = useState(readCandidateOfferPayrollAssignments)
  const actionMenuRef = useRef<HTMLDivElement>(null)
  const completeWorkflow = (action: WorkflowAction, assignments?: PayrollComponentAssignment[]) => {
    if (!workflow) return
    if (action === 'offer' && assignments) {
      const candidateKey = String(workflow.candidate.id)
      const nextAssignments = { ...candidateOfferAssignments, [candidateKey]: assignments }
      saveCandidateOfferPayrollAssignments(nextAssignments)
      setCandidateOfferAssignments(nextAssignments)
    }
    const next = action === 'offer' ? { finalizationStage: 'Offering' as const, finalizationStatus: 'Menunggu respons kandidat' as const }
      : action === 'offer-response' ? { finalizationStage: 'Kontrak' as const, finalizationStatus: 'Belum membuat kontrak' as const }
        : action === 'contract' ? { finalizationStage: 'Kontrak' as const, finalizationStatus: 'Menunggu tanda tangan kandidat' as const }
          : action === 'signed-contract' ? { finalizationStage: 'Onboarding' as const, finalizationStatus: 'Belum melakukan onboarding' as const }
            : { finalizationStatus: 'Batal join' as const }
    setFinalizationUpdates((current) => ({ ...current, [workflow.candidate.id]: next }))
    setWorkflow(null)
  }

  return <><div className="application-table-wrap"><SharedDataTable resetKey={`${showOnboardingSource}-${rows.map((row) => row.id).join(",")}`} dataCount={rows.length} caption="Daftar kandidat" stickyActionColumn><table className={`application-table ${showOnboardingSource ? 'has-onboarding-source has-finalization-layout' : ''}`}><thead><tr>{showOnboardingSource ? <><th className="finalization-hidden" /><th>Kandidat</th><th>Kebutuhan pemenuhan</th><th>Posisi</th><th>Tahap finalisasi</th><th className="finalization-hidden" /><th className="finalization-hidden" /><th className="finalization-hidden" /><th className="action-cell">Aksi</th></> : <><th className="expand-cell" /><th>Kandidat</th><th>Jumlah lamaran</th><th>Lamaran terbaru</th><th>Status terbaru</th><th className="action-cell">Aksi</th></>}</tr></thead><tbody>
    {rows.map((originalCandidate, index) => {
      const candidate = { ...originalCandidate, ...finalizationUpdates[originalCandidate.id] }
      const latest = latestApplication(candidate)
      const expanded = expandedId === candidate.id
      const cancel = { label: 'Batal join', onSelect: () => setWorkflow({ candidate, action: 'cancel' }) }
      const finalizationActions = candidate.finalizationStatus === 'Batal join'
        ? [{ label: 'Lihat daftar lamaran', icon: <Eye size={16} />, onSelect: () => onViewApplications(candidate) }]
        : candidate.finalizationStage === 'Offering' && candidate.finalizationStatus === 'Belum membuat offering'
        ? [{ label: 'Buat offering', icon: <Send size={16} />, onSelect: () => setWorkflow({ candidate, action: 'offer' }) }, cancel]
        : candidate.finalizationStage === 'Offering'
          ? [{ label: 'Ubah offering', icon: <FileText size={16} />, onSelect: () => setWorkflow({ candidate, action: 'offer' }) }, { label: 'Lanjutkan ke pembuatan kontrak', icon: <Upload size={16} />, onSelect: () => setWorkflow({ candidate, action: 'offer-response' }) }, cancel]
          : candidate.finalizationStage === 'Kontrak' && candidate.finalizationStatus === 'Belum membuat kontrak'
            ? [{ label: 'Buatkan kontrak', icon: <FileSignature size={16} />, onSelect: () => setWorkflow({ candidate, action: 'contract' }) }, cancel]
            : candidate.finalizationStage === 'Kontrak'
              ? [{ label: 'Upload kontrak ditandatangani', icon: <Upload size={16} />, onSelect: () => setWorkflow({ candidate, action: 'signed-contract' }) }, cancel]
              : [{ label: 'Mulai onboarding', icon: <UsersRound size={16} />, onSelect: () => onStartOnboarding(candidate) }, cancel]
      const actions = showOnboardingSource ? finalizationActions : [{ label: 'Lihat Daftar Lamaran', icon: <Eye size={16} />, onSelect: () => onViewApplications(candidate) }]
      return <><tr className="candidate-row table-row" style={{ '--row-index': index } as CSSProperties} key={candidate.id}>
        <td className="expand-cell"><Button variant="icon" className="accordion-trigger" aria-expanded={expanded} aria-label={`${expanded ? 'Tutup' : 'Buka'} lamaran ${candidate.name}`} onClick={() => setExpandedId(expanded ? null : candidate.id)}><ChevronDown size={17} /></Button></td>
        <td><div className="person"><Avatar candidate={candidate} /><div><strong>{candidate.name}</strong><small>{showOnboardingSource ? candidate.email : `${candidate.email} · ${candidate.nik}`}</small></div></div></td>
        {showOnboardingSource && <><td><OnboardingSource candidate={candidate} /></td><td><FulfillmentPosition candidate={candidate} /></td><td><FinalizationStage candidate={candidate} /></td></>}
        <td><span className="application-count">{candidate.applications.length} Lamaran</span></td>
        <td><div className="latest-job"><strong>{latest.job}</strong><small>{latest.appliedOn}</small></div></td>
        <td><div className="latest-status"><span>Terbaru</span><StatusBadge status={latest.status} /></div></td>
        <td className="action-cell"><div className="candidate-action-control" ref={actionCandidate?.id === candidate.id ? actionMenuRef : undefined}><Button variant="icon" className="more-action" onClick={() => setActionCandidate(actionCandidate?.id === candidate.id ? null : candidate)} aria-expanded={actionCandidate?.id === candidate.id} aria-haspopup="menu" aria-label={`Aksi ${candidate.name}`}><MoreHorizontal size={21} /></Button><ActionPopover open={actionCandidate?.id === candidate.id} anchorRef={actionMenuRef} label={`Aksi ${candidate.name}`} onClose={() => setActionCandidate(null)} actions={actions} /></div></td>
      </tr>
      {expanded && <tr className="accordion-row" key={`${candidate.id}-details`}><td colSpan={showOnboardingSource ? 8 : 6}><div className="accordion-content"><strong className="accordion-title">{candidate.applications.length} lamaran {candidate.name}</strong>{showOnboardingSource && <div className="accordion-source-strip"><span>Jalur kandidat</span><OnboardingSource candidate={candidate} /></div>}<SharedDataTable wrapperClassName="candidate-application-table" dataCount={candidate.applications.length} caption={`Riwayat lamaran ${candidate.name}`} stickyActionColumn><table className="application-subtable-table"><thead><tr><th>Posisi</th><th>Tanggal Lamar</th><th>Status lamaran</th><th>Aksi</th></tr></thead><tbody>{candidate.applications.map((application) => <tr key={application.id}><td><strong>{application.job}</strong></td><td>{application.appliedOn}</td><td><StatusBadge status={application.status} /></td><td><Button variant="link" onClick={() => onViewApplications(candidate)}>Lihat lamaran</Button></td></tr>)}</tbody></table></SharedDataTable></div></td></tr>}
      </>
    })}
    {rows.length === 0 && <EmptyState asTableRow colSpan={showOnboardingSource ? 9 : 6} className="empty-state--table" title={emptyTitle} text={emptyText} />}
  </tbody></table></SharedDataTable></div>
  <PresenceGate show={Boolean(workflow)}>{workflow && <WorkflowDialog candidate={workflow.candidate} action={workflow.action} initialAssignments={candidateOfferAssignments[String(workflow.candidate.id)] ?? []} onClose={() => setWorkflow(null)} onConfirm={completeWorkflow} />}</PresenceGate></>
}

export function CandidatePage({ tab, candidates, onTabChange, onViewApplications, onStartOnboarding, onExport, onBankData }: CandidatePageProps) {
  const [search, setSearch] = useState('')
  const [position, setPosition] = useState('')
  const [status, setStatus] = useState<'Semua' | ApplicationStatus>('Semua')
  const positions = useMemo(() => [...new Set(candidates.flatMap((candidate) => candidate.applications.map((application) => application.job)))].sort(), [candidates])
  const filtered = candidates.filter((candidate) => {
    const latest = latestApplication(candidate)
    const query = `${candidate.name} ${candidate.email} ${candidate.nik}`.toLowerCase()
    return query.includes(search.toLowerCase()) && (!position || candidate.applications.some((application) => application.job === position)) && (status === 'Semua' || latest.status === status)
  })
  const resetFilters = () => { setSearch(''); setPosition(''); setStatus('Semua') }
  const changeTab = (value: CandidateTab) => { resetFilters(); onTabChange(value) }

  return <main className="content candidate-management-content"><div className="page-heading"><div><div className="eyebrow">REKRUTMEN</div><h1>Manajemen Kandidat</h1><p>{tab === 'list' ? 'Pantau seluruh kandidat dan progres rekrutmennya.' : 'Kelola kandidat pada tahap offering, kontrak, dan onboarding.'}</p></div><Button variant="outline" onClick={onBankData}><UsersRound size={18} />Bank Data</Button></div>
    <CandidateTabs tab={tab} onChange={changeTab} />
    <TabPanel activeKey={tab} className="candidate-tab-panel"><Surface className="candidate-card management-card"><div className="management-toolbar"><TextField className="wide-search" leading={<Search size={21} />} value={search} onChange={(event) => { setSearch(event.target.value) }} placeholder="Cari nama, email, atau NIK" aria-label="Cari kandidat" /><PositionFilter value={position} positions={positions} onChange={(value) => { setPosition(value) }} /><ApplicationStatusFilter value={status} onChange={(value) => { setStatus(value) }} /></div>
      <CandidateTable rows={filtered} showOnboardingSource={tab === 'finalization'} emptyTitle={candidates.length === 0 ? 'Belum ada kandidat pada tahap ini' : 'Tidak ada kandidat yang cocok'} emptyText={candidates.length === 0 ? 'Kandidat yang masuk ke tahap ini akan tampil di sini.' : 'Coba ubah kata kunci atau filter untuk melihat kandidat.'} onViewApplications={onViewApplications} onStartOnboarding={onStartOnboarding} />
      <div className="management-export"><Button variant="link" onClick={() => onExport(filtered)}><CloudDownload size={16} />Export daftar kandidat</Button>{(search || position || status !== 'Semua') && <Button variant="link" onClick={resetFilters}>Reset filter</Button>}</div>
    </Surface></TabPanel>
  </main>
}
