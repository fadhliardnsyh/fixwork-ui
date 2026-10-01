import { useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, CloudDownload, Eye, FileSignature, FileText, MoreHorizontal, Search, Send, Upload, UsersRound, X } from 'lucide-react'
import { ActionPopover, Avatar, Button, FormField, SegmentedTabs, SelectField, SourceBadge, StatusBadge, Surface, TextField } from '../../components/ui'
import { latestApplication } from './data'
import type { ApplicationStatus, Candidate, CandidateTab } from './types'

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

function WorkflowDialog({ candidate, action, onClose, onConfirm }: { candidate: Candidate; action: WorkflowAction; onClose: () => void; onConfirm: (action: WorkflowAction) => void }) {
  const [salary, setSalary] = useState('Rp 6.500.000')
  const [benefit, setBenefit] = useState('BPJS Kesehatan, BPJS Ketenagakerjaan, uang makan')
  const offer = action === 'offer'
  const data = action === 'offer' ? { eyebrow: candidate.finalizationStatus === 'Menunggu respons kandidat' ? 'PERUBAHAN OFFERING' : 'OFFERING KANDIDAT', title: candidate.finalizationStatus === 'Menunggu respons kandidat' ? 'Perbarui offering' : 'Buat offering', submit: 'Generate & kirim offering' } : action === 'offer-response' ? { eyebrow: 'KONFIRMASI OFFERING', title: 'Lanjutkan ke kontrak', submit: 'Upload dokumen & lanjutkan' } : action === 'contract' ? { eyebrow: 'PEMBUATAN KONTRAK', title: 'Buatkan kontrak kerja', submit: 'Generate kontrak' } : action === 'signed-contract' ? { eyebrow: 'KONTRAK DITANDATANGANI', title: 'Upload kontrak kandidat', submit: 'Upload & lanjutkan onboarding' } : { eyebrow: 'KONFIRMASI', title: 'Batalkan proses kandidat?', submit: 'Ya, batalkan proses' }
  return <div className="workflow-dialog-backdrop"><section className="workflow-dialog" role="dialog" aria-modal="true" aria-labelledby="workflow-dialog-title"><header><div><span>{data.eyebrow}</span><h2 id="workflow-dialog-title">{data.title}</h2><p>{candidate.name} · {latestApplication(candidate).job}</p></div><Button variant="icon" aria-label="Tutup" onClick={onClose}><X size={18} /></Button></header><div className="workflow-dialog-body">
    {offer && <><FormField label="Gaji yang ditawarkan"><TextField value={salary} onChange={(event) => setSalary(event.target.value)} aria-label="Gaji yang ditawarkan" /></FormField><FormField label="Benefit"><TextField value={benefit} onChange={(event) => setBenefit(event.target.value)} aria-label="Benefit" /></FormField><FormField label="Tanggal efektif masuk"><TextField type="date" defaultValue="2026-10-12" aria-label="Tanggal efektif masuk" /></FormField><div className="workflow-note"><FileText size={17} />Dokumen offering akan digenerate dari data ini.</div></>}
    {action === 'offer-response' && <><p className="workflow-description">Unggah dokumen offering yang telah dikonfirmasi kandidat sebelum memulai pembuatan kontrak.</p><label className="workflow-upload"><Upload size={21} /><strong>Unggah dokumen offering</strong><span>PDF, maksimal 10 MB</span><input type="file" accept="application/pdf" /></label></>}
    {action === 'contract' && <><div className="workflow-document"><FileSignature size={22} /><div><strong>Kontrak siap dibuat otomatis</strong><span>Gaji, benefit, tanggal efektif, dan data kandidat dari offering akan terisi ke draft perjanjian kerja.</span></div></div><p className="workflow-description">Setelah dokumen terbentuk, kirimkan kontrak kepada kandidat untuk ditandatangani.</p></>}
    {action === 'signed-contract' && <><p className="workflow-description">Unggah kontrak yang telah ditandatangani kandidat. Kandidat akan otomatis masuk ke tahap onboarding setelah berhasil diunggah.</p><label className="workflow-upload"><Upload size={21} /><strong>Unggah kontrak bertanda tangan</strong><span>PDF, maksimal 10 MB</span><input type="file" accept="application/pdf" /></label></>}
    {action === 'cancel' && <div className="workflow-warning"><strong>Kandidat tidak akan melanjutkan tahapan finalisasi.</strong><span>Status kandidat akan berubah menjadi Batal join dan seluruh proses aktif dihentikan.</span></div>}
  </div><footer><Button variant="outline" onClick={onClose}>Kembali</Button><Button variant={action === 'cancel' ? 'outline' : 'primary'} className={action === 'cancel' ? 'workflow-cancel-button' : ''} onClick={() => onConfirm(action)}>{action === 'offer' ? <Send size={16} /> : action === 'signed-contract' || action === 'offer-response' ? <Upload size={16} /> : action === 'contract' ? <FileSignature size={16} /> : undefined}{data.submit}</Button></footer></section></div>
}

