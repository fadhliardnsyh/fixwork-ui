import { useRef, useState } from 'react'
import { Edit3, MoreHorizontal, Plus, Search, Trash2 } from 'lucide-react'
import { ActionPopover, Button, Checkbox, EmptyState, FormField, SelectField, SegmentedTabs, Surface, TabPanel, TextField } from '../../components/ui'
import { DatePicker } from '../../components/DatePicker'
import { SharedDataTable } from '../../components/SharedDataTable'
import { allEmployeesEligibility, normalizePayrollEligibility } from './payrollEligibility'
import type { PayrollEligibility } from './payrollEligibility'
import { PositionAllowancePage } from './PositionAllowancePage'

export type PayrollCategory = 'earning' | 'deduction'
export type PayrollCalculationMethod = 'fixed' | 'percentage'
export type PayrollApplicationPeriod = 'daily' | 'monthly'
export type PayrollEffectivePeriod = 'fixed' | 'dated'
export type PayrollComponent = { id: string; name: string; code: string; active: boolean; effectivePeriod: PayrollEffectivePeriod; effectiveStartDate: string; effectiveEndDate: string; category: PayrollCategory; applicationPeriod: PayrollApplicationPeriod | ''; calculationMethod: PayrollCalculationMethod | ''; calculationBasis: 'basic-salary' | ''; fixedAmount: number | ''; eligibility: PayrollEligibility; taxLineNumber?: string; taxSubLineNumber?: string; includedGross?: boolean; grossCalculationMethod?: 'gross-up' | 'gross' | ''; taxCalculationType?: 'non-taxable' | 'ter' | 'final' | '' }

const baseRoute = '/compensation-benefit/komponen-payroll'
const storageKey = 'fixwork-payroll-components-v1'
export const readPayrollComponents = (): PayrollComponent[] => {
  try {
    const saved = window.localStorage.getItem(storageKey)
    if (!saved) return []
    const parsed: unknown = JSON.parse(saved)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object' && typeof item.id === 'string' && typeof item.name === 'string' && (item.category === 'earning' || item.category === 'deduction'))).map((item) => ({
      id: item.id as string,
      name: item.name as string,
      code: typeof item.code === 'string' ? item.code : '',
      active: typeof item.active === 'boolean' ? item.active : true,
      effectiveStartDate: typeof item.effectiveStartDate === 'string' ? item.effectiveStartDate : '',
      effectiveEndDate: typeof item.effectiveEndDate === 'string' ? item.effectiveEndDate : '',
      effectivePeriod: item.effectivePeriod === 'dated' || item.effectivePeriod === 'fixed' ? item.effectivePeriod : item.effectiveStartDate || item.effectiveEndDate ? 'dated' : 'fixed',
      category: item.category as PayrollCategory,
      applicationPeriod: item.applicationPeriod === 'daily' ? 'daily' : 'monthly',
      calculationMethod: item.calculationMethod === 'percentage' ? 'percentage' : 'fixed',
      calculationBasis: 'basic-salary',
      fixedAmount: typeof item.fixedAmount === 'number' && Number.isFinite(item.fixedAmount) ? item.fixedAmount : '',
      taxLineNumber: typeof item.taxLineNumber === 'string' ? item.taxLineNumber : '',
      taxSubLineNumber: typeof item.taxSubLineNumber === 'string' ? item.taxSubLineNumber : '',
      includedGross: item.includedGross === true,
      grossCalculationMethod: item.grossCalculationMethod === 'gross-up' || item.grossCalculationMethod === 'gross' ? item.grossCalculationMethod : '',
      taxCalculationType: item.taxCalculationType === 'non-taxable' || item.taxCalculationType === 'ter' || item.taxCalculationType === 'final' ? item.taxCalculationType : '',
      eligibility: normalizePayrollEligibility(item.eligibility, !Object.prototype.hasOwnProperty.call(item, 'eligibility')),
    }))
  } catch { return [] }
}

