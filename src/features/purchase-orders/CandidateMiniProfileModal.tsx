import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Avatar, Button, EmptyState, motionDuration, usePresence } from '../../components/ui'
import type { Candidate } from '../candidates/types'

export function CandidateMiniProfileModal({ candidate, onClose, onViewProfile }: { candidate: Candidate | null; onClose: () => void; onViewProfile: (candidate: Candidate) => void }) {
  const { rendered, visible } = usePresence(candidate, motionDuration.modal)
  const dialogRef = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!rendered) return
    const previousOverflow = document.body.style.overflow
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null
    document.body.style.overflow = 'hidden'
    dialogRef.current?.querySelector<HTMLButtonElement>('button')?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { onClose(); return }
      if (event.key !== 'Tab' || !dialogRef.current) return
      const focusable = [...dialogRef.current.querySelectorAll<HTMLElement>('button, a[href]')].filter((element) => !element.hasAttribute('disabled'))
      if (!focusable.length) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => { document.body.style.overflow = previousOverflow; window.removeEventListener('keydown', onKeyDown); previouslyFocused?.focus() }
  }, [onClose, rendered?.id])

  if (!rendered) return null
  const profile = rendered.profile
  const details = [
    ['Posisi yang Dilamar', rendered.applications[0]?.job ?? 'Belum tersedia'],
    ['Pengalaman', profile?.experience ?? 'Belum tersedia'],
    ['Tempat, Tanggal Lahir', profile?.birthInfo ?? 'Belum tersedia'],
    ['Umur', profile ? `${profile.age} Tahun` : 'Belum tersedia'],
    ['Jenis Kelamin', profile?.gender ?? 'Belum tersedia'],
    ['Status Kawin', profile?.maritalStatus ?? 'Belum tersedia'],
    ['Agama', profile?.religion ?? 'Belum tersedia'],
  ]

  return createPortal(<div className="candidate-mini-overlay" data-visible={visible} onMouseDown={(event) => { if (visible && event.target === event.currentTarget) onClose() }}>
    <section ref={dialogRef} className="candidate-mini-dialog" role="dialog" aria-modal="true" aria-labelledby="candidate-mini-name">
      <div className="candidate-mini-cover" />
      <div className="candidate-mini-identity"><Avatar candidate={rendered} large /><h2 id="candidate-mini-name">{rendered.name}</h2><p>{rendered.email}</p></div>
      <div className="candidate-mini-content">
        <section aria-labelledby="candidate-mini-info"><h3 id="candidate-mini-info">Informasi Singkat Kandidat</h3><dl>{details.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></section>
        <section className="candidate-mini-documents" aria-labelledby="candidate-mini-docs"><h3 id="candidate-mini-docs">Dokumen</h3>{profile?.cvUrl && <div><span>CV</span><a href={profile.cvUrl} target="_blank" rel="noreferrer">Download</a></div>}{profile?.portfolioUrl && <div><span>Portfolio</span><a href={profile.portfolioUrl} target="_blank" rel="noreferrer">Download</a></div>}{!profile?.cvUrl && !profile?.portfolioUrl && <EmptyState className="empty-state--compact" title="Dokumen kandidat belum tersedia" text="CV atau portofolio akan tampil jika kandidat melampirkan dokumennya." />}</section>
      </div>
      <footer className="action-footer"><Button variant="outline" onClick={onClose}>Tutup</Button><Button variant="primary" onClick={() => onViewProfile(rendered)}>Lihat Profil Kandidat</Button></footer>
    </section>
  </div>, document.body)
}
