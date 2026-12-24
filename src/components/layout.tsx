import { useEffect, useRef, useState } from 'react'
import type { LucideIcon } from 'lucide-react'
import { createPortal } from 'react-dom'
import {
  ArrowLeft, Bell, Building2, CalendarDays, Smartphone, X,
  ChartNoAxesCombined, ChevronDown, Database,
  ContactRound, GraduationCap, Home, PanelLeftClose, PanelLeftOpen, Settings2, UserRound, UsersRound, Wallet, Scale, MonitorUp, ChartPie,
} from 'lucide-react'
import fixworkLogo from '../assets/fixwork-logo.svg'
import { ActionPopover, Button, motionDuration, usePresence } from './ui'

export type SidebarNavigationEntry = { label: string; route?: string; placeholder?: boolean }
type SidebarNavigationSection = { label: string; icon: LucideIcon; route?: string; placeholder?: boolean; children?: SidebarNavigationEntry[]; expandable?: boolean }

/** Shared sidebar labels and destinations, also used for route-derived active states. */
export const sidebarNavigation: SidebarNavigationSection[] = [
  { label: 'Dashboard', icon: Home, route: '/dashboard' },
  { label: 'Analitik', icon: ChartPie, route: '/analytics', placeholder: true },
  { label: 'Administrasi Karyawan', icon: UserRound, children: [
    { label: 'Daftar Karyawan', route: '/manajemen-manpower/daftar-karyawan', placeholder: true },
    { label: 'Pemutakhiran Data', route: '/administrasi-karyawan/pemutakhiran-data' },
    { label: 'Pengajuan', route: '/hr-core/permintaan', placeholder: true },
  ] },
  { label: 'HR Core', icon: ContactRound, children: [
    { label: 'Absensi', route: '/hr-core/absensi', placeholder: true },
    { label: 'Jadwal Kerja', route: '/hr-core/jadwal-kerja' },
    { label: 'Manajemen Cuti & Izin', route: '/hr-core/cuti-izin' },
    { label: 'Manajemen Lembur', route: '/hr-core/lembur', placeholder: true },
    { label: 'Kunjungan', route: '/hr-core/kunjungan', placeholder: true },
  ] },
  { label: 'Manajemen Manpower', icon: UsersRound, children: [
    { label: 'Manpower Planning', route: '/manajemen-manpower/perencanaan', placeholder: true },
    { label: 'Permintaan Manpower', route: '/manajemen-manpower/permintaan', placeholder: true },
    { label: 'Purchase Order', route: '/purchase-orders' },
    { label: 'Pengurangan Manpower', route: '/pengurangan-manpower' },
    { label: 'Monitoring Manpower', route: '/vendor-manpower/monitoring' },
  ] },
  { label: 'Performa', icon: ChartNoAxesCombined, children: [
    { label: 'Penilaian', route: '/performa/penilaian' },
    { label: 'Template Penilaian', route: '/performa/template-penilaian' },
    { label: 'Key Performance Indicator', route: '/performa/key-performance-indicator' },
  ] },
  { label: 'Compensation & Benefit', icon: Wallet, children: [
    { label: 'Payroll', route: '/compensation-benefit/payroll' },
    { label: 'Komponen Payroll', route: '/compensation-benefit/komponen-payroll', placeholder: true },
    { label: 'Pengaturan Pajak', route: '/compensation-benefit/pengaturan-pajak', placeholder: true },
    { label: 'Konfigurasi Payroll', route: '/compensation-benefit/konfigurasi-payroll' },
  ] },
  { label: 'Finance', icon: Scale, expandable: true },
  { label: 'Rekrutmen', icon: MonitorUp, children: [
    { label: 'Proses Rekrutmen', route: '/rekrutmen/proses', placeholder: true },
    { label: 'Tahapan Rekrutmen', route: '/rekrutmen/tahapan', placeholder: true },
    { label: 'Manajemen Kandidat', route: '/manajemen-kandidat' },
  ] },
  { label: 'LMS', icon: GraduationCap },
  { label: 'Konfigurasi Perusahaan', icon: Building2, children: [
    { label: 'Struktur Organisasi', route: '/konfigurasi-perusahaan/struktur-organisasi', placeholder: true },
    { label: 'Pengaturan Jabatan', route: '/konfigurasi-perusahaan/pengaturan-jabatan', placeholder: true },
    { label: 'Struktur Level', route: '/konfigurasi-perusahaan/struktur-level', placeholder: true },
    { label: 'Pengumuman', route: '/konfigurasi-perusahaan/pengumuman', placeholder: true },
    { label: 'Pengaturan Perusahaan', route: '/konfigurasi-perusahaan/pengaturan', placeholder: true },
    { label: 'Area', route: '/area' },
  ] },
  { label: 'Master Data', icon: Database, children: [
    { label: 'Master Form', route: '/master-data/master-form?tab=quiz' },
    { label: 'Master Posisi Pekerjaan', route: '/master-data/master-posisi-pekerjaan' },
    { label: 'Master Dokumen', route: '/master-data/master-dokumen', placeholder: true },
    { label: 'Master LMS', route: '/master-data/master-lms', placeholder: true },
  ] },
  { label: 'Pengaturan', icon: Settings2, children: [
    { label: 'Akses Pengguna', route: '/pengaturan/akses-pengguna', placeholder: true },
    { label: 'Konfigurasi Persetujuan', route: '/pengaturan/persetujuan', placeholder: true },
    { label: 'Konfigurasi Kehadiran', route: '/pengaturan/kehadiran', placeholder: true },
    { label: 'Formulir Tambahan', route: '/pengaturan/kehadiran/formulir-tambahan' },
    { label: 'Konfigurasi Pemberitahuan', route: '/pengaturan/pemberitahuan', placeholder: true },
    { label: 'Mobile App', route: '/pengaturan/mobile-app' },
  ] },
]

