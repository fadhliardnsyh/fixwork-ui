import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Button, EmptyState, motionDuration, usePresence } from '../../components/ui'
import { CircleCheck, CircleX, X } from 'lucide-react'
import type { Candidate } from '../candidates/types'
import type { POAttendance, POAttendanceEvidence } from './issuedPurchaseOrders'
import { getAttendanceLocation, getAttendanceStatusClass } from './attendancePresentation'

export type AttendanceEventKey = 'checkIn' | 'checkOut'

export function AttendanceDetailModal({ attendance, candidate, position, contract, initialEvent, canManageAttendance = false, onConfirmAttendance, onRequestCorrection, onClose }: {
  attendance: POAttendance | null
  candidate: Candidate | undefined
  position: string
  contract: string
  initialEvent: AttendanceEventKey
  canManageAttendance?: boolean
  onConfirmAttendance?: () => void
  onRequestCorrection?: () => void
  onClose: () => void
}) {
  const { rendered, visible } = usePresence(attendance, motionDuration.modal)
  const [selectedEvent, setSelectedEvent] = useState<AttendanceEventKey>(initialEvent)
  const [dialog, setDialog] = useState<HTMLElement | null>(null)

  useEffect(() => { setSelectedEvent(initialEvent) }, [attendance?.id, initialEvent])
  useEffect(() => {
    if (!rendered || !dialog || !visible) return
    const previousOverflow = document.body.style.overflow
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null
    document.body.style.overflow = 'hidden'
    dialog.querySelector<HTMLButtonElement>('button')?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { onClose(); return }
      if (event.key !== 'Tab') return
      const focusable = [...dialog.querySelectorAll<HTMLElement>('button, a[href]')].filter((element) => !element.hasAttribute('disabled'))
      if (!focusable.length) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => { document.body.style.overflow = previousOverflow; window.removeEventListener('keydown', onKeyDown); previouslyFocused?.focus() }
  }, [dialog, onClose, rendered?.id, visible])

  if (!rendered) return null
  const evidence: POAttendanceEvidence | undefined = selectedEvent === 'checkIn' ? rendered.checkInEvidence : rendered.checkOutEvidence
  const time = selectedEvent === 'checkIn' ? rendered.checkIn : rendered.checkOut
  const eventLabel = selectedEvent === 'checkIn' ? 'Absen Masuk' : 'Absen Keluar'
  const attendanceStatus = evidence?.status ?? rendered.status ?? 'Belum tersedia'
  const location = getAttendanceLocation(evidence)
  const dateLabel = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${rendered.date}T00:00:00Z`))
  const initials = rendered.employeeName.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase()

  return createPortal(<div className="attendance-detail-overlay" data-visible={visible} aria-hidden={!visible} onMouseDown={(event) => { if (visible && event.target === event.currentTarget) onClose() }}>
    <section ref={setDialog} className="attendance-detail-dialog" role="dialog" aria-modal="true" aria-labelledby="attendance-detail-title">
      <header className="attendance-detail-header"><h2 id="attendance-detail-title">Detail Kehadiran</h2><Button variant="icon" onClick={onClose} aria-label="Tutup detail kehadiran"><X size={18} /></Button></header>
      <div className="attendance-detail-candidate">
        {candidate ? <span className={`avatar avatar-${candidate.avatar} avatar-large`} aria-hidden="true">{candidate.initials}</span> : <span className="avatar avatar-slate avatar-large" aria-hidden="true">{initials}</span>}
        <span><strong>{rendered.employeeName}</strong><small>{position} · {contract}</small></span>
      </div>
      <div className="attendance-event-tabs" role="tablist" aria-label="Jenis absensi">
        <button type="button" role="tab" aria-selected={selectedEvent === 'checkIn'} className={selectedEvent === 'checkIn' ? 'is-active' : ''} onClick={() => setSelectedEvent('checkIn')}>Absen Masuk</button>
        <button type="button" role="tab" aria-selected={selectedEvent === 'checkOut'} className={selectedEvent === 'checkOut' ? 'is-active' : ''} onClick={() => setSelectedEvent('checkOut')}>Absen Keluar</button>
      </div>
      <div className="attendance-detail-body">
        {evidence?.photoUrl ? <img className="attendance-detail-photo" src={evidence.photoUrl} alt={`Bukti foto ${eventLabel.toLowerCase()} ${rendered.employeeName}`} /> : <EmptyState className="attendance-photo-empty" title="Foto bukti tidak tersedia" text={`Foto untuk ${eventLabel.toLowerCase()} pada catatan absensi ini belum tersedia.`} />}
        <dl className="attendance-detail-facts">
          <div><dt>Status Absensi</dt><dd><span className={`po-attendance-status ${getAttendanceStatusClass(attendanceStatus)}`}><i aria-hidden="true" />{attendanceStatus}</span></dd></div>
          <div><dt>Tanggal</dt><dd>{dateLabel}</dd></div>
          <div><dt>Jam</dt><dd>{time ? `${time} WIB` : 'Belum tersedia'}</dd></div>
          <div><dt>Lokasi</dt><dd><span className={`attendance-location ${location.className}`}>{location.label}</span></dd></div>
          {evidence?.fullAddress && <div className="attendance-detail-address"><dt>Alamat Lengkap</dt><dd>{evidence.fullAddress}</dd></div>}
        </dl>
        {evidence?.mapsUrl && <a className="attendance-map-link" href={evidence.mapsUrl} target="_blank" rel="noreferrer">Lihat Maps</a>}
      </div>
      {canManageAttendance && <footer className="attendance-detail-footer has-actions action-footer">
        <Button variant="outline" onClick={onRequestCorrection}><CircleX size={16} />Koreksi Absensi</Button>
        <Button variant="primary" onClick={onConfirmAttendance}><CircleCheck size={16} />Konfirmasi Absensi</Button>
      </footer>}
    </section>
  </div>, document.body)
}