const periodOptions = [{ value: 'daily', label: 'Per hari' }, { value: 'monthly', label: 'Per bulan' }]
const effectivePeriodOptions = [{ value: 'fixed', label: 'Tetap' }, { value: 'dated', label: 'Ada masa berlaku' }]
const calculationOptions = [{ value: 'fixed', label: 'Nominal tetap (Rp)' }, { value: 'percentage', label: 'Persentase (%)' }]
const grossCalculationOptions = [{ value: 'gross-up', label: 'Gross Up' }, { value: 'gross', label: 'Gross' }]
const taxCalculationOptions = [{ value: 'non-taxable', label: 'Tidak Kena Pajak' }, { value: 'ter', label: 'Tingkat Efektif Rata-rata (TER)' }, { value: 'final', label: 'PPh Final' }]
const categoryOptions = [{ value: 'earning', label: 'Penghasilan Tambahan' }, { value: 'deduction', label: 'Potongan Tambahan' }]
const newComponent = (category: PayrollCategory): PayrollComponent => ({ id: crypto.randomUUID(), name: '', code: '', active: true, effectivePeriod: 'fixed', effectiveStartDate: '', effectiveEndDate: '', category, applicationPeriod: 'monthly', calculationMethod: 'fixed', calculationBasis: 'basic-salary', fixedAmount: '', eligibility: allEmployeesEligibility(), taxLineNumber: '', taxSubLineNumber: '', includedGross: false, grossCalculationMethod: '', taxCalculationType: '' })
const componentFormRoute = (component: PayrollComponent) => `${baseRoute}/${encodeURIComponent(component.id)}/edit?category=${component.category}`
const formatRupiah = (amount: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(amount)
const formatEffectiveDate = (date: string) => {
  const [year, month, day] = date.split('-').map(Number)
  return year && month && day ? new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(year, month - 1, day)) : ''
}
const formatEffectivePeriod = (component: PayrollComponent) => {
  if (component.effectivePeriod === 'fixed') return 'Tetap'
  if (!component.effectiveStartDate && !component.effectiveEndDate) return 'Ada masa berlaku'
  return `${component.effectiveStartDate ? formatEffectiveDate(component.effectiveStartDate) : 'Tanpa batas awal'} – ${component.effectiveEndDate ? formatEffectiveDate(component.effectiveEndDate) : 'Tanpa batas akhir'}`
}

