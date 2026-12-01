import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CircleCheck, LoaderCircle } from 'lucide-react'
import { ConfirmationDialog, motionDuration, usePresence } from '../../components/ui'

export function SubmitGoodsReceiptModal({ open, receiptNumber, onClose, onConfirm }: { open: boolean; receiptNumber: string; onClose: () => void; onConfirm: () => Promise<void> | void }) {
  const { rendered, visible } = usePresence(open ? true : null, motionDuration.modal)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const lock = useRef(false)
  useEffect(() => { if (open) { setError(''); lock.current = false } }, [open])
  const submit = async () => {
    if (lock.current) return
    lock.current = true
    setSubmitting(true)
    setError('')
    try { await onConfirm(); onClose() }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'GR gagal dikirim. Periksa kembali statusnya, lalu coba lagi.'); lock.current = false; setSubmitting(false) }
  }
  if (!rendered) return null
  return createPortal(<div className="po-create-backdrop gr-submit-overlay" data-visible={visible} onMouseDown={(event) => { if (event.target === event.currentTarget && !submitting) onClose() }}>
    <ConfirmationDialog className="gr-submit-dialog" title={`Kirim GR ${receiptNumber}?`} description="GR akan dikirim kepada Klien untuk ditinjau. Setelah dikirim, GR tidak dapat dikirim kembali." icon={<CircleCheck size={30} />} error={error} confirmLabel={submitting ? <><LoaderCircle size={16} className="po-spinner" />Mengirim…</> : 'Konfirmasi'} submitting={submitting} onCancel={onClose} onConfirm={() => void submit()} />
  </div>, document.body)
}
