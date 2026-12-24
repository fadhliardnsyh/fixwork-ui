import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { AriaRole, ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, RefObject, TextareaHTMLAttributes } from 'react'
import { Check, CheckCircle2, CircleCheck, ChevronDown, FileSearch, Minus, Search, X } from 'lucide-react'
import type { ApplicationStatus, Candidate, CandidateSource } from '../features/candidates/types'

/** Shared durations for the site's restrained interaction motion. */
export const motionDuration = { route: 220, tab: 180, modal: 200, modalExit: 180, popover: 150, toast: 200 } as const

let bodyScrollLockCount = 0
let bodyOverflowBeforeLock = ''

/** Ref-counted body scroll lock so overlapping dialogs cannot leave the page stuck. */
export function useBodyScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return
    if (bodyScrollLockCount === 0) {
      bodyOverflowBeforeLock = document.body.style.overflow
      document.body.style.overflow = 'hidden'
    }
    bodyScrollLockCount += 1
    return () => {
      bodyScrollLockCount = Math.max(0, bodyScrollLockCount - 1)
      if (bodyScrollLockCount === 0) {
        document.body.style.overflow = bodyOverflowBeforeLock
        bodyOverflowBeforeLock = ''
      }
    }
  }, [locked])
}

type ButtonVariant = 'primary' | 'outline' | 'ghost' | 'icon' | 'link' | 'chip'
type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  active?: boolean
  children: ReactNode
}

export function Button({ variant = 'outline', active = false, className = '', children, ...props }: ButtonProps) {
  return <button className={`ui-button ui-button--${variant}${active ? ' is-active' : ''} ${className}`.trim()} type="button" {...props}>{children}</button>
}

type DialogModalProps = {
  title: string
  subtitle?: ReactNode
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  className?: string
  closeLabel?: string
}

/** Shared FixWork modal shell with viewport-safe sizing, focus management, and standard header/footer styling. */
export function DialogModal({ title, subtitle, onClose, children, footer, className = '', closeLabel = 'Tutup dialog' }: DialogModalProps) {
  const dialogRef = useRef<HTMLElement>(null)
  const titleId = useId()
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useBodyScrollLock(true)

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const dialog = dialogRef.current
    const focusable = () => Array.from(dialog?.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])') ?? [])
    dialog?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); closeRef.current(); return }
      if (event.key !== 'Tab') return
      const items = focusable()
      if (!items.length) { event.preventDefault(); dialog?.focus(); return }
      if (event.shiftKey && document.activeElement === items[0]) { event.preventDefault(); items[items.length - 1].focus() }
      else if (!event.shiftKey && document.activeElement === items[items.length - 1]) { event.preventDefault(); items[0].focus() }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      if (previousFocus?.isConnected) previousFocus.focus()
    }
  }, [])

  return createPortal(<div className="onboarding-modal-backdrop employee-directory-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <section ref={dialogRef} tabIndex={-1} className={`onboarding-modal employee-directory-modal ${className}`.trim()} role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <header className="onboarding-modal-header"><div className="dialog-modal-heading"><h2 id={titleId}>{title}</h2>{subtitle && <p>{subtitle}</p>}</div><Button variant="icon" onClick={onClose} aria-label={closeLabel}><X size={19} /></Button></header>
      {children}
      {footer}
    </section>
  </div>, document.body)
}

type ProgressStepperProps = { steps: readonly { id?: string; label: string }[]; currentStep: number; ariaLabel: string }

/** Shared horizontal progress indicator for multi-step FixWork workflows. */
export function ProgressStepper({ steps, currentStep, ariaLabel }: ProgressStepperProps) {
  return <nav className="progress-stepper" aria-label={ariaLabel}><ol>{steps.map((step, index) => {
    const number = index + 1
    const state = number < currentStep ? 'complete' : number === currentStep ? 'current' : 'upcoming'
    return <li key={step.id ?? step.label} className={`progress-stepper__item is-${state}`} aria-current={state === 'current' ? 'step' : undefined}>
      <span className="progress-stepper__indicator" aria-hidden="true">{state === 'complete' ? <Check size={13} strokeWidth={3} /> : null}</span>
      <span className="progress-stepper__label">{step.label}</span>
    </li>
  })}</ol></nav>
}

export function Surface({ as: Tag = 'section', className = '', role, children }: { as?: 'section' | 'div'; className?: string; role?: AriaRole; children: ReactNode }) {
  return <Tag className={`surface-card ${className}`.trim()} role={role}>{children}</Tag>
}

export function EmptyState({ title, text, icon = <FileSearch size={27} strokeWidth={1.9} />, className = '', asTableRow = false, colSpan = 1, action }: { title: string; text: string; icon?: ReactNode; className?: string; asTableRow?: boolean; colSpan?: number; action?: ReactNode }) {
  const content = <div className={`empty-state ${className}`.trim()} role="status"><span className="empty-state-icon" aria-hidden="true">{icon}</span><strong>{title}</strong><p>{text}</p>{action && <div className="empty-state-action">{action}</div>}</div>
  return asTableRow ? <tr className="empty-state-row"><td colSpan={colSpan}>{content}</td></tr> : content
}

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & { className?: string; leading?: ReactNode; trailing?: ReactNode; inputRef?: RefObject<HTMLInputElement | null> }

