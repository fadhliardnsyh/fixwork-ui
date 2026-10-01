import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, RefObject } from 'react'
import { CheckCircle2, ChevronDown, Search, X } from 'lucide-react'
import type { ApplicationStatus, Candidate, CandidateSource } from '../features/candidates/types'

type ButtonVariant = 'primary' | 'outline' | 'ghost' | 'icon' | 'link' | 'chip'
type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  active?: boolean
  children: ReactNode
}

export function Button({ variant = 'outline', active = false, className = '', children, ...props }: ButtonProps) {
  return <button className={`ui-button ui-button--${variant}${active ? ' is-active' : ''} ${className}`.trim()} type="button" {...props}>{children}</button>
}

export function Surface({ as: Tag = 'section', className = '', children }: { as?: 'section' | 'div'; className?: string; children: ReactNode }) {
  return <Tag className={`surface-card ${className}`.trim()}>{children}</Tag>
}

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & { className?: string; leading?: ReactNode; trailing?: ReactNode }

export function TextField({ className = '', leading, trailing, ...props }: TextFieldProps) {
  return <label className={`field-control field-control--text ${className}`.trim()}>{leading}{<input {...props} />}{trailing}</label>
}

export type SelectOption = { value: string; label: string }

export function SelectField({ className = '', value, options, onValueChange, ariaLabel }: { className?: string; value: string; options: SelectOption[]; onValueChange: (value: string) => void; ariaLabel: string }) {
  const [open, setOpen] = useState(false)
  const selectRef = useRef<HTMLDivElement>(null)
  const selected = options.find((option) => option.value === value)

  useEffect(() => {
    if (!open) return
    const closeOnOutsidePress = (event: MouseEvent) => { if (!selectRef.current?.contains(event.target as Node)) setOpen(false) }
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', closeOnOutsidePress)
    window.addEventListener('keydown', closeOnEscape)
    return () => { document.removeEventListener('mousedown', closeOnOutsidePress); window.removeEventListener('keydown', closeOnEscape) }
  }, [open])

  return <div className={`field-select ${open ? 'is-open' : ''} ${className}`.trim()} ref={selectRef}><button type="button" aria-label={ariaLabel} aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((current) => !current)}>{selected?.label ?? 'Pilih opsi'}<ChevronDown size={18} /></button>{open && <div className="field-select-menu" role="listbox" aria-label={ariaLabel}>{options.map((option) => <button type="button" role="option" aria-selected={option.value === value} className={option.value === value ? 'is-selected' : ''} key={option.value} onClick={() => { onValueChange(option.value); setOpen(false) }}>{option.label}</button>)}</div>}</div>
}

export function FormField({ label, className = '', children }: { label: ReactNode; className?: string; children: ReactNode }) {
  return <div className={`form-field ${className}`.trim()}><span className="form-field-label">{label}</span>{children}</div>
}

export type SegmentedTab<T extends string> = { value: T; label: string; count?: number }

export function SegmentedTabs<T extends string>({ value, onChange, options, ariaLabel, variant = 'standard' }: { value: T; onChange: (value: T) => void; options: SegmentedTab<T>[]; ariaLabel: string; variant?: 'standard' | 'pill' }) {
  return <div className={`segmented-tabs segmented-tabs--${variant}`} role="tablist" aria-label={ariaLabel}>
    {options.map((option) => <button type="button" role="tab" key={option.value} className={value === option.value ? 'is-active' : ''} aria-selected={value === option.value} onClick={() => onChange(option.value)}>{option.label}{option.count !== undefined && <span>{option.count}</span>}</button>)}
  </div>
}

export type ActionPopoverItem = {
  label: string
  icon?: ReactNode
  disabled?: boolean
  onSelect: () => void
}

