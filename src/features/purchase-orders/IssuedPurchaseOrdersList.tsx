import { useEffect, useMemo, useState } from 'react'
import { ClipboardList, Clock3, Plus, Search, UsersRound, CheckCircle2, X } from 'lucide-react'
import { Button, EmptyState, PresenceGate, SegmentedTabs, Surface, TabPanel, TextField, Toast } from '../../components/ui'
import type { ToastMessage } from '../../components/ui'
import { getIssuedPOId, isIssuedPOInRevision, issuedPurchaseOrderRecordSeed, type IssuedPurchaseOrder, type IssuedPurchaseOrderStatus } from './issuedPurchaseOrders'
import { CreateIssuedPurchaseOrderModal } from './CreateIssuedPurchaseOrderModal'
import { IssuedPOActionMenu } from './IssuedPOActionMenu'
import { SharedDataTable } from '../../components/SharedDataTable'

const approvalStatuses = new Set<IssuedPurchaseOrderStatus>(['In Approval', 'Pending Vendor Response'])
const statuses = ['Semua', 'Draft', 'Approval', 'Revisi', 'Aktif', 'Ditutup', 'Dibatalkan'] as const
type StatusTab = (typeof statuses)[number]
const statusTone: Record<IssuedPurchaseOrderStatus, string> = { Draft: 'draft', 'In Approval': 'pending', 'Pending Vendor Response': 'progress', 'Vendor Revision': 'pending', 'Pending Client Confirmation': 'pending', Agreed: 'done', Closed: 'closed', Canceled: 'cancelled' }
const statusLabel: Record<IssuedPurchaseOrderStatus, string> = { Draft: 'Draf', 'In Approval': 'Menunggu Approval Internal', 'Pending Vendor Response': 'Menunggu Approval Vendor', 'Vendor Revision': 'Revisi Vendor', 'Pending Client Confirmation': 'Perlu Konfirmasi', Agreed: 'Aktif', Closed: 'Ditutup', Canceled: 'Dibatalkan' }
const activeGroupStatuses = new Set<IssuedPurchaseOrderStatus>(['Agreed'])
const closedGroupStatuses = new Set<IssuedPurchaseOrderStatus>(['Closed'])
const canceledGroupStatuses = new Set<IssuedPurchaseOrderStatus>(['Canceled'])
const millisecondsPerDay = 86_400_000

type DeadlineIndicator = { label: string; tone: 'future' | 'on-time' | 'late' }

function parseDateOnly(value?: string) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const [year, month, day] = value.split('-').map(Number)
  const timestamp = Date.UTC(year, month - 1, day)
  const parsed = new Date(timestamp)
  if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) return null
  return timestamp
}

function getJakartaTodayTimestamp() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date())
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]))
  return parseDateOnly(`${values.year}-${values.month}-${values.day}`)
}

function getDeadlineIndicator(requiredDate?: string, committedDate?: string): DeadlineIndicator | null {
  const required = parseDateOnly(requiredDate)
  if (required === null) return null

  const committed = parseDateOnly(committedDate)
  if (committed !== null) {
    if (committed <= required) return { label: 'Tepat Waktu', tone: 'on-time' }
    const daysLate = Math.max(0, Math.floor((committed - required) / millisecondsPerDay))
    return { label: `Telat ${daysLate} hari`, tone: 'late' }
  }

  const today = getJakartaTodayTimestamp()
  if (today === null) return null
  if (today > required) {
    const daysLate = Math.max(0, Math.floor((today - required) / millisecondsPerDay))
    return { label: `Telat ${daysLate} hari`, tone: 'late' }
  }
  const daysRemaining = Math.max(0, Math.floor((required - today) / millisecondsPerDay))
  return { label: `H-${daysRemaining}`, tone: 'future' }
}

function isRevisionGroupOrder(order: IssuedPurchaseOrder) {
  return isIssuedPOInRevision(order) || order.status === 'Vendor Revision' || order.status === 'Pending Client Confirmation'
}

