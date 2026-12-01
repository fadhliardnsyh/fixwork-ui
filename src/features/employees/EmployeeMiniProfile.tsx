import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { Button, motionDuration, usePresence } from '../../components/ui'
import type { EmployeeDirectoryRecord } from './employeeData'

type EmployeeMiniProfileContextValue = {
  employeesById: Map<string, EmployeeDirectoryRecord>
  openEmployee: (employee: EmployeeDirectoryRecord) => void
}

const EmployeeMiniProfileContext = createContext<EmployeeMiniProfileContextValue | null>(null)
const formatEmployeeDate = (value?: string | null) => value ? new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }).format(new Date(`${value}T12:00:00`)) : ''

function getEmployeeAge(birthDate: string) {
  const birth = new Date(`${birthDate}T12:00:00`)
  if (!Number.isFinite(birth.getTime())) return ''
  const today = new Date()
  let age = today.getFullYear() - birth.getFullYear()
  if (today.getMonth() < birth.getMonth() || (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate())) age -= 1
  return age >= 0 ? `${age} tahun` : ''
}

function EmployeeAvatar({ employee, large = false }: { employee: EmployeeDirectoryRecord; large?: boolean }) {
  return <span className={`avatar avatar-${employee.avatarTone}${large ? ' avatar-large' : ''}`} aria-hidden="true">
    {employee.photoUrl ? <img src={employee.photoUrl} alt="" /> : employee.initials}
  </span>
}

export function EmployeeNameCell({ employeeId, name, className = '' }: { employeeId: string; name: string; className?: string }) {
  const context = useContext(EmployeeMiniProfileContext)
  const employee = context?.employeesById.get(employeeId)
  if (!context || !employee) return <span className={className || undefined}>{name}</span>
  return <button
    type="button"
    className={`employee-name-trigger ${className}`.trim()}
    onClick={(event) => { event.stopPropagation(); context.openEmployee(employee) }}
    onKeyDown={(event) => event.stopPropagation()}
    aria-haspopup="dialog"
    aria-label={`Lihat profil singkat ${name}`}
  >{name}</button>
}

export function EmployeeIdentityCell({ employee, className = '' }: { employee: EmployeeDirectoryRecord; className?: string }) {
  const context = useContext(EmployeeMiniProfileContext)
  const currentEmployee = context?.employeesById.get(employee.id) ?? employee
  const identity = <><EmployeeAvatar employee={currentEmployee} /><div><strong>{currentEmployee.name}</strong><small>{currentEmployee.id}</small></div></>
  if (!context) return <div className={`employee-name-cell employee-identity-cell ${className}`.trim()}>{identity}</div>
  return <button
    type="button"
    className={`employee-name-cell employee-identity-cell ${className}`.trim()}
    onClick={(event) => { event.stopPropagation(); context.openEmployee(currentEmployee) }}
    onKeyDown={(event) => event.stopPropagation()}
    aria-haspopup="dialog"
    aria-label={`Lihat profil singkat ${currentEmployee.name}, ID ${currentEmployee.id}`}
  >{identity}</button>
}

function EmployeeMiniProfileDialog({ employee, onClose, onViewProfile }: { employee: EmployeeDirectoryRecord | null; onClose: () => void; onViewProfile: (employeeId: string) => void }) {
  const { rendered, visible } = usePresence(employee, motionDuration.modal)
  const dialogRef = useRef<HTMLElement>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  const titleId = `employee-mini-profile-${rendered?.id.replace(/[^a-zA-Z0-9_-]/g, '-') ?? 'dialog'}`
  useEffect(() => {
    if (!rendered) return
    const previousOverflow = document.body.style.overflow
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const dialog = dialogRef.current
    const focusable = () => Array.from(dialog?.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])') ?? [])
    dialog?.querySelector<HTMLElement>('.employee-mini-close')?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); closeRef.current(); return }
      if (event.key !== 'Tab') return
      const items = focusable()
      if (!items.length) { event.preventDefault(); dialog?.focus(); return }
      if (event.shiftKey && document.activeElement === items[0]) { event.preventDefault(); items[items.length - 1].focus() }
      else if (!event.shiftKey && document.activeElement === items[items.length - 1]) { event.preventDefault(); items[0].focus() }
    }
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKeyDown)
      if (previousFocus?.isConnected) previousFocus.focus()
    }
  }, [rendered?.id])
  if (!rendered) return null
  const profile = rendered
  const information = [
    ['ID karyawan', profile.id],
    ['Posisi', profile.position],
    ['Departemen', profile.department],
    ['Jenis pekerjaan', profile.contractType],
    ['Area kerja', profile.area],
    ['Tanggal bergabung', formatEmployeeDate(profile.joinDate)],
    ['Tanggal lahir', formatEmployeeDate(profile.birthDate)],
    ['Usia', getEmployeeAge(profile.birthDate)],
    ['Status pekerjaan', profile.employmentStatus],
    ['Role akun', profile.accountRole],
    ['Status akun', profile.accountStatus],
    ...(profile.contractEndDate ? [['Tanggal selesai kontrak', formatEmployeeDate(profile.contractEndDate)] as [string, string]] : []),
    ...(profile.retirementTargetDate ? [['Target pensiun', formatEmployeeDate(profile.retirementTargetDate)] as [string, string]] : []),
  ].filter((item): item is [string, string] => Boolean(item[1]))
  const close = onClose
  const viewProfile = () => { onViewProfile(profile.id); close() }
  return createPortal(<div className="candidate-mini-overlay employee-mini-overlay" data-visible={visible} onMouseDown={(event) => { if (visible && event.target === event.currentTarget) close() }}>
    <section ref={dialogRef} tabIndex={-1} className="candidate-mini-dialog employee-mini-dialog" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <div className="candidate-mini-cover employee-mini-cover">
        <Button variant="icon" className="employee-mini-close" aria-label="Tutup profil karyawan" onClick={close}><X size={19} /></Button>
      </div>
      <header className="candidate-mini-identity employee-mini-identity">
        <EmployeeAvatar employee={profile} large />
        <h2 id={titleId}>{profile.name}</h2>
        <p>{profile.position}</p>
      </header>
      <div className="candidate-mini-content employee-mini-content">
        <dl aria-label="Informasi karyawan">{information.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      </div>
      <footer>
        <Button variant="outline" onClick={close}>Tutup</Button>
        <Button variant="primary" onClick={viewProfile}>Lihat Profil Karyawan</Button>
      </footer>
    </section>
  </div>, document.body)
}

export function EmployeeMiniProfileProvider({ employees, onViewProfile, children }: { employees: EmployeeDirectoryRecord[]; onViewProfile: (employeeId: string) => void; children: ReactNode }) {
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeDirectoryRecord | null>(null)
  const employeesById = useMemo(() => new Map(employees.map((employee) => [employee.id, employee])), [employees])
  const context = useMemo(() => ({ employeesById, openEmployee: setSelectedEmployee }), [employeesById])
  return <EmployeeMiniProfileContext.Provider value={context}>
    {children}
    <EmployeeMiniProfileDialog employee={selectedEmployee ? employeesById.get(selectedEmployee.id) ?? selectedEmployee : null} onClose={() => setSelectedEmployee(null)} onViewProfile={onViewProfile} />
  </EmployeeMiniProfileContext.Provider>
}
