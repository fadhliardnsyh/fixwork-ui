import { cloneElement, isValidElement, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent, ReactElement, Ref } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { Button, usePresence } from './ui'

type SharedDataTableProps = {
  children: ReactElement<{ className?: string; 'data-shared-sticky-actions'?: string }>
  dataCount?: number
  caption?: string
  wrapperClassName?: string
  resetKey?: string | number
  initialPageSize?: number
  minimumPageSize?: number
  initialPage?: number
  onPaginationChange?: (page: number, pageSize: number) => void
  pageSizeOptions?: number[]
  countText?: (start: number, end: number, total: number) => string
  externallyPaginated?: boolean
  hidePaginationWhenSinglePage?: boolean
  hidePageSizeSelector?: boolean
  stickyActionColumn?: boolean
  loading?: boolean
  loadingLabel?: string
}

function PageSizeDropdown({ value, options, onChange }: { value: number; options: number[]; onChange: (value: number) => void }) {
  const id = useId()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(Math.max(0, options.indexOf(value)))
  const [position, setPosition] = useState({ top: 0, left: 0, width: 124, maxHeight: 300, placement: 'top' as 'top' | 'bottom' })
  const { rendered, visible } = usePresence(open ? true : null, 150)

  useLayoutEffect(() => {
    if (!rendered) return
    const updatePosition = () => {
      const trigger = triggerRef.current
      const menu = menuRef.current
      if (!trigger || !menu) return
      const rect = trigger.getBoundingClientRect()
      const width = Math.min(Math.max(rect.width, 112), Math.max(60, window.innerWidth - 16))
      const maxHeight = Math.max(60, window.innerHeight - 16)
      const menuHeight = Math.min(menu.scrollHeight, maxHeight)
      const roomBelow = window.innerHeight - rect.bottom - 8
      const roomAbove = rect.top - 8
      const placement = roomBelow < menuHeight && roomAbove > roomBelow ? 'top' : 'bottom'
      const top = placement === 'top'
        ? Math.max(8, rect.top - menuHeight - 6)
        : Math.min(window.innerHeight - menuHeight - 8, rect.bottom + 6)
      const left = Math.max(8, Math.min(window.innerWidth - width - 8, rect.left))
      setPosition({ top, left, width, maxHeight, placement })
    }
    updatePosition()
    window.addEventListener('resize', updatePosition)
    document.addEventListener('scroll', updatePosition, true)
    return () => { window.removeEventListener('resize', updatePosition); document.removeEventListener('scroll', updatePosition, true) }
  }, [rendered, visible, options.length])

  useEffect(() => {
    if (!rendered || !visible) return
    menuRef.current?.focus()
    const onOutsidePointer = (event: PointerEvent) => {
      const target = event.target as Node
      if (!menuRef.current?.contains(target) && !triggerRef.current?.contains(target)) setOpen(false)
    }
    document.addEventListener('pointerdown', onOutsidePointer)
    return () => document.removeEventListener('pointerdown', onOutsidePointer)
  }, [rendered, visible])

  useEffect(() => {
    const activeOption = Array.from(menuRef.current?.children ?? []).find((option) => option.id === `${id}-option-${options[activeIndex]}`) as HTMLElement | undefined
    activeOption?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex, id, options])

  const openMenu = (index = options.indexOf(value)) => {
    setActiveIndex(Math.max(0, index))
    setOpen(true)
  }
  const closeMenu = (restoreFocus = false) => {
    setOpen(false)
    if (restoreFocus) window.requestAnimationFrame(() => triggerRef.current?.focus())
  }
  const onMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const direction = event.key === 'ArrowDown' ? 1 : -1
      setActiveIndex((current) => (current + direction + options.length) % options.length)
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault()
      setActiveIndex(event.key === 'Home' ? 0 : options.length - 1)
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      const selected = options[activeIndex]
      if (selected !== undefined) onChange(selected)
      closeMenu(true)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      closeMenu(true)
    } else if (event.key === 'Tab') {
      event.preventDefault()
      closeMenu(true)
    }
  }

  return <>
    <button
      ref={triggerRef}
      type="button"
      className="shared-table-size-trigger"
      aria-label="Baris per halaman"
      aria-haspopup="listbox"
      aria-expanded={open}
      aria-controls={id}
      onClick={() => open ? closeMenu() : openMenu()}
      onKeyDown={(event) => {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault()
          openMenu(options.indexOf(value))
        } else if (event.key === 'Escape' && open) {
          event.preventDefault()
          closeMenu()
        }
      }}
    >
      <span>{value} / page</span><ChevronDown size={16} aria-hidden="true" />
    </button>
    {rendered && createPortal(<div
      ref={menuRef}
      id={id}
      className="shared-table-size-menu"
      data-visible={visible}
      data-placement={position.placement}
      role="listbox"
      aria-label="Baris per halaman"
      aria-activedescendant={`${id}-option-${options[activeIndex]}`}
      tabIndex={0}
      style={{ top: position.top, left: position.left, width: position.width, maxHeight: position.maxHeight }}
      onKeyDown={onMenuKeyDown}
    >
      {options.map((size, index) => <div
        id={`${id}-option-${size}`}
        key={size}
        role="option"
        aria-selected={size === value}
        className={`shared-table-size-option${size === value ? ' is-selected' : ''}${activeIndex === index ? ' is-active' : ''}`}
        onMouseMove={() => setActiveIndex(index)}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => { onChange(size); closeMenu(true) }}
      >{size} / page</div>)}
    </div>, document.body)}
  </>
}

