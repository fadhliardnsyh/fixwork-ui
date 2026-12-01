import { useRef, useState } from 'react'
import { CircleCheck, FileText, MoreHorizontal, Pencil } from 'lucide-react'
import { ActionPopover, Button, PresenceGate, Toast } from '../../components/ui'
import type { ToastMessage } from '../../components/ui'
import type { IssuedPurchaseOrder } from './issuedPurchaseOrders'
import { DraftPOConfirmationModal } from './DraftPOConfirmationModal'
import { VendorRevisionRequestModal } from './VendorRevisionRequestModal'

export function VendorPOActionMenu({ order, onViewDetail, onApprove, onRequestRevision }: { order: IssuedPurchaseOrder; onViewDetail?: (order: IssuedPurchaseOrder) => void; onApprove: (order: IssuedPurchaseOrder) => void; onRequestRevision: (order: IssuedPurchaseOrder, requestedChange: string, note: string) => void }) {
  const anchorRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [revising, setRevising] = useState(false)
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const actions = [
    ...(onViewDetail ? [{ label: 'Lihat Detail PO', icon: <FileText size={16} />, onSelect: () => onViewDetail(order) }] : []),
    ...(order.status === 'Pending Vendor Response' ? [
      { label: 'Setujui PO', icon: <CircleCheck size={16} />, onSelect: () => setConfirming(true) },
      { label: 'Ajukan Revisi', icon: <Pencil size={16} />, onSelect: () => setRevising(true) },
    ] : []),
  ]
  return <>
    {actions.length > 0 && <div className="po-action-control" ref={anchorRef}><Button variant="icon" className="po-action" onClick={() => setOpen((current) => !current)} aria-expanded={open} aria-haspopup="menu" aria-label={`Aksi ${order.number}`}><MoreHorizontal size={22} /></Button><ActionPopover open={open} anchorRef={anchorRef} label={`Aksi ${order.number}`} onClose={() => setOpen(false)} actions={actions} /></div>}
    <PresenceGate show={confirming}>{confirming && <DraftPOConfirmationModal mode="vendorApprove" orderNumber={order.number} onClose={() => setConfirming(false)} onConfirm={() => { onApprove(order); setConfirming(false); setToast({ id: Date.now(), text: `${order.number} disetujui dan sekarang aktif.` }) }} />}</PresenceGate>
    <PresenceGate show={revising}>{revising && <VendorRevisionRequestModal orderNumber={order.number} onClose={() => setRevising(false)} onSubmit={(change, note) => { onRequestRevision(order, change, note); setRevising(false); setToast({ id: Date.now(), text: `Permintaan revisi ${order.number} dikirim kepada Klien.` }) }} />}</PresenceGate>
    <Toast message={toast} onClose={() => setToast(null)} />
  </>
}