function normalizeStatusGroup(status: string): StatusTab {
  if (statuses.includes(status as StatusTab)) return status as StatusTab
  if (status === 'In Approval' || status === 'Pending Vendor Response' || status === 'Menunggu Approval Internal' || status === 'Menunggu Approval Vendor') return 'Approval'
  if (status === 'Vendor Revision' || status === 'Pending Client Confirmation' || status === 'Revisi Vendor' || status === 'Menunggu Konfirmasi Client') return 'Revisi'
  if (status === 'Agreed') return 'Aktif'
  if (status === 'Closed') return 'Ditutup'
  if (status === 'Canceled') return 'Dibatalkan'
  return 'Semua'
}

function internalApprovalContext(context?: string) {
  if (!context) return 'Approver internal belum ditetapkan'
  const match = context.match(/^Menunggu\s+(.+)$/i)
  if (match && !/^(persetujuan|approval)\s+internal\b/i.test(match[1])) return `Approver: ${match[1]}`
  return context
}

function getQuotaProgress(order: IssuedPurchaseOrder) {
  const required = Number.isFinite(order.quota) ? Math.max(0, Math.floor(order.quota)) : 0
  const seededFulfillments = issuedPurchaseOrderRecordSeed.find((record) => record.poId === getIssuedPOId(order))?.fulfillments
  const fulfillments = order.fulfillments ?? seededFulfillments ?? []
  const allocated = fulfillments.filter((fulfillment) => !fulfillment.canceledAt).length
  const complete = required > 0 && allocated >= required
  const percentage = required > 0 ? Math.min(100, Math.max(0, allocated / required * 100)) : 0
  return { allocated, required, complete, percentage }
}

