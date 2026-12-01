import { useRef, useState } from 'react'
import { Ban, CircleCheck, CircleX, FileText, MoreHorizontal, Pencil } from 'lucide-react'
import { ActionPopover, Button, PresenceGate, Toast } from '../../components/ui'
import type { ToastMessage } from '../../components/ui'
import { isIssuedPOInRevision, type IssuedPurchaseOrder } from './issuedPurchaseOrders'
import { CreateIssuedPurchaseOrderModal } from './CreateIssuedPurchaseOrderModal'
import { DraftPOConfirmationModal } from './DraftPOConfirmationModal'
import { RevisionNoteModal } from './RevisionNoteModal'

type Props = {
  order: IssuedPurchaseOrder
  orders: IssuedPurchaseOrder[]
  onViewDetail?: (order: IssuedPurchaseOrder) => void
  onCreate: (order: IssuedPurchaseOrder) => void
  onUpdate: (order: IssuedPurchaseOrder) => void
  onRequest: (order: IssuedPurchaseOrder) => void
  onCancel: (order: IssuedPurchaseOrder, reason: string) => void
  onApprove: (order: IssuedPurchaseOrder) => void
  onReject: (order: IssuedPurchaseOrder, reason: string) => void
  onRevision: (order: IssuedPurchaseOrder, note: string) => void
  onResubmitRevision: (order: IssuedPurchaseOrder) => void
  onResolveVendorRevision?: (order: IssuedPurchaseOrder) => void
}

export function IssuedPOActionMenu({ order, orders, onViewDetail, onCreate, onUpdate, onRequest, onCancel, onApprove, onReject, onRevision, onResubmitRevision, onResolveVendorRevision }: Props) {
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const [revision, setRevision] = useState(false)
  const [confirmation, setConfirmation] = useState<'request' | 'approve' | 'reject' | 'cancel' | null>(null)
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const anchorRef = useRef<HTMLDivElement>(null)
  const view = onViewDetail ? [{ label: 'Lihat Detail PO', icon: <FileText size={16} />, onSelect: () => onViewDetail(order) }] : []
  const isRevisionDraft = isIssuedPOInRevision(order)
  const isVendorRevision = order.status === 'Vendor Revision'
  const statusActions = order.status === 'Draft' ? [
    ...(isRevisionDraft ? [] : [{ label: 'Buat Permintaan', icon: <CircleCheck size={16} />, onSelect: () => setConfirmation('request') }]),
    { label: isRevisionDraft ? 'Sesuaikan Permintaan' : 'Ubah Detail PO', icon: <Pencil size={16} />, onSelect: () => setEditing(true) },
    { label: 'Batalkan Permintaan', icon: <CircleX size={16} />, onSelect: () => setConfirmation('cancel') },
  ] : order.status === 'In Approval' ? [
    { label: 'Setujui Permintaan', icon: <CircleCheck size={16} />, onSelect: () => setConfirmation('approve') },
    { label: 'Revisi Permintaan', icon: <Pencil size={16} />, onSelect: () => setRevision(true) },
    { label: 'Tolak Permintaan', icon: <Ban size={16} />, onSelect: () => setConfirmation('reject') },
    { label: 'Batalkan Permintaan', icon: <CircleX size={16} />, onSelect: () => setConfirmation('cancel') },
  ] : isVendorRevision ? [
    { label: 'Tinjau Revisi Vendor', icon: <Pencil size={16} />, onSelect: () => setEditing(true) },
    { label: 'Batalkan Permintaan', icon: <CircleX size={16} />, onSelect: () => setConfirmation('cancel') },
  ] : order.status === 'Pending Vendor Response' ? [
    { label: 'Batalkan Permintaan', icon: <CircleX size={16} />, onSelect: () => setConfirmation('cancel') },
  ] : []
  const actions = [...view, ...statusActions]

  return <>
    {actions.length > 0 && <div className="po-action-control" ref={anchorRef}>
      <Button variant="icon" className="po-action" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-haspopup="menu" aria-label={`Aksi ${order.number}`}><MoreHorizontal size={22} /></Button>
      <ActionPopover open={open} anchorRef={anchorRef} label={`Aksi ${order.number}`} onClose={() => setOpen(false)} actions={actions} />
    </div>}
    <PresenceGate show={editing}>{editing && <CreateIssuedPurchaseOrderModal orders={orders} initialOrder={order} revisionMode={Boolean(isRevisionDraft || isVendorRevision)} revisionNoteOverride={isVendorRevision ? order.vendorRevisionRequests?.[Math.max(0, (order.vendorRevisionRequests?.length ?? 1) - 1)]?.note : undefined} revisionChangeOverride={isVendorRevision ? order.vendorRevisionRequests?.[Math.max(0, (order.vendorRevisionRequests?.length ?? 1) - 1)]?.requestedChange : undefined} onClose={() => setEditing(false)} onCreate={onCreate} onUpdate={(updated) => { if (isRevisionDraft) onResubmitRevision(updated); else if (isVendorRevision) onResolveVendorRevision?.(updated); else onUpdate(updated); setEditing(false); setToast({ id: Date.now(), text: isRevisionDraft || isVendorRevision ? `${updated.number} dikirim kembali untuk persetujuan internal.` : `${updated.number} berhasil diperbarui. Data tersimpan selama sesi demo ini.` }) }} />}</PresenceGate>
    <PresenceGate show={revision}>{revision && <RevisionNoteModal orderNumber={order.number} onClose={() => setRevision(false)} onSubmit={(note) => { onRevision(order, note); setRevision(false); setToast({ id: Date.now(), text: `Catatan revisi ${order.number} berhasil disimpan.` }) }} />}</PresenceGate>
    <PresenceGate show={Boolean(confirmation)}>{confirmation && <DraftPOConfirmationModal mode={confirmation} orderNumber={order.number} onClose={() => setConfirmation(null)} onConfirm={(reason) => {
      if (confirmation === 'request') { onRequest(order); setToast({ id: Date.now(), text: `Permintaan ${order.number} dikirim untuk persetujuan internal.` }) }
      else if (confirmation === 'approve') { onApprove(order); setToast({ id: Date.now(), text: `${order.number} disetujui dan menunggu persetujuan Vendor.` }) }
      else if (confirmation === 'reject' && reason) { onReject(order, reason); setToast({ id: Date.now(), text: `${order.number} ditolak. Alasan tersimpan pada data demo.` }) }
      else if (confirmation === 'cancel' && reason) { onCancel(order, reason); setToast({ id: Date.now(), text: `${order.number} dibatalkan. Data tersimpan selama sesi demo ini.` }) }
      setConfirmation(null)
    }} />}</PresenceGate>
    <Toast message={toast} onClose={() => setToast(null)} />
  </>
}