function CandidateTable({ rows, showOnboardingSource, onViewApplications, onStartOnboarding }: { rows: Candidate[]; showOnboardingSource: boolean; onViewApplications: (candidate: Candidate) => void; onStartOnboarding: (candidate: Candidate) => void }) {
  const [expandedId, setExpandedId] = useState<number | null>(rows[0]?.id ?? null)
  const [actionCandidate, setActionCandidate] = useState<Candidate | null>(null)
  const [workflow, setWorkflow] = useState<{ candidate: Candidate; action: WorkflowAction } | null>(null)
  const [finalizationUpdates, setFinalizationUpdates] = useState<Record<number, Partial<Candidate>>>({})
  const actionMenuRef = useRef<HTMLDivElement>(null)
  const completeWorkflow = (action: WorkflowAction) => {
    if (!workflow) return
    const next = action === 'offer' ? { finalizationStage: 'Offering' as const, finalizationStatus: 'Menunggu respons kandidat' as const }
      : action === 'offer-response' ? { finalizationStage: 'Kontrak' as const, finalizationStatus: 'Belum membuat kontrak' as const }
        : action === 'contract' ? { finalizationStage: 'Kontrak' as const, finalizationStatus: 'Menunggu tanda tangan kandidat' as const }
          : action === 'signed-contract' ? { finalizationStage: 'Onboarding' as const, finalizationStatus: 'Belum melakukan onboarding' as const }
            : { finalizationStatus: 'Batal join' as const }
    setFinalizationUpdates((current) => ({ ...current, [workflow.candidate.id]: next }))
    setWorkflow(null)
  }

  return <><div className="application-table-wrap"><table className={`application-table ${showOnboardingSource ? 'has-onboarding-source has-finalization-layout' : ''}`}><thead><tr>{showOnboardingSource ? <><th className="finalization-hidden" /><th>Kandidat</th><th>Kebutuhan pemenuhan</th><th>Posisi</th><th>Tahap finalisasi</th><th className="finalization-hidden" /><th className="finalization-hidden" /><th className="finalization-hidden" /><th className="action-cell">Aksi</th></> : <><th className="expand-cell" /><th>Kandidat</th><th>Jumlah lamaran</th><th>Lamaran terbaru</th><th>Status terbaru</th><th className="action-cell">Aksi</th></>}</tr></thead><tbody>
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
        <td className="action-cell"><div className="candidate-action-control" ref={actionCandidate?.id === candidate.id ? actionMenuRef : undefined}><Button variant="icon" className="more-action" onClick={() => setActionCandidate(actionCandidate?.id === candidate.id ? null : candidate)} aria-expanded={actionCandidate?.id === candidate.id} aria-haspopup="menu" aria-label={`Aksi ${candidate.name}`}><MoreHorizontal size={21} /></Button>{actionCandidate?.id === candidate.id && <ActionPopover anchorRef={actionMenuRef} label={`Aksi ${candidate.name}`} onClose={() => setActionCandidate(null)} actions={actions} />}</div></td>
      </tr>
      {expanded && <tr className="accordion-row" key={`${candidate.id}-details`}><td colSpan={showOnboardingSource ? 8 : 6}><div className="accordion-content"><strong className="accordion-title">{candidate.applications.length} lamaran {candidate.name}</strong>{showOnboardingSource && <div className="accordion-source-strip"><span>Jalur kandidat</span><OnboardingSource candidate={candidate} /></div>}<div className="application-subtable"><div className="application-subtable-header"><span>Posisi</span><span>Tanggal Lamar</span><span>Status lamaran</span><span>Aksi</span></div>{candidate.applications.map((application) => <div className="application-subtable-row" key={application.id}><strong>{application.job}</strong><span>{application.appliedOn}</span><StatusBadge status={application.status} /><Button variant="link" onClick={() => onViewApplications(candidate)}>Lihat lamaran</Button></div>)}</div></div></td></tr>}
      </>
    })}
  </tbody></table>{rows.length === 0 && <div className="empty-state"><Search size={25} /><strong>Tidak ada kandidat ditemukan</strong><p>Coba ubah kata kunci atau filter.</p></div>}</div>
  {workflow && <WorkflowDialog candidate={workflow.candidate} action={workflow.action} onClose={() => setWorkflow(null)} onConfirm={completeWorkflow} />}</>
}

