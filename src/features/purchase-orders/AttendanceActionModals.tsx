import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CircleCheck, CircleX, LoaderCircle, X } from 'lucide-react'
import { Avatar, Button, ConfirmationDialog, motionDuration, PresenceGate, usePresence } from '../../components/ui'
import type { Candidate } from '../candidates/types'

type EmployeeDetails = {
  candidate?: Candidate
  employeeName: string
  position: string
  contract: string
  date: string
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`))
}

function EmployeeSummary({ candidate, employeeName, position, contract }: Omit<EmployeeDetails, 'date'>) {
  const initials = employeeName.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase()
  return <div className="attendance-action-employee">
    {candidate ? <Avatar candidate={candidate} large /> : <span className="avatar avatar-slate avatar-large" aria-hidden="true">{initials}</span>}
    <span><strong>{employeeName}</strong><small>{position} · {contract}</small></span>
  </div>
}

function useDialogKeyboard(ref: React.RefObject<HTMLElement | null>, active: boolean, onEscape: () => void, suspended = false) {
  const activeRef = useRef(active)
  const suspendedRef = useRef(suspended)
  const escapeRef = useRef(onEscape)
  const previousFocusRef = useRef<HTMLElement | null>(null)
  activeRef.current = active
  suspendedRef.current = suspended
  escapeRef.current = onEscape
  useEffect(() => {
    if (!ref.current) return
    const dialog = ref.current
    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const focusable = () => Array.from(dialog.querySelectorAll<HTMLElement>('button:not([disabled]), textarea:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'))
    if (activeRef.current) (focusable()[0] ?? dialog).focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (!activeRef.current || suspendedRef.current) return
      if (event.key === 'Escape') {
        event.preventDefault()
        escapeRef.current()
        return
      }
      if (event.key !== 'Tab') return
      const items = focusable()
      if (!items.length) { event.preventDefault(); dialog.focus(); return }
      const first = items[0]
      const last = items[items.length - 1]
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      if (previousFocusRef.current?.isConnected) previousFocusRef.current.focus()
    }
  }, [ref])
  useEffect(() => {
    if (!active && previousFocusRef.current?.isConnected) {
      previousFocusRef.current.focus()
    } else if (active && !suspended && ref.current) {
      const dialog = ref.current
      const first = dialog.querySelector<HTMLElement>('[data-modal-autofocus], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')
      ;(first ?? dialog).focus()
    }
  }, [active, ref, suspended])
}

export function BulkAttendanceConfirmationModal({ poNumber, date, recordCount, onClose, onConfirm }: {
  poNumber: string
  date: string
  recordCount: number
  onClose: () => void
  onConfirm: () => Promise<void>
}) {
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const lock = useRef(false)
  const closeDialog = () => { if (!submitting) onClose() }
  const confirm = async () => {
    if (lock.current) return
    lock.current = true
    setSubmitting(true)
    setError('')
    try { await onConfirm(); onClose() }
    catch { setError('Konfirmasi semua absensi gagal disimpan. Data absensi belum diubah. Silakan coba kembali.') }
    finally { lock.current = false; setSubmitting(false) }
  }

  return createPortal(<div className="po-create-backdrop attendance-action-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !submitting) onClose() }}>
    <ConfirmationDialog className="attendance-action-dialog" title="Konfirmasi Semua Absensi" description={`Anda akan mengonfirmasi ${recordCount} catatan absensi yang memenuhi syarat untuk PO ${poNumber} pada ${formatDate(date)}. Absensi yang sudah dikonfirmasi atau memerlukan koreksi tidak akan diubah.`} icon={<CircleCheck size={30} />} confirmLabel={submitting ? <><LoaderCircle size={16} className="po-spinner" />Menyimpan…</> : 'Konfirmasi'} error={error} submitting={submitting} onCancel={closeDialog} onConfirm={() => void confirm()} />
  </div>, document.body)
}

export function AttendanceConfirmationModal({ employee, covered = false, recordCount = 1, poNumber, onClose, onConfirm }: {
  employee: EmployeeDetails
  covered?: boolean
  recordCount?: number
  poNumber?: string
  onClose: () => void
  onConfirm: () => Promise<void>
}) {
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const lock = useRef(false)
  const closeDialog = () => { if (!submitting) onClose() }
  const confirm = async () => {
    if (lock.current) return
    lock.current = true
    setSubmitting(true)
    setError('')
    try { await onConfirm(); onClose() }
    catch { setError('Konfirmasi absensi gagal disimpan. Silakan coba kembali.') }
    finally { lock.current = false; setSubmitting(false) }
  }
  return createPortal(<div className="po-create-backdrop attendance-action-backdrop" aria-hidden={covered} onMouseDown={(event) => { if (event.target === event.currentTarget && !submitting && !covered) onClose() }}>
    <ConfirmationDialog className="attendance-action-dialog" suspended={covered} title={recordCount > 1 ? `Konfirmasi ${recordCount} Data Absensi Untuk Tanggal ${formatDate(employee.date)}` : `Konfirmasi Data Absensi ${employee.employeeName} Untuk Tanggal ${formatDate(employee.date)}`} description={recordCount > 1 ? `${recordCount} catatan absensi terpilih${poNumber ? ` pada PO ${poNumber}` : ''} akan dikonfirmasi. Absensi yang sudah terkonfirmasi dapat dibuatkan GR oleh pihak vendor.` : 'Absensi yang sudah terkonfirmasi dapat dibuatkan GR oleh pihak vendor.'} icon={<CircleCheck size={30} />} confirmLabel={submitting ? <><LoaderCircle size={16} className="po-spinner" />Menyimpan…</> : 'Konfirmasi'} error={error} submitting={submitting} onCancel={closeDialog} onConfirm={() => void confirm()} />
  </div>, document.body)
}

export function AttendanceCorrectionModal({ employee, covered = false, onClose, onSubmit }: {
  employee: EmployeeDetails
  covered?: boolean
  onClose: () => void
  onSubmit: (note: string) => Promise<void>
}) {
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const lock = useRef(false)
  const correctionDialogRef = useRef<HTMLElement>(null)
  const closeConfirm = () => { if (!submitting) setConfirmOpen(false) }
  useDialogKeyboard(correctionDialogRef, true, onClose, confirmOpen || covered)
  const { rendered: confirmRendered, visible: confirmVisible } = usePresence(confirmOpen ? true : null, motionDuration.modal)
  const requestCorrection = async () => {
    if (lock.current) return
    lock.current = true
    setSubmitting(true)
    setError('')
    try { await onSubmit(note.trim()); setConfirmOpen(false); onClose() }
    catch { setError('Permintaan koreksi absensi gagal dikirim. Silakan coba kembali.') }
    finally { lock.current = false; setSubmitting(false) }
  }
  const sendForConfirmation = () => {
    if (!note.trim()) { setError('Catatan koreksi wajib diisi.'); return }
    setError('')
    setConfirmOpen(true)
  }

  return createPortal(<>
    <div className="po-create-backdrop attendance-action-backdrop" aria-hidden={covered || confirmOpen} onMouseDown={(event) => { if (event.target === event.currentTarget && !submitting && !confirmOpen && !covered) onClose() }}>
      <section ref={correctionDialogRef} tabIndex={-1} className="attendance-correction-dialog" role="dialog" aria-modal="true" aria-labelledby="attendance-correction-title" onMouseDown={(event) => event.stopPropagation()}>
        <header><h2 id="attendance-correction-title">Koreksi Absensi</h2><Button variant="icon" aria-label="Tutup koreksi absensi" onClick={onClose} disabled={submitting}><X size={22} /></Button></header>
        <EmployeeSummary {...employee} />
        <div className="attendance-correction-note"><label htmlFor="attendance-correction-note">Catatan Koreksi</label><textarea data-modal-autofocus id="attendance-correction-note" value={note} onChange={(event) => { setNote(event.target.value); setError('') }} placeholder="Jelaskan koreksi absensi yang diperlukan…" aria-invalid={Boolean(error && !note.trim())} aria-describedby={error ? 'attendance-correction-error' : undefined} /></div>
        {error && <p id="attendance-correction-error" className="attendance-action-error" role="alert">{error}</p>}
        <footer className="action-footer"><Button variant="outline" onClick={onClose} disabled={submitting}>Batalkan</Button><Button variant="primary" onClick={sendForConfirmation} disabled={submitting}>Kirim Koreksi</Button></footer>
      </section>
    </div>
    {confirmRendered && <div className="attendance-action-confirm-layer" data-visible={confirmVisible} aria-hidden={!confirmVisible} onMouseDown={(event) => { if (event.target === event.currentTarget && !submitting) setConfirmOpen(false) }}>
        <ConfirmationDialog className="attendance-action-dialog" actionTone="destructive" title={`Koreksi Data Absensi ${employee.employeeName} Untuk Tanggal ${formatDate(employee.date)}`} description="Permintaan koreksi absensi akan dikirim untuk ditinjau. Status absensi akan berubah menjadi Perlu Koreksi setelah permintaan berhasil dikirim." icon={<CircleX size={30} />} confirmLabel={submitting ? <><LoaderCircle size={16} className="po-spinner" />Mengirim…</> : 'Konfirmasi'} error={error} submitting={submitting} onCancel={closeConfirm} onConfirm={() => void requestCorrection()} />
      </div>}
  </>, document.body)
}
