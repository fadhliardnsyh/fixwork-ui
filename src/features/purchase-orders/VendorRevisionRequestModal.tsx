import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { LoaderCircle, X } from 'lucide-react'
import { Button } from '../../components/ui'

export function VendorRevisionRequestModal({ orderNumber, onClose, onSubmit }: { orderNumber: string; onClose: () => void; onSubmit: (requestedChange: string, note: string) => void }) {
  const [requestedChange, setRequestedChange] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape' && !saving) onClose() }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose, saving])
  const submit = () => {
    if (saving) return
    if (!requestedChange.trim() || !note.trim()) { setError('Perubahan yang diminta dan catatan wajib diisi.'); return }
    setSaving(true)
    try { onSubmit(requestedChange.trim(), note.trim()); onClose() }
    catch { setSaving(false); setError('Permintaan revisi gagal dikirim. Silakan coba kembali.') }
  }
  return createPortal(<div className="po-create-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) onClose() }}><section className="po-revision-dialog po-vendor-revision-dialog" role="dialog" aria-modal="true" aria-labelledby="vendor-revision-title" onMouseDown={(event) => event.stopPropagation()}>
    <header><div><h2 id="vendor-revision-title">Ajukan Revisi PO</h2><p>Permintaan perubahan untuk {orderNumber} akan ditinjau oleh Klien.</p></div><Button variant="icon" aria-label="Tutup permintaan revisi" onClick={onClose} disabled={saving}><X size={21} /></Button></header>
    <label htmlFor="vendor-revision-change">Perubahan yang diminta</label><textarea id="vendor-revision-change" value={requestedChange} onChange={(event) => { setRequestedChange(event.target.value); setError('') }} placeholder="Jelaskan perubahan yang diminta ..." />
    <label htmlFor="vendor-revision-note">Catatan</label><textarea id="vendor-revision-note" value={note} onChange={(event) => { setNote(event.target.value); setError('') }} placeholder="Tambahkan catatan ..." />
    {error && <p className="po-draft-confirm-error" role="alert">{error}</p>}
    <div className="po-revision-dialog-footer action-footer"><Button variant="outline" onClick={onClose} disabled={saving}>Batalkan</Button><Button variant="primary" onClick={submit} disabled={saving}>{saving && <LoaderCircle size={16} className="po-spinner" />}{saving ? 'Mengirim...' : 'Kirim Permintaan Revisi'}</Button></div>
  </section></div>, document.body)
}