export function ActionPopover({ anchorRef, actions, label, onClose }: { anchorRef: RefObject<HTMLElement | null>; actions: ActionPopoverItem[]; label: string; onClose: () => void }) {
  const menuRef = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState({ top: 72, left: Math.max(8, window.innerWidth - 208) })

  useLayoutEffect(() => {
    const updatePosition = () => {
      const anchor = anchorRef.current
      if (!anchor) return false
      const rect = anchor.getBoundingClientRect()
      const menuWidth = 200
      const menuHeight = actions.length * 38 + 12
      const left = Math.max(8, Math.min(window.innerWidth - menuWidth - 8, rect.right - menuWidth))
      const top = rect.bottom + 7 + menuHeight > window.innerHeight ? Math.max(8, rect.top - menuHeight - 7) : rect.bottom + 7
      setPosition({ top, left })
      return true
    }
    const positioned = updatePosition()
    const frame = positioned ? undefined : window.requestAnimationFrame(updatePosition)
    window.addEventListener('resize', updatePosition)
    document.addEventListener('scroll', updatePosition, true)
    return () => { if (frame) window.cancelAnimationFrame(frame); window.removeEventListener('resize', updatePosition); document.removeEventListener('scroll', updatePosition, true) }
  }, [actions.length, anchorRef])

  useEffect(() => {
    const closeOnOutsidePress = (event: MouseEvent) => {
      const target = event.target as Node
      if (!menuRef.current?.contains(target) && !anchorRef.current?.contains(target)) onClose()
    }
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    document.addEventListener('mousedown', closeOnOutsidePress)
    window.addEventListener('keydown', closeOnEscape)
    return () => { document.removeEventListener('mousedown', closeOnOutsidePress); window.removeEventListener('keydown', closeOnEscape) }
  }, [anchorRef, onClose])

  return createPortal(<div ref={menuRef} className="action-popover" style={position} role="menu" aria-label={label} onMouseDown={(event) => event.stopPropagation()}>
    {actions.map((action) => <button type="button" role="menuitem" disabled={action.disabled} key={action.label} onClick={() => { if (action.disabled) return; action.onSelect(); onClose() }}>{action.icon}{action.label}</button>)}
  </div>, document.body)
}

export function Avatar({ candidate, large = false }: { candidate: Candidate; large?: boolean }) {
  return <span className={`avatar avatar-${candidate.avatar}${large ? ' avatar-large' : ''}`} aria-hidden="true">{candidate.initials}</span>
}

export function SourceBadge({ source }: { source: CandidateSource }) {
  return <span className={`ui-badge ui-badge--${source === 'Vendor' ? 'vendor' : 'organic'}`}><span className="badge-dot" />{source}</span>
}

export function StatusBadge({ status }: { status: ApplicationStatus }) {
  const tone = status === 'Accepted' ? 'green' : status === 'Pending' ? 'amber' : status === 'Bank Data' ? 'blue' : 'pink'
  return <span className={`ui-badge ui-badge--${tone} status-badge`}><span className="badge-dot" />{status}</span>
}

export function SearchField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return <TextField className="search-field" leading={<Search size={19} />} trailing={value && <Button variant="icon" aria-label="Hapus pencarian" onClick={() => onChange('')}><X size={16} /></Button>} value={value} onChange={(event) => onChange(event.target.value)} placeholder="Cari nama, NIK, vendor, atau PO" aria-label="Cari kandidat" />
}

export function usePresence<T>(value: T | null, duration = 240) {
  const [rendered, setRendered] = useState<T | null>(value)
  const [visible, setVisible] = useState(Boolean(value))

  useEffect(() => {
    if (value !== null) {
      setRendered(value)
      const frame = window.requestAnimationFrame(() => setVisible(true))
      return () => window.cancelAnimationFrame(frame)
    }
    setVisible(false)
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const timeout = window.setTimeout(() => setRendered(null), reduceMotion ? 0 : duration)
    return () => window.clearTimeout(timeout)
  }, [value, duration])

  return { rendered, visible }
}

export type ToastMessage = { id: number; text: string }

export function Toast({ message, onClose }: { message: ToastMessage | null; onClose: () => void }) {
  const { rendered, visible } = usePresence(message, 220)
  if (!rendered) return null
  return <div key={rendered.id} className="toast" data-visible={visible} role="status"><CheckCircle2 size={18} /><span>{rendered.text}</span><Button variant="icon" onClick={onClose} aria-label="Tutup pesan"><X size={15} /></Button></div>
}
