import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Ban, CircleCheck, CircleX, LoaderCircle } from 'lucide-react'
import { ConfirmationDialog, TextField } from '../../components/ui'

type Props = {
  mode: 'request' | 'approve' | 'reject' | 'cancel' | 'vendorApprove'
  orderNumber: string
  onClose: () => void
  onConfirm: (reason?: string) => void
}

export function DraftPOConfirmationModal({ mode, orderNumber, onClose, onConfirm }: Props) {
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const isCancel = mode === 'cancel'
  const isReject = mode === 'reject'
  const needsReason = isCancel || isReject
  const ConfirmationIcon = isReject ? Ban : isCancel ? CircleX : CircleCheck
  const title = mode === 'request' ? 'Konfirmasi Pembuatan PO' : mode === 'approve' ? 'Konfirmasi Persetujuan PO' : mode === 'vendorApprove' ? 'Konfirmasi Persetujuan Vendor' : isReject ? 'Konfirmasi Penolakan PO' : 'Konfirmasi Pembatalan PO'
  const message = mode === 'request'
    ? 'PO yang sudah dibuat harus direview terlebih dahulu oleh pihak vendor.'
    : mode === 'approve'
      ? 'PO akan diteruskan ke tahap respons Vendor setelah persetujuan internal dikonfirmasi.'
      : mode === 'vendorApprove'
        ? 'Persetujuan ini akan mengaktifkan PO untuk dilanjutkan ke proses pemenuhan.'
        : isReject
        ? `Apakah Anda yakin ingin menolak ${orderNumber}? Berikan alasan penolakan untuk requester.`
        : `Apakah Anda yakin ingin membatalkan permintaan ${orderNumber}? PO yang dibatalkan tidak dapat dilanjutkan.`

  const confirm = () => {
    if (submitting) return
    if (needsReason && !reason.trim()) { setError(isReject ? 'Alasan penolakan wajib diisi.' : 'Alasan pembatalan wajib diisi.'); return }
    setSubmitting(true)
    try { onConfirm(needsReason ? reason.trim() : undefined); onClose() }
    catch { setSubmitting(false); setError(isCancel ? 'PO gagal dibatalkan. Silakan coba kembali.' : isReject ? 'PO gagal ditolak. Silakan coba kembali.' : 'Permintaan PO gagal dikirim. Silakan coba kembali.') }
  }

  return createPortal(<div className="po-create-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !submitting) onClose() }}>
    <ConfirmationDialog className="po-draft-confirm-dialog" actionTone={needsReason ? 'destructive' : 'primary'} icon={<ConfirmationIcon size={30} />} title={title} description={message} confirmLabel={submitting ? <><LoaderCircle size={16} className="po-spinner" />Menyimpan…</> : isCancel ? 'Konfirmasi Pembatalan' : isReject ? 'Tolak PO' : mode === 'vendorApprove' ? 'Setujui PO' : 'Konfirmasi'} confirmDisabled={needsReason && !reason.trim()} error={error} errorId="po-draft-confirm-error" submitting={submitting} onCancel={onClose} onConfirm={confirm}>
      {needsReason && <label className="po-draft-confirm-reason">{isReject ? 'Alasan penolakan' : 'Alasan pembatalan'}<TextField value={reason} onChange={(event) => { setReason(event.target.value); setError('') }} aria-label={isReject ? 'Alasan penolakan' : 'Alasan pembatalan'} placeholder={isReject ? 'Masukkan alasan penolakan' : 'Masukkan alasan pembatalan'} aria-invalid={Boolean(error)} aria-describedby={error ? 'po-draft-confirm-error' : undefined} /></label>}
    </ConfirmationDialog>
  </div>, document.body)
}
