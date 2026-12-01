import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { LoaderCircle, Plus, X } from 'lucide-react'
import { Button, EmptyState, FormField, SelectField, TextField } from '../../components/ui'
import { DatePicker } from '../../components/DatePicker'
import { areaVendorOptions, initialAreas } from '../areas/areaData'
import { loadDemoFpkSources } from './issuedFpkDemoData'
import type { FpkSource } from './issuedFpkDemoData'
import { getIssuedPORevisionNote, type IssuedPurchaseOrder } from './issuedPurchaseOrders'
import { SharedDataTable } from '../../components/SharedDataTable'

type Props = { orders: IssuedPurchaseOrder[]; onClose: () => void; onCreate: (order: IssuedPurchaseOrder) => void; initialOrder?: IssuedPurchaseOrder; onUpdate?: (order: IssuedPurchaseOrder) => void; revisionMode?: boolean; revisionNoteOverride?: string; revisionChangeOverride?: string }
type Errors = Partial<Record<'area' | 'vendor' | 'requiredDate' | 'allocation', string>>

const parseAllocation = (value: string | undefined): number | null => {
  const normalized = value?.trim()
  if (!normalized || !/^\d+$/.test(normalized)) return null
  const quantity = Number(normalized)
  return Number.isSafeInteger(quantity) ? quantity : null
}
const normalizeAllocation = (value: string | undefined) => value === undefined || value === '' ? value ?? '' : /^\d+$/.test(value) ? value.replace(/^0+(?=\d)/, '') : value

