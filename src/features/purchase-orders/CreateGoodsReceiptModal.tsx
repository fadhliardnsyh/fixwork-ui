import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CalendarRange, FileCheck2, LoaderCircle, X } from 'lucide-react'
import { Button, motionDuration, usePresence } from '../../components/ui'
import { DatePicker } from '../../components/DatePicker'
import { formatGoodsReceiptDate, formatGoodsReceiptPeriod, type GoodsReceiptDateEligibility } from './goodsReceiptEligibility'

export function CreateGoodsReceiptModal({ open, poNumber, eligibleDates, disabledDates, minDate, maxDate, dateEligibility, eligibleAttendance, onClose, onCreate }: {
  open: boolean
  poNumber: string
  eligibleDates: string[]
  disabledDates: string[]
  minDate: string
  maxDate: string
  dateEligibility: GoodsReceiptDateEligibility[]
  eligibleAttendance: Array<{ attendance: { id: string; date: string; employeeName: string } }>
  onClose: () => void
  onCreate: (fromDate: string, toDate: string, attendanceIds: string[]) => Promise<void> | void
}) {
  const { rendered, visible } = usePresence(open ? true : null, motionDuration.modal)
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const lock = useRef(false)
  const dialogRef = useRef<HTMLElement>(null)
  const dateMap = useMemo(() => new Map(dateEligibility.map((item) => [item.date, item])), [dateEligibility])
  const rangeValidation = useMemo(() => {
    if (!fromDate || !toDate) return { valid: false, message: 'Pilih tanggal awal dan tanggal akhir periode absensi.', attendance: [] as Array<{ id: string; date: string; employeeName: string }> }
    if (fromDate > toDate) return { valid: false, message: 'Tanggal awal tidak boleh melewati tanggal akhir.', attendance: [] as Array<{ id: string; date: string; employeeName: string }> }
    const cursor = new Date(`${fromDate}T00:00:00Z`)
    const last = new Date(`${toDate}T00:00:00Z`)
    while (cursor <= last) {
      const date = cursor.toISOString().slice(0, 10)
      const state = dateMap.get(date)
      if (!state?.eligible) return { valid: false, message: `Tanggal ${formatGoodsReceiptDate(date, 'long')} belum memenuhi syarat. ${state?.reason ?? 'Tidak ada data layanan harian yang memenuhi syarat.'}`, attendance: [] as Array<{ id: string; date: string; employeeName: string }> }
      cursor.setUTCDate(cursor.getUTCDate() + 1)
    }
    const attendance = eligibleAttendance.map(({ attendance: item }) => item).filter((item) => item.date >= fromDate && item.date <= toDate)
    if (!attendance.length) return { valid: false, message: 'Tidak ada data absensi baru yang dapat dimasukkan pada periode ini.', attendance }
    return { valid: true, message: '', attendance }
  }, [fromDate, toDate, dateMap, eligibleAttendance])

  useEffect(() => {
    if (!open) return
    const firstDate = eligibleDates[0] ?? ''
    setFromDate(firstDate)
    setToDate(firstDate)
    setError('')
  }, [open, eligibleDates.join('|')])

  useEffect(() => {
    if (!rendered || !visible) return
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const dialog = dialogRef.current
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !saving) { event.preventDefault(); onClose() }
      if (event.key !== 'Tab' || !dialog) return
      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled])'))
      if (!focusable.length) return
      if (event.shiftKey && document.activeElement === focusable[0]) { event.preventDefault(); focusable[focusable.length - 1].focus() }
      else if (!event.shiftKey && document.activeElement === focusable[focusable.length - 1]) { event.preventDefault(); focusable[0].focus() }
    }
    dialog?.querySelector<HTMLElement>('[data-modal-autofocus]')?.focus()
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('keydown', closeOnEscape)
      if (previousFocus?.isConnected) previousFocus.focus()
    }
  }, [rendered, visible, saving, onClose])

  if (!rendered) return null

  const submit = async () => {
    if (lock.current || saving) return
    if (!rangeValidation.valid) { setError(rangeValidation.message); return }
    lock.current = true
    setSaving(true)
    setError('')
    try {
      await onCreate(fromDate, toDate, rangeValidation.attendance.map((item) => item.id))
      onClose()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'GR gagal disimpan. Periksa kembali kelayakan absensi pada periode ini.')
    } finally {
      lock.current = false
      setSaving(false)
    }
  }

  const handleFromDate = (next: string) => {
    setFromDate(next)
    if (next > toDate) setToDate(next)
    setError('')
  }
  const handleToDate = (next: string) => { setToDate(next); setError('') }
  const selectedRecords = rangeValidation.attendance.slice(0, 4).map((item) => `${item.employeeName} · ${formatGoodsReceiptDate(item.date)}`)
  const remainingRecords = Math.max(0, rangeValidation.attendance.length - selectedRecords.length)

  return createPortal(<div className="po-create-backdrop gr-create-overlay" data-visible={visible} onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) onClose() }}>
    <section ref={dialogRef} className="po-create-dialog gr-create-dialog gr-create-range-dialog" role="dialog" aria-modal="true" aria-labelledby="gr-create-title" aria-describedby="gr-create-description" onMouseDown={(event) => event.stopPropagation()}>
      <header><div><span>REALISASI JASA</span><h2 id="gr-create-title">Buat GR</h2><p id="gr-create-description">Untuk PO {poNumber}, GR hanya dapat mencakup tanggal layanan harian yang seluruh absensinya sudah dikonfirmasi Klien. Absensi yang sudah masuk ke GR lain tidak disertakan.</p></div><Button variant="icon" data-modal-autofocus aria-label="Tutup pembuatan GR" onClick={onClose} disabled={saving}><X size={19} /></Button></header>
      <div className="gr-create-body gr-create-range-body">
        {eligibleDates.length ? <>
          <div className="gr-create-range-fields">
            <label><span>Dari tanggal</span><DatePicker value={fromDate} onChange={handleFromDate} min={minDate} max={maxDate} disabledDates={disabledDates} ariaLabel="Dari tanggal" disabled={saving} /></label>
            <label><span>Sampai tanggal</span><DatePicker value={toDate} onChange={handleToDate} min={fromDate || minDate} max={maxDate} disabledDates={disabledDates} ariaLabel="Sampai tanggal" disabled={saving || !fromDate} /></label>
          </div>
          <p className="gr-create-guidance"><FileCheck2 size={16} />Hanya tanggal dengan absensi terkonfirmasi Klien yang dapat dipilih.</p>
          <div className={`gr-create-range-summary${rangeValidation.valid ? ' is-valid' : ''}`} aria-live="polite">
            <div><CalendarRange size={18} /><span><small>Periode terpilih</small><strong>{fromDate && toDate ? formatGoodsReceiptPeriod(fromDate, toDate) : 'Pilih rentang tanggal'}</strong></span></div>
            <div><FileCheck2 size={18} /><span><small>Absensi yang akan dimasukkan</small><strong>{rangeValidation.valid ? `${rangeValidation.attendance.length} catatan absensi` : 'Belum dapat dihitung'}</strong></span></div>
            {rangeValidation.valid && <p>{selectedRecords.join(', ')}{remainingRecords ? `, dan ${remainingRecords} catatan lainnya` : ''}</p>}
            {!rangeValidation.valid && fromDate && toDate && <p className="gr-create-range-error" role="status">{rangeValidation.message}</p>}
          </div>
        </> : <div className="gr-create-empty"><strong>Belum ada tanggal absensi yang memenuhi syarat</strong><p>Klien perlu mengonfirmasi seluruh absensi harian terlebih dahulu. Absensi yang sudah masuk ke GR lain juga tidak dapat dipilih kembali.</p></div>}
        {error && <p className="gr-create-error" role="alert">{error}</p>}
      </div>
      <footer><Button variant="outline" onClick={onClose} disabled={saving}>Batalkan</Button><Button variant="primary" onClick={() => void submit()} disabled={saving || !eligibleDates.length || !rangeValidation.valid}>{saving && <LoaderCircle size={16} className="po-spinner" />}{saving ? 'Menyimpan…' : 'Buat GR'}</Button></footer>
    </section>
  </div>, document.body)
}
