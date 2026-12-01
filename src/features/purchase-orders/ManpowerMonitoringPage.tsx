import { useMemo, useState } from 'react'
import { ArrowUpRight, BriefcaseBusiness, CalendarClock, CheckCircle2, ClipboardList, Search, UsersRound } from 'lucide-react'
import { Button, EmptyState, SelectField, Surface, TextField } from '../../components/ui'
import { SharedDataTable } from '../../components/SharedDataTable'
import { getIssuedPODetailOrder, getIssuedPOId, issuedPurchaseOrderStatuses, type IssuedPurchaseOrder, type IssuedPurchaseOrderStatus, type POContextRole } from './issuedPurchaseOrders'

const statusLabel: Record<IssuedPurchaseOrderStatus, string> = {
  Draft: 'Draf',
  'In Approval': 'Menunggu Approval Internal',
  'Pending Vendor Response': 'Menunggu Approval Vendor',
  'Vendor Revision': 'Revisi Vendor',
  'Pending Client Confirmation': 'Perlu Konfirmasi',
  Agreed: 'Aktif',
  Closed: 'Ditutup',
  Canceled: 'Dibatalkan',
}

const statusTone: Record<IssuedPurchaseOrderStatus, string> = {
  Draft: 'draft',
  'In Approval': 'pending',
  'Pending Vendor Response': 'progress',
  'Vendor Revision': 'pending',
  'Pending Client Confirmation': 'pending',
  Agreed: 'done',
  Closed: 'closed',
  Canceled: 'cancelled',
}

function jakartaToday() {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date())
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]))
  return `${values.year}-${values.month}-${values.day}`
}