export function CreateIssuedPurchaseOrderModal({ orders, onClose, onCreate, initialOrder, onUpdate, revisionMode = false, revisionNoteOverride, revisionChangeOverride }: Props) {
  const [area, setArea] = useState(initialOrder?.area ?? '')
  const [vendor, setVendor] = useState(initialOrder?.vendor ?? '')
  const [requiredDate, setRequiredDate] = useState(initialOrder?.requiredDate ?? '')
  const [committedDate, setCommittedDate] = useState(initialOrder?.committedDate ?? '')
  const [erpNumber, setErpNumber] = useState(initialOrder?.erpNumber ?? '')
  const [vendorOptions, setVendorOptions] = useState<Array<{ value: string; label: string }>>(initialOrder ? [{ value: initialOrder.vendor, label: initialOrder.vendor }] : [])
  const [vendorsLoading, setVendorsLoading] = useState(false)
  const [sources, setSources] = useState<FpkSource[]>(initialOrder?.allocations?.map(({ quota: _quota, ...source }) => source) ?? [])
  const [allocations, setAllocations] = useState<Record<string, string>>(Object.fromEntries((initialOrder?.allocations ?? []).map((source) => [source.rowId, String(source.quota)])))
  const [allocationTouched, setAllocationTouched] = useState<Record<string, boolean>>({})
  const [allocationValidationAttempted, setAllocationValidationAttempted] = useState(false)
  const [sourcesLoading, setSourcesLoading] = useState(false)
  const [sourceError, setSourceError] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const sourceRequestId = useRef(0)
  const vendorRequestId = useRef(0)
  const submissionLock = useRef(false)

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape' && !submitting) onClose() }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [onClose, submitting])

  useEffect(() => {
    if (!initialOrder) return
    const selectedArea = initialAreas.find((item) => item.name === initialOrder.area)
    const assigned = new Set(selectedArea?.assignments.map((assignment) => assignment.vendor) ?? [])
    const available = areaVendorOptions.filter((option) => assigned.has(option.value))
    if (!available.some((option) => option.value === initialOrder.vendor)) available.unshift({ value: initialOrder.vendor, label: initialOrder.vendor })
    setVendorOptions(available)
  }, [initialOrder])

  const areaOptions = useMemo(() => [...new Set([...initialAreas.map((item) => item.name), ...(initialOrder ? [initialOrder.area] : [])])].map((name) => ({ value: name, label: name })), [initialOrder])
  const preservingLegacyDraft = Boolean(initialOrder && area === initialOrder.area && vendor === initialOrder.vendor && sources.length === 0 && !initialOrder.allocations?.length)
  const allocationTotal = sources.reduce((total, source) => total + (parseAllocation(allocations[source.rowId]) ?? 0), 0)
  const getAllocationError = (source: FpkSource) => {
    const value = allocations[source.rowId] ?? '0'
    const quantity = parseAllocation(value)
    if (quantity !== null && quantity > source.availableQuota) return `Maksimal ${source.availableQuota} kandidat untuk sumber FPK ini.`
    if (value.trim() && quantity === null) return 'Masukkan jumlah kandidat berupa bilangan bulat.'
    if ((allocationTouched[source.rowId] || allocationValidationAttempted) && quantity === null) return 'Masukkan jumlah alokasi.'
    return ''
  }
  const canSubmit = Boolean(area && vendor && requiredDate && (preservingLegacyDraft || sources.length > 0 && sources.some((source) => (parseAllocation(allocations[source.rowId]) ?? 0) > 0)) && !sourcesLoading && !sourceError && !submitting && sources.every((source) => {
    const quantity = parseAllocation(allocations[source.rowId])
    return quantity !== null && quantity <= source.availableQuota
  }))

  const changeArea = async (nextArea: string) => {
    sourceRequestId.current += 1
    const requestId = ++vendorRequestId.current
    setArea(nextArea)
    setVendor('')
    setVendorOptions([])
    setSources([])
    setAllocations({})
    setAllocationTouched({})
    setAllocationValidationAttempted(false)
    setSourcesLoading(false)
    setVendorsLoading(false)
    setSourceError('')
    setErrors((current) => ({ ...current, area: undefined, vendor: undefined, allocation: undefined }))
    if (!nextArea) return
    setVendorsLoading(true)
    try {
      await new Promise<void>((resolve) => window.setTimeout(resolve, 0))
      if (requestId !== vendorRequestId.current) return
      const selectedArea = initialAreas.find((item) => item.name === nextArea)
      const assigned = new Set(selectedArea?.assignments.map((assignment) => assignment.vendor) ?? [])
      const available = areaVendorOptions.map((option) => option.value).filter((name) => assigned.has(name))
      setVendorOptions(available.map((name) => ({ value: name, label: name })))
    } catch {
      if (requestId !== vendorRequestId.current) return
      setVendorOptions([])
    } finally {
      if (requestId === vendorRequestId.current) setVendorsLoading(false)
    }
  }

  const changeVendor = async (nextVendor: string) => {
    const requestId = ++sourceRequestId.current
    setVendor(nextVendor)
    setSources([])
    setAllocations({})
    setAllocationTouched({})
    setAllocationValidationAttempted(false)
    setSourceError('')
    setErrors((current) => ({ ...current, vendor: undefined, allocation: undefined }))
    if (!area || !nextVendor) return
    setSourcesLoading(true)
    try {
      const loaded = await loadDemoFpkSources(area)
      if (requestId !== sourceRequestId.current) return
      setSources(loaded)
      setAllocations(Object.fromEntries(loaded.map((source) => [source.rowId, '0'])))
    } catch {
      if (requestId !== sourceRequestId.current) return
      setSourceError('Sumber FPK gagal dimuat. Coba muat ulang daftar sumber.')
    } finally {
      if (requestId === sourceRequestId.current) setSourcesLoading(false)
    }
  }

  const reloadSources = () => { if (area && vendor) void changeVendor(vendor) }
  const updateAllocation = (source: FpkSource, value: string) => {
    setAllocations((current) => ({ ...current, [source.rowId]: value }))
    setErrors((current) => ({ ...current, allocation: undefined }))
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting || submissionLock.current) return
    setAllocationValidationAttempted(true)
    const normalizedAllocations = Object.fromEntries(sources.map((source) => [source.rowId, normalizeAllocation(allocations[source.rowId])]))
    setAllocations((current) => ({ ...current, ...normalizedAllocations }))
    const nextErrors: Errors = {}
    if (!area) nextErrors.area = 'Pilih area.'
    if (!vendor) nextErrors.vendor = 'Pilih vendor.'
    if (!requiredDate || Number.isNaN(Date.parse(`${requiredDate}T00:00:00`))) nextErrors.requiredDate = 'Pilih tanggal kebutuhan yang valid.'
    if (sources.length === 0 && !preservingLegacyDraft) nextErrors.allocation = 'Pilih area dan vendor dengan sumber FPK yang tersedia.'
    if (sources.some((source) => {
      const quantity = parseAllocation(normalizedAllocations[source.rowId])
      return quantity === null || quantity > source.availableQuota
    })) nextErrors.allocation = 'Periksa kembali alokasi. Setiap baris harus berada dalam sisa kuota yang tersedia.'
    if (sources.length > 0 && !sources.some((source) => (parseAllocation(normalizedAllocations[source.rowId]) ?? 0) > 0)) nextErrors.allocation = 'Alokasikan minimal satu kuota pada sumber FPK.'
    if (Object.keys(nextErrors).length) { setErrors(nextErrors); return }

    submissionLock.current = true
    setSubmitting(true)
    setSubmitError('')
    try {
      const now = new Date()
      const prefix = `PO/${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}/`
      const maxSequence = Math.max(0, ...orders.filter((order) => order.number.startsWith(prefix)).map((order) => Number(order.number.slice(prefix.length))))
      const number = initialOrder?.number ?? `${prefix}${String(maxSequence + 1).padStart(5, '0')}`
      const allocationLines = sources.map((source) => ({ ...source, quota: parseAllocation(normalizedAllocations[source.rowId]) ?? 0 }))
      const updated: IssuedPurchaseOrder = {
        ...(initialOrder ?? { number, status: 'Draft' as const }), number, vendor, area,
        quota: sources.length ? allocationLines.reduce((total, line) => total + line.quota, 0) : (initialOrder?.quota ?? 0), requiredDate,
        ...(revisionMode ? { committedDate: committedDate || undefined } : {}),
        ...(erpNumber.trim() ? { erpNumber: erpNumber.trim() } : { erpNumber: undefined }),
        allocations: sources.length ? allocationLines.filter((line) => line.quota > 0) : preservingLegacyDraft ? initialOrder?.allocations : undefined,
      }
      if (initialOrder) onUpdate?.(updated)
      else onCreate(updated)
      onClose()
    } catch {
      submissionLock.current = false
      setSubmitting(false)
      setSubmitError(revisionMode ? 'Revisi PO gagal disimpan. Silakan coba kembali.' : initialOrder ? 'Perubahan PO gagal disimpan. Silakan coba kembali.' : 'PO gagal dibuat. Silakan coba kembali.')
    }
  }

  return createPortal(<div className="po-create-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !submitting) onClose() }}><section className={`po-create-dialog po-create-dialog--allocation ${revisionMode ? 'po-create-dialog--revision' : ''}`} role="dialog" aria-modal="true" aria-labelledby="po-create-title" onMouseDown={(event) => event.stopPropagation()}>
    <header><div><h2 id="po-create-title">{revisionMode ? 'Penyesuaian PO' : initialOrder ? 'Ubah Detail PO' : 'Pembuatan PO'}</h2><p>{revisionMode ? `Penyesuaian memperbarui ${initialOrder?.number} dan mengirimkannya kembali untuk persetujuan internal.` : initialOrder ? `Perubahan akan disimpan pada ${initialOrder.number}.` : 'Pilih area dan vendor untuk melihat alokasi FPK disetujui yang masih tersedia.'}</p></div><Button variant="icon" aria-label={revisionMode ? 'Tutup penyesuaian PO' : 'Tutup pembuatan PO'} onClick={onClose} disabled={submitting}><X size={21} /></Button></header>
    <form onSubmit={submit} noValidate>
      <div className="po-create-body">
        {revisionMode && <section className="po-revision-note-readonly" aria-labelledby="po-saved-revision-note-label">{revisionChangeOverride && <><strong>Perubahan yang diminta</strong><p>{revisionChangeOverride}</p></>}<strong id="po-saved-revision-note-label">Catatan Revisi</strong><p>{(revisionNoteOverride ?? getIssuedPORevisionNote(initialOrder!)) || 'Catatan revisi tidak tersedia pada data PO ini.'}</p></section>}
        <div className="po-create-form-grid">
          <FormField label="Area"><SelectField value={area} options={[{ value: '', label: 'Pilih area' }, ...areaOptions]} onValueChange={(value) => void changeArea(value)} ariaLabel="Pilih area" invalid={Boolean(errors.area)} ariaDescribedBy={errors.area ? 'po-area-error' : undefined} />{errors.area && <small className="po-field-error" id="po-area-error" role="alert">{errors.area}</small>}</FormField>
          <FormField label="Vendor"><SelectField value={vendor} options={[{ value: '', label: vendorsLoading ? 'Memuat vendor…' : area ? 'Pilih vendor' : 'Pilih area terlebih dahulu' }, ...vendorOptions]} onValueChange={(value) => void changeVendor(value)} ariaLabel="Pilih vendor" disabled={!area || vendorsLoading || vendorOptions.length === 0} invalid={Boolean(errors.vendor)} ariaDescribedBy={errors.vendor ? 'po-vendor-error' : undefined} />{errors.vendor && <small className="po-field-error" id="po-vendor-error" role="alert">{errors.vendor}</small>}{area && !vendorsLoading && vendorOptions.length === 0 && <small className="po-help-text">Belum ada vendor yang tersedia untuk area ini.</small>}</FormField>
          <FormField label="Tanggal Dibutuhkan"><DatePicker value={requiredDate} onChange={(value) => { setRequiredDate(value); setErrors((current) => ({ ...current, requiredDate: undefined })) }} ariaLabel="Tanggal dibutuhkan" ariaDescribedBy={errors.requiredDate ? 'po-required-date-error' : undefined} required invalid={Boolean(errors.requiredDate)} />{errors.requiredDate && <small className="po-field-error" id="po-required-date-error" role="alert">{errors.requiredDate}</small>}</FormField>
          {revisionMode && <FormField label="Tanggal Komitmen"><DatePicker value={committedDate} onChange={setCommittedDate} ariaLabel="Tanggal komitmen" /></FormField>}
          <FormField label="No. PO ERP (Opsional)"><TextField value={erpNumber} onChange={(event) => setErpNumber(event.target.value)} placeholder="Masukkan No. PO ERP" aria-label="Nomor PO ERP (opsional)" /></FormField>
        </div>
        <div className="po-fpk-section">
            <div className="po-fpk-heading"><div><h3>Sumber FPK</h3><p>Total alokasi saat ini: <strong>{allocationTotal}</strong> kandidat.</p></div>{sourcesLoading && <span className="po-loading-label"><LoaderCircle size={15} />Memuat sumber FPK</span>}</div>
          {errors.allocation && <div className="po-form-error" role="alert">{errors.allocation}</div>}
          {sourceError && <div className="po-form-error" role="alert">{sourceError} <Button variant="link" onClick={reloadSources}>Coba lagi</Button></div>}
            {!area || !vendor ? <div className="po-fpk-empty" role="status">Pilih area dan vendor terlebih dahulu untuk melihat sumber FPK.</div> : sourcesLoading ? <div className="po-fpk-empty" role="status"><LoaderCircle size={18} className="po-spinner" />Memuat sumber FPK…</div> : !sourceError && sources.length === 0 ? <EmptyState className="empty-state--compact" title="Tidak ada sumber FPK tersedia" text="Tidak ada FPK disetujui dengan sisa kuota untuk vendor dan area ini." /> : !sourceError && <div className="po-fpk-table-wrap"><SharedDataTable dataCount={sources.length} caption="Sumber FPK untuk Purchase Order"><table className="po-fpk-table"><caption className="sr-only">Sumber FPK, posisi, kuota, dan alokasi PO</caption><thead><tr><th>Sumber FPK</th><th>Posisi &amp; kontrak</th><th>Kuota yang diminta</th><th>Alokasi PO</th></tr></thead><tbody>{sources.map((source) => {
              const allocation = allocations[source.rowId] ?? '0'
              const quantity = parseAllocation(allocation)
              const rowError = getAllocationError(source)
              const remaining = quantity === null ? null : source.availableQuota - quantity
              const errorId = `allocation-error-${source.rowId}`
              return <tr key={source.rowId}><td><strong>{source.fpkNumber}</strong><small>Mulai {new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${source.startDate}T00:00:00Z`))}</small></td><td><strong>{source.position}</strong><small>{source.contract}</small></td><td><strong>{source.requestedQuota} kandidat</strong><small className={remaining !== null && remaining < 0 ? 'po-allocation-remaining is-invalid' : ''}>{remaining === null ? 'Sisa kuota belum dapat dihitung' : remaining < 0 ? `Melebihi ${Math.abs(remaining)} kandidat` : `Tersisa ${remaining} kandidat`}</small></td><td><div className="po-allocation-control"><TextField className={`po-allocation-input${rowError ? ' is-invalid' : ''}`} type="number" min="0" max={source.availableQuota} step="1" inputMode="numeric" value={allocation} onChange={(event) => updateAllocation(source, event.target.value)} onBlur={(event) => { setAllocationTouched((current) => ({ ...current, [source.rowId]: true })); updateAllocation(source, normalizeAllocation(event.currentTarget.value)) }} aria-invalid={Boolean(rowError)} aria-describedby={rowError ? errorId : undefined} aria-label={`Alokasi PO untuk ${source.fpkNumber}, ${source.position}, ${source.contract}`} />{rowError && <small className="po-field-error po-allocation-error" id={errorId} role="alert">{rowError}</small>}</div></td></tr>
            })}</tbody></table></SharedDataTable></div>}
        </div>
        <p className="po-prototype-note">{revisionMode ? 'Penyesuaian memperbarui PO yang sama dan kembali ke persetujuan internal. Perubahan tersimpan selama sesi demo lokal.' : 'PO baru disimpan sebagai Draf. Mode demo lokal memakai data Area/Vendor aplikasi dan contoh FPK yang disetujui; perubahan tidak tersimpan ke server.'} Total kuota mengikuti alokasi sumber yang dipilih.</p>
      </div>
      {submitError && <div className="po-form-error po-submit-error" role="alert">{submitError}</div>}
      <footer className="action-footer"><Button variant="outline" onClick={onClose} disabled={submitting}>Batalkan</Button><Button variant="primary" type="submit" disabled={!canSubmit}>{submitting ? <><LoaderCircle size={16} className="po-spinner" />{revisionMode ? 'Menyimpan revisi...' : initialOrder ? 'Menyimpan perubahan...' : 'Membuat PO...'}</> : <>{!initialOrder && <Plus size={16} />}{revisionMode ? 'Revisi PO' : initialOrder ? 'Simpan Perubahan' : 'Buat PO'}</>}</Button></footer>
    </form>
  </section></div>, document.body)
}