export function IssuedPurchaseOrdersList({ orders, status, search, onStatusChange, onSearchChange, onViewDetail, onCreate, onUpdate, onRequest, onCancel, onApprove, onReject, onRevision, onResubmitRevision, onResolveVendorRevision }: {
  orders: IssuedPurchaseOrder[]
  status: string
  search: string
  onStatusChange: (status: string) => void
  onSearchChange: (search: string) => void
  onViewDetail: (order: IssuedPurchaseOrder) => void
  onCreate: (order: IssuedPurchaseOrder) => void
  onUpdate: (order: IssuedPurchaseOrder) => void
  onRequest: (order: IssuedPurchaseOrder) => void
  onCancel: (order: IssuedPurchaseOrder, reason: string) => void
  onApprove: (order: IssuedPurchaseOrder) => void
  onReject: (order: IssuedPurchaseOrder, reason: string) => void
  onRevision: (order: IssuedPurchaseOrder, note: string) => void
  onResubmitRevision: (order: IssuedPurchaseOrder) => void
  onResolveVendorRevision?: (order: IssuedPurchaseOrder) => void
}) {
  const [creating, setCreating] = useState(false)
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const isRevisionOrder = isIssuedPOInRevision
  const counts = useMemo(() => Object.fromEntries(statuses.map((value) => [value, value === 'Semua' ? orders.length : value === 'Revisi' ? orders.filter(isRevisionGroupOrder).length : value === 'Draft' ? orders.filter((order) => order.status === 'Draft' && !isRevisionOrder(order)).length : value === 'Approval' ? orders.filter((order) => approvalStatuses.has(order.status)).length : value === 'Aktif' ? orders.filter((order) => activeGroupStatuses.has(order.status)).length : value === 'Ditutup' ? orders.filter((order) => closedGroupStatuses.has(order.status)).length : orders.filter((order) => canceledGroupStatuses.has(order.status)).length])) as Record<StatusTab, number>, [orders])
  const summary = useMemo(() => orders.reduce((total, order) => {
    const quotaProgress = getQuotaProgress(order)
    return {
      allocated: total.allocated + quotaProgress.allocated,
      quota: total.quota + quotaProgress.required,
    }
  }, { allocated: 0, quota: 0 }), [orders])
  const waitingInternalApproval = useMemo(() => orders.filter((order) => order.status === 'In Approval').length, [orders])
  const activePurchaseOrders = useMemo(() => orders.filter((order) => activeGroupStatuses.has(order.status)).length, [orders])
  const activeStatus = normalizeStatusGroup(status)
  const filtered = useMemo(() => orders.filter((order) => {
    const statusMatches = activeStatus === 'Semua' || (activeStatus === 'Approval' ? approvalStatuses.has(order.status) : activeStatus === 'Revisi' ? isRevisionGroupOrder(order) : activeStatus === 'Draft' ? order.status === 'Draft' && !isRevisionOrder(order) : activeStatus === 'Aktif' ? activeGroupStatuses.has(order.status) : activeStatus === 'Ditutup' ? closedGroupStatuses.has(order.status) : activeStatus === 'Dibatalkan' ? canceledGroupStatuses.has(order.status) : false)
    return statusMatches && `${order.number} ${order.vendor} ${order.area} ${order.quota} ${order.requiredDate} ${order.committedDate ?? ''} ${isRevisionOrder(order) ? 'Revisi' : statusLabel[order.status]} ${order.statusContext ?? ''} ${order.revisionNote ?? ''}`.toLowerCase().includes(search.trim().toLowerCase())
  }), [orders, search, activeStatus])
  const formatDate = (isoDate?: string) => parseDateOnly(isoDate) === null ? '—' : new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${isoDate}T00:00:00Z`))
  const openCreate = () => setCreating(true)

  const emptyTitle = search ? 'Tidak ada hasil pencarian' : ({ Semua: 'Belum ada PO', Draft: 'Belum ada PO draf', Approval: 'Belum ada PO menunggu approval', Revisi: 'Belum ada PO dalam siklus revisi', Aktif: 'Belum ada PO aktif', Ditutup: 'Belum ada PO yang ditutup', Dibatalkan: 'Belum ada PO yang dibatalkan' } satisfies Record<StatusTab, string>)[activeStatus]
  const emptyText = search ? 'Coba kata kunci atau filter kelompok status yang berbeda.' : ({ Semua: 'PO yang terlihat dalam konteks Penerbitan PO akan tampil di sini.', Draft: 'PO yang masih berstatus draf akan tampil di sini.', Approval: 'PO yang menunggu persetujuan internal atau Vendor akan tampil di sini.', Revisi: 'PO yang sedang direvisi Vendor atau memerlukan konfirmasi Klien akan tampil di sini.', Aktif: 'PO yang sudah disepakati dan aktif akan tampil di sini.', Ditutup: 'PO yang sudah ditutup akan tampil di sini.', Dibatalkan: 'PO yang dibatalkan akan tampil di sini.' } satisfies Record<StatusTab, string>)[activeStatus]

  return <>
    <section className="po-list-metrics" aria-label="Statistik Penerbitan PO">
      <Surface className="po-list-metric">
        <span className="po-list-metric-icon"><ClipboardList size={16} aria-hidden="true" /></span>
        <div><strong>{orders.length}</strong><span>Total Purchase Orders</span></div>
      </Surface>
      <Surface className="po-list-metric po-list-metric--waiting">
        <span className="po-list-metric-icon"><Clock3 size={16} aria-hidden="true" /></span>
        <div><strong>{waitingInternalApproval}</strong><span>Menunggu Approval Internal</span></div>
      </Surface>
      <Surface className="po-list-metric po-list-metric--active">
        <span className="po-list-metric-icon"><CheckCircle2 size={16} aria-hidden="true" /></span>
        <div><strong>{activePurchaseOrders}</strong><span>PO Aktif</span></div>
      </Surface>
      <Surface className="po-list-metric po-list-metric--allocation">
        <span className="po-list-metric-icon"><UsersRound size={16} aria-hidden="true" /></span>
        <div><strong>{summary.allocated} <small>/ {summary.quota}</small></strong><span title="Jumlah kandidat yang sudah dialokasikan dibandingkan total kuota seluruh PO.">Kandidat dialokasikan <span className="sr-only">dibanding total kuota PO</span></span></div>
      </Surface>
    </section>
    <SegmentedTabs className="po-issued-status-tabs" value={activeStatus} onChange={onStatusChange} ariaLabel="Filter kelompok alur PO diterbitkan" options={statuses.map((value) => ({ value, label: value, count: counts[value] }))} />
    <TabPanel activeKey={activeStatus} className="po-status-panel">
      <div className="po-issued-card surface-card">
        <div className="po-search-row po-issued-toolbar">
          <TextField className="po-search" leading={<Search size={19} aria-hidden="true" />} trailing={search && <Button variant="icon" aria-label="Hapus pencarian" onClick={() => onSearchChange('')}><X size={17} /></Button>} value={search} onChange={(event) => onSearchChange(event.target.value)} placeholder="Cari nomor PO, vendor, atau area" aria-label="Cari PO diterbitkan" />
          <Button variant="primary" className="po-create-button" onClick={openCreate}><Plus size={18} />Buat PO</Button>
        </div>
        <div className="po-table-wrap">
          <SharedDataTable key={`${activeStatus}-${search}`} dataCount={filtered.length} caption="Daftar Purchase Order yang diterbitkan Klien" stickyActionColumn><table className="po-table po-issued-table">
            <caption className="sr-only">Daftar Purchase Order yang diterbitkan Klien</caption>
            <thead><tr><th>No. PO</th><th>Vendor</th><th>Area</th><th>Jumlah Kuota</th><th>Tanggal Komitmen</th><th>Status</th><th className="po-action-header">Aksi</th></tr></thead>
            <tbody>
              {filtered.map((order) => {
                const approvalContext = order.status === 'In Approval' ? internalApprovalContext(order.statusContext) : order.status === 'Pending Vendor Response' ? `Vendor: ${order.vendor}` : order.statusContext
                const displayedStatus = isRevisionOrder(order) ? 'Revisi' : statusLabel[order.status]
                const committedDate = parseDateOnly(order.committedDate) !== null ? order.committedDate : undefined
                const deadline = getDeadlineIndicator(order.requiredDate, committedDate)
                const quotaProgress = getQuotaProgress(order)
                return <tr key={order.number}>
                  <td><button type="button" className="po-issued-number" aria-label={`Lihat detail PO ${order.number}`} onClick={() => onViewDetail(order)}>{order.number}</button></td>
                  <td>{order.vendor}</td><td>{order.area}</td><td><div className={`po-quota-progress${quotaProgress.complete ? ' is-complete' : ''}`}><span className="po-quota-progress-count"><strong>{quotaProgress.allocated}</strong>/{quotaProgress.required} kandidat dialokasikan</span><div className="po-quota-progress-track" role="progressbar" aria-label={`${quotaProgress.allocated} dari ${quotaProgress.required} kandidat dialokasikan`} aria-valuemin={0} aria-valuemax={Math.max(quotaProgress.required, 1)} aria-valuenow={Math.min(quotaProgress.allocated, quotaProgress.required)}><span style={{ width: `${quotaProgress.percentage}%` }} /></div></div></td>
                  <td><div className="po-commitment-cell">{committedDate ? <><time dateTime={committedDate}>{formatDate(committedDate)}</time>{deadline && <span className={`po-countdown po-countdown--${deadline.tone}`}>{deadline.label}</span>}</> : <><strong>Belum disepakati</strong><small>Dibutuhkan: {formatDate(order.requiredDate)}</small>{deadline && <span className={`po-countdown po-countdown--${deadline.tone}`}>{deadline.label}</span>}</>}</div></td>
                  <td><div className="po-issued-status"><span className={`po-status po-status--${statusTone[order.status]}`}><i aria-hidden="true" />{displayedStatus}</span>{approvalContext && <small>{approvalContext}</small>}</div></td>
                  <td className="po-action-cell"><IssuedPOActionMenu order={order} orders={orders} onViewDetail={onViewDetail} onCreate={onCreate} onUpdate={onUpdate} onRequest={onRequest} onCancel={onCancel} onApprove={onApprove} onReject={onReject} onRevision={onRevision} onResubmitRevision={onResubmitRevision} onResolveVendorRevision={onResolveVendorRevision} /></td>
                </tr>
              })}
              {filtered.length === 0 && <EmptyState asTableRow colSpan={7} className="empty-state--table" title={emptyTitle} text={emptyText} />}
            </tbody>
          </table></SharedDataTable>
        </div>
      </div>
    </TabPanel>
    <PresenceGate show={creating}>{creating && <CreateIssuedPurchaseOrderModal orders={orders} onClose={() => setCreating(false)} onCreate={(order) => { onCreate(order); setToast({ id: Date.now(), text: `${order.number} berhasil dibuat. Data tersimpan selama sesi demo ini.` }) }} />}</PresenceGate>
    <Toast message={toast} onClose={() => setToast(null)} />
  </>
}
