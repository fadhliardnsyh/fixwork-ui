import { useEffect, useRef, useState } from 'react'
import type { LucideIcon } from 'lucide-react'
import {
  ArrowLeft, Bell, Building2, CalendarDays,
  ChartNoAxesCombined, ChevronDown, Database, FileText,
  GraduationCap, Home, Layers3, MapPin, Settings2, Store, UsersRound, Wallet, Scale, MonitorUp,
} from 'lucide-react'
import fixworkLogo from '../assets/fixwork-logo.svg'
import { Button, usePresence } from './ui'

const navigation: { label: string; icon: LucideIcon; expandable?: boolean }[] = [
  { label: 'Dashboard', icon: Home },
  { label: 'Management Company', icon: Building2 },
  { label: 'Manajemen Vendor', icon: Store, expandable: true },
  { label: 'Permintaan Karyawan', icon: FileText },
  { label: 'Area', icon: MapPin },
  { label: 'Kekaryawanan', icon: UsersRound, expandable: true },
  { label: 'Performa', icon: ChartNoAxesCombined, expandable: true },
  { label: 'Payroll', icon: Wallet, expandable: true },
  { label: 'HRMS', icon: Layers3, expandable: true },
]

type SidebarProps = {
  activeItem?: string
  onNavigate?: (label: string) => void
}

export function Sidebar({ activeItem: controlledActiveItem, onNavigate }: SidebarProps) {
  const [vendorOpen, setVendorOpen] = useState(true)
  const [recruitmentOpen, setRecruitmentOpen] = useState(false)
  const [localActiveItem, setLocalActiveItem] = useState('Permintaan PO')
  const activeItem = controlledActiveItem ?? localActiveItem
  const selectItem = (label: string) => { setLocalActiveItem(label); onNavigate?.(label) }
  const vendorActive = activeItem === 'Permintaan PO'
  const recruitmentActive = ['Proses Rekrutmen', 'Tahapan Rekrutmen', 'Manajemen Kandidat'].includes(activeItem)
  return <aside className="sidebar"><div className="brand"><img src={fixworkLogo} alt="FixWork" /></div><nav className="sidebar-nav" aria-label="Navigasi utama">
    {navigation.slice(0, 2).map(({ label, icon: Icon }) => <button type="button" className={`nav-item ${activeItem === label ? 'nav-current' : ''}`} aria-current={activeItem === label ? 'page' : undefined} onClick={() => selectItem(label)} key={label}><Icon size={19} strokeWidth={1.9} /><span>{label}</span></button>)}
    <div className={`nav-group ${vendorActive ? 'has-current' : ''}`}><button type="button" className={`nav-item nav-toggle ${vendorActive ? 'nav-current' : ''}`} aria-current={vendorActive ? 'page' : undefined} aria-expanded={vendorOpen} aria-controls="vendor-subnav" onClick={() => setVendorOpen((open) => !open)}><Store size={19} strokeWidth={1.9} /><span>Manajemen Vendor</span><ChevronDown size={16} className={`nav-chevron ${vendorOpen ? 'is-open' : ''}`} /></button><div className={`subnav-list ${vendorOpen ? 'is-open' : 'is-collapsed'}`} id="vendor-subnav" aria-hidden={!vendorOpen}><button type="button" className={`subnav-item ${vendorActive ? 'subnav-current' : ''}`} aria-current={vendorActive ? 'page' : undefined} tabIndex={vendorOpen ? 0 : -1} onClick={() => selectItem('Permintaan PO')}><span className="subnav-indicator" />Permintaan PO</button></div></div>
    {navigation.slice(3).map(({ label, icon: Icon, expandable }) => <button type="button" className={`nav-item ${activeItem === label ? 'nav-current' : ''}`} aria-current={activeItem === label ? 'page' : undefined} onClick={() => selectItem(label)} key={label}><Icon size={19} strokeWidth={1.9} /><span>{label}</span>{expandable && <ChevronDown size={16} className="nav-chevron" />}</button>)}
    <button type="button" className={`nav-item ${activeItem === 'Finance' ? 'nav-current' : ''}`} aria-current={activeItem === 'Finance' ? 'page' : undefined} onClick={() => selectItem('Finance')}><Scale size={19} strokeWidth={1.9} /><span>Finance</span><ChevronDown size={16} className="nav-chevron" /></button>
    <div className={`nav-group ${recruitmentActive ? 'has-current' : ''}`}><button type="button" className={`nav-item nav-toggle ${recruitmentActive ? 'nav-current' : ''}`} aria-expanded={recruitmentOpen} aria-controls="recruitment-subnav" onClick={() => setRecruitmentOpen((open) => !open)}><MonitorUp size={19} strokeWidth={1.9} /><span>Rekrutmen</span><ChevronDown size={16} className={`nav-chevron ${recruitmentOpen ? 'is-open' : ''}`} /></button><div className={`subnav-list ${recruitmentOpen ? 'is-open' : 'is-collapsed'}`} id="recruitment-subnav" aria-hidden={!recruitmentOpen}>{['Proses Rekrutmen', 'Tahapan Rekrutmen', 'Manajemen Kandidat'].map((label) => <button type="button" className={`subnav-item ${activeItem === label ? 'subnav-current' : ''}`} aria-current={activeItem === label ? 'page' : undefined} tabIndex={recruitmentOpen ? 0 : -1} onClick={() => selectItem(label)} key={label}><span className="subnav-indicator" />{label}</button>)}</div></div>
    <button type="button" className={`nav-item ${activeItem === 'Development' ? 'nav-current' : ''}`} aria-current={activeItem === 'Development' ? 'page' : undefined} onClick={() => selectItem('Development')}><GraduationCap size={19} strokeWidth={1.9} /><span>Development</span></button>
    <button type="button" className={`nav-item ${activeItem === 'Master Data' ? 'nav-current' : ''}`} aria-current={activeItem === 'Master Data' ? 'page' : undefined} onClick={() => selectItem('Master Data')}><Database size={19} strokeWidth={1.9} /><span>Master Data</span><ChevronDown size={16} className="nav-chevron" /></button>
    <button type="button" className={`nav-item ${activeItem === 'Pengaturan' ? 'nav-current' : ''}`} aria-current={activeItem === 'Pengaturan' ? 'page' : undefined} onClick={() => selectItem('Pengaturan')}><Settings2 size={19} strokeWidth={1.9} /><span>Pengaturan</span><ChevronDown size={16} className="nav-chevron" /></button>
  </nav></aside>
}