export function TextField({ className = '', leading, trailing, inputRef, ...props }: TextFieldProps) {
  const invalid = props['aria-invalid'] === true || props['aria-invalid'] === 'true'
  return <label className={`field-control field-control--text ${invalid ? 'is-invalid' : ''} ${className}`.trim()}>{leading}{<input ref={inputRef} {...props} />}{trailing}</label>
}

type TextAreaFieldProps = TextareaHTMLAttributes<HTMLTextAreaElement> & { className?: string }

/** Shared multiline field treatment for forms using the Fixwork control styles. */
export function TextAreaField({ className = '', ...props }: TextAreaFieldProps) {
  const invalid = props['aria-invalid'] === true || props['aria-invalid'] === 'true'
  return <textarea className={`field-textarea ${invalid ? 'is-invalid' : ''} ${className}`.trim()} {...props} />
}

type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  className?: string
  indeterminate?: boolean
  label?: ReactNode
}

/** Native checkbox behavior with a shared Fixwork visual treatment. */
export function Checkbox({ className = '', indeterminate = false, label, ...props }: CheckboxProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  useLayoutEffect(() => {
    if (inputRef.current) inputRef.current.indeterminate = indeterminate
  }, [indeterminate])
  return <label className={`ui-checkbox${props.disabled ? ' is-disabled' : ''} ${className}`.trim()}>
    <input {...props} ref={inputRef} type="checkbox" aria-checked={indeterminate ? 'mixed' : props['aria-checked']} />
    <span className="ui-checkbox-visual" aria-hidden="true"><Check className="ui-checkbox-check" size={13} strokeWidth={3} /><Minus className="ui-checkbox-mixed" size={13} strokeWidth={3} /></span>
    {label && <span className="sr-only">{label}</span>}
  </label>
}

export type RadioOption = { value: string; label: string }

/** Native, accessible radio group with the shared FixWork form treatment. */
export function RadioGroup({ name, legend, value, options, onValueChange, className = '', required = false }: { name: string; legend: ReactNode; value: string; options: RadioOption[]; onValueChange: (value: string) => void; className?: string; required?: boolean }) {
  return <fieldset className={`ui-radio-group ${className}`.trim()} role="radiogroup" aria-required={required || undefined}>
    <legend>{legend}</legend>
    <div className="ui-radio-options">{options.map((option) => <label className="ui-radio-option" key={option.value}>
      <input type="radio" name={name} value={option.value} checked={value === option.value} required={required} onChange={() => onValueChange(option.value)} />
      <span>{option.label}</span>
    </label>)}</div>
  </fieldset>
}

type ConfirmationDialogProps = {
  title: ReactNode
  description: ReactNode
  icon?: ReactNode | null
  confirmLabel: ReactNode
  cancelLabel?: string
  actionTone?: 'primary' | 'destructive' | 'warning'
  onConfirm: () => void
  onCancel: () => void
  onClose?: () => void
  submitting?: boolean
  confirmDisabled?: boolean
  error?: string
  errorId?: string
  children?: ReactNode
  className?: string
  suspended?: boolean
}

/** Shared accessible confirmation layout; the owning modal controls its overlay and exit presence. */
export function ConfirmationDialog({ title, description, icon = <CircleCheck size={30} />, confirmLabel, cancelLabel = 'Batalkan', actionTone = 'primary', onConfirm, onCancel, onClose, submitting = false, confirmDisabled = false, error, errorId, children, className = '', suspended = false }: ConfirmationDialogProps) {
  const dialogRef = useRef<HTMLElement>(null)
  const titleId = useId()
  const descriptionId = useId()
  const generatedErrorId = useId()
  const cancelRef = useRef(onCancel)
  const suspendedRef = useRef(suspended)
  const submittingRef = useRef(submitting)
  cancelRef.current = onCancel
  suspendedRef.current = suspended
  submittingRef.current = submitting

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const focusable = () => Array.from(dialog.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'))
    if (!suspendedRef.current) (dialog.querySelector<HTMLElement>('.confirmation-dialog-cancel') ?? focusable()[0] ?? dialog).focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (suspendedRef.current) return
      if (event.key === 'Escape') {
        event.preventDefault()
        if (!submittingRef.current) cancelRef.current()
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
      if (previousFocus?.isConnected) previousFocus.focus()
    }
  }, [])

  useEffect(() => {
    if (suspended || !dialogRef.current) return
    (dialogRef.current.querySelector<HTMLElement>('.confirmation-dialog-cancel') ?? dialogRef.current).focus()
  }, [suspended])

  return <section ref={dialogRef} tabIndex={-1} className={`confirmation-dialog confirmation-dialog--${actionTone}${onClose ? ' confirmation-dialog--with-close' : ''} ${className}`.trim()} role="alertdialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={descriptionId} onMouseDown={(event) => event.stopPropagation()}>
    {onClose && <header className="confirmation-dialog-header"><div><h2 id={titleId}>{title}</h2><p id={descriptionId}>{description}</p></div><Button variant="icon" className="confirmation-dialog-close" aria-label="Tutup dialog" onClick={onClose} disabled={submitting}><X size={19} /></Button></header>}
    <div className="confirmation-dialog-content">
      {icon && <span className="confirmation-dialog-icon" aria-hidden="true">{icon}</span>}
      {!onClose && <><h2 id={titleId}>{title}</h2><p id={descriptionId}>{description}</p></>}
      {children}
      {error && <p id={errorId ?? generatedErrorId} className="confirmation-dialog-error" role="alert">{error}</p>}
    </div>
    <footer className="confirmation-dialog-footer action-footer">
      <Button variant="outline" className="confirmation-dialog-cancel" onClick={onCancel} disabled={submitting}>{cancelLabel}</Button>
      <Button variant="primary" className="confirmation-dialog-confirm" onClick={onConfirm} disabled={submitting || confirmDisabled}>{confirmLabel}</Button>
    </footer>
  </section>
}

