import { useMemo, useRef, useState } from 'react'
import { FileText, MoreHorizontal, Search, X } from 'lucide-react'
import { ActionPopover, Button, EmptyState, SegmentedTabs, Surface, TabPanel, TextField } from '../../components/ui'
import { IssuedPurchaseOrdersList } from './IssuedPurchaseOrdersList'
import { getIssuedPODetailOrder, type IssuedPurchaseOrder } from './issuedPurchaseOrders'
import type { PurchaseOrderDirection, RequestStatus } from './purchaseOrderTypes'
import { VendorPOActionMenu } from './VendorPOActionMenu'
import { receivedPurchaseOrderDemoData, type PurchaseRequest, type ReceivedListRow } from './receivedPurchaseOrderDemoData'
import { SharedDataTable } from '../../components/SharedDataTable'

export type { PurchaseOrderDirection, RequestStatus } from './purchaseOrderTypes'
export { receivedPurchaseOrderDemoData as receivedRequests }
export type { PurchaseRequest }

type ReceivedStatusFilter = 'Semua' | 'Approval' | 'Revisi' | 'Aktif' | 'Ditolak' | 'Dibatalkan'
const receivedStatusOptions: ReceivedStatusFilter[] = ['Semua', 'Approval', 'Revisi', 'Aktif', 'Ditolak', 'Dibatalkan']
const statusTone: Record<RequestStatus, string> = { 'Belum Diproses': 'pending', 'Sedang Diproses': 'progress', Selesai: 'done', Ditolak: 'rejected', Dibatalkan: 'cancelled' }
const receivedLegacyGroup: Record<Exclude<RequestStatus, 'Selesai'>, Exclude<ReceivedStatusFilter, 'Semua'>> = { 'Belum Diproses': 'Approval', 'Sedang Diproses': 'Aktif', Ditolak: 'Ditolak', Dibatalkan: 'Dibatalkan' }
const isVendorVisibleDemoRequest = (request: PurchaseRequest): request is PurchaseRequest & { status: Exclude<RequestStatus, 'Selesai'> } => request.status !== 'Selesai'
function normalizeReceivedGroup(status: string): ReceivedStatusFilter {
  if (receivedStatusOptions.includes(status as ReceivedStatusFilter)) return status as ReceivedStatusFilter
  if (status === 'Belum Diproses' || status === 'Menunggu Approval Vendor' || status === 'Pending Vendor Response' || status === 'Menunggu Konfirmasi Client' || status === 'Pending Client Confirmation' || status === 'In Approval') return 'Approval'
  if (status === 'Vendor Revision' || status === 'Revisi Vendor') return 'Revisi'
  if (status === 'Sedang Diproses' || status === 'Agreed') return 'Aktif'
  if (status === 'Canceled') return 'Dibatalkan'
  return 'Semua'
}
function StatusBadge({ label, tone }: { label: string; tone: string }) { return <span className={`po-status po-status--${tone}`}><i aria-hidden="true" />{label}</span> }

type Props = {
  direction: PurchaseOrderDirection
  issuedOrders: IssuedPurchaseOrder[]
  status?: string
  search?: string
  onViewDetail: (request: PurchaseRequest) => void
  onViewIssuedDetail: (request: IssuedPurchaseOrder) => void
  onViewVendorIssuedDetail: (request: IssuedPurchaseOrder) => void
  onCreateIssued: (request: IssuedPurchaseOrder) => void
  onUpdateIssued: (request: IssuedPurchaseOrder) => void
  onRequestIssued: (request: IssuedPurchaseOrder) => void
  onCancelIssued: (request: IssuedPurchaseOrder, reason: string) => void
  onApproveIssued: (request: IssuedPurchaseOrder) => void
  onRejectIssued: (request: IssuedPurchaseOrder, reason: string) => void
  onRevisionIssued: (request: IssuedPurchaseOrder, note: string) => void
  onResubmitRevisionIssued: (request: IssuedPurchaseOrder) => void
  onVendorApprove: (request: IssuedPurchaseOrder) => void
  onVendorRevision: (request: IssuedPurchaseOrder, requestedChange: string, note: string) => void
  onResolveVendorRevision: (request: IssuedPurchaseOrder) => void
  onDirectionChange: (direction: PurchaseOrderDirection) => void
  onStatusChange: (status: string) => void
  onSearchChange: (search: string) => void
}