function dateLabel(value?: string) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return 'Belum disepakati'
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${value}T00:00:00Z`))
}

function StatusBadge({ status }: { status: IssuedPurchaseOrderStatus }) {
  return <span className={`po-status po-status--${statusTone[status]}`}><i aria-hidden="true" />{statusLabel[status]}</span>
}

type Props = {
  role: POContextRole
  orders: IssuedPurchaseOrder[]
  onViewOrder: (order: IssuedPurchaseOrder) => void
}

/** Manpower monitoring based on the current PO, fulfillment, start, and attendance records. */
export function ManpowerMonitoringPage({ role, orders, onViewOrder }: Props) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<IssuedPurchaseOrderStatus | 'Semua'>('Agreed')
  const [area, setArea] = useState('Semua')
  const [vendor, setVendor] = useState('Semua')

  const scopedOrders = useMemo(() => {
    const detailed = orders.map(getIssuedPODetailOrder)
    // The local demo has no vendor login identity. Match the existing vendor
    // view used by Manpower Reduction: constrain it to its data-backed PO vendor.
    const vendorContext = detailed.find((order) => (order.fulfillments?.length ?? 0) > 0)?.vendor
    return detailed.filter((order) => role === 'Client' || Boolean(vendorContext && order.vendor === vendorContext))
  }, [orders, role])

  const activeOrders = scopedOrders.filter((order) => order.status === 'Agreed')
  const activeFulfillments = activeOrders.flatMap((order) => (order.fulfillments ?? []).filter((item) => !item.canceledAt))
  const startedCount = activeFulfillments.filter((item) => Boolean(item.startedAt)).length
  const activeAttendance = activeOrders.flatMap((order) => order.attendance ?? [])
  const attendanceToReview = activeAttendance.filter((item) => item.confirmationStatus !== 'Terkonfirmasi').length
  const targetQuota = activeOrders.reduce((total, order) => total + Math.max(0, Number(order.quota) || 0), 0)
  const unallocatedQuota = Math.max(0, targetQuota - activeFulfillments.length)

  const areas = [...new Set(scopedOrders.map((order) => order.area).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'id'))
  const vendors = [...new Set(scopedOrders.map((order) => order.vendor).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'id'))
  const rows = scopedOrders.filter((order) => {
    const statusMatch = status === 'Semua' || order.status === status
    const areaMatch = area === 'Semua' || order.area === area
    const vendorMatch = vendor === 'Semua' || order.vendor === vendor
    const searchable = `${order.number} ${order.vendor} ${order.area} ${statusLabel[order.status]}`.toLocaleLowerCase('id-ID')
    return statusMatch && areaMatch && vendorMatch && searchable.includes(query.trim().toLocaleLowerCase('id-ID'))
  })

  return <main className="content manpower-monitoring-content">
    <div className="manpower-monitoring-heading">
      <div><span className="po-eyebrow">MANAJEMEN MANPOWER</span><h1>Monitoring Manpower</h1><p>Pantau komitmen PO, alokasi kandidat, dan mulai kerja terverifikasi.</p></div>
    </div>

    <section className="manpower-monitoring-metrics" aria-label="Ringkasan PO aktif">
      <Surface className="manpower-monitoring-metric"><span className="manpower-monitoring-icon"><BriefcaseBusiness size={18} /></span><div><small>PO aktif</small><strong>{activeOrders.length}</strong><span>PO berstatus Aktif</span></div></Surface>
      <Surface className="manpower-monitoring-metric"><span className="manpower-monitoring-icon"><ClipboardList size={18} /></span><div><small>Target kuota aktif</small><strong>{targetQuota}</strong><span>Kandidat pada PO aktif</span></div></Surface>
      <Surface className="manpower-monitoring-metric"><span className="manpower-monitoring-icon"><UsersRound size={18} /></span><div><small>Kandidat dialokasikan</small><strong>{activeFulfillments.length}</strong><span>Catatan fulfillment yang tidak dibatalkan</span></div></Surface>
      <Surface className="manpower-monitoring-metric"><span className="manpower-monitoring-icon is-complete"><CheckCircle2 size={18} /></span><div><small>Mulai kerja terverifikasi</small><strong>{startedCount}</strong><span>Memiliki tanggal mulai aktual</span></div></Surface>
    </section>

    <section className="manpower-monitoring-attention" aria-label="Hal yang perlu diperhatikan">
      <div><span className="manpower-monitoring-attention-icon"><CalendarClock size={17} /></span><div><strong>{unallocatedQuota} kuota belum dialokasikan</strong><p>Selisih target dan catatan kandidat pada PO yang berstatus aktif.</p></div></div>
      <div><strong>{attendanceToReview} data kehadiran perlu ditinjau</strong><p>Data kehadiran yang belum berstatus terkonfirmasi pada PO aktif.</p></div>
    </section>

    <Surface className="manpower-monitoring-table-card">
      <div className="manpower-monitoring-table-heading"><div><h2>PO dan progres penempatan</h2><p>Alokasi dan mulai kerja ditampilkan sebagai tahap yang berbeda.</p></div></div>
      <div className="manpower-monitoring-toolbar">
        <div className="manpower-monitoring-filters">
          <TextField className="manpower-monitoring-search" value={query} onChange={(event) => setQuery(event.target.value)} leading={<Search size={18} aria-hidden="true" />} placeholder="Cari nomor PO, vendor, atau area" aria-label="Cari PO, vendor, atau area" />
          <SelectField className="manpower-monitoring-filter" value={status} onValueChange={(value) => setStatus(value as IssuedPurchaseOrderStatus | 'Semua')} ariaLabel="Filter status PO" options={[{ value: 'Semua', label: 'Semua status' }, ...issuedPurchaseOrderStatuses.map((value) => ({ value, label: statusLabel[value] }))]} />
          <SelectField className="manpower-monitoring-filter" value={area} onValueChange={setArea} ariaLabel="Filter area" options={[{ value: 'Semua', label: 'Semua area' }, ...areas.map((value) => ({ value, label: value }))]} />
          {role === 'Client' && <SelectField className="manpower-monitoring-filter" value={vendor} onValueChange={setVendor} ariaLabel="Filter vendor" options={[{ value: 'Semua', label: 'Semua vendor' }, ...vendors.map((value) => ({ value, label: value }))]} />}
        </div>
      </div>
      <div className="manpower-monitoring-table-wrap">
        <SharedDataTable dataCount={rows.length} caption="Monitoring komitmen PO dan progres manpower" stickyActionColumn resetKey={`${query}-${status}-${area}-${vendor}`}>
          <table className="manpower-monitoring-table">
            <caption className="sr-only">Status PO, kuota, alokasi kandidat, dan mulai kerja terverifikasi</caption>
            <thead><tr><th>No. PO</th><th>Vendor</th><th>Area</th><th>Status PO</th><th>Target kuota</th><th>Kandidat dialokasikan</th><th>Mulai kerja terverifikasi</th><th>Tanggal komitmen</th><th>Aksi</th></tr></thead>
            <tbody>{rows.length ? rows.map((order) => {
              const fulfillments = (order.fulfillments ?? []).filter((item) => !item.canceledAt)
              const started = fulfillments.filter((item) => Boolean(item.startedAt)).length
              const committedDate = order.committedDate ?? (order.status === 'Agreed' ? order.requiredDate : undefined)
              return <tr key={getIssuedPOId(order)}>
                <td><strong className="manpower-monitoring-po-number">{order.number}</strong></td>
                <td>{order.vendor}</td>
                <td>{order.area}</td>
                <td><StatusBadge status={order.status} /></td>
                <td>{Math.max(0, Number(order.quota) || 0)} kandidat</td>
                <td><div className="manpower-monitoring-progress"><strong>{fulfillments.length}/{Math.max(0, Number(order.quota) || 0)}</strong><span><i style={{ width: `${order.quota > 0 ? Math.min(100, (fulfillments.length / order.quota) * 100) : 0}%` }} /></span></div></td>
                <td>{started} dari {fulfillments.length} kandidat</td>
                <td>{dateLabel(committedDate)}</td>
                <td><Button variant="outline" className="manpower-monitoring-open" onClick={() => onViewOrder(order)} aria-label={`Lihat detail ${order.number}`}>Lihat PO<ArrowUpRight size={15} /></Button></td>
              </tr>
            }) : <EmptyState asTableRow colSpan={9} className="empty-state--table" title={scopedOrders.length ? 'PO tidak ditemukan' : 'Data PO belum tersedia'} text={scopedOrders.length ? 'Coba ubah kata kunci atau filter yang dipilih.' : role === 'Vendor' ? 'Tidak ada data PO untuk vendor pada konteks ini.' : 'Belum ada Purchase Order untuk ditampilkan.'} />}</tbody>
          </table>
        </SharedDataTable>
      </div>
      <p className="manpower-monitoring-source-note">Ringkasan hanya mencakup PO berstatus Aktif. Tabel dapat difilter untuk melihat status PO lainnya. Alokasi dihitung dari catatan fulfillment; mulai kerja dihitung hanya dari fulfillment dengan tanggal mulai aktual.</p>
    </Surface>
  </main>
}