export const getSidebarNavigationMatch = (path: string) => {
  if (path === '/manajemen-manpower/karyawan-nonaktif') {
    return { label: 'Daftar Karyawan', route: '/manajemen-manpower/daftar-karyawan', parentLabel: 'Administrasi Karyawan', placeholder: true }
  }
  for (const section of sidebarNavigation) {
    if (section.route && (path === section.route || path.startsWith(`${section.route}/`))) return { label: section.label, parentLabel: section.label, route: section.route, placeholder: section.placeholder ?? false }
    for (const entry of section.children ?? []) {
      const routePath = entry.route?.split('?')[0]
      if (routePath && (path === routePath || path.startsWith(`${routePath}/`))) return { ...entry, parentLabel: section.label }
    }
  }
  return null
}

export const getSidebarNavigationIcon = (path: string): LucideIcon | undefined => {
  if (path === '/manajemen-manpower/karyawan-nonaktif') return sidebarNavigation.find((section) => section.label === 'Administrasi Karyawan')?.icon
  for (const section of sidebarNavigation) {
    if (section.route && (path === section.route || path.startsWith(`${section.route}/`))) return section.icon
    if ((section.children ?? []).some((entry) => {
      const routePath = entry.route?.split('?')[0]
      return routePath && (path === routePath || path.startsWith(`${routePath}/`))
    })) return section.icon
  }
  return undefined
}

export const getSidebarNavigationRoute = (label: string) => sidebarNavigation.flatMap((section) => [section, ...(section.children ?? [])]).find((entry) => entry.label === label)?.route

export type WorkspaceTab = { id: string; route: string; title: string; icon?: LucideIcon }

