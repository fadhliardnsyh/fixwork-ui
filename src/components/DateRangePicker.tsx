import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { motionDuration, usePresence } from './ui'

export type DateRangeValue = { start: string; end: string }

type Props = {
  value: DateRangeValue
  onChange: (value: DateRangeValue) => void
  ariaLabel: string
  className?: string
}

const parseISODate = (value?: string) => {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day ? date : null
}
const toISODate = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const formatDate = (value?: string) => {
  const date = parseISODate(value)
  return date ? `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}` : ''
}
const monthStart = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1)
const shiftMonth = (date: Date, amount: number) => new Date(date.getFullYear(), date.getMonth() + amount, 1)
const sameDay = (left: Date, right: Date) => left.getFullYear() === right.getFullYear() && left.getMonth() === right.getMonth() && left.getDate() === right.getDate()
const getCalendarDays = (month: Date) => {
  const first = monthStart(month)
  const mondayOffset = (first.getDay() + 6) % 7
  const gridStart = new Date(first.getFullYear(), first.getMonth(), first.getDate() - mondayOffset)
  return Array.from({ length: 42 }, (_, index) => new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + index))
}

export function DateRangePicker({ value, onChange, ariaLabel, className = '' }: Props) {
  const [open, setOpen] = useState(false)
  const [pendingStart, setPendingStart] = useState<Date | null>(null)
  const [month, setMonth] = useState(() => monthStart(parseISODate(value.start) ?? new Date()))
  const [focusedDate, setFocusedDate] = useState(() => parseISODate(value.start) ?? new Date())
  const [position, setPosition] = useState({ top: 0, left: 0, width: 310, maxHeight: 390 })
  const { rendered, visible } = usePresence(open ? true : null, motionDuration.popover)
  const id = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)
  const days = getCalendarDays(month)
  const monthLabel = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(month)
  const startDate = parseISODate(value.start)
  const endDate = parseISODate(value.end)
  const weekdays = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']

  const updatePosition = () => {
    const anchor = inputRef.current?.getBoundingClientRect()
    if (!anchor) return
    const gutter = 8
    const width = Math.min(310, window.innerWidth - gutter * 2)
    const maxHeight = Math.min(390, window.innerHeight - gutter * 2)
    const popoverHeight = Math.min(popoverRef.current?.scrollHeight ?? 350, maxHeight)
    const below = window.innerHeight - anchor.bottom - 7
    const above = anchor.top - 7
    const placeAbove = below < popoverHeight && above > below
    const top = placeAbove ? anchor.top - popoverHeight - 7 : anchor.bottom + 7
    const left = Math.max(gutter, Math.min(window.innerWidth - width - gutter, anchor.left))
    setPosition({ top: Math.max(gutter, Math.min(window.innerHeight - popoverHeight - gutter, top)), left, width, maxHeight })
  }

  const openCalendar = () => {
    const initial = parseISODate(value.start) ?? new Date()
    setPendingStart(null)
    setMonth(monthStart(initial))
    setFocusedDate(initial)
    setOpen(true)
  }
  const closeCalendar = (restoreFocus = false) => {
    setOpen(false)
    setPendingStart(null)
    if (restoreFocus) window.requestAnimationFrame(() => inputRef.current?.focus())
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
    const frame = window.requestAnimationFrame(updatePosition)
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown, true)
    window.addEventListener('resize', onViewportChange)
    document.addEventListener('scroll', onViewportChange, true)
    return () => {
      window.cancelAnimationFrame(frame)
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown, true)
      window.removeEventListener('resize', onViewportChange)
      document.removeEventListener('scroll', onViewportChange, true)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    popoverRef.current?.querySelector<HTMLButtonElement>(`[data-date="${toISODate(focusedDate)}"]`)?.focus()
  }, [open, focusedDate, month])

  const chooseDate = (date: Date) => {
    if (!pendingStart) {
      setPendingStart(date)
      setFocusedDate(date)
      return
    }
    if (date < pendingStart) {
      setPendingStart(date)
      setFocusedDate(date)
      return
    }
    onChange({ start: toISODate(pendingStart), end: toISODate(date) })
    closeCalendar(true)
  }

  const moveFocus = (date: Date) => {
    setFocusedDate(date)
    setMonth(monthStart(date))
  }
  const onGridKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const delta: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }
    if (delta[event.key]) {
      event.preventDefault()
      moveFocus(new Date(focusedDate.getFullYear(), focusedDate.getMonth(), focusedDate.getDate() + delta[event.key]))
    } else if (event.key === 'PageUp' || event.key === 'PageDown') {
      event.preventDefault()
      const next = new Date(focusedDate.getFullYear(), focusedDate.getMonth() + (event.key === 'PageUp' ? -1 : 1), focusedDate.getDate())
      moveFocus(next)
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      chooseDate(focusedDate)
    }
  }

  const display = value.start && value.end ? `${formatDate(value.start)} – ${formatDate(value.end)}` : ''
  return <div className={`field-control field-control--date date-range-picker ${open ? 'is-open' : ''} ${className}`.trim()} ref={rootRef}>
    <input ref={inputRef} type="text" value={display} placeholder="Pilih rentang tanggal" readOnly aria-label={ariaLabel} aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? id : undefined} onClick={openCalendar} onKeyDown={(event) => { if (event.key === 'ArrowDown' && !open) { event.preventDefault(); openCalendar() } }} />
    <button type="button" className="date-picker-trigger" aria-label={open ? 'Tutup kalender' : 'Pilih rentang tanggal'} aria-haspopup="dialog" aria-expanded={open} onClick={() => open ? closeCalendar() : openCalendar()}><CalendarDays size={17} /></button>
    {rendered && createPortal(<div ref={popoverRef} id={id} className="date-picker-popover date-range-popover" data-visible={visible} role="dialog" aria-labelledby={`${id}-month`} style={{ top: position.top, left: position.left, width: position.width, maxHeight: position.maxHeight }}>
      <div className="date-picker-header"><button type="button" aria-label="Bulan sebelumnya" onClick={() => { const next = shiftMonth(month, -1); setMonth(next); setFocusedDate(next) }}><ChevronLeft size={18} /></button><strong id={`${id}-month`} aria-live="polite">{monthLabel}</strong><button type="button" aria-label="Bulan berikutnya" onClick={() => { const next = shiftMonth(month, 1); setMonth(next); setFocusedDate(next) }}><ChevronRight size={18} /></button></div>
      <p className="date-range-prompt" aria-live="polite">{pendingStart ? 'Pilih tanggal akhir' : 'Pilih tanggal mulai'}</p>
      <div className="date-picker-grid" role="grid" aria-labelledby={`${id}-month`} onKeyDown={onGridKeyDown}><div className="date-picker-weekdays" role="row">{weekdays.map((day, index) => <span key={day} role="columnheader" aria-label={['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'][index]}>{day}</span>)}</div>{Array.from({ length: 6 }, (_, rowIndex) => <div className="date-picker-week" role="row" key={rowIndex}>{days.slice(rowIndex * 7, rowIndex * 7 + 7).map((day) => {
        const iso = toISODate(day)
        const inMonth = day.getMonth() === month.getMonth()
        const rangeStart = pendingStart ? sameDay(day, pendingStart) : Boolean(startDate && sameDay(day, startDate))
        const rangeEnd = !pendingStart && Boolean(endDate && sameDay(day, endDate))
        const inRange = !pendingStart && Boolean(startDate && endDate && day > startDate && day < endDate)
        const today = sameDay(day, new Date())
        const selected = rangeStart || rangeEnd
        return <div role="gridcell" aria-selected={selected || inRange} key={iso}><button type="button" data-date={iso} aria-label={new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(day)} aria-current={today ? 'date' : undefined} tabIndex={sameDay(day, focusedDate) ? 0 : -1} className={`${inMonth ? '' : 'is-outside-month'} ${selected ? 'is-selected' : ''} ${inRange ? 'is-in-range' : ''} ${today ? 'is-today' : ''}`} onClick={() => chooseDate(day)}>{day.getDate()}</button></div>
      })}</div>)}</div>
    </div>, document.body)}
  </div>
}
