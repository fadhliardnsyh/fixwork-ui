import { useState } from 'react'
import type { CSSProperties } from 'react'
import { ArrowLeft, BriefcaseBusiness, MoreHorizontal, X } from 'lucide-react'
import { Button, StatusBadge, usePresence } from '../../components/ui'
import type { Application, TalentBankCandidate } from './types'

function AssignDialog({ candidate, application, onClose, onAssign }: { candidate: TalentBankCandidate | null; application: Application | null; onClose: () => void; onAssign: (candidate: TalentBankCandidate, application: Application, job: string) => void }) {
  const { rendered, visible } = usePresence(candidate, 180)
  const [job, setJob] = useState('Project Management Officer')
  if (!rendered || !application) return null
  return <div className="action-dialog-backdrop" data-visible={visible} onMouseDown={onClose}><section className="action-dialog assign-dialog" role="dialog" aria-modal="true" aria-label={`Assign ${rendered.name}`} onMouseDown={(event) => event.stopPropagation()}><header><div><span>ASSIGN KANDIDAT</span><h2>{rendered.name}</h2></div><Button variant="icon" onClick={onClose} aria-label="Tutup assign"><X size={18} /></Button></header><div className="assign-dialog-body"><p>Lamaran <b>{application.job}</b> berstatus Bank Data dan siap ditugaskan ke lowongan baru.</p><label>Pilih lowongan<div className="select-control"><select value={job} onChange={(event) => setJob(event.target.value)}><option>Project Management Officer</option><option>Account Management Support</option><option>Customer Service</option><option>Warehouse Admin</option></select></div></label></div><footer><Button variant="outline" onClick={onClose}>Batal</Button><Button variant="primary" onClick={() => onAssign(rendered, application, job)}><BriefcaseBusiness size={17} />Assign kandidat</Button></footer></section></div>
}

function ApplicationActionDialog({ candidate, application, onClose, onOpenAssign }: { candidate: TalentBankCandidate | null; application: Application | null; onClose: () => void; onOpenAssign: () => void }) {
  const { rendered, visible } = usePresence(candidate, 180)
  if (!rendered || !application) return null
  const canAssign = application.status === 'Bank Data'
  return <div className="action-dialog-backdrop" data-visible={visible} onMouseDown={onClose}><section className="action-dialog" role="dialog" aria-modal="true" aria-label={`Aksi ${application.job}`} onMouseDown={(event) => event.stopPropagation()}><header><div><span>AKSI LAMARAN</span><h2>{application.job}</h2></div><Button variant="icon" onClick={onClose} aria-label="Tutup aksi"><X size={18} /></Button></header><div className="action-dialog-list">{canAssign ? <Button variant="ghost" onClick={onOpenAssign}><BriefcaseBusiness size={18} /><span><strong>Assign ke lowongan</strong><small>Masukkan kandidat ke job posting baru</small></span></Button> : <div className="action-dialog-unavailable">Hanya lamaran berstatus Bank Data yang dapat di-assign ke lowongan.</div>}</div></section></div>
}

export function TalentBankDetailPage({ candidate, onBack, onAssigned }: { candidate: TalentBankCandidate; onBack: () => void; onAssigned: (candidate: TalentBankCandidate, application: Application, job: string) => void }) {
  const [activeApplication, setActiveApplication] = useState<Application | null>(null)
  const [assignmentApplication, setAssignmentApplication] = useState<Application | null>(null)
  return <main className="content application-detail-content"><div className="detail-page-heading"><Button variant="icon" className="detail-back" onClick={onBack} aria-label="Kembali ke bank data kandidat"><ArrowLeft size={21} /></Button><div><div className="eyebrow">REKRUTMEN / BANK DATA KANDIDAT</div><h1>Lamaran Kandidat</h1></div></div>
    <section className="candidate-profile-card"><div className="profile-summary"><span className={`avatar avatar-${candidate.avatar} avatar-large`} aria-hidden="true">{candidate.initials}</span><div><strong>{candidate.name}</strong><span>{candidate.email}</span><small>{candidate.appliedPosition} · {candidate.domicile}</small></div><span className="bank-data-label">Kandidat Bank Data</span></div></section>
    <section className="candidate-card detail-table-card"><div className="detail-table-header"><div><h2>Riwayat lamaran</h2><p>Pilih aksi assign hanya pada lamaran dengan status Bank Data.</p></div><span>{candidate.applications.length} lamaran</span></div><div className="application-table-wrap"><table className="application-table detail-table"><thead><tr><th>Jenis Pekerjaan</th><th>Tanggal Daftar</th><th>Area</th><th>Tahapan</th><th>Status</th><th className="action-cell">Aksi</th></tr></thead><tbody>{candidate.applications.map((application, index) => <tr className="table-row" style={{ '--row-index': index } as CSSProperties} key={application.id}><td><strong className="job-title">{application.job}</strong></td><td>{application.appliedOn}</td><td>{application.area}</td><td>{application.stage}</td><td><StatusBadge status={application.status} /></td><td className="action-cell"><Button variant="icon" className="more-action" onClick={() => setActiveApplication(application)} aria-label={`Aksi lamaran ${application.job}`}><MoreHorizontal size={21} /></Button></td></tr>)}</tbody></table></div><footer className="table-footer screenshot-footer"><span>Rows per page: <b>10</b></span><span>1–{candidate.applications.length} of {candidate.applications.length}</span></footer></section>
    <ApplicationActionDialog candidate={activeApplication ? candidate : null} application={activeApplication} onClose={() => setActiveApplication(null)} onOpenAssign={() => { setAssignmentApplication(activeApplication); setActiveApplication(null) }} />
    <AssignDialog candidate={assignmentApplication ? candidate : null} application={assignmentApplication} onClose={() => setAssignmentApplication(null)} onAssign={(selectedCandidate, application, job) => onAssigned(selectedCandidate, application, job)} />
  </main>
}