export function WorkspaceTabs({ tabs, activeTabId, notice, onActivate, onClose }: {
  tabs: WorkspaceTab[]
  activeTabId: string
  notice?: string
  onActivate: (tabId: string) => void
  onClose: (tabId: string) => void
}) {
  const tooltipTimer = useRef<number | null>(null)
  const [tooltip, setTooltip] = useState<{ tabId: string; title: string; left: number; top: number; width: number } | null>(null)
  useEffect(() => () => {
    if (tooltipTimer.current !== null) window.clearTimeout(tooltipTimer.current)
  }, [])
  const clearTabTooltip = () => {
    if (tooltipTimer.current !== null) window.clearTimeout(tooltipTimer.current)
    tooltipTimer.current = null
    setTooltip(null)
  }
  useEffect(() => {
    if (tooltipTimer.current !== null) window.clearTimeout(tooltipTimer.current)
    tooltipTimer.current = null
    setTooltip(null)
  }, [activeTabId])
  const scheduleTabTooltip = (event: React.PointerEvent<HTMLDivElement>, tab: WorkspaceTab) => {
    clearTabTooltip()
    if (event.pointerType === 'touch') return
    const slot = event.currentTarget
    tooltipTimer.current = window.setTimeout(() => {
      const label = slot.querySelector<HTMLElement>('.workspace-tab > span')
      if (!label || label.scrollWidth <= label.clientWidth + 1 || !slot.isConnected) return
      const rect = slot.getBoundingClientRect()
      const width = Math.min(300, Math.max(0, window.innerWidth - 24))
      const left = Math.max(12, Math.min(rect.left, window.innerWidth - width - 12))
      setTooltip({ tabId: tab.id, title: tab.title, left, top: rect.bottom + 6, width })
    }, 320)
  }
  return <div className="workspace-tabs-row"><div className="workspace-tabs-scroll" role="tablist" aria-label="Halaman yang terbuka">
    {tabs.map((tab) => { const Icon = tab.icon; const isActive = tab.id === activeTabId; return <div className={`workspace-tab-slot${isActive ? ' is-active' : ''}`} key={tab.id} role="presentation" onPointerEnter={(event) => { if (!isActive) scheduleTabTooltip(event, tab) }} onPointerLeave={clearTabTooltip} onClick={() => onActivate(tab.id)}>
      <div className="workspace-tab-card">
        <button id={`workspace-tab-${tab.id}`} type="button" className="workspace-tab" role="tab" tabIndex={0} aria-label={tab.title} aria-selected={isActive} aria-controls={`workspace-tab-panel-${tab.id}`} aria-describedby={tooltip?.tabId === tab.id ? `workspace-tab-tooltip-${tab.id}` : undefined}>{Icon && <Icon className="workspace-tab-icon" size={14} aria-hidden="true" />}<span>{tab.title}</span></button>
        <button type="button" className="workspace-tab-close" aria-label={`Tutup tab ${tab.title}`} title={`Tutup ${tab.title}`} onClick={(event) => { event.stopPropagation(); onClose(tab.id) }}><X size={14} aria-hidden="true" /></button>
      </div>
    </div>})}
  </div>{notice && <span className="workspace-tabs-notice" role="status">{notice}</span>}{tooltip && createPortal(<div id={`workspace-tab-tooltip-${tooltip.tabId}`} className="workspace-tab-tooltip" role="tooltip" style={{ left: tooltip.left, top: tooltip.top, maxWidth: tooltip.width }}>{tooltip.title}</div>, document.body)}</div>
}

export const demoCurrentActor = { name: 'Cinthya Ruhanto', role: 'Client' as const, permissions: ['performance:manage'] as const }

type SidebarProps = {
  activeItem?: string
  onNavigate?: (label: string) => void
}

const sidebarCollapsedKey = 'fixwork-sidebar-collapsed'
const readSidebarCollapsed = () => {
  try {
    const saved = window.sessionStorage.getItem(sidebarCollapsedKey)
    return saved === 'true' ? true : saved === 'false' ? false : window.matchMedia('(max-width: 900px)').matches
  } catch {
    return typeof window !== 'undefined' && window.matchMedia('(max-width: 900px)').matches
  }
}

