import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { motionDuration, usePresence } from './ui'

type Props = {
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
  min?: string
  max?: string
  disabledDates?: string[]
  required?: boolean
  disabled?: boolean
  readOnly?: boolean
  name?: string
  id?: string
  ariaLabel: string
  ariaDescribedBy?: string
  invalid?: boolean
  placeholder?: string
  className?: string
  avoidTopSelector?: string
  avoidBottomSelector?: string
}

const parseISODate = (value?: string) => {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day ? date : null
}

const toISODate = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const formatInputDate = (value?: string) => {
  const date = parseISODate(value)
  return date ? `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}` : ''
}
const parseInputDate = (value: string) => {
  const trimmed = value.trim()
  const iso = parseISODate(trimmed)
  if (iso) return toISODate(iso)
  const match = trimmed.match(/^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4})$/)
  if (!match) return null
  const [, dayText, monthText, yearText] = match
  const date = new Date(Number(yearText), Number(monthText) - 1, Number(dayText))
  if (date.getFullYear() !== Number(yearText) || date.getMonth() !== Number(monthText) - 1 || date.getDate() !== Number(dayText)) return null
  return toISODate(date)
}
const monthStart = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1)
const shiftMonth = (date: Date, amount: number) => new Date(date.getFullYear(), date.getMonth() + amount, 1)
const shiftDateMonth = (date: Date, amount: number) => {
  const targetMonth = new Date(date.getFullYear(), date.getMonth() + amount, 1)
  const lastDay = new Date(targetMonth.getFullYear(), targetMonth.getMonth() + 1, 0).getDate()
  return new Date(targetMonth.getFullYear(), targetMonth.getMonth(), Math.min(date.getDate(), lastDay))
}
const sameDay = (left: Date, right: Date) => left.getFullYear() === right.getFullYear() && left.getMonth() === right.getMonth() && left.getDate() === right.getDate()
const dateLabel = (date: Date) => new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(date)

function getCalendarDays(month: Date) {
  const first = monthStart(month)
  const mondayOffset = (first.getDay() + 6) % 7
  const gridStart = new Date(first.getFullYear(), first.getMonth(), first.getDate() - mondayOffset)
  return Array.from({ length: 42 }, (_, index) => new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + index))
}