function ComponentFormPage({ route, components, onNavigate, onSaveComponents }: { route: string; components: PayrollComponent[]; onNavigate: (route: string) => void; onSaveComponents: (components: PayrollComponent[]) => void }) {
  const routePath = route.split('?')[0]
  const query = new URLSearchParams(route.split('?')[1] ?? '')
  const editingId = routePath.match(/^\/compensation-benefit\/komponen-payroll\/([^/]+)\/edit$/)?.[1]
  const isCreate = routePath === `${baseRoute}/new`
  const existing = editingId ? components.find((item) => item.id === decodeURIComponent(editingId)) : undefined
  const categoryParam = query.get('category')
  const categoryFromRoute: PayrollCategory | null = categoryParam === 'earning' || categoryParam === 'deduction' ? categoryParam : null
  const [draft, setDraft] = useState<PayrollComponent>(() => existing ? { ...existing } : newComponent(categoryFromRoute ?? 'earning'))
  const [error, setError] = useState('')
  const codeError = draft.code && !/^\d+$/.test(draft.code) ? 'Kode komponen hanya boleh berisi angka.' : draft.code.length > 4 ? 'Kode komponen maksimal 4 digit.' : draft.code && components.some((item) => item.id !== draft.id && item.code.trim() === draft.code.trim()) ? 'Kode komponen sudah digunakan. Masukkan kode lain.' : ''
  const categoryLabel = draft.category === 'earning' ? 'Penghasilan Tambahan' : 'Potongan Tambahan'
  const title = isCreate ? `Tambah Komponen ${categoryLabel}` : `Ubah Komponen ${categoryLabel}`
  const backToList = (category = draft.category) => onNavigate(`${baseRoute}?category=${category}`)
  const changeCalculationMethod = (value: string) => {
    setError('')
    setDraft({ ...draft, calculationMethod: value as PayrollCalculationMethod, calculationBasis: value === 'percentage' ? 'basic-salary' : draft.calculationBasis, fixedAmount: '' })
  }
  const save = () => {
    if (!draft.code.trim()) {
      setError('Kode komponen wajib diisi.')
      return
    }
    if (codeError) { setError(codeError); return }
    if (!draft.name.trim()) {
      setError('Nama komponen wajib diisi.')
      return
    }
    if (!draft.applicationPeriod) {
      setError('Pilih periode penerapan untuk komponen otomatis.')
      return
    }
    if (!draft.calculationMethod) {
      setError('Pilih metode perhitungan untuk komponen otomatis.')
      return
    }
    if (draft.calculationMethod === 'fixed' && (draft.fixedAmount === '' || !Number.isFinite(draft.fixedAmount) || draft.fixedAmount < 0)) {
      setError('Masukkan nominal tetap yang valid.')
      return
    }
    const activeDraft: PayrollComponent = { ...draft,
      ...(draft.category === 'deduction' ? { taxLineNumber: '', taxSubLineNumber: '', includedGross: false, grossCalculationMethod: '', taxCalculationType: '' } : {}),
      ...(draft.effectivePeriod === 'fixed' ? { effectiveStartDate: '', effectiveEndDate: '' } : {}),
      eligibility: draft.eligibility.mode === 'all-employees' ? allEmployeesEligibility() : draft.eligibility,
    }
    const next = existing
      ? components.map((item) => item.id === existing.id ? { ...activeDraft, name: activeDraft.name.trim() } : item)
      : [...components, { ...activeDraft, name: activeDraft.name.trim() }]
    onSaveComponents(next)
    backToList()
  }

  if (!isCreate && !existing) return <main className="content payroll-component-form-page"><Surface><EmptyState title="Komponen tidak ditemukan" text="Komponen ini mungkin sudah dihapus atau tautannya tidak valid." action={<Button variant="outline" onClick={() => backToList()}>Kembali ke komponen payroll</Button>} /></Surface></main>
  if (isCreate && !categoryFromRoute) return <main className="content payroll-component-form-page"><Surface><EmptyState title="Kategori komponen belum dipilih" text="Mulai dari tab Penghasilan atau Potongan agar komponen tersimpan pada kategori yang tepat." action={<Button variant="outline" onClick={() => onNavigate(baseRoute)}>Pilih kategori komponen</Button>} /></Surface></main>

  return <main className={`content payroll-component-form-page${draft.category === 'earning' ? ' payroll-component-form-page--earning' : ''}`}>
    <header className="payroll-component-form-heading"><div><h1>{title}</h1><p>Atur cara komponen ini dihitung dan diterapkan dalam payroll.</p></div></header>
    {draft.category === 'earning' ? <>
      <section className="payroll-component-form-section payroll-component-form-section--group">
        <h2>Informasi komponen</h2>
        <div className="payroll-component-tax-row payroll-component-tax-row--two">
          <FormField label="Nama Komponen *"><TextField autoFocus value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} placeholder="Contoh: Tunjangan transportasi" aria-label="Nama komponen" required /></FormField>
          <div className="payroll-component-field-group"><FormField label="Kode Komponen *"><TextField value={draft.code} onChange={(event) => setDraft({ ...draft, code: event.target.value })} placeholder="Contoh: 1001" inputMode="numeric" aria-label="Kode komponen" aria-invalid={Boolean(codeError)} aria-describedby={codeError ? 'payroll-component-code-error' : undefined} /></FormField>{codeError ? <p id="payroll-component-code-error" className="payroll-component-field-error" role="alert">{codeError}</p> : <p className="payroll-component-method-help">Masukkan kode unik, maksimal 4 digit.</p>}</div>
        </div>
      </section>
      <section className="payroll-component-form-section payroll-component-form-section--group">
        <h2>Informasi pajak</h2>
        <div className="payroll-component-tax-fields">
          <div className="payroll-component-tax-row payroll-component-tax-row--two">
            <FormField label="Tax Line Number"><TextField type="number" min="0" step="1" value={draft.taxLineNumber ?? ''} onChange={(event) => setDraft({ ...draft, taxLineNumber: event.target.value })} aria-label="Tax Line Number" /></FormField>
            <FormField label="Tax Sub Line Number"><TextField type="number" min="0" step="1" value={draft.taxSubLineNumber ?? ''} onChange={(event) => setDraft({ ...draft, taxSubLineNumber: event.target.value })} aria-label="Tax Sub Line Number" /></FormField>
          </div>
          <div className="payroll-component-tax-row payroll-component-tax-row--three">
            <FormField label="Termasuk Gross"><div className="payroll-component-gross-toggle"><Checkbox className="payroll-component-status-switch" role="switch" aria-label="Termasuk Gross" aria-checked={draft.includedGross === true} checked={draft.includedGross === true} onChange={(event) => setDraft({ ...draft, includedGross: event.currentTarget.checked })} /><span>{draft.includedGross ? 'Ya' : 'Tidak'}</span></div></FormField>
            <FormField label="Metode Perhitungan"><SelectField value={draft.grossCalculationMethod ?? ''} options={grossCalculationOptions} onValueChange={(value) => setDraft({ ...draft, grossCalculationMethod: value as PayrollComponent['grossCalculationMethod'] })} ariaLabel="Metode Perhitungan Gross" placeholder="Pilih metode" /></FormField>
            <FormField label="Jenis Perhitungan Pajak"><SelectField value={draft.taxCalculationType ?? ''} options={taxCalculationOptions} onValueChange={(value) => setDraft({ ...draft, taxCalculationType: value as PayrollComponent['taxCalculationType'] })} ariaLabel="Jenis Perhitungan Pajak" placeholder="Pilih jenis pajak" /></FormField>
          </div>
        </div>
      </section>
      <section className="payroll-component-form-section payroll-component-form-section--group">
        <h2>Periode dan nominal</h2>
        <div className="payroll-component-form-grid">
          <FormField label="Periode penerapan"><SelectField value={draft.applicationPeriod} options={periodOptions} onValueChange={(value) => { setError(''); setDraft({ ...draft, applicationPeriod: value as PayrollApplicationPeriod }) }} ariaLabel="Periode penerapan" /></FormField>
          <FormField label="Metode nominal komponen"><SelectField value={draft.calculationMethod} options={calculationOptions} onValueChange={changeCalculationMethod} ariaLabel="Metode nominal komponen" /></FormField>
          {draft.calculationMethod === 'fixed' && <div className="payroll-component-field-group payroll-component-dependent-field payroll-component-field-wide"><FormField label={`Nominal tetap ${draft.applicationPeriod === 'daily' ? 'per hari' : 'per bulan'} (Rp) *`}><TextField type="number" min="0" step="1" value={draft.fixedAmount} onChange={(event) => { setError(''); setDraft({ ...draft, fixedAmount: event.target.value === '' ? '' : Number(event.target.value) }) }} placeholder="Contoh: 500000" aria-label={`Nominal tetap ${draft.applicationPeriod === 'daily' ? 'per hari' : 'per bulan'}`} required /></FormField><p className="payroll-component-method-help">Nominal yang dikonfigurasi untuk satu periode penerapan. Perubahan periode tidak mengubah nilai yang dimasukkan.</p></div>}
          {draft.calculationMethod === 'percentage' && <div className="payroll-component-field-group payroll-component-dependent-field payroll-component-field-wide"><FormField label="Dasar Perhitungan"><TextField className="payroll-component-basis-control" value="Gaji Pokok" disabled aria-label="Dasar Perhitungan" aria-describedby="payroll-component-calculation-basis-help" /></FormField><p id="payroll-component-calculation-basis-help" className="payroll-component-method-help">Persentase saat ini dihitung berdasarkan gaji pokok. Komponen penghasilan lain belum didukung sebagai dasar perhitungan.</p></div>}
        </div>
      </section>
    </> : <section className="payroll-component-form-section"><div className="payroll-component-form-grid">
        <FormField label="Nama komponen"><TextField autoFocus value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} placeholder="Contoh: Potongan keterlambatan" aria-label="Nama komponen" required /></FormField>
        <div className="payroll-component-field-group"><FormField label="Kode Komponen *"><TextField value={draft.code} onChange={(event) => setDraft({ ...draft, code: event.target.value })} placeholder="Contoh: 1001" inputMode="numeric" aria-label="Kode komponen" aria-invalid={Boolean(codeError)} aria-describedby={codeError ? 'payroll-component-code-error' : undefined} /></FormField>{codeError ? <p id="payroll-component-code-error" className="payroll-component-field-error" role="alert">{codeError}</p> : <p className="payroll-component-method-help">Masukkan kode unik, maksimal 4 digit.</p>}</div>
        <FormField label="Periode penerapan"><SelectField value={draft.applicationPeriod} options={periodOptions} onValueChange={(value) => { setError(''); setDraft({ ...draft, applicationPeriod: value as PayrollApplicationPeriod }) }} ariaLabel="Periode penerapan" /></FormField>
        <FormField label="Metode perhitungan"><SelectField value={draft.calculationMethod} options={calculationOptions} onValueChange={changeCalculationMethod} ariaLabel="Metode perhitungan" /></FormField>
        {draft.calculationMethod === 'fixed' && <div className="payroll-component-field-group payroll-component-dependent-field payroll-component-field-wide"><FormField label={`Nominal tetap ${draft.applicationPeriod === 'daily' ? 'per hari' : 'per bulan'} (Rp) *`}><TextField type="number" min="0" step="1" value={draft.fixedAmount} onChange={(event) => { setError(''); setDraft({ ...draft, fixedAmount: event.target.value === '' ? '' : Number(event.target.value) }) }} placeholder="Contoh: 500000" aria-label={`Nominal tetap ${draft.applicationPeriod === 'daily' ? 'per hari' : 'per bulan'}`} required /></FormField><p className="payroll-component-method-help">Nominal yang dikonfigurasi untuk satu periode penerapan. Perubahan periode tidak mengubah nilai yang dimasukkan.</p></div>}
        {draft.calculationMethod === 'percentage' && <div className="payroll-component-field-group payroll-component-dependent-field payroll-component-field-wide"><FormField label="Dasar Perhitungan"><TextField className="payroll-component-basis-control" value="Gaji Pokok" disabled aria-label="Dasar Perhitungan" aria-describedby="payroll-component-calculation-basis-help" /></FormField><p id="payroll-component-calculation-basis-help" className="payroll-component-method-help">Persentase saat ini dihitung berdasarkan gaji pokok. Komponen penghasilan lain belum didukung sebagai dasar perhitungan.</p></div>}
      </div></section>}
    <section className={`payroll-component-form-section payroll-component-effective-section${draft.category === 'earning' ? ' payroll-component-form-section--group' : ''}`}>
      {draft.category === 'earning' && <h2>Masa berlaku</h2>}
      <FormField label="Masa berlaku *"><SelectField value={draft.effectivePeriod} options={effectivePeriodOptions} onValueChange={(value) => setDraft({ ...draft, effectivePeriod: value as PayrollEffectivePeriod })} ariaLabel="Masa berlaku" /></FormField>
      {draft.effectivePeriod === 'dated' && <div className="payroll-component-form-grid payroll-component-effective-dates"><FormField label="Tanggal mulai"><DatePicker value={draft.effectiveStartDate} onChange={(value) => setDraft({ ...draft, effectiveStartDate: value })} ariaLabel="Tanggal mulai" /></FormField><FormField label="Tanggal selesai"><DatePicker value={draft.effectiveEndDate} onChange={(value) => setDraft({ ...draft, effectiveEndDate: value })} ariaLabel="Tanggal selesai" /></FormField></div>}
    </section>
    <section className={`payroll-component-form-section payroll-component-status-section${draft.category === 'earning' ? ' payroll-component-form-section--group' : ''}`}>
      {draft.category === 'earning' ? <><h2>Status</h2><div className="payroll-component-status-row"><div className="payroll-component-status-action"><span aria-live="polite">{draft.active ? 'Aktif' : 'Nonaktif'}</span><Checkbox className="payroll-component-status-switch" role="switch" aria-label="Status komponen" aria-checked={draft.active} checked={draft.active} onChange={(event) => setDraft({ ...draft, active: event.currentTarget.checked })} /></div></div></> : <div className="payroll-component-status-row"><div className="payroll-component-status-copy"><strong>Status</strong><p>Status ini ditampilkan di daftar komponen sebagai aktif atau nonaktif.</p></div><div className="payroll-component-status-action"><span aria-live="polite">{draft.active ? 'Aktif' : 'Nonaktif'}</span><Checkbox className="payroll-component-status-switch" role="switch" aria-label="Status komponen" aria-checked={draft.active} checked={draft.active} onChange={(event) => setDraft({ ...draft, active: event.currentTarget.checked })} /></div></div>}
    </section>
    {error && <p className="payroll-component-error" role="alert">{error}</p>}
    <footer className="payroll-component-form-footer form-action-bar performance-editor-footer"><div /><div><Button variant="outline" onClick={() => backToList()}>Batal</Button><Button variant="primary" onClick={save}>Simpan komponen</Button></div></footer>
  </main>
}