export function PurchaseRequestsPage({ direction, issuedOrders, status = 'Semua', search = '', onViewDetail, onViewIssuedDetail, onViewVendorIssuedDetail, onCreateIssued, onUpdateIssued, onRequestIssued, onCancelIssued, onApproveIssued, onRejectIssued, onRevisionIssued, onResubmitRevisionIssued, onVendorApprove, onVendorRevision, onResolveVendorRevision, onDirectionChange, onStatusChange, onSearchChange }: Props) {
  const [openAction, setOpenAction] = useState<string | null>(null)
  const actionMenuRef = useRef<HTMLDivElement>(null)
  const issued = direction === 'issued'
  const vendorContext = issuedOrders.find((order) => order.number === 'PO/2026/10/00001')?.vendor ?? 'PT. Cahaya Mitra Abadi'
  // Keep Vendor rows scoped to the active demo Vendor and to records already sent.
  const vendorReviewOrders = useMemo(() => issuedOrders.filter((order) => order.vendor === vendorContext && ['Pending Vendor Response', 'Pending Client Confirmation', 'Vendor Revision', 'Agreed'].includes(order.status)), [issuedOrders, vendorContext])
  const receivedRows = useMemo<ReceivedListRow[]>(() => [
    ...receivedPurchaseOrderDemoData.filter(isVendorVisibleDemoRequest).map((request) => ({ request, statusLabel: request.status, statusTone: statusTone[request.status], workflowGroup: receivedLegacyGroup[request.status] })),
    ...vendorReviewOrders.map((order) => {
      const detailOrder = getIssuedPODetailOrder(order)
      const vendorReviewActivity = order.status === 'Vendor Revision'
        ? [...(detailOrder.activities ?? [])].reverse().find((activity) => activity.label === 'Vendor mengajukan revisi PO')
        : order.status === 'Pending Client Confirmation'
          ? [...(detailOrder.activities ?? [])].reverse().find((activity) => activity.label === 'Perubahan komitmen menunggu konfirmasi Klien')
          : order.status === 'Agreed'
            ? [...(detailOrder.activities ?? [])].reverse().find((activity) => activity.label === 'PO disetujui oleh Vendor')
            : [...(detailOrder.activities ?? [])].reverse().find((activity) => activity.label === 'Menunggu persetujuan vendor')
      const allocations = detailOrder.allocations ?? []
      const needs = new Set(allocations.map((line) => `${line.position}\u0000${line.contract}`)).size
      const request: PurchaseRequest = {
        number: order.number,
        note: order.statusContext ?? (order.status === 'Agreed' ? 'Komitmen PO disepakati' : 'Menunggu respons Vendor'),
        company: order.client ?? 'Treffix',
        received: vendorReviewActivity ? new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(new Date(vendorReviewActivity.occurredAt)) : '—',
        activeUntil: order.committedDate ? new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${order.committedDate}T00:00:00Z`)) : 'Belum disepakati',
        type: 'PO Baru',
        needs,
        quota: order.quota,
        area: order.area,
        status: 'Belum Diproses',
        positions: allocations.map((line) => ({ role: line.position, contract: line.contract, quota: line.quota })),
        activities: detailOrder.activities ?? [],
      }
      const projectedStatus = order.status === 'Vendor Revision' ? 'Revisi Vendor' : order.status === 'Pending Client Confirmation' ? 'Menunggu Konfirmasi Client' : order.status === 'Agreed' ? 'Aktif' : 'Menunggu Approval Vendor'
      const workflowGroup: ReceivedListRow['workflowGroup'] = order.status === 'Vendor Revision' ? 'Revisi' : order.status === 'Agreed' ? 'Aktif' : 'Approval'
      return { request, statusLabel: projectedStatus, statusTone: order.status === 'Agreed' ? 'done' : order.status === 'Vendor Revision' ? 'pending' : 'progress', workflowGroup, issuedOrder: order }
    }),
  ], [vendorReviewOrders])
  const counts = useMemo(() => Object.fromEntries(receivedStatusOptions.map((item) => [item, item === 'Semua' ? receivedRows.length : receivedRows.filter((row) => row.workflowGroup === item).length])) as Record<ReceivedStatusFilter, number>, [receivedRows])
  const activeStatus = normalizeReceivedGroup(status)
  const rows = useMemo(() => receivedRows.filter(({ request, statusLabel, workflowGroup }) => (activeStatus === 'Semua' || workflowGroup === activeStatus) && `${request.number} ${request.note} ${request.company} ${request.area} ${request.type} ${request.status} ${statusLabel}`.toLowerCase().includes(search.trim().toLowerCase())), [search, activeStatus, receivedRows])
  const actions = (request: PurchaseRequest) => [{ label: 'Lihat detail PO', icon: <FileText size={16} />, onSelect: () => onViewDetail(request) }]

  return <main className="content po-content">
    <div className="po-page-heading">
      <div><span className="po-eyebrow">MANAJEMEN MANPOWER</span><h1 className="po-title">Purchase Order</h1><p>Kelola PO yang diterbitkan dan diterima perusahaan, dari kesepakatan sampai penerimaan jasa.</p></div>
      <SegmentedTabs className="po-direction-tabs" value={direction} onChange={onDirectionChange} ariaLabel="Jenis Purchase Order" options={[{ value: 'issued', label: 'Penerbitan PO' }, { value: 'received', label: 'Penerimaan PO' }]} />
    </div>

    <TabPanel activeKey={direction} className="po-direction-panel">{issued ? <IssuedPurchaseOrdersList orders={issuedOrders} status={status} search={search} onStatusChange={onStatusChange} onSearchChange={onSearchChange} onViewDetail={onViewIssuedDetail} onCreate={onCreateIssued} onUpdate={onUpdateIssued} onRequest={onRequestIssued} onCancel={onCancelIssued} onApprove={onApproveIssued} onReject={onRejectIssued} onRevision={onRevisionIssued} onResubmitRevision={onResubmitRevisionIssued} onResolveVendorRevision={onResolveVendorRevision} /> : <>
      <SegmentedTabs value={activeStatus} onChange={(value) => { setOpenAction(null); onStatusChange(value) }} ariaLabel="Filter kelompok alur PO diterima" options={receivedStatusOptions.map((label) => ({ value: label, label, count: counts[label] }))} />
      <TabPanel activeKey={activeStatus} className="po-status-panel">
      <Surface className="po-card"><div className="po-search-row"><TextField className="po-search" leading={<Search size={19} aria-hidden="true" />} trailing={search && <Button variant="icon" aria-label="Hapus pencarian" onClick={() => onSearchChange('')}><X size={17} /></Button>} value={search} onChange={(event) => onSearchChange(event.target.value)} placeholder="Cari nomor PO, perusahaan, area…" aria-label="Cari PO diterima" /></div><div className="po-table-wrap"><SharedDataTable dataCount={rows.length} caption="Purchase Order yang diterima Vendor" stickyActionColumn><table className="po-table"><caption className="sr-only">Daftar Purchase Order yang diterima Vendor</caption><thead><tr><th>Nomor PO</th><th>Perusahaan</th><th>Tanggal Diterima</th><th>Aktif Sampai</th><th>Jenis PO</th><th>Kebutuhan</th><th>Area</th><th>Status</th><th className="po-action-header">Aksi</th></tr></thead><tbody>{rows.map(({ request, statusLabel, statusTone, issuedOrder }) => {
        return <tr key={request.number}><td><div className="po-number"><button type="button" className="po-number-link" aria-label={`Lihat detail PO ${request.number}`} onClick={() => issuedOrder ? onViewVendorIssuedDetail(issuedOrder) : onViewDetail(request)}>{request.number}</button><small>{request.note}</small></div></td><td>{request.company}</td><td>{request.received}</td><td>{request.activeUntil}</td><td>{request.type}</td><td><div className="po-needs"><strong>{request.needs} kebutuhan</strong><small>{request.quota} kuota</small></div></td><td>{request.area}</td><td><StatusBadge label={statusLabel} tone={statusTone} /></td><td className="po-action-cell">{issuedOrder ? <VendorPOActionMenu order={issuedOrder} onViewDetail={onViewVendorIssuedDetail} onApprove={onVendorApprove} onRequestRevision={onVendorRevision} /> : <div className="po-action-control" ref={openAction === request.number ? actionMenuRef : undefined}><Button variant="icon" className="po-action" onClick={() => setOpenAction(openAction === request.number ? null : request.number)} aria-expanded={openAction === request.number} aria-haspopup="menu" aria-label={`Aksi ${request.number}`}><MoreHorizontal size={22} /></Button><ActionPopover open={openAction === request.number} anchorRef={actionMenuRef} label={`Aksi ${request.number}`} onClose={() => setOpenAction(null)} actions={actions(request)} /></div>}</td></tr>
      })}{rows.length === 0 && <EmptyState asTableRow colSpan={9} className="empty-state--table" title={search ? 'Tidak ada hasil pencarian' : activeStatus === 'Approval' ? 'Belum ada PO menunggu respons' : activeStatus === 'Revisi' ? 'Belum ada PO dalam siklus revisi' : activeStatus === 'Aktif' ? 'Belum ada PO aktif' : activeStatus === 'Ditolak' ? 'Belum ada PO yang ditolak' : activeStatus === 'Dibatalkan' ? 'Belum ada PO yang dibatalkan' : 'Belum ada PO'} text={search ? 'Coba kata kunci atau filter kelompok status yang berbeda.' : activeStatus === 'Approval' ? 'PO yang menunggu respons Vendor atau konfirmasi Client akan tampil di sini.' : activeStatus === 'Revisi' ? 'PO yang sedang dalam proses revisi Vendor akan tampil di sini.' : activeStatus === 'Aktif' ? 'PO dengan komitmen aktif akan tampil di sini.' : activeStatus === 'Ditolak' ? 'PO yang ditolak akan tampil di sini.' : activeStatus === 'Dibatalkan' ? 'PO yang dibatalkan akan tampil di sini.' : 'PO yang terlihat dalam konteks Penerimaan PO akan tampil di sini.'} />}</tbody></table></SharedDataTable></div></Surface>
      </TabPanel>
    </>}</TabPanel>
  </main>
}