function SidebarFloatingMenu({ section, activeItem, anchorRef, onSelect, onClose }: { section: SidebarNavigationSection & { children: SidebarNavigationEntry[] }; activeItem: string; anchorRef: React.RefObject<HTMLButtonElement | null>; onSelect: (label: string) => void; onClose: () => void }) {
  const firstItemRef = useRef<HTMLButtonElement>(null)
  useEffect(() => { firstItemRef.current?.focus() }, [])
  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      onClose()
      anchorRef.current?.focus()
      return
    }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
    const items = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="menuitem"]'))
    if (!items.length) return
    event.preventDefault()
    const currentIndex = items.indexOf(document.activeElement as HTMLButtonElement)
    const nextIndex = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (currentIndex + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length
    items[nextIndex]?.focus()
  }
  return <div className="sidebar-flyout-menu" role="menu" aria-label={`${section.label} submenu`} onKeyDown={handleKeyDown}>
    <span className="sidebar-flyout-heading">{section.label}</span>
    <div className="sidebar-flyout-items">{section.children.map((entry, index) => <button ref={index === 0 ? firstItemRef : undefined} type="button" role="menuitem" className={`subnav-item sidebar-flyout-item ${activeItem === entry.label ? 'subnav-current' : ''}`} aria-current={activeItem === entry.label ? 'page' : undefined} key={entry.label} onClick={() => { onSelect(entry.label); onClose() }}><span className="subnav-indicator" />{entry.label}</button>)}</div>
  </div>
}

function SidebarMenuButton({ label, icon: Icon, active, pageCurrent = active, expandable, collapsed, tooltipEnabled = true, expanded, controls, onClick }: { label: string; icon: LucideIcon; active: boolean; pageCurrent?: boolean; expandable?: boolean; collapsed: boolean; tooltipEnabled?: boolean; expanded?: boolean; controls?: string; onClick: (event: React.MouseEvent<HTMLButtonElement>) => void }) {
  const buttonRef = useRef<HTMLButtonElement>(null)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [tooltipPosition, setTooltipPosition] = useState<{ left: number; top: number } | null>(null)
  const tooltipVisible = collapsed && tooltipEnabled && (hovered || focused)
  const { rendered: tooltipLabel, visible: tooltipIsVisible } = usePresence(tooltipVisible ? label : null, motionDuration.popover)
  const tooltipId = `sidebar-tooltip-${label.toLocaleLowerCase('id-ID').replace(/[^a-z0-9]+/g, '-')}`
  const updateTooltipPosition = () => {
    const rect = buttonRef.current?.getBoundingClientRect()
    if (rect) setTooltipPosition({ left: rect.right + 9, top: rect.top + rect.height / 2 })
  }
  useEffect(() => {
    if (!tooltipVisible) return
    updateTooltipPosition()
    window.addEventListener('resize', updateTooltipPosition)
    document.addEventListener('scroll', updateTooltipPosition, true)
    return () => { window.removeEventListener('resize', updateTooltipPosition); document.removeEventListener('scroll', updateTooltipPosition, true) }
  }, [tooltipVisible])
  return <>
    <button ref={buttonRef} type="button" className={`nav-item ${active ? 'nav-current' : ''}`} title={collapsed ? undefined : label} aria-label={label} aria-describedby={tooltipVisible ? tooltipId : undefined} aria-current={pageCurrent ? 'page' : undefined} aria-expanded={expandable ? expanded : undefined} aria-controls={controls} onClick={onClick} onPointerEnter={(event) => { if (collapsed && event.pointerType !== 'touch') { updateTooltipPosition(); setHovered(true) } }} onPointerLeave={() => setHovered(false)} onFocus={() => { if (collapsed) { updateTooltipPosition(); setFocused(true) } }} onBlur={() => setFocused(false)}>
      <Icon size={19} strokeWidth={1.9} /><span>{label}</span>{expandable && <ChevronDown size={16} className="nav-chevron" />}
    </button>
    {collapsed && tooltipEnabled && tooltipLabel && tooltipPosition && createPortal(<span id={tooltipId} role="tooltip" className="sidebar-leaf-tooltip" data-visible={tooltipIsVisible} style={tooltipPosition}>{tooltipLabel}</span>, document.body)}
  </>
}