/** Shared scroll and pagination shell for the site's existing semantic tables. */
export function SharedDataTable({ children, dataCount: suppliedCount, caption = 'Data', wrapperClassName = '', resetKey, initialPageSize = 10, minimumPageSize = 10, initialPage = 1, onPaginationChange, pageSizeOptions = [10, 20, 25, 50, 100], countText, externallyPaginated = false, hidePaginationWhenSinglePage = false, hidePageSizeSelector = false, stickyActionColumn = false, loading = false, loadingLabel = 'Memuat data…' }: SharedDataTableProps) {
  const tableRef = useRef<HTMLTableElement>(null)
  const [measuredCount, setMeasuredCount] = useState(0)
  const dataCount = suppliedCount ?? measuredCount
  const safeMinimumPageSize = Number.isFinite(minimumPageSize) && minimumPageSize >= 1 ? Math.floor(minimumPageSize) : 10
  const safeInitialPageSize = Number.isFinite(initialPageSize) && initialPageSize >= safeMinimumPageSize ? Math.floor(initialPageSize) : safeMinimumPageSize
  const [pageSize, setPageSize] = useState(safeInitialPageSize)
  const availablePageSizes = [...new Set([safeMinimumPageSize, ...pageSizeOptions.filter((size) => Number.isFinite(size) && size >= safeMinimumPageSize).map(Math.floor), pageSize])].sort((a, b) => a - b)
  const safeInitialPage = Number.isFinite(initialPage) && initialPage >= 1 ? Math.floor(initialPage) : 1
  const [page, setPage] = useState(safeInitialPage)
  const totalPages = Math.max(1, Math.ceil(dataCount / pageSize))
  const currentPage = Math.min(page, totalPages)
  const start = dataCount ? (currentPage - 1) * pageSize + 1 : 0
  const end = Math.min(currentPage * pageSize, dataCount)
  const pageItems: Array<number | 'ellipsis-left' | 'ellipsis-right'> = totalPages <= 7
    ? Array.from({ length: totalPages }, (_, index) => index + 1)
    : currentPage <= 4
      ? [1, 2, 3, 4, 5, 'ellipsis-right', totalPages]
      : currentPage >= totalPages - 3
        ? [1, 'ellipsis-left', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages]
        : [1, 'ellipsis-left', currentPage - 1, currentPage, currentPage + 1, 'ellipsis-right', totalPages]
  const table = isValidElement(children) ? cloneElement(children, {
    className: `${children.props.className ?? ''} shared-data-table`.trim(),
    'data-shared-sticky-actions': stickyActionColumn ? 'true' : undefined,
    ref: tableRef,
  } as { className: string; 'data-shared-sticky-actions': string | undefined; ref: Ref<HTMLTableElement> }) : children

  useEffect(() => { if (page !== currentPage) setPage(currentPage) }, [page, currentPage])
  useEffect(() => { setPage(1) }, [resetKey])
  useEffect(() => { onPaginationChange?.(currentPage, pageSize) }, [currentPage, onPaginationChange, pageSize])
  useLayoutEffect(() => {
    const tableElement = tableRef.current
    if (!tableElement) return
    const header = tableElement.tHead?.rows[0]?.cells
    const lastHeader = header?.[header.length - 1]
    const headerLabel = lastHeader?.textContent?.trim().replace(/\s+/g, ' ')
    const hasActionColumn = Boolean(lastHeader && (lastHeader.classList.contains('action-cell') || lastHeader.classList.contains('po-action-header') || /^(aksi|action)$/i.test(headerLabel ?? '')))
    if (hasActionColumn) tableElement.dataset.sharedActionColumn = 'true'
    else delete tableElement.dataset.sharedActionColumn
  }, [children])
  useEffect(() => {
    const body = tableRef.current?.tBodies[0]
    if (!body) return
    const allRows = Array.from(body.rows).filter((row) => !row.classList.contains('empty-state-row'))
    if (suppliedCount === undefined) setMeasuredCount(allRows.filter((row) => !row.classList.contains('accordion-row')).length)
    const groups: HTMLTableRowElement[][] = []
    for (let index = 0; index < allRows.length; index += 1) {
      const row = allRows[index]
      if (row.classList.contains('accordion-row')) continue
      const group = [row]
      if (row.classList.contains('candidate-row') && allRows[index + 1]?.classList.contains('accordion-row')) group.push(allRows[index + 1])
      groups.push(group)
    }
    const firstVisible = (currentPage - 1) * pageSize
    if (externallyPaginated) {
      allRows.forEach((row) => { row.hidden = loading })
    } else {
      groups.forEach((group, index) => group.forEach((row) => { row.hidden = loading || index < firstVisible || index >= firstVisible + pageSize }))
      allRows.filter((row) => !groups.some((group) => group.includes(row))).forEach((row) => { row.hidden = true })
    }
    const emptyRows = Array.from(body.rows).filter((row) => row.classList.contains('empty-state-row'))
    emptyRows.forEach((row) => { row.hidden = loading || dataCount > 0 })
  }, [children, currentPage, dataCount, externallyPaginated, loading, pageSize, suppliedCount])

  return <section className={`shared-table ${wrapperClassName}`.trim()} aria-label={caption}>
    <div className="shared-table-scroll" role="region" aria-label={`${caption}; gulir horizontal untuk melihat semua kolom`} tabIndex={0}>
      {table}
      {loading && <div className="shared-table-loading" role="status">{loadingLabel}</div>}
    </div>
    <footer className="shared-table-footer">
      <span className="shared-table-count" aria-live="polite">{countText?.(start, end, dataCount) ?? `Showing ${start}–${end} of ${dataCount} data`}</span>
      {(!hidePaginationWhenSinglePage || totalPages > 1) && <div className="shared-table-footer-controls">
        <nav className="shared-table-pagination" aria-label="Navigasi halaman tabel">
          <Button variant="icon" className="shared-table-page-arrow" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={currentPage <= 1} aria-label="Halaman sebelumnya"><ChevronLeft size={17} /></Button>
          {pageItems.map((item) => typeof item === 'number'
            ? <button type="button" key={item} className={`shared-table-page-number${currentPage === item ? ' is-current' : ''}`} onClick={() => setPage(item)} aria-label={`Halaman ${item}`} aria-current={currentPage === item ? 'page' : undefined}>{item}</button>
            : <span className="shared-table-ellipsis" key={item}>{'…'}</span>)}
          <Button variant="icon" className="shared-table-page-arrow" onClick={() => setPage((value) => Math.min(totalPages, value + 1))} disabled={currentPage >= totalPages} aria-label="Halaman berikutnya"><ChevronRight size={17} /></Button>
        </nav>
        {!hidePageSizeSelector && <div className="shared-table-size"><PageSizeDropdown value={pageSize} options={availablePageSizes} onChange={(size) => { setPageSize(size); setPage(1) }} /></div>}
      </div>}
    </footer>
  </section>
}
