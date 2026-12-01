import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Button } from '../../components/ui'
import { X } from 'lucide-react'

export function RevisionNoteModal({ orderNumber, onClose, onSubmit }: { orderNumber: string; onClose: () => void; onSubmit: (note: string) => void }) {
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape' && !submitting) onClose() }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose, submitting])

  const submit = () => {
    if (!note.trim()) { setError('Catatan revisi wajib diisi.'); return }
    setSubmitting(true)
    try { onSubmit(note.trim()); onClose() }
    catch { setSubmitting(false); setError('Catatan revisi gagal disimpan. Silakan coba kembali.') }
  }

  return createPortal(<div className="po-create-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !submitting) onClose() }}>
    <section className="po-revision-dialog" role="dialog" aria-modal="true" aria-labelledby="po-revision-title" onMouseDown={(event) => event.stopPropagation()}>
      <header><h2 id="po-revision-title">Revisi PO</h2><Button variant="icon" aria-label="Tutup revisi PO" onClick={onClose} disabled={submitting}><X size={21} /></Button></header>
      <label htmlFor="po-revision-note">Catatan Revisi</label>
      <textarea id="po-revision-note" value={note} onChange={(event) => { setNote(event.target.value); setError('') }} placeholder="Berikan Catatan Revisi PO Dengan Detail ..." aria-invalid={Boolean(error)} aria-describedby={error ? 'po-revision-error' : undefined} required />
      {error && <p id="po-revision-error" role="alert" className="po-draft-confirm-error">{error}</p>}
      <div className="po-revision-dialog-footer action-footer"><Button variant="outline" onClick={onClose} disabled={submitting}>Batalkan</Button><Button variant="primary" onClick={submit} disabled={submitting}>Berikan Revisi</Button></div>
      <span className="sr-only">Revisi untuk {orderNumber}</span>
    </section>
  </div>, document.body)
}
