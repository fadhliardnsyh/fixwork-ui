import { useState } from 'react'
import { CalendarDays, CheckCircle2, Users, ChevronDown } from 'lucide-react'
import { Button, EmptyState, Surface } from '../../components/ui'
import { PurchaseOrderDetailShell, type PurchaseOrderDetailMetric } from './PurchaseOrderDetailShell'
import type { PurchaseOrderDirection, PurchaseRequest } from './PurchaseRequestsPage'
import { SharedDataTable } from '../../components/SharedDataTable'

const requirements = [{ role: 'Driver', site: 'PKWT · Staff', count: 15 }, { role: 'Driver', site: 'Freelance · Staff', count: 15 }, { role: 'Helper', site: 'PKWT · Staff', count: 20 }]
const statusTone = { 'Belum Diproses': 'pending', 'Sedang Diproses': 'progress', Selesai: 'done', Ditolak: 'rejected', Dibatalkan: 'cancelled' } as const
const detailTabs = ['Ringkasan', 'Kandidat', 'Absensi & GR', 'Perubahan PO'] as const
const formatActivityDate = (value: string) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }).format(new Date(value))

export function PurchaseRequestDetailPage({ request, direction }: { request: PurchaseRequest; direction: PurchaseOrderDirection }) {
  const [tab, setTab] = useState<(typeof detailTabs)[number]>('Ringkasan')
  const [expanded, setExpanded] = useState<number | null>(null)
  const vendorView = direction === 'received'
  const detailRequirements = request.positions.length ? request.positions : requirements.map((item) => ({ role: item.role, contract: item.site, quota: item.count }))
  const metrics: PurchaseOrderDetailMetric[] = [
    { label: 'Jumlah PO', value: `${request.quota} kandidat`, helper: 'Total kuota pada PO', icon: Users },
    { label: 'Mulai kerja terverifikasi', value: 'Belum tersedia', helper: 'Data verifikasi belum tersedia', icon: CheckCircle2 },
    { label: 'Tanggal diterima', value: request.received, icon: CalendarDays },
    { label: 'Aktif sampai', value: request.activeUntil, icon: CalendarDays },
  ]

  return <PurchaseOrderDetailShell number={request.number} direction="Penerimaan PO" client={request.company} status={request.status} statusTone={statusTone[request.status]} metrics={metrics} tabs={detailTabs.map((value) => ({ value, label: value }))} activeTab={tab} onTabChange={(value) => setTab(value as (typeof detailTabs)[number])}>
    {tab === 'Ringkasan' ? <div className="po-detail-grid po-detail-overview">
      <div className="po-detail-main">
        <Surface className="po-detail-section">
          <div className="po-detail-section-heading"><div><h2>Posisi Dalam PO</h2><p>Rincian kebutuhan, kontrak, dan kuota yang tercantum pada PO.</p></div><span className="po-detail-count">{detailRequirements.length} kebutuhan</span></div>
          <div className="po-detail-table-wrap"><SharedDataTable dataCount={detailRequirements.length} caption="Posisi dan kebutuhan PO"><table className="po-detail-table"><caption className="sr-only">Posisi, kontrak, kuota, dan SLA awal pada PO</caption><thead><tr><th>Posisi / Kebutuhan</th><th>Jenis Kontrak</th><th>Jumlah</th><th>SLA Awal</th></tr></thead><tbody>{detailRequirements.map((item, index) => <tr key={`${item.role}-${item.contract}`}><td><button type="button" className="po-detail-row-toggle" aria-expanded={expanded === index} onClick={() => setExpanded(expanded === index ? null : index)}><span>{item.role}</span><ChevronDown size={16} className={expanded === index ? 'is-open' : ''} /></button>{expanded === index && <div className="po-detail-requirement-copy"><strong>Deskripsi pekerjaan</strong><p>Mengemudikan kendaraan sesuai rute, memastikan keselamatan kerja, serta menjaga kelengkapan dokumen dan aset operasional.</p><strong>Kualifikasi pekerjaan</strong><p>Memiliki SIM aktif, pengalaman relevan, dan siap mengikuti ketentuan kerja di area penempatan.</p></div>}</td><td>{item.contract}</td><td>{item.quota} kandidat</td><td>Belum tersedia</td></tr>)}</tbody></table></SharedDataTable></div>
        </Surface>
        <Surface className="po-detail-section">
          <div className="po-detail-section-heading"><div><h2>Sumber FPK</h2><p>Referensi kebutuhan yang terkait dengan PO.</p></div><span className="po-detail-count">Belum tersedia</span></div>
          <EmptyState title="Data sumber FPK belum tersedia" text="Rincian sumber FPK tidak tersedia pada data Penerimaan PO ini." />
        </Surface>
      </div>
      <aside className="po-detail-side">
        <Surface className="po-detail-section po-activity-card"><div className="po-detail-section-heading"><div><h2>Aktivitas</h2><p>Riwayat yang tercatat untuk PO ini.</p></div></div>{request.activities.length ? <ol className="po-activity-timeline" aria-label="Riwayat aktivitas PO">{request.activities.map((activity) => <li key={activity.id}><span className="po-activity-marker" aria-hidden="true" /><div><strong>{activity.label}</strong><small>{activity.actor} / {activity.actorRole} / {formatActivityDate(activity.occurredAt)}</small>{activity.note && <p>{activity.note}</p>}</div></li>)}</ol> : <EmptyState title="Belum ada data aktivitas" text="Data audit, waktu, dan pelaku aktivitas belum tersedia pada PO ini." />}</Surface>
        {vendorView && request.status === 'Belum Diproses' && <Surface className="po-detail-section po-detail-action-card"><div className="po-detail-section-heading"><div><h2>Konfirmasi Penerimaan PO</h2><p>Aksi tersedia pada alur saat ini.</p></div></div><div className="po-detail-action-buttons"><Button variant="outline" disabled title="Tindakan belum tersedia">Tolak PO</Button><Button variant="primary" disabled title="Tindakan belum tersedia">Terima PO</Button></div></Surface>}
        <Surface className="po-detail-section"><div className="po-detail-section-heading"><div><h2>Informasi PO</h2><p>Detail dari data Penerimaan PO.</p></div></div><dl className="po-detail-info-list"><div><dt>Catatan</dt><dd>{request.note}</dd></div><div><dt>Perusahaan Klien</dt><dd>{request.company}</dd></div><div><dt>Area</dt><dd>{request.area}</dd></div><div><dt>Jenis PO</dt><dd>{request.type}</dd></div><div><dt>Jumlah kebutuhan</dt><dd>{request.needs}</dd></div><div><dt>Kuota</dt><dd>{request.quota} kandidat</dd></div><div><dt>Tanggal diterima</dt><dd>{request.received}</dd></div><div><dt>Aktif sampai</dt><dd>{request.activeUntil}</dd></div></dl></Surface>
      </aside>
    </div> : <Surface className="po-detail-empty-panel"><EmptyState title={`${tab} belum tersedia`} text="Data untuk bagian ini belum tersedia pada aplikasi." /></Surface>}
  </PurchaseOrderDetailShell>
}