export type SelectOption = { value: string; label: string; description?: string; searchText?: string; disabled?: boolean }

export function SelectField({ className = '', value, options, onValueChange, ariaLabel, disabled = false, invalid = false, ariaDescribedBy, searchable = false, searchPlaceholder, clearable = false, placeholder = 'Pilih opsi', floating = false, avoidTopSelector, avoidBottomSelector, maxMenuHeight = 360, menuZIndex = 1000 }: { className?: string; value: string; options: SelectOption[]; onValueChange: (value: string) => void; ariaLabel: string; disabled?: boolean; invalid?: boolean; ariaDescribedBy?: string; searchable?: boolean; searchPlaceholder?: string; clearable?: boolean; placeholder?: string; floating?: boolean; avoidTopSelector?: string; avoidBottomSelector?: string; maxMenuHeight?: number; menuZIndex?: number }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const selectRef = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([])
  const [menuPosition, setMenuPosition] = useState<{ top: number; left: number; width: number; maxHeight: number } | null>(null)
  const listboxId = useId()
  const { rendered: menuRendered, visible: menuVisible } = usePresence(open ? true : null, motionDuration.popover)
  const selected = options.find((option) => option.value === value)
  const hasSelection = Boolean(value) && Boolean(selected)
  const filteredOptions = searchable ? options.filter((option) => `${option.label} ${option.description ?? ''} ${option.searchText ?? ''}`.toLocaleLowerCase('id-ID').includes(query.trim().toLocaleLowerCase('id-ID'))) : options

  const openMenu = () => {
    if (disabled) return
    setQuery('')
    const selectedIndex = options.findIndex((option) => option.value === value)
    setActiveIndex(Math.max(0, selectedIndex))
    setOpen(true)
  }
  const closeMenu = (restoreFocus = false) => {
    setOpen(false)
    setQuery('')
    setActiveIndex(0)
    setMenuPosition(null)
    if (restoreFocus) window.requestAnimationFrame(() => triggerRef.current?.focus())
  }
  const chooseOption = (option: SelectOption) => {
    onValueChange(option.value)
    closeMenu(true)
  }

  useEffect(() => {
    if (!open || !menuRendered) return
    const frame = window.requestAnimationFrame(() => {
      if (searchable) searchRef.current?.focus()
      else optionRefs.current[activeIndex]?.focus()
    })
    return () => window.cancelAnimationFrame(frame)
  }, [open, searchable, menuRendered])

  useEffect(() => {
    setActiveIndex((current) => Math.min(current, Math.max(0, filteredOptions.length - 1)))
  }, [filteredOptions.length])

  useEffect(() => {
    if (!open) return
    const closeOnOutsidePress = (event: MouseEvent) => { const target = event.target as Node; if (!selectRef.current?.contains(target) && !menuRef.current?.contains(target)) closeMenu() }
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.stopPropagation(); closeMenu(true) } }
    document.addEventListener('mousedown', closeOnOutsidePress)
    document.addEventListener('keydown', closeOnEscape, true)
    return () => { document.removeEventListener('mousedown', closeOnOutsidePress); document.removeEventListener('keydown', closeOnEscape, true) }
  }, [open])

  const updateFloatingMenuPosition = () => {
    const anchor = triggerRef.current
    if (!anchor) return
    const rect = anchor.getBoundingClientRect()
    const gutter = 12
    const topOverlay = avoidTopSelector ? document.querySelector<HTMLElement>(avoidTopSelector) : null
    const topOverlayRect = topOverlay?.getBoundingClientRect()
    const visibleTop = topOverlayRect && topOverlayRect.top < window.innerHeight && topOverlayRect.bottom > 0
      ? Math.min(window.innerHeight - gutter, topOverlayRect.bottom + gutter)
      : gutter
    const footer = avoidBottomSelector ? document.querySelector<HTMLElement>(avoidBottomSelector) : null
    const footerRect = footer?.getBoundingClientRect()
    const visibleBottom = footerRect && footerRect.top < window.innerHeight && footerRect.bottom > 0 ? Math.min(window.innerHeight - gutter, footerRect.top - gutter) : window.innerHeight - gutter
    const below = Math.max(0, visibleBottom - rect.bottom - 6)
    const above = Math.max(0, rect.top - visibleTop - 6)
    const placeAbove = below < 220 && above > below
    const availableHeight = placeAbove ? above : below
    const maxHeight = Math.max(0, Math.min(maxMenuHeight, availableHeight))
    const menuWidth = Math.min(rect.width, window.innerWidth - gutter * 2)
    setMenuPosition({ top: placeAbove ? Math.max(visibleTop, rect.top - maxHeight - 6) : rect.bottom + 6, left: Math.max(gutter, Math.min(rect.left, window.innerWidth - menuWidth - gutter)), width: menuWidth, maxHeight })
  }

  useLayoutEffect(() => {
    if (!floating || !open || !menuRendered) return
    updateFloatingMenuPosition()
    const reposition = () => updateFloatingMenuPosition()
    window.addEventListener('resize', reposition)
    window.addEventListener('scroll', reposition, true)
    return () => { window.removeEventListener('resize', reposition); window.removeEventListener('scroll', reposition, true) }
  }, [floating, open, menuRendered, maxMenuHeight, avoidTopSelector, avoidBottomSelector])

  const moveActive = (nextIndex: number, focusOption = false) => {
    const clamped = Math.max(0, Math.min(filteredOptions.length - 1, nextIndex))
    setActiveIndex(clamped)
    window.requestAnimationFrame(() => {
      const activeOption = optionRefs.current[clamped]
      activeOption?.scrollIntoView({ block: 'nearest' })
      if (focusOption && !searchable) activeOption?.focus()
    })
  }

  return <div className={`field-select ${hasSelection ? 'has-value' : 'is-placeholder'} ${open ? 'is-open' : ''} ${disabled ? 'is-disabled' : ''} ${invalid ? 'is-invalid' : ''} ${clearable ? 'is-clearable' : ''} ${className}`.trim()} ref={selectRef}>
    <button ref={triggerRef} type="button" aria-label={ariaLabel} aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? listboxId : undefined} aria-invalid={invalid || undefined} aria-describedby={ariaDescribedBy} disabled={disabled} onClick={() => open ? closeMenu() : openMenu()} onKeyDown={(event) => {
      if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') { event.preventDefault(); if (!open) openMenu(); else if (searchable) searchRef.current?.focus() }
      else if (event.key === 'ArrowUp' && !open) { event.preventDefault(); openMenu() }
    }}>{selected?.label ?? placeholder}<ChevronDown size={18} /></button>
    {clearable && hasSelection && <Button variant="icon" className="field-select-clear" aria-label={`Hapus pilihan ${ariaLabel.toLocaleLowerCase('id-ID')}`} onClick={(event) => { event.stopPropagation(); onValueChange(''); closeMenu() }}><X size={14} /></Button>}
    {menuRendered && (!floating || menuPosition) && (floating ? createPortal(<div ref={menuRef} className={`field-select-menu field-select-menu--floating ${className.includes('assessment-employee-select') ? 'assessment-employee-select-menu' : ''}`} data-visible={menuVisible} style={{ position: 'fixed', top: menuPosition?.top ?? -10000, left: menuPosition?.left ?? 0, width: menuPosition?.width ?? 0, maxHeight: menuPosition?.maxHeight ?? maxMenuHeight, zIndex: menuZIndex, visibility: menuPosition ? 'visible' : 'hidden' }}>
      {searchable && <TextField className="field-select-search" leading={<Search size={15} aria-hidden="true" />} inputRef={searchRef} value={query} onChange={(event) => { setQuery(event.target.value); setActiveIndex(0) }} placeholder={searchPlaceholder ?? `Cari ${ariaLabel.toLocaleLowerCase('id-ID')}`} aria-label={`Cari opsi ${ariaLabel.toLocaleLowerCase('id-ID')}`} role="combobox" aria-autocomplete="list" aria-expanded={open} aria-controls={listboxId} aria-activedescendant={filteredOptions.length ? `${listboxId}-option-${activeIndex}` : undefined} onKeyDown={(event) => {
        if (event.key === 'ArrowDown') { event.preventDefault(); moveActive(activeIndex + 1) }
        else if (event.key === 'ArrowUp') { event.preventDefault(); moveActive(activeIndex - 1) }
        else if (event.key === 'Enter' && filteredOptions[activeIndex]) { event.preventDefault(); chooseOption(filteredOptions[activeIndex]) }
        else if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeMenu(true) }
      }} />}
      <div id={listboxId} role="listbox" aria-label={ariaLabel} aria-activedescendant={searchable && filteredOptions.length ? `${listboxId}-option-${activeIndex}` : undefined} className="field-select-options">
        {filteredOptions.map((option, index) => <button ref={(element) => { optionRefs.current[index] = element }} id={`${listboxId}-option-${index}`} type="button" role="option" aria-selected={option.value === value} className={`${option.value === value ? 'is-selected' : ''}${index === activeIndex ? ' is-active' : ''}`} key={option.value} tabIndex={searchable ? -1 : 0} onFocus={() => setActiveIndex(index)} onKeyDown={(event) => {
          if (event.key === 'ArrowDown') { event.preventDefault(); moveActive(index + 1, true) }
          else if (event.key === 'ArrowUp') { event.preventDefault(); moveActive(index - 1, true) }
          else if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeMenu(true) }
        }} onClick={() => { if (menuVisible) chooseOption(option) }}><span className="field-select-option-copy"><strong>{option.label}</strong>{option.description && <small>{option.description}</small>}</span></button>)}
        {!filteredOptions.length && <div className="field-select-empty" role="status">Tidak ada opsi yang cocok.</div>}
      </div>
    </div>, document.body) : <div ref={menuRef} className="field-select-menu" data-visible={menuVisible}>
      {searchable && <TextField className="field-select-search" leading={<Search size={15} aria-hidden="true" />} inputRef={searchRef} value={query} onChange={(event) => { setQuery(event.target.value); setActiveIndex(0) }} placeholder={searchPlaceholder ?? `Cari ${ariaLabel.toLocaleLowerCase('id-ID')}`} aria-label={`Cari opsi ${ariaLabel.toLocaleLowerCase('id-ID')}`} role="combobox" aria-autocomplete="list" aria-expanded={open} aria-controls={listboxId} aria-activedescendant={filteredOptions.length ? `${listboxId}-option-${activeIndex}` : undefined} onKeyDown={(event) => {
        if (event.key === 'ArrowDown') { event.preventDefault(); moveActive(activeIndex + 1) }
        else if (event.key === 'ArrowUp') { event.preventDefault(); moveActive(activeIndex - 1) }
        else if (event.key === 'Enter' && filteredOptions[activeIndex]) { event.preventDefault(); chooseOption(filteredOptions[activeIndex]) }
        else if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeMenu(true) }
      }} />}
      <div id={listboxId} role="listbox" aria-label={ariaLabel} aria-activedescendant={searchable && filteredOptions.length ? `${listboxId}-option-${activeIndex}` : undefined} className="field-select-options">
        {filteredOptions.map((option, index) => <button ref={(element) => { optionRefs.current[index] = element }} id={`${listboxId}-option-${index}`} type="button" role="option" aria-selected={option.value === value} className={`${option.value === value ? 'is-selected' : ''}${index === activeIndex ? ' is-active' : ''}`} key={option.value} tabIndex={searchable ? -1 : 0} onFocus={() => setActiveIndex(index)} onKeyDown={(event) => {
          if (event.key === 'ArrowDown') { event.preventDefault(); moveActive(index + 1, true) }
          else if (event.key === 'ArrowUp') { event.preventDefault(); moveActive(index - 1, true) }
          else if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeMenu(true) }
        }} onClick={() => { if (menuVisible) chooseOption(option) }}><span className="field-select-option-copy"><strong>{option.label}</strong>{option.description && <small>{option.description}</small>}</span></button>)}
        {!filteredOptions.length && <div className="field-select-empty" role="status">Tidak ada opsi yang cocok.</div>}
      </div>
    </div>)}
  </div>
}