export function DatePicker({ value, defaultValue = '', onChange, min, max, disabledDates = [], required, disabled, readOnly, name, id, ariaLabel, ariaDescribedBy, invalid, placeholder = 'Pilih tanggal', className = '', avoidTopSelector, avoidBottomSelector }: Props) {
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue)
  const currentValue = value ?? uncontrolledValue
  const [draft, setDraft] = useState(formatInputDate(currentValue))
  const [open, setOpen] = useState(false)
  const { rendered: calendarRendered, visible: calendarVisible } = usePresence(open ? true : null, motionDuration.popover)
  const [month, setMonth] = useState(() => monthStart(parseISODate(currentValue) ?? parseISODate(min) ?? new Date()))
  const [focusedDate, setFocusedDate] = useState(() => parseISODate(currentValue) ?? parseISODate(min) ?? new Date())
  const [position, setPosition] = useState({ top: 0, left: 0, width: 310, maxHeight: 390 })
  const dialogId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)

  useEffect(() => { setDraft(formatInputDate(currentValue)) }, [currentValue])

  const minDate = useMemo(() => parseISODate(min), [min])
  const maxDate = useMemo(() => parseISODate(max), [max])
  const disabledDateSet = useMemo(() => new Set(disabledDates), [disabledDates])
  const selectedDate = parseISODate(currentValue)
  const weekdays = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']
  const days = getCalendarDays(month)
  const monthLabel = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(month)
  const isOutOfRange = (date: Date) => Boolean((minDate && date < minDate) || (maxDate && date > maxDate) || disabledDateSet.has(toISODate(date)))

  const setValue = (nextValue: string) => {
    if (value === undefined) setUncontrolledValue(nextValue)
    onChange?.(nextValue)
  }

  const updatePosition = () => {
    const anchor = inputRef.current?.getBoundingClientRect()
    if (!anchor) return
    const gutter = 8
    const gap = 7
    const width = Math.min(310, window.innerWidth - gutter * 2)
    const viewportHeight = window.innerHeight
    const topOverlay = avoidTopSelector ? document.querySelector<HTMLElement>(avoidTopSelector) : null
    const topOverlayRect = topOverlay?.getBoundingClientRect()
    const bottomOverlay = avoidBottomSelector ? document.querySelector<HTMLElement>(avoidBottomSelector) : null
    const bottomOverlayRect = bottomOverlay?.getBoundingClientRect()
    const visibleTop = topOverlayRect && topOverlayRect.top < viewportHeight && topOverlayRect.bottom > 0
      ? Math.min(viewportHeight - gutter, topOverlayRect.bottom + gap)
      : gutter
    const visibleBottom = bottomOverlayRect && bottomOverlayRect.top < viewportHeight && bottomOverlayRect.bottom > 0
      ? Math.max(gutter, Math.min(viewportHeight - gutter, bottomOverlayRect.top - gap))
      : viewportHeight - gutter
    const availableBelow = Math.max(0, visibleBottom - anchor.bottom - gap)
    const availableAbove = Math.max(0, anchor.top - visibleTop - gap)
    // scrollHeight keeps the measurement at the full calendar size even if an
    // earlier placement constrained the popover with max-height.
    const popover = popoverRef.current
    const naturalHeight = Math.min(popover ? Math.max(popover.scrollHeight, popover.getBoundingClientRect().height) : 350, viewportHeight - gutter * 2)
    const fitsBelow = availableBelow >= naturalHeight
    const fitsAbove = availableAbove >= naturalHeight
    const placeAbove = !fitsBelow && (fitsAbove || availableAbove > availableBelow)
    const availableSpace = placeAbove ? availableAbove : availableBelow
    const maxHeight = Math.max(0, Math.min(naturalHeight, availableSpace))
    const renderedHeight = Math.min(naturalHeight, maxHeight)
    const top = placeAbove ? anchor.top - gap - renderedHeight : anchor.bottom + gap
    const left = Math.max(gutter, Math.min(window.innerWidth - width - gutter, anchor.left))
    setPosition({ top: Math.max(visibleTop, Math.min(visibleBottom - renderedHeight, top)), left, width, maxHeight })
  }

  const openCalendar = () => {
    if (disabled || readOnly) return
    let initial = selectedDate ?? minDate ?? new Date()
    if (minDate && initial < minDate) initial = minDate
    if (maxDate && initial > maxDate) initial = maxDate
    setMonth(monthStart(initial))
    setFocusedDate(initial)
    setOpen(true)
  }

  const closeCalendar = (returnFocus = false) => {
    setOpen(false)
    if (returnFocus) window.requestAnimationFrame(() => inputRef.current?.focus())
  }

  useLayoutEffect(() => {
    if (!open) return
    updatePosition()
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node
      if (!rootRef.current?.contains(target) && !popoverRef.current?.contains(target)) closeCalendar()
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopImmediatePropagation()
        closeCalendar(true)
      }
    }
    const onViewportChange = () => updatePosition()
    const positionFrame = window.requestAnimationFrame(updatePosition)
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown, true)
    window.addEventListener('resize', onViewportChange)
    document.addEventListener('scroll', onViewportChange, true)
    window.visualViewport?.addEventListener('resize', onViewportChange)
    window.visualViewport?.addEventListener('scroll', onViewportChange)
    return () => {
      window.cancelAnimationFrame(positionFrame)
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown, true)
      window.removeEventListener('resize', onViewportChange)
      document.removeEventListener('scroll', onViewportChange, true)
      window.visualViewport?.removeEventListener('resize', onViewportChange)
      window.visualViewport?.removeEventListener('scroll', onViewportChange)
    }
  }, [open, avoidTopSelector, avoidBottomSelector])

  useEffect(() => {
    if (!open) return
    const focusTarget = popoverRef.current?.querySelector<HTMLButtonElement>(`[data-date="${toISODate(focusedDate)}"]`)
    focusTarget?.focus()
  }, [open, focusedDate, month])

  const commitDate = (date: Date) => {
    if (isOutOfRange(date)) return
    const nextValue = toISODate(date)
    setValue(nextValue)
    setDraft(formatInputDate(nextValue))
    closeCalendar(true)
  }

  const moveFocus = (date: Date) => {
    let next = date
    if (minDate && next < minDate) next = minDate
    if (maxDate && next > maxDate) next = maxDate
    const direction = Math.sign(date.getTime() - focusedDate.getTime()) || 1
    for (let attempt = 0; isOutOfRange(next) && attempt < 370; attempt += 1) {
      const candidate = new Date(next.getFullYear(), next.getMonth(), next.getDate() + direction)
      if ((minDate && candidate < minDate) || (maxDate && candidate > maxDate)) return
      next = candidate
    }
    if (isOutOfRange(next)) return
    setFocusedDate(next)
    setMonth(monthStart(next))
  }

  const onInputKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' && !open) { event.preventDefault(); openCalendar(); return }
    if (event.key === 'Enter' && !open) {
      const parsed = parseInputDate(draft)
      const date = parsed ? parseISODate(parsed) : null
      if (date && !isOutOfRange(date)) { event.preventDefault(); setValue(parsed!); setDraft(formatInputDate(parsed!)) }
    }
  }

  const onGridKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const deltas: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }
    if (deltas[event.key]) { event.preventDefault(); moveFocus(new Date(focusedDate.getFullYear(), focusedDate.getMonth(), focusedDate.getDate() + deltas[event.key])); return }
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault()
      const monday = (focusedDate.getDay() + 6) % 7
      moveFocus(new Date(focusedDate.getFullYear(), focusedDate.getMonth(), focusedDate.getDate() + (event.key === 'Home' ? -monday : 6 - monday)))
      return
    }
    if (event.key === 'PageUp' || event.key === 'PageDown') {
      event.preventDefault()
      const nextMonth = shiftDateMonth(focusedDate, event.key === 'PageUp' ? -1 : 1)
      moveFocus(nextMonth)
      return
    }
    if (event.key === 'Enter' || event.key === ' ') {
      const focused = parseISODate(toISODate(focusedDate))
      if (focused) { event.preventDefault(); commitDate(focused) }
    }
  }

  return <div className={`field-control field-control--date ${open ? 'is-open' : ''} ${disabled ? 'is-disabled' : ''} ${invalid ? 'is-invalid' : ''} ${className}`.trim()} ref={rootRef}>
    <input ref={inputRef} id={id} name={name} type="text" inputMode="numeric" autoComplete="off" value={draft} placeholder={placeholder} required={required} disabled={disabled} readOnly={readOnly} aria-label={ariaLabel} aria-invalid={invalid || undefined} aria-describedby={ariaDescribedBy} aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? dialogId : undefined} onClick={openCalendar} onChange={(event) => { const next = event.target.value; if (!next && required) { setDraft(formatInputDate(currentValue)); return } setDraft(next); if (!next) setValue(''); else { const parsed = parseInputDate(next); const date = parsed ? parseISODate(parsed) : null; if (date && !isOutOfRange(date)) setValue(parsed!) } }} onBlur={() => { const parsed = parseInputDate(draft); const date = parsed ? parseISODate(parsed) : null; if (draft && (!date || isOutOfRange(date))) setDraft(formatInputDate(currentValue)) }} onKeyDown={onInputKeyDown} />
    <button type="button" className="date-picker-trigger" aria-label="Buka kalender" aria-haspopup="dialog" aria-expanded={open} onClick={() => open ? closeCalendar() : openCalendar()} disabled={disabled || readOnly}><CalendarDays size={17} /></button>
    {calendarRendered && createPortal(<div ref={popoverRef} id={dialogId} className="date-picker-popover" data-visible={calendarVisible} role="dialog" aria-labelledby={`${dialogId}-month`} style={{ top: position.top, left: position.left, width: position.width, maxHeight: position.maxHeight }}>
      <div className="date-picker-header"><button type="button" aria-label="Bulan sebelumnya" disabled={Boolean(minDate && shiftMonth(month, -1) < monthStart(minDate))} onClick={() => moveFocus(shiftMonth(month, -1))}><ChevronLeft size={18} /></button><strong id={`${dialogId}-month`} aria-live="polite">{monthLabel}</strong><button type="button" aria-label="Bulan berikutnya" disabled={Boolean(maxDate && shiftMonth(month, 1) > monthStart(maxDate))} onClick={() => moveFocus(shiftMonth(month, 1))}><ChevronRight size={18} /></button></div>
      <div className="date-picker-grid" role="grid" aria-labelledby={`${dialogId}-month`} onKeyDown={onGridKeyDown}><div className="date-picker-weekdays" role="row">{weekdays.map((day, index) => <span key={day} role="columnheader" aria-label={['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'][index]}>{day}</span>)}</div>{Array.from({ length: 6 }, (_, rowIndex) => <div className="date-picker-week" role="row" key={rowIndex}>{days.slice(rowIndex * 7, rowIndex * 7 + 7).map((day) => {
        const iso = toISODate(day)
        const inMonth = day.getMonth() === month.getMonth()
        const selected = Boolean(selectedDate && sameDay(day, selectedDate))
        const today = sameDay(day, new Date())
        return <div role="gridcell" aria-selected={selected} key={iso}><button type="button" data-date={iso} aria-label={dateLabel(day)} aria-current={today ? 'date' : undefined} disabled={isOutOfRange(day)} tabIndex={sameDay(day, focusedDate) ? 0 : -1} className={`${inMonth ? '' : 'is-outside-month'} ${selected ? 'is-selected' : ''} ${today ? 'is-today' : ''}`} onClick={() => commitDate(day)}>{day.getDate()}</button></div>
      })}</div>)}</div>
    </div>, document.body)}
  </div>
}