export function Sidebar({ activeItem: controlledActiveItem, onNavigate }: SidebarProps) {
  const [openSection, setOpenSection] = useState<string | null>(null)
  const [collapsedOpenSection, setCollapsedOpenSection] = useState<string | null>(null)
  const [localActiveItem, setLocalActiveItem] = useState('Purchase Order')
  const [collapsed, setCollapsed] = useState(readSidebarCollapsed)
  const [smallViewport, setSmallViewport] = useState(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 650px)').matches)
  const collapsedMenuAnchor = useRef<HTMLButtonElement>(null)
  const activeItem = controlledActiveItem ?? localActiveItem
  const selectItem = (label: string) => { setCollapsedOpenSection(null); setLocalActiveItem(label); onNavigate?.(label); if (smallViewport) setCollapsed(true) }
  const activeSection = sidebarNavigation.find((section) => section.children?.some((entry) => entry.label === activeItem))?.label
  const collapsedFlyoutSection = collapsed ? sidebarNavigation.find((section) => section.label === collapsedOpenSection && section.children?.length) as (SidebarNavigationSection & { children: SidebarNavigationEntry[] }) | undefined : undefined
  useEffect(() => { if (activeSection) setOpenSection(activeSection) }, [activeSection, activeItem])
  useEffect(() => {
    try { window.sessionStorage.setItem(sidebarCollapsedKey, String(collapsed)) } catch { /* Session storage may be unavailable in restricted browser contexts. */ }
  }, [collapsed])
  useEffect(() => {
    const media = window.matchMedia('(max-width: 650px)')
    const update = () => setSmallViewport(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  const toggleSection = (label: string) => {
    if (collapsed) {
      setCollapsedOpenSection((current) => current === label ? null : label)
      return
    }
    setCollapsedOpenSection(null)
    setOpenSection((current) => current === label ? null : label)
  }
  return <>
    {smallViewport && !collapsed && <button type="button" className="sidebar-backdrop" aria-label="Tutup navigasi" onClick={() => setCollapsed(true)} />}
    <aside className="sidebar" data-collapsed={collapsed} data-mobile={smallViewport}>
      <div className="brand">
        {!collapsed && <img src={fixworkLogo} alt="FixWork" />}
        <Button variant="icon" className="sidebar-toggle" aria-label={collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'} aria-expanded={!collapsed} aria-controls="primary-sidebar-navigation" title={collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'} onClick={() => { setCollapsedOpenSection(null); setCollapsed((current) => !current) }}>
          {collapsed ? <PanelLeftOpen size={19} strokeWidth={1.9} /> : <PanelLeftClose size={19} strokeWidth={1.9} />}
        </Button>
      </div>
      <nav className="sidebar-nav" id="primary-sidebar-navigation" aria-label="Navigasi utama">
    {sidebarNavigation.map(({ label, icon: Icon, expandable, children }) => {
      const expanded = openSection === label
      const current = activeItem === label || Boolean(children?.some((entry) => entry.label === activeItem)) || collapsedOpenSection === label
      if (children?.length) { const subnavId = `subnav-${children[0].label.toLocaleLowerCase('id-ID').replace(/[^a-z0-9]+/g, '-')}`; const flyoutId = `collapsed-${subnavId}`; return <div className={`nav-group ${current ? 'has-current' : ''}`} key={label}><SidebarMenuButton label={label} icon={Icon} active={current} pageCurrent={activeItem === label} expandable={true} collapsed={collapsed} tooltipEnabled={collapsedOpenSection !== label} expanded={collapsed ? collapsedOpenSection === label : expanded} controls={collapsed ? flyoutId : subnavId} onClick={(event) => { if (collapsed) collapsedMenuAnchor.current = event.currentTarget; toggleSection(label) }} /><div className={`subnav-list ${expanded ? 'is-open' : 'is-collapsed'}`} id={subnavId} aria-hidden={!expanded}>{children.map((entry) => <button type="button" title={entry.label} className={`subnav-item ${activeItem === entry.label ? 'subnav-current' : ''}`} aria-current={activeItem === entry.label ? 'page' : undefined} tabIndex={expanded ? 0 : -1} onClick={() => selectItem(entry.label)} key={entry.label}><span className="subnav-indicator" />{entry.label}</button>)}</div></div> }
      return <SidebarMenuButton key={label} label={label} icon={Icon} active={activeItem === label} expandable={expandable} collapsed={collapsed} onClick={() => selectItem(label)} />
    })}
      </nav>
      {collapsedFlyoutSection && <ActionPopover key={collapsedFlyoutSection.label} anchorRef={collapsedMenuAnchor} label={`${collapsedFlyoutSection.label} submenu`} open onClose={() => setCollapsedOpenSection(null)} placement="right-start" className="sidebar-flyout-popover" id={`collapsed-subnav-${collapsedFlyoutSection.children[0].label.toLocaleLowerCase('id-ID').replace(/[^a-z0-9]+/g, '-')}`} content={<SidebarFloatingMenu section={collapsedFlyoutSection} activeItem={activeItem} anchorRef={collapsedMenuAnchor} onSelect={selectItem} onClose={() => setCollapsedOpenSection(null)} />} />}
    </aside>
  </>
}

type HeaderPanel = 'calendar' | 'notifications'

export function Topbar({ onBack, canGoBack, pageLabel = 'Permintaan PO' }: { onBack: () => void; canGoBack: boolean; pageLabel?: string }) {
  const [panel, setPanel] = useState<HeaderPanel | null>(null)
  const { rendered, visible } = usePresence(panel, motionDuration.popover)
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

  return <header className="topbar app-topbar"><div className="breadcrumb"><Button variant="icon" className="back-button" aria-label="Kembali" disabled={!canGoBack} onClick={onBack}><ArrowLeft size={22} /></Button><span className="sr-only">{pageLabel}</span></div>
    <div className="topbar-right" ref={popoverRef}>
      <Button variant="icon" active={panel === 'calendar'} aria-label="Kalender" aria-expanded={panel === 'calendar'} onClick={() => setPanel(panel === 'calendar' ? null : 'calendar')}><CalendarDays size={21} /></Button>
      <Button variant="icon" active={panel === 'notifications'} className="notification" aria-label="Notifikasi" aria-expanded={panel === 'notifications'} onClick={() => setPanel(panel === 'notifications' ? null : 'notifications')}><Bell size={21} /><i>3</i></Button>
      <span className="topbar-divider" /><div className="profile"><div className="profile-copy"><strong>{demoCurrentActor.name}</strong><small>Admin - B-Log</small></div><div className="profile-avatar">CR</div></div>
      {rendered && <div key={rendered} className="topbar-popover" data-visible={visible} role="region" aria-label={rendered === 'calendar' ? 'Agenda' : 'Notifikasi'}>{rendered === 'calendar' ? <><strong>Agenda hari ini</strong><small>{today}</small><div className="popover-item"><span className="popover-dot popover-dot-blue" /><span>Periksa kandidat yang siap onboarding</span></div></> : <><strong>Notifikasi</strong><div className="popover-item"><span className="popover-dot popover-dot-purple" /><span>Kandidat vendor baru dikirim melalui PO</span></div><div className="popover-item"><span className="popover-dot popover-dot-blue" /><span>Progres onboarding perlu diperiksa</span></div><div className="popover-item"><span className="popover-dot popover-dot-green" /><span>Kandidat siap untuk orientasi</span></div></>}</div>}
    </div>
  </header>
}