/** Shared searchable multi-select using the same menu, keyboard, and scrolling behavior as SelectField. */
export function MultiSelectField({ className = '', value, options, onValueChange, ariaLabel, disabled = false, invalid = false, ariaDescribedBy, searchPlaceholder, selectionLabel = 'karyawan', showSelectedItems = true, closeOnSelect = false, maxMenuHeight = 360, avoidTopSelector, avoidBottomSelector, forceBelow = false, menuZIndex = 1000, selectAllFiltered, searchByLabelOnly = false }: { className?: string; value: string[]; options: SelectOption[]; onValueChange: (value: string[]) => void; ariaLabel: string; disabled?: boolean; invalid?: boolean; ariaDescribedBy?: string; searchPlaceholder?: string; selectionLabel?: string; showSelectedItems?: boolean; closeOnSelect?: boolean; maxMenuHeight?: number; avoidTopSelector?: string; avoidBottomSelector?: string; forceBelow?: boolean; menuZIndex?: number; selectAllFiltered?: { label: string; filteredLabel: string; onChange: (checked: boolean, matchingValues: string[]) => void }; searchByLabelOnly?: boolean }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const [menuPosition, setMenuPosition] = useState<{ top: number; left: number; width: number; maxHeight: number } | null>(null)
  const selectRef = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([])
  const listboxId = useId()
  const { rendered: menuRendered, visible: menuVisible } = usePresence(open ? true : null, motionDuration.popover)
  const selectedIds = [...new Set(value)]
  const selectionRef = useRef(selectedIds)
  selectionRef.current = selectedIds
  const selected = options.filter((option) => selectedIds.includes(option.value))
  const filteredOptions = options.filter((option) => (searchByLabelOnly ? option.label : `${option.label} ${option.description ?? ''} ${option.searchText ?? ''}`).toLocaleLowerCase('id-ID').includes(query.trim().toLocaleLowerCase('id-ID')))
  const filteredSelectedCount = filteredOptions.filter((option) => selectedIds.includes(option.value)).length
  const filteredAllSelected = filteredOptions.length > 0 && filteredSelectedCount === filteredOptions.length
  const openMenu = () => { if (disabled) return; setQuery(''); setActiveIndex(0); setOpen(true) }
  const closeMenu = (restoreFocus = false) => { setOpen(false); setQuery(''); setActiveIndex(0); setMenuPosition(null); if (restoreFocus) window.requestAnimationFrame(() => triggerRef.current?.focus()) }
  const changeSelection = (nextIds: string[]) => {
    const uniqueIds = [...new Set(nextIds)]
    selectionRef.current = uniqueIds
    onValueChange(uniqueIds)
  }
  const toggleOption = (option: SelectOption) => {
    if (option.disabled) return
    const currentIds = selectionRef.current
    changeSelection(currentIds.includes(option.value) ? currentIds.filter((id) => id !== option.value) : [...currentIds, option.value])
    if (closeOnSelect) closeMenu(true)
    else window.requestAnimationFrame(() => searchRef.current?.focus({ preventScroll: true }))
  }

  const updateMenuPosition = () => {
    const anchor = triggerRef.current
    if (!anchor) return
    const rect = anchor.getBoundingClientRect()
    const gutter = 12
    const topOverlay = avoidTopSelector ? document.querySelector<HTMLElement>(avoidTopSelector) : null
    const topOverlayRect = topOverlay?.getBoundingClientRect()
    const visibleTop = topOverlayRect && topOverlayRect.top < window.innerHeight && topOverlayRect.bottom > 0
      ? Math.min(window.innerHeight - gutter, topOverlayRect.bottom + gutter)
      : gutter
    const bottomOverlay = avoidBottomSelector ? document.querySelector<HTMLElement>(avoidBottomSelector) : null
    const bottomOverlayRect = bottomOverlay?.getBoundingClientRect()
    const visibleBottom = bottomOverlayRect && bottomOverlayRect.top < window.innerHeight && bottomOverlayRect.bottom > 0
      ? Math.min(window.innerHeight - gutter, bottomOverlayRect.top - gutter)
      : window.innerHeight - gutter
    const below = Math.max(0, visibleBottom - rect.bottom - 6)
    const above = Math.max(0, rect.top - visibleTop - 6)
    const placeAbove = !forceBelow && below < 220 && above > below
    const maxHeight = Math.min(maxMenuHeight, placeAbove ? above : below)
    setMenuPosition({
      top: placeAbove ? Math.max(visibleTop, rect.top - maxHeight - 6) : rect.bottom + 6,
      left: Math.max(gutter, Math.min(rect.left, window.innerWidth - rect.width - gutter)),
      width: Math.min(rect.width, window.innerWidth - gutter * 2),
      maxHeight,
    })
  }

  useLayoutEffect(() => {
    if (!open || !menuRendered) return
    updateMenuPosition()
    const reposition = () => updateMenuPosition()
    window.addEventListener('resize', reposition)
    window.addEventListener('scroll', reposition, true)
    return () => { window.removeEventListener('resize', reposition); window.removeEventListener('scroll', reposition, true) }
  }, [open, menuRendered, maxMenuHeight, avoidTopSelector, avoidBottomSelector, forceBelow])

  useEffect(() => {
    if (!open || !menuRendered) return
    const frame = window.requestAnimationFrame(() => searchRef.current?.focus())
    return () => window.cancelAnimationFrame(frame)
  }, [open, menuRendered])
  useEffect(() => { setActiveIndex((current) => Math.min(current, Math.max(0, filteredOptions.length - 1))) }, [filteredOptions.length])
  useEffect(() => {
    if (!open) return
    const closeOnOutsidePress = (event: MouseEvent) => { if (!selectRef.current?.contains(event.target as Node) && !menuRef.current?.contains(event.target as Node)) closeMenu() }
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.stopPropagation(); closeMenu(true) } }
    document.addEventListener('mousedown', closeOnOutsidePress)
    document.addEventListener('keydown', closeOnEscape, true)
    return () => { document.removeEventListener('mousedown', closeOnOutsidePress); document.removeEventListener('keydown', closeOnEscape, true) }
  }, [open])
  const moveActive = (index: number) => {
    const next = Math.max(0, Math.min(filteredOptions.length - 1, index))
    setActiveIndex(next)
    window.requestAnimationFrame(() => { optionRefs.current[next]?.scrollIntoView({ block: 'nearest' }) })
  }

  return <div className={`field-select field-select--multiple ${selected.length ? 'has-value' : 'is-placeholder'} ${open ? 'is-open' : ''} ${disabled ? 'is-disabled' : ''} ${invalid ? 'is-invalid' : ''} ${className}`.trim()} ref={selectRef}>
    <button ref={triggerRef} type="button" aria-label={ariaLabel} aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? listboxId : undefined} aria-invalid={invalid || undefined} aria-describedby={ariaDescribedBy} disabled={disabled} onClick={() => open ? closeMenu() : openMenu()} onKeyDown={(event) => {
      if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') { event.preventDefault(); if (!open) openMenu(); else searchRef.current?.focus() }
      else if (event.key === 'ArrowUp' && !open) { event.preventDefault(); openMenu() }
    }}><span>{selected.length ? `${selected.length} ${selectionLabel} dipilih` : `Pilih satu atau beberapa ${selectionLabel}`}</span><ChevronDown size={18} /></button>
    {showSelectedItems && selected.length > 0 && <div className="field-select-selected" aria-label={`${selected.length} ${selectionLabel} dipilih`}>{selected.map((option) => <span className="field-select-selected-item" key={option.value}><span>{option.label}<small>{option.description}</small></span><Button variant="icon" aria-label={`Hapus ${option.label} dari pilihan`} onClick={(event) => { event.stopPropagation(); changeSelection(selectionRef.current.filter((id) => id !== option.value)) }}><X size={13} /></Button></span>)}</div>}
    {menuRendered && menuPosition && createPortal(<div ref={menuRef} className={`field-select-menu field-select-menu--floating${selectAllFiltered ? ' field-select-menu--select-all' : ''}`} data-visible={menuVisible} style={{ position: 'fixed', top: menuPosition.top, left: menuPosition.left, width: menuPosition.width, maxHeight: menuPosition.maxHeight, zIndex: menuZIndex }}>
      <TextField className="field-select-search" leading={<Search size={15} aria-hidden="true" />} inputRef={searchRef} value={query} onChange={(event) => { setQuery(event.currentTarget.value); setActiveIndex(0) }} placeholder={searchPlaceholder ?? `Cari ${ariaLabel.toLocaleLowerCase('id-ID')}`} aria-label={`Cari ${ariaLabel.toLocaleLowerCase('id-ID')}`} role="combobox" aria-autocomplete="list" aria-expanded={open} aria-controls={listboxId} aria-activedescendant={filteredOptions.length ? `${listboxId}-option-${activeIndex}` : undefined} onKeyDown={(event) => {
        if (event.key === 'ArrowDown') { event.preventDefault(); moveActive(activeIndex + 1) }
        else if (event.key === 'ArrowUp') { event.preventDefault(); moveActive(activeIndex - 1) }
        else if (event.key === 'Enter' && filteredOptions[activeIndex]) { event.preventDefault(); toggleOption(filteredOptions[activeIndex]) }
        else if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeMenu(true) }
      }} />
      {selectAllFiltered && <div className="field-select-select-all-option">
        <Checkbox id={`${listboxId}-select-all`} checked={filteredAllSelected} indeterminate={filteredSelectedCount > 0 && !filteredAllSelected} disabled={filteredOptions.length === 0} onChange={(event) => selectAllFiltered.onChange(event.currentTarget.checked, filteredOptions.map((option) => option.value))} aria-label={query.trim() ? selectAllFiltered.filteredLabel : selectAllFiltered.label} />
        <label htmlFor={`${listboxId}-select-all`}>{query.trim() ? selectAllFiltered.filteredLabel : selectAllFiltered.label}</label><small aria-live="polite">{filteredOptions.length} {selectionLabel}</small>
      </div>}
      <div id={listboxId} role="listbox" aria-label={ariaLabel} aria-multiselectable="true" aria-activedescendant={filteredOptions.length ? `${listboxId}-option-${activeIndex}` : undefined} className="field-select-options field-select-options--multiple" style={{ maxHeight: Math.max(0, menuPosition.maxHeight - (selectAllFiltered ? 98 : 56)) }}>
        {filteredOptions.map((option, index) => { const isSelected = selectedIds.includes(option.value); return <button ref={(element) => { optionRefs.current[index] = element }} id={`${listboxId}-option-${index}`} type="button" role="option" aria-selected={isSelected} aria-disabled={option.disabled || undefined} disabled={option.disabled} className={`${isSelected ? 'is-selected' : ''}${index === activeIndex ? ' is-active' : ''}`} key={option.value} tabIndex={-1} onFocus={() => setActiveIndex(index)} onKeyDown={(event) => {
          if (event.key === 'ArrowDown') { event.preventDefault(); moveActive(index + 1) }
          else if (event.key === 'ArrowUp') { event.preventDefault(); moveActive(index - 1) }
          else if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeMenu(true) }
        }} onClick={() => { if (menuVisible) toggleOption(option) }}><span className="field-select-option-copy"><strong>{option.label}</strong>{option.description && <small>{option.description}</small>}</span>{isSelected && <Check size={15} aria-hidden="true" />}</button> })}
        {!filteredOptions.length && <div className="field-select-empty" role="status">Tidak ada opsi yang cocok.</div>}
      </div>
    </div>, document.body)}
  </div>
}

