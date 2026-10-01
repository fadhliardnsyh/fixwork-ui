import { useEffect, useState } from 'react'
import { ChevronDown, Eye, EyeOff, Info, X } from 'lucide-react'
import { Avatar, Button, TextField, usePresence } from '../../components/ui'
import type { Application, Candidate, OnboardingPlan } from './types'

type CandidateDrawerProps = {
  candidate: Candidate | null
  application: Application | null
  plan?: OnboardingPlan
  onClose: () => void
  onSave: (candidate: Candidate, application: Application, plan: OnboardingPlan) => void
}

type PasswordFieldProps = { label: string; value: string; placeholder: string; onChange: (value: string) => void }

function PasswordField({ label, value, placeholder, onChange }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false)
  return <div className="onboarding-field"><span>{label} <Info size={17} /></span><TextField className="password-control" type={visible ? 'text' : 'password'} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} trailing={<Button variant="icon" onClick={() => setVisible((current) => !current)} aria-label={visible ? 'Sembunyikan password' : 'Tampilkan password'}>{visible ? <EyeOff size={20} /> : <Eye size={20} />}</Button>} /></div>
}

export function CandidateDrawer({ candidate, application, plan, onClose, onSave }: CandidateDrawerProps) {
  const { rendered, visible } = usePresence(candidate, 220)
  const [step, setStep] = useState<1 | 2>(1)
  const [accountPassword, setAccountPassword] = useState('')
  const [accountConfirmation, setAccountConfirmation] = useState('')
  const [workEmail, setWorkEmail] = useState('')
  const [emailPassword, setEmailPassword] = useState('')
  const [emailConfirmation, setEmailConfirmation] = useState('')
  const [employeeId, setEmployeeId] = useState('')
  const [workSchedule, setWorkSchedule] = useState('Office Hour')
  const [accountRole, setAccountRole] = useState('Staff')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!candidate) return
    setStep(1); setAccountPassword(''); setAccountConfirmation(''); setWorkEmail(plan?.workEmail ?? '')
    setEmailPassword(''); setEmailConfirmation(''); setEmployeeId(plan?.employeeId ?? `EMP-${candidate.nik.slice(-6)}`)
    setWorkSchedule(plan?.workSchedule ?? 'Office Hour'); setAccountRole(plan?.accountRole ?? 'Staff'); setError('')
  }, [candidate, plan])

  useEffect(() => {
    if (!candidate) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKeyDown)
    return () => { document.body.style.overflow = previousOverflow; window.removeEventListener('keydown', onKeyDown) }
  }, [candidate, onClose])

  const nextStep = () => {
    if (accountPassword.length < 6) return setError('Password akun minimal 6 karakter.')
    if (accountPassword !== accountConfirmation) return setError('Konfirmasi password akun belum sama.')
    setError(''); setStep(2)
  }
  const submit = () => {
    if (workEmail && emailPassword.length < 6) return setError('Password email minimal 6 karakter.')
    if (workEmail && emailPassword !== emailConfirmation) return setError('Konfirmasi password email belum sama.')
    if (!employeeId.trim()) return setError('NIP perlu diisi terlebih dahulu.')
    onSave(rendered!, application!, { workEmail, employeeId, workSchedule, accountRole })
  }

  if (!rendered || !application) return null
  return <div className="onboarding-modal-backdrop" data-visible={visible} onMouseDown={onClose}><section className="onboarding-modal" role="dialog" aria-modal="true" aria-label={`Onboarding ${rendered.name}`} onMouseDown={(event) => event.stopPropagation()}>
    <header className="onboarding-modal-header"><h2>Onboarding Karyawan</h2><Button variant="icon" onClick={onClose} aria-label="Tutup onboarding"><X size={29} /></Button></header>
    <div className="onboarding-modal-body">
      <div className="onboarding-person"><Avatar candidate={rendered} large /><div><strong>{rendered.name}</strong><span>{rendered.email}</span></div></div>
      <div className="onboarding-step-indicator" aria-label={`Langkah ${step} dari 2`}><span className={step === 1 ? 'is-current' : 'is-complete'}>1</span><i /><span className={step === 2 ? 'is-current' : ''}>2</span><small>{step === 1 ? 'Akun FixWork' : 'Kebutuhan kekaryawanan'}</small></div>
      {step === 1 ? <div className="onboarding-form-step" key="account-step">
        <section className="onboarding-section"><h3>Akun FixWork</h3><label className="onboarding-field"><span>Email Pribadi <Info size={17} /></span><input value={rendered.email} disabled /></label><PasswordField label="Password Akun" value={accountPassword} onChange={setAccountPassword} placeholder="Buatkan password untuk akun FixWork..." /><PasswordField label="Konfirmasi Password Akun" value={accountConfirmation} onChange={setAccountConfirmation} placeholder="Konfirmasi kembali password akun..." /></section>
        <section className="onboarding-section onboarding-section--optional"><h3>Email Kekaryawanan <em>(Opsional)</em></h3><label className="onboarding-field"><span>Email Kekaryawanan <Info size={17} /></span><input type="email" value={workEmail} onChange={(event) => setWorkEmail(event.target.value)} placeholder="Masukkan email kekaryawanan..." /></label><PasswordField label="Password Email" value={emailPassword} onChange={setEmailPassword} placeholder="Buatkan password untuk email kekaryawanan..." /><PasswordField label="Konfirmasi Password Email" value={emailConfirmation} onChange={setEmailConfirmation} placeholder="Konfirmasi kembali password email..." /></section>
      </div> : <div className="onboarding-form-step" key="employment-step"><section className="onboarding-section"><h3>Kebutuhan Kekaryawanan</h3><label className="onboarding-field"><span>NIP <Info size={17} /></span><input value={employeeId} onChange={(event) => setEmployeeId(event.target.value)} /></label><label className="onboarding-field"><span>Jadwal Kerja <Info size={17} /></span><div className="select-control"><select value={workSchedule} onChange={(event) => setWorkSchedule(event.target.value)}><option>Office Hour</option><option>Shift Pagi</option><option>Shift Malam</option><option>Remote</option></select><ChevronDown size={20} /></div></label><label className="onboarding-field"><span>Role Akun <Info size={17} /></span><div className="select-control"><select value={accountRole} onChange={(event) => setAccountRole(event.target.value)}><option>Staff</option><option>Supervisor</option><option>Manager</option></select><ChevronDown size={20} /></div></label></section></div>}
      {error && <p className="onboarding-error" role="alert">{error}</p>}
    </div>
    <footer className="onboarding-modal-footer">{step === 1 ? <Button variant="outline" onClick={onClose}>Batalkan</Button> : <Button variant="outline" onClick={() => { setError(''); setStep(1) }}>Kembali</Button>}<Button variant="primary" onClick={step === 1 ? nextStep : submit}>{step === 1 ? 'Selanjutnya' : 'Mulai onboarding'}</Button></footer>
  </section></div>
}