export function PayrollComponentsPage({ route, onNavigate }: { route: string; onNavigate: (route: string) => void }) {
  const [components, setComponents] = useState<PayrollComponent[]>(readPayrollComponents)
  const routePath = route.split('?')[0]
  const query = new URLSearchParams(route.split('?')[1] ?? '')
  const [category, setCategory] = useState<PayrollCategory>(query.get('category') === 'deduction' ? 'deduction' : 'earning')
  const [search, setSearch] = useState('')
  const [activeAction, setActiveAction] = useState<string | null>(null)
  const actionRef = useRef<HTMLDivElement>(null)
  const visible = components.filter((item) => item.category === category && `${item.name} ${item.code}`.toLocaleLowerCase('id-ID').includes(search.trim().toLocaleLowerCase('id-ID')))
  const remove = (id: string) => {
    const updated = components.filter((item) => item.id !== id)
    setComponents(updated)
    window.localStorage.setItem(storageKey, JSON.stringify(updated))
  }
  const calculationLabel = (method: PayrollCalculationMethod) => calculationOptions.find((option) => option.value === method)?.label ?? method
  const saveComponents = (next: PayrollComponent[]) => {
    setComponents(next)
    window.localStorage.setItem(storageKey, JSON.stringify(next))
  }

  if (routePath === `${baseRoute}/position-allowance`) return <PositionAllowancePage onNavigate={onNavigate} />
  if (routePath !== baseRoute) return <ComponentFormPage key={routePath} route={route} components={components} onNavigate={onNavigate} onSaveComponents={saveComponents} />

  return <main className="content payroll-components-content">
    <div className="payroll-components-heading"><div><div className="eyebrow">KOMPENSASI &amp; BENEFIT</div><h1>Komponen Payroll</h1><p>Kelola komponen Penghasilan Tambahan dan Potongan Tambahan untuk digunakan kembali di periode payroll.</p></div></div>
    <SegmentedTabs value={category} onChange={(next) => { setCategory(next as PayrollCategory); setSearch(''); setActiveAction(null) }} ariaLabel="Kategori komponen payroll" options={categoryOptions} />
    <TabPanel activeKey={category} className="payroll-components-panel"><Surface className="payroll-components-list">
      <div className="payroll-components-toolbar"><TextField leading={<Search size={16} />} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari nama atau kode" aria-label="Cari nama atau kode komponen" /><Button variant="primary" onClick={() => onNavigate(`${baseRoute}/new?category=${category}`)}><Plus size={16} />Tambah</Button></div>
      <SharedDataTable wrapperClassName="payroll-components-shared-table" dataCount={visible.length} caption={category === 'earning' ? 'Komponen Penghasilan Tambahan' : 'Komponen Potongan Tambahan'} stickyActionColumn>
        <table className="payroll-components-table"><thead><tr><th>Kode</th><th>Nama komponen</th><th>Status</th><th>Periode efektif</th><th>Periode penerapan</th><th>Metode perhitungan</th><th>Nominal tetap</th><th className="action-cell">Aksi</th></tr></thead><tbody>
          {visible.map((item) => <tr key={item.id}><td><strong>{item.code || '—'}</strong></td><td><strong>{item.name}</strong></td><td><span className={`payroll-status-badge payroll-status-badge--${item.active ? 'active' : 'inactive'}`}>{item.active ? 'Aktif' : 'Tidak aktif'}</span></td><td>{formatEffectivePeriod(item)}</td><td>{item.applicationPeriod === 'daily' ? 'Per hari' : 'Per bulan'}</td><td>{calculationLabel(item.calculationMethod || 'fixed')}</td><td>{item.calculationMethod === 'fixed' && item.fixedAmount !== '' ? formatRupiah(item.fixedAmount) : '—'}</td><td className="action-cell"><div className="candidate-action-control" ref={activeAction === item.id ? actionRef : undefined}><Button variant="icon" className="more-action" onClick={() => setActiveAction(activeAction === item.id ? null : item.id)} aria-expanded={activeAction === item.id} aria-haspopup="menu" aria-label={`Aksi ${item.name}`}><MoreHorizontal size={20} /></Button><ActionPopover open={activeAction === item.id} anchorRef={actionRef} label={`Aksi ${item.name}`} onClose={() => setActiveAction(null)} actions={[{ label: 'Edit komponen', icon: <Edit3 size={16} />, onSelect: () => onNavigate(componentFormRoute(item)) }, { label: 'Hapus komponen', icon: <Trash2 size={16} />, onSelect: () => remove(item.id) }]} /></div></td></tr>)}
          {visible.length === 0 && <EmptyState asTableRow colSpan={8} className="empty-state--table" title={search ? 'Komponen tidak ditemukan' : 'Belum ada komponen'} text={search ? 'Coba ubah kata kunci pencarian.' : 'Tambahkan definisi komponen agar dapat digunakan pada payroll.'} />}
        </tbody></table>
      </SharedDataTable>
    </Surface></TabPanel>
  </main>
}
