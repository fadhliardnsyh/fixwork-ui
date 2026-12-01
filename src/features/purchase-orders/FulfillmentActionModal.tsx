import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { LoaderCircle, X } from 'lucide-react'
import { Button, TextField } from '../../components/ui'
import { DatePicker } from '../../components/DatePicker'
import type { POFulfillment } from './issuedPurchaseOrders'

export type FulfillmentAction = 'start' | 'reschedule' | 'cancel'
export type FulfillmentActionValues = { date?: string; reporter?: string; note?: string }

export function FulfillmentActionModal({ action, employee, onClose, onSave }: { action: FulfillmentAction; employee: POFulfillment; onClose: () => void; onSave: (values: FulfillmentActionValues) => void }) {
  const [date, setDate] = useState(employee.plannedStartDate)
  const [reporter, setReporter] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const title = action === 'start' ? 'Konfirmasi Mulai Kerja' : action === 'reschedule' ? 'Jadwalkan Ulang' : 'Batal Gabung'
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape' && !saving) onClose() }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose, saving])
  const submit = () => {
    if (saving) return
    if (action === 'reschedule' && !date) { setError('Tanggal rencana mulai wajib diisi.'); return }
    if (action === 'start' && (!date || !reporter.trim())) { setError('Tanggal rencana mulai dan pelapor wajib diisi.'); return }
    if (action === 'cancel' && (!reporter.trim() || !note.trim())) { setError('Pelapor dan alasan pembatalan wajib diisi.'); return }
    setSaving(true)
    try { onSave({ date: action === 'cancel' ? undefined : date, reporter: reporter.trim() || undefined, note: note.trim() || undefined }); onClose() }
    catch { setSaving(false); setError('Data pemenuhan gagal disimpan. Silakan coba kembali.') }
  }
  return createPortal(<div className="po-create-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) onClose() }}><section className="po-fulfillment-dialog" role="dialog" aria-modal="true" aria-labelledby="po-fulfillment-title" onMouseDown={(event) => event.stopPropagation()}>
    <header><h2 id="po-fulfillment-title">{title}</h2><Button variant="icon" aria-label={`Tutup ${title}`} onClick={onClose} disabled={saving}><X size={21} /></Button></header>
    <div className="po-fulfillment-employee"><span className="po-fulfillment-avatar" aria-hidden="true">{employee.employeeName.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase()}</span><div><strong>{employee.employeeName}</strong><span>{employee.position} · {employee.contract}</span></div></div>
    <div className="po-fulfillment-fields">
      {action !== 'cancel' && <label>{action === 'reschedule' ? 'Tanggal Rencana Mulai' : 'Tanggal Rencana Mulai'}<DatePicker value={date} onChange={(value) => { setDate(value); setError('') }} ariaLabel="Tanggal rencana mulai" />{action === 'reschedule' && <small>Tanggal sebelumnya: {employee.plannedStartDate}</small>}</label>}
      {action !== 'reschedule' && <label>Pelapor<TextField value={reporter} onChange={(event) => { setReporter(event.target.value); setError('') }} placeholder="Masukkan nama pelapor ..." aria-label="Pelapor" /></label>}
      {action === 'start' && <label>NIP Karyawan Vendor<TextField value={employee.vendorNip} readOnly aria-label="NIP karyawan Vendor" /></label>}
      {action !== 'reschedule' && <label>{action === 'cancel' ? 'Alasan / Catatan' : 'Alasan / Catatan (Opsional)'}<textarea value={note} onChange={(event) => { setNote(event.target.value); setError('') }} placeholder={action === 'cancel' ? 'Masukkan alasan pembatalan ...' : 'Berikan alasan atau catatan ...'} /></label>}
    </div>
    {error && <p className="po-draft-confirm-error" role="alert">{error}</p>}
    <footer className="action-footer"><Button variant="outline" onClick={onClose} disabled={saving}>Batalkan</Button><Button variant="primary" onClick={submit} disabled={saving}>{saving && <LoaderCircle size={16} className="po-spinner" />}{saving ? 'Menyimpan...' : 'Simpan'}</Button></footer>
  </section></div>, document.body)
}