type HeaderPanel = 'calendar' | 'notifications'

export function Topbar({ onBack, canGoBack, pageLabel = 'Permintaan PO' }: { onBack: () => void; canGoBack: boolean; pageLabel?: string }) {
  const [panel, setPanel] = useState<HeaderPanel | null>(null)
  const { rendered, visible } = usePresence(panel, 180)
  const popoverRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!panel) return
    const handlePointer = (event: MouseEvent) => { if (!popoverRef.current?.contains(event.target as Node)) setPanel(null) }
    const handleEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setPanel(null) }
    document.addEventListener('mousedown', handlePointer)
    window.addEventListener('keydown', handleEscape)
    return () => { document.removeEventListener('mousedown', handlePointer); window.removeEventListener('keydown', handleEscape) }
  }, [panel])

  const today = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())

  return <header className="topbar"><div className="breadcrumb"><Button variant="icon" className="back-button" aria-label="Kembali" disabled={!canGoBack} onClick={onBack}><ArrowLeft size={22} /></Button><span className="sr-only">{pageLabel}</span></div>
    <div className="topbar-right" ref={popoverRef}>
      <Button variant="icon" active={panel === 'calendar'} aria-label="Kalender" aria-expanded={panel === 'calendar'} onClick={() => setPanel(panel === 'calendar' ? null : 'calendar')}><CalendarDays size={21} /></Button>
      <Button variant="icon" active={panel === 'notifications'} className="notification" aria-label="Notifikasi" aria-expanded={panel === 'notifications'} onClick={() => setPanel(panel === 'notifications' ? null : 'notifications')}><Bell size={21} /><i>3</i></Button>
      <span className="topbar-divider" /><div className="profile"><div className="profile-copy"><strong>Cinthya Ruhanto</strong><small>Admin - B-Log</small></div><div className="profile-avatar">CR</div></div>
      {rendered && <div key={rendered} className="topbar-popover" data-visible={visible} role="region" aria-label={rendered === 'calendar' ? 'Agenda' : 'Notifikasi'}>{rendered === 'calendar' ? <><strong>Agenda hari ini</strong><small>{today}</small><div className="popover-item"><span className="popover-dot popover-dot-blue" /><span>Periksa kandidat yang siap onboarding</span></div></> : <><strong>Notifikasi</strong><div className="popover-item"><span className="popover-dot popover-dot-purple" /><span>Kandidat vendor baru dikirim melalui PO</span></div><div className="popover-item"><span className="popover-dot popover-dot-blue" /><span>Progres onboarding perlu diperiksa</span></div><div className="popover-item"><span className="popover-dot popover-dot-green" /><span>Kandidat siap untuk orientasi</span></div></>}</div>}
    </div>
  </header>
}