export function FormField({ label, className = '', children }: { label: ReactNode; className?: string; children: ReactNode }) {
  return <div className={`form-field ${className}`.trim()}><span className="form-field-label">{label}</span>{children}</div>
}

export type SegmentedTab<T extends string> = { value: T; label: string; count?: number }

export function SegmentedTabs<T extends string>({ value, onChange, options, ariaLabel, variant = 'standard', className = '' }: { value: T; onChange: (value: T) => void; options: SegmentedTab<T>[]; ariaLabel: string; variant?: 'standard' | 'pill'; className?: string }) {
  return <div className={`segmented-tabs segmented-tabs--${variant} ${className}`.trim()} role="tablist" aria-label={ariaLabel}>
    {options.map((option) => <button type="button" role="tab" key={option.value} className={value === option.value ? 'is-active' : ''} aria-selected={value === option.value} onClick={() => onChange(option.value)}>{option.label}{option.count !== undefined && <span>{option.count}</span>}</button>)}
  </div>
}

export function TabPanel({ activeKey, className = '', children }: { activeKey: string; className?: string; children: ReactNode }) {
  return <div key={activeKey} className={`tab-content-transition ${className}`.trim()}>{children}</div>
}

export type ActionPopoverItem = {
  label: string
  icon?: ReactNode
  disabled?: boolean
  onSelect: () => void
}