export function CandidatePage({ tab, candidates, onTabChange, onViewApplications, onStartOnboarding, onExport, onBankData }: CandidatePageProps) {
  const [search, setSearch] = useState('')
  const [position, setPosition] = useState('')
  const [status, setStatus] = useState<'Semua' | ApplicationStatus>('Semua')
  const [page, setPage] = useState(1)
  const positions = useMemo(() => [...new Set(candidates.flatMap((candidate) => candidate.applications.map((application) => application.job)))].sort(), [candidates])
  const filtered = candidates.filter((candidate) => {
    const latest = latestApplication(candidate)
    const query = `${candidate.name} ${candidate.email} ${candidate.nik}`.toLowerCase()
    return query.includes(search.toLowerCase()) && (!position || candidate.applications.some((application) => application.job === position)) && (status === 'Semua' || latest.status === status)
  })
  const rowsPerPage = 10
  const totalPages = Math.max(1, Math.ceil(filtered.length / rowsPerPage))
  const currentPage = Math.min(page, totalPages)
  const pageRows = filtered.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage)
  const resetFilters = () => { setSearch(''); setPosition(''); setStatus('Semua'); setPage(1) }
  const changeTab = (value: CandidateTab) => { resetFilters(); onTabChange(value) }

  return <main className="content candidate-management-content"><div className="page-heading"><div><div className="eyebrow">REKRUTMEN / KANDIDAT</div><h1>Manajemen Kandidat</h1><p>{tab === 'list' ? 'Pantau seluruh kandidat dan progres rekrutmennya.' : 'Kelola kandidat pada tahap offering, kontrak, dan onboarding.'}</p></div><Button variant="outline" onClick={onBankData}><UsersRound size={18} />Bank Data</Button></div>
    <CandidateTabs tab={tab} onChange={changeTab} />
    <Surface className="candidate-card management-card"><div className="management-toolbar"><TextField className="wide-search" leading={<Search size={21} />} value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} placeholder="Cari nama, email, atau NIK" aria-label="Cari kandidat" /><PositionFilter value={position} positions={positions} onChange={(value) => { setPosition(value); setPage(1) }} /><ApplicationStatusFilter value={status} onChange={(value) => { setStatus(value); setPage(1) }} /></div>
      <CandidateTable rows={pageRows} showOnboardingSource={tab === 'finalization'} onViewApplications={onViewApplications} onStartOnboarding={onStartOnboarding} />
      <footer className="table-footer screenshot-footer"><span>Rows per page: <b>10</b></span><span>{filtered.length === 0 ? '0–0' : `${(currentPage - 1) * rowsPerPage + 1}–${Math.min(currentPage * rowsPerPage, filtered.length)}`} of {filtered.length}</span><div className="pagination"><Button variant="icon" onClick={() => setPage(Math.max(1, currentPage - 1))} disabled={currentPage === 1} aria-label="Halaman sebelumnya"><ChevronLeft size={17} /></Button><Button variant="icon" onClick={() => setPage(Math.min(totalPages, currentPage + 1))} disabled={currentPage === totalPages} aria-label="Halaman berikutnya"><ChevronRight size={17} /></Button></div></footer>
      <div className="management-export"><Button variant="link" onClick={() => onExport(filtered)}><CloudDownload size={16} />Export daftar kandidat</Button>{(search || position || status !== 'Semua') && <Button variant="link" onClick={resetFilters}>Reset filter</Button>}</div>
    </Surface>
  </main>
}
