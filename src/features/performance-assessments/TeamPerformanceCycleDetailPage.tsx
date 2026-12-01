import { Fragment, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { Button, EmptyState, Surface } from '../../components/ui'
import { SharedDataTable } from '../../components/SharedDataTable'
import { assessmentEmployees, formatAssessmentDate } from './assessmentData'
import { calculateTeamPerformanceTargetResult } from './scoring'
import type { AssessmentCycle, AssessmentTask } from './types'

const personName = (id: string) => assessmentEmployees.find((person) => person.id === id)?.name ?? id
const personPosition = (id: string) => assessmentEmployees.find((person) => person.id === id)?.position
const complete = (task: AssessmentTask) => task.status === 'Terkirim' || task.status === 'Terverifikasi'

export function TeamPerformanceCycleDetailPage({ cycle, onNavigate }: { cycle: AssessmentCycle; onNavigate: (route: string) => void }) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const config = cycle.ratingConfigurationSnapshot
  const targetIds = cycle.targetIds
  const completedCount = cycle.tasks.filter(complete).length
  const results = new Map(targetIds.map((targetId) => [targetId, config ? calculateTeamPerformanceTargetResult(config, cycle.tasks, targetId) : null]))
  return <main className="content performance-content assessment-content">
    <div className="area-heading assessment-heading"><div><div className="eyebrow">PERFORMA · PENILAIAN</div><h1>{cycle.name}</h1><p>Q3 2026 · Periode {formatAssessmentDate(cycle.performanceStartDate ?? '')} – {formatAssessmentDate(cycle.performanceEndDate ?? '')} · Dibuka {formatAssessmentDate(cycle.openedAt ?? '')} · Tenggat {formatAssessmentDate(cycle.deadline)}</p></div><div className="assessment-heading-actions"><span className="performance-status assessment-status--archived"><i />Ditutup / Selesai</span><span className="contract-demo-mark">Demo</span></div></div>
    <div className="assessment-detail-metrics"><Surface><span>Target</span><strong>{targetIds.length}</strong><small>karyawan People & Culture</small></Surface><Surface><span>Tugas terkirim</span><strong>{completedCount} / {cycle.tasks.length}</strong><small>{completedCount === cycle.tasks.length ? '100% selesai' : 'Respons tugas tersimpan'}</small></Surface><Surface><span>Status siklus</span><strong>Ditutup / Selesai</strong><small>Hasil Final · Released</small></Surface></div>
    <Surface className="assessment-list-surface"><header className="assessment-section-header"><div><h2>Penugasan dan hasil per karyawan</h2><p>Perluas target untuk melihat tugas, status pengiriman demo, dan respons reviewer.</p></div><Button variant="outline" onClick={() => onNavigate(`/performa/penilaian/${encodeURIComponent(cycle.id)}/results`)}>Lihat hasil</Button></header>
      <div className="assessment-table-wrap"><SharedDataTable dataCount={targetIds.length} caption="Penugasan penilaian per karyawan"><table className="assessment-table"><thead><tr><th>Karyawan dinilai</th><th>Tugas selesai</th><th>Skor akhir</th><th>Grade</th><th>Aksi</th></tr></thead><tbody>
        {targetIds.map((targetId) => {
          const targetTasks = cycle.tasks.filter((task) => task.targetId === targetId)
          const result = results.get(targetId)
          const isExpanded = Boolean(expanded[targetId])
          return <Fragment key={targetId}>
            <tr className="candidate-row" key={`target-${targetId}`}><td><strong>{personName(targetId)}</strong><small>{personPosition(targetId)} · {targetId}</small></td><td>{targetTasks.filter(complete).length} / {targetTasks.length}</td><td><strong>{result ? result.finalScore.toFixed(2) : 'Belum tersedia'}</strong></td><td>{result?.grade ?? 'Belum tersedia'}</td><td><Button variant="ghost" className="assessment-reviewer-disclosure" aria-expanded={isExpanded} onClick={() => setExpanded((current) => ({ ...current, [targetId]: !current[targetId] }))}>{isExpanded ? 'Tutup tugas' : 'Lihat 9 tugas'}<ChevronDown size={15} aria-hidden="true" /></Button></td></tr>
            {isExpanded && <tr className="accordion-row" key={`tasks-${targetId}`}><td colSpan={5}><div className="assessment-reviewer-target-details"><div className="assessment-table-wrap"><table className="assessment-table"><thead><tr><th>Penilai</th><th>Kelompok</th><th>Template Penilaian</th><th>Form Performance</th><th>Status</th><th>Email link</th><th className="action-cell">Aksi</th></tr></thead><tbody>{targetTasks.map((task) => <tr key={task.id}><td>{personName(task.reviewerId)}</td><td>{task.reviewerGroupLabel}</td><td>{task.assessmentTemplateName}</td><td>{task.templateSnapshot.title}</td><td><span className="performance-status performance-status--active"><i />{task.status === 'Terverifikasi' ? 'Verified' : 'Submitted'}</span></td><td>{task.reviewerLink?.deliveryStatus ?? 'Belum dibuat'}</td><td className="action-cell"><Button variant="outline" disabled={!task.reviewerLink?.token} onClick={() => onNavigate(`/performa/review/${encodeURIComponent(task.reviewerLink!.token)}`)}>Lihat respons</Button></td></tr>)}{targetTasks.length !== 9 && <tr><td colSpan={7}><EmptyState title="Jumlah tugas tidak sesuai" text={`Ditemukan ${targetTasks.length} dari 9 tugas yang diharapkan.`} /></td></tr>}</tbody></table></div></div></td></tr>}
          </Fragment>
        })}
        {!targetIds.length && <tr><td colSpan={5}><EmptyState className="empty-state--table" title="Belum ada target" text="Target karyawan belum ditambahkan ke siklus ini." /></td></tr>}
      </tbody></table></SharedDataTable></div>
    </Surface>
  </main>
}