export function ActionPopover({ anchorRef, actions = [], label, open = true, onClose, content, id, className = '', placement = 'bottom-end' }: { anchorRef: RefObject<HTMLElement | null>; actions?: ActionPopoverItem[]; label: string; open?: boolean; onClose: () => void; content?: ReactNode; id?: string; className?: string; placement?: 'bottom-end' | 'right-start' }) {
  const menuRef = useRef<HTMLDivElement>(null)
  const { rendered, visible } = usePresence(open ? true : null, motionDuration.popover)
  const [position, setPosition] = useState({ top: 72, left: Math.max(8, window.innerWidth - 208) })

  useLayoutEffect(() => {
    if (!rendered || !visible) return
    const updatePosition = () => {
      const anchor = anchorRef.current
      if (!anchor) return false
      const rect = anchor.getBoundingClientRect()
      const menuRect = menuRef.current?.getBoundingClientRect()
      const menuWidth = menuRect?.width || 200
      const menuHeight = Math.min(menuRect?.height || actions.length * 38 + 12, window.innerHeight - 16)
      const left = placement === 'right-start'
        ? rect.right + 8 + menuWidth <= window.innerWidth - 8 ? rect.right + 8 : Math.max(8, rect.left - menuWidth - 8)
        : Math.max(8, Math.min(window.innerWidth - menuWidth - 8, rect.right - menuWidth))
      const top = placement === 'right-start'
        ? Math.max(8, Math.min(rect.top, window.innerHeight - menuHeight - 8))
        : rect.bottom + 7 + menuHeight > window.innerHeight ? Math.max(8, rect.top - menuHeight - 7) : Math.min(rect.bottom + 7, window.innerHeight - menuHeight - 8)
      setPosition({ top, left })
      return true
    }
    const positioned = updatePosition()
    const frame = positioned ? undefined : window.requestAnimationFrame(updatePosition)
    window.addEventListener('resize', updatePosition)
    document.addEventListener('scroll', updatePosition, true)
    return () => { if (frame) window.cancelAnimationFrame(frame); window.removeEventListener('resize', updatePosition); document.removeEventListener('scroll', updatePosition, true) }
  }, [actions.length, anchorRef, placement, rendered, visible])

  useEffect(() => {
    if (!rendered || !visible) return
    const closeOnOutsidePress = (event: MouseEvent) => {
      const target = event.target as Node
      if (!menuRef.current?.contains(target) && !anchorRef.current?.contains(target)) onClose()
    }
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    document.addEventListener('mousedown', closeOnOutsidePress)
    window.addEventListener('keydown', closeOnEscape)
    return () => { document.removeEventListener('mousedown', closeOnOutsidePress); window.removeEventListener('keydown', closeOnEscape) }
  }, [anchorRef, onClose, rendered, visible])

  if (!rendered) return null
  return createPortal(<div ref={menuRef} id={id} className={`action-popover${content ? ' action-popover--content' : ''} ${className}`.trim()} data-visible={visible} style={position} role={content ? 'dialog' : 'menu'} aria-label={label} tabIndex={content ? -1 : undefined} onMouseDown={(event) => event.stopPropagation()}>
    {content ?? actions.map((action) => <button type="button" role="menuitem" disabled={action.disabled} key={action.label} onClick={() => { if (action.disabled) return; action.onSelect(); onClose() }}>{action.icon}{action.label}</button>)}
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

export type EmploymentContractType = 'PKWT' | 'PKWTT' | 'Magang' | 'Freelance'

/** Shared, text-only badge for employment contract categories. */
export function EmploymentContractBadge({ type }: { type: EmploymentContractType }) {
  const variant = type === 'PKWTT' ? 'pkwtt' : type === 'Magang' ? 'magang' : type === 'Freelance' ? 'freelance' : 'pkwt'
  return <span className={`ui-badge ui-badge--contract-${variant}`}>{type}</span>
}

export function SearchField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return <TextField className="search-field" leading={<Search size={19} />} trailing={value && <Button variant="icon" aria-label="Hapus pencarian" onClick={() => onChange('')}><X size={16} /></Button>} value={value} onChange={(event) => onChange(event.target.value)} placeholder="Cari nama, NIK, vendor, atau PO" aria-label="Cari kandidat" />
}

export function usePresence<T>(value: T | null, duration: number = motionDuration.modal) {
  const [rendered, setRendered] = useState<T | null>(value)
  const [visible, setVisible] = useState(Boolean(value))

  useEffect(() => {
    if (value !== null) {
      setRendered(value)
      const frame = window.requestAnimationFrame(() => setVisible(true))
      return () => window.cancelAnimationFrame(frame)
    }
    setVisible(false)
    if (rendered === null) return
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const timeout = window.setTimeout(() => setRendered(null), reduceMotion ? 0 : duration)
    return () => window.clearTimeout(timeout)
  }, [value, duration])

  return { rendered, visible }
}

/** Keeps portal-based overlays mounted briefly after their owner closes them. */
export function PresenceGate({ show, duration = motionDuration.modal, children }: { show: boolean; duration?: number; children: ReactNode }) {
  const [mounted, setMounted] = useState(show)
  const [visible, setVisible] = useState(show)
  const lastChildren = useRef<ReactNode>(children)
  const closeTimer = useRef<number | null>(null)
  if (show) lastChildren.current = children

  useEffect(() => {
    if (closeTimer.current !== null) window.clearTimeout(closeTimer.current)
    closeTimer.current = null
    if (show) {
      setMounted(true)
      setVisible(true)
      document.body.removeAttribute('data-dialog-exiting')
      return
    }
    if (!mounted) return
    setVisible(false)
    document.body.setAttribute('data-dialog-exiting', 'true')
    closeTimer.current = window.setTimeout(() => {
      setMounted(false)
      document.body.removeAttribute('data-dialog-exiting')
      closeTimer.current = null
    }, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : duration)
    return () => {
      if (closeTimer.current !== null) window.clearTimeout(closeTimer.current)
      closeTimer.current = null
      document.body.removeAttribute('data-dialog-exiting')
    }
  }, [show, duration, mounted])

  if (!mounted) return null
  return <div className="presence-gate" data-visible={visible}>{show ? children : lastChildren.current}</div>
}

export type ToastMessage = { id: number; text: string }

export function Toast({ message, onClose }: { message: ToastMessage | null; onClose: () => void }) {
  const { rendered, visible } = usePresence(message, motionDuration.toast)
  if (!rendered) return null
  return <div key={rendered.id} className="toast" data-visible={visible} role="status" aria-live="polite" aria-atomic="true"><CheckCircle2 size={18} /><span>{rendered.text}</span><Button variant="icon" onClick={onClose} aria-label="Tutup pesan"><X size={15} /></Button></div>
}
