import { useMemo, useRef, useState } from 'react'
import { Download, Edit3, MoreHorizontal, Plus, Search, Trash2, Upload } from 'lucide-react'
import { ActionPopover, Button, EmptyState, FormField, MultiSelectField, ProgressStepper, SelectField, Surface, TextAreaField, TextField, Toast } from '../../components/ui'
import type { ToastMessage } from '../../components/ui'
import { SharedDataTable } from '../../components/SharedDataTable'
import type { ScheduleTemplate } from '../schedule/scheduleData'
import { areaOrganization, companyOrganization, flattenOrganization, projectOrganization } from '../organization/organizationDemoData'
import { positionTitleKey, type JobPosition } from './jobPositionData'
const educationLevels = ['SMA', 'D3', 'S1', 'S2', 'S3']
const competencyOptions = ['Komunikasi', 'Kerja sama', 'Kepemimpinan', 'Analisis data', 'Pemecahan masalah', 'Manajemen waktu', 'Pengembangan perangkat lunak', 'Desain produk'].map((label) => ({ value: label, label }))
const seed: JobPosition[] = [
  ['POS-0001','Fullstack Developer','office-default','1','3','23','','S1',''], ['POS-0002','UI/UX Designer','office-default','2','','23','','S1',''],
  ['POS-0003','Product Manager','office-default','1','3','24','30','S1','S2'], ['POS-0004','Digital Marketing','office-default','2','','23','28','S1',''],
  ['POS-0005','Customer Service','shift-ops','0','','21','28','SMA',''], ['POS-0006','Driver','shift-ops','1','','20','35','SMA',''],
  ['POS-0007','Finance','office-default','0','3','20','','S1',''], ['POS-0008','Helper','shift-ops','0','','19','25','SMA',''],
].map(([id,name,scheduleId,minExperience,maxExperience,minAge,maxAge,minEducation,maxEducation]) => ({ id, name, scheduleId, minExperience, maxExperience, minAge, maxAge, minEducation, maxEducation, description: '', qualifications: [], competencies: [] }))
const emptyPosition = (id: string): JobPosition => ({ id, name: '', scheduleId: '', description: '', qualifications: [], competencies: [], minEducation: '', maxEducation: '', minExperience: '', maxExperience: '', minAge: '', maxAge: '' })
const years = (value: string) => value ? `${value} Tahun` : '—'

export function MasterPositionPage({ positions, onPositionsChange, schedules, onNavigate, isCreate = false, editId }: { positions: JobPosition[]; onPositionsChange: (positions: JobPosition[]) => void; schedules: ScheduleTemplate[]; onNavigate: (route: string) => void; isCreate?: boolean; editId?: string }) {
  const [search, setSearch] = useState('')
  const [activeAction, setActiveAction] = useState<string | null>(null)
  const [step, setStep] = useState(1)
  const [draft, setDraft] = useState<JobPosition>(() => editId ? positions.find((position) => position.id === decodeURIComponent(editId)) ?? emptyPosition(nextId(positions)) : emptyPosition(nextId(positions)))
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const actionRef = useRef<HTMLDivElement>(null)
  const update = (key: keyof JobPosition, value: string | string[]) => { setDraft((current) => ({ ...current, [key]: value })); setErrors((current) => { const next = { ...current }; delete next[key]; if (key.startsWith('min')) delete next[key.replace('min','max') as keyof JobPosition]; return next }) }
  const scheduleOptions = schedules.filter((item) => item.status === 'Aktif').map((item) => ({ value: item.id, label: item.name, description: item.kind }))
  const filtered = useMemo(() => positions.filter((position) => `${position.name} ${position.id}`.toLocaleLowerCase('id-ID').includes(search.trim().toLocaleLowerCase('id-ID'))), [positions, search])
  const validate = (targetStep: number) => {
    const next: Record<string, string> = {}
    if (targetStep === 1) { if (!draft.name.trim()) next.name = 'Nama posisi wajib diisi.'; if (!draft.scheduleId) next.scheduleId = 'Pilih jadwal kerja.' }
    if (targetStep === 2) for (const [minKey, maxKey, label] of [['minEducation','maxEducation','Pendidikan'], ['minExperience','maxExperience','Pengalaman'], ['minAge','maxAge','Umur']] as const) {
      const min = draft[minKey], max = draft[maxKey]
      if (min && max && (minKey === 'minEducation' ? educationLevels.indexOf(min) > educationLevels.indexOf(max) : Number(min) > Number(max))) next[maxKey] = `Batas maksimum ${label.toLocaleLowerCase('id-ID')} harus sama dengan atau lebih tinggi dari minimum.`
    }
    setErrors(next); return Object.keys(next).length === 0
  }
  const save = () => { if (!validate(2)) return; const exists = positions.some((position) => position.id === draft.id); onPositionsChange(exists ? positions.map((position) => position.id === draft.id ? draft : position) : [draft, ...positions]); setToast({ id: Date.now(), text: exists ? 'Posisi berhasil diperbarui.' : 'Posisi berhasil ditambahkan.' }); window.setTimeout(() => onNavigate('/master-data/master-posisi-pekerjaan'), 900) }
  const exportCsv = () => { const rows = [['ID Posisi','Nama Posisi','Jadwal Kerja','Min Pengalaman','Max Pengalaman','Min Umur','Max Umur','Min Pendidikan','Max Pendidikan'], ...filtered.map((item) => [item.id,item.name,schedules.find((schedule) => schedule.id === item.scheduleId)?.name ?? '',item.minExperience,item.maxExperience,item.minAge,item.maxAge,item.minEducation,item.maxEducation])]; const csv = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g,'""')}"`).join(',')).join('\n'); const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); link.download = 'master-posisi-pekerjaan.csv'; link.click(); URL.revokeObjectURL(link.href) }
  const importCsv = async (file?: File) => {
    if (!file) return
    try {
      const lines = (await file.text()).split(/\r?\n/).filter((line) => line.trim())
      const headers = parseCsvRow(lines[0] ?? '').map((value) => value.trim().toLocaleLowerCase('id-ID'))
      const index = (label: string) => headers.indexOf(label.toLocaleLowerCase('id-ID'))
      const nameIndex = index('Nama Posisi'), idIndex = index('ID Posisi'), scheduleIndex = index('Jadwal Kerja')
      if (nameIndex < 0 || scheduleIndex < 0) throw new Error('Kolom Nama Posisi dan Jadwal Kerja diperlukan.')
      const imported = lines.slice(1).map((line, row) => {
        const values = parseCsvRow(line)
        const schedule = schedules.find((item) => item.name.toLocaleLowerCase('id-ID') === values[scheduleIndex]?.trim().toLocaleLowerCase('id-ID'))
        const parsed = emptyPosition(values[idIndex]?.trim() || `POS-IMP-${Date.now()}-${row}`)
        parsed.name = values[nameIndex]?.trim() ?? ''
        parsed.scheduleId = schedule?.id ?? ''
        parsed.minExperience = values[index('Min Pengalaman')]?.trim() ?? ''
        parsed.maxExperience = values[index('Max Pengalaman')]?.trim() ?? ''
        parsed.minAge = values[index('Min Umur')]?.trim() ?? ''
        parsed.maxAge = values[index('Max Umur')]?.trim() ?? ''
        parsed.minEducation = values[index('Min Pendidikan')]?.trim() ?? ''
        parsed.maxEducation = values[index('Max Pendidikan')]?.trim() ?? ''
        return parsed
      }).filter((position) => position.name && position.scheduleId)
      if (!imported.length) throw new Error('Tidak ada baris valid. Periksa nama posisi dan jadwal kerja pada file.')
      const byId = new Map(positions.map((position) => [position.id, position]))
      imported.forEach((position) => byId.set(position.id, position))
      onPositionsChange([...byId.values()])
      setToast({ id: Date.now(), text: `${imported.length} posisi berhasil diimpor.` })
    } catch (error) { setToast({ id: Date.now(), text: error instanceof Error ? error.message : 'File CSV tidak dapat dibaca.' }) }
  }
  if (isCreate || editId) return <main className="content master-position-page"><header className="master-position-heading"><h1>{editId ? 'Edit Posisi Pekerjaan' : 'Tambah Posisi Pekerjaan'}</h1><p>Lengkapi detail posisi dan kualifikasi yang dibutuhkan.</p></header><ProgressStepper ariaLabel="Langkah formulir posisi pekerjaan" currentStep={step} steps={[{ label: 'Detail Posisi Pekerjaan' }, { label: 'Kualifikasi Pekerjaan' }]} />
    <Surface className="master-position-form-card"><h2>{step === 1 ? 'Detail Posisi Pekerjaan' : 'Kualifikasi Pekerjaan'}</h2>{step === 1 ? <div className="master-position-form-grid"><FormField label="ID Posisi"><TextField value={draft.id} readOnly aria-label="ID Posisi" /></FormField><FormField label="Nama Posisi Pekerjaan"><TextField value={draft.name} onChange={(event) => update('name', event.target.value)} placeholder="Masukkan nama posisi pekerjaan" aria-invalid={Boolean(errors.name)} />{errors.name && <small className="field-error">{errors.name}</small>}</FormField><FormField label="Jadwal Kerja" className="master-position-full"><SelectField value={draft.scheduleId} options={scheduleOptions} onValueChange={(value) => update('scheduleId', value)} ariaLabel="Jadwal kerja" searchable searchPlaceholder="Cari jadwal kerja" placeholder="Pilih jadwal kerja" invalid={Boolean(errors.scheduleId)} />{errors.scheduleId && <small className="field-error">{errors.scheduleId}</small>}</FormField>{!scheduleOptions.length && <p className="master-position-hint master-position-full">Belum ada template jadwal aktif. Aktifkan template jadwal terlebih dahulu.</p>}</div> : <div className="master-position-qualification-grid"><FormField label="Deskripsi Pekerjaan" className="master-position-full"><TextAreaField rows={3} value={draft.description} onChange={(event) => update('description', event.target.value)} placeholder="Jelaskan tanggung jawab utama posisi ini" /></FormField><FormField label="Kualifikasi Pekerjaan" className="master-position-full"><TextAreaField rows={3} value={draft.qualifications.join('\n')} onChange={(event) => update('qualifications', event.target.value.split('\n').filter(Boolean))} placeholder="Tuliskan kualifikasi, satu poin per baris" /></FormField><FormField label="Kompetensi" className="master-position-full"><MultiSelectField value={draft.competencies} options={competencyOptions} onValueChange={(value) => update('competencies', value)} ariaLabel="Kompetensi posisi" searchPlaceholder="Cari kompetensi" selectionLabel="kompetensi" /></FormField>{([['minEducation','Pendidikan minimum'],['maxEducation','Pendidikan maksimum'],['minExperience','Pengalaman minimum (tahun)'],['maxExperience','Pengalaman maksimum (tahun)'],['minAge','Umur minimum (tahun)'],['maxAge','Umur maksimum (tahun)']] as const).map(([key,label]) => <FormField key={key} label={label}><div className="master-position-field-wrap">{key.includes('Education') ? <SelectField value={draft[key]} options={educationLevels.map((value) => ({ value, label: value }))} onValueChange={(value) => update(key, value)} ariaLabel={label} placeholder={key.startsWith('max') ? 'Tidak ada batas' : 'Pilih pendidikan'} clearable={key.startsWith('max')} /> : <TextField type="number" min="0" value={draft[key]} onChange={(event) => update(key, event.target.value)} placeholder={key.startsWith('max') ? 'Tidak ada batas' : 'Masukkan tahun'} aria-label={label} aria-invalid={Boolean(errors[key])} />}{errors[key] && <small className="field-error">{errors[key]}</small>}</div></FormField>)}</div>}
    <footer className="master-position-form-footer"><Button variant="outline" onClick={() => onNavigate('/master-data/master-posisi-pekerjaan')}>Batal</Button><div>{step === 2 && <Button variant="outline" onClick={() => { setStep(1); setErrors({}) }}>Sebelumnya</Button>}<Button variant="primary" onClick={() => step === 1 ? validate(1) && setStep(2) : save()}>{step === 1 ? 'Selanjutnya' : 'Simpan posisi'}</Button></div></footer></Surface>{toast && <Toast message={toast} onClose={() => setToast(null)} />}</main>
  return <main className="content master-position-page"><header className="master-position-heading"><span className="master-position-eyebrow">MASTER DATA</span><h1>Master Posisi Pekerjaan</h1><p>Kelola posisi pekerjaan, jadwal kerja, dan kualifikasi untuk kebutuhan organisasi.</p></header><Surface className="master-position-list-card"><div className="master-position-toolbar"><TextField value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari posisi pekerjaan" aria-label="Cari posisi pekerjaan" leading={<Search size={17} />} /><div className="master-position-toolbar-actions"><label className="ui-button ui-button--outline master-position-import"><Upload size={16} />Import<input type="file" accept=".csv" onChange={(event) => importCsv(event.target.files?.[0])} /></label><Button onClick={exportCsv}><Download size={16} />Export</Button><Button variant="primary" onClick={() => onNavigate('/master-data/master-posisi-pekerjaan/new')}><Plus size={17} />Tambah Posisi</Button></div></div><div className="master-position-table-wrap"><SharedDataTable dataCount={filtered.length} caption="Master Posisi Pekerjaan" stickyActionColumn resetKey={search}><table className="master-position-table"><thead><tr><th>Nama Posisi</th><th>Jadwal Kerja</th><th>Batas Pengalaman Kerja</th><th>Batas Umur</th><th>Batas Pendidikan</th><th className="action-cell">Aksi</th></tr></thead><tbody>{filtered.map((position) => <tr key={position.id}><td><strong>{position.name}</strong><small>{position.id}</small></td><td>{schedules.find((item) => item.id === position.scheduleId)?.name ?? '—'}</td><td><span>Min&nbsp; : {years(position.minExperience)}</span><span>Max&nbsp; : {years(position.maxExperience)}</span></td><td><span>Min&nbsp; : {years(position.minAge)}</span><span>Max&nbsp; : {years(position.maxAge)}</span></td><td><span>Min&nbsp; : {position.minEducation || '—'}</span><span>Max&nbsp; : {position.maxEducation || '—'}</span></td><td className="action-cell"><div ref={activeAction === position.id ? actionRef : undefined}><Button variant="icon" aria-label={`Aksi ${position.name}`} aria-haspopup="menu" aria-expanded={activeAction === position.id} onClick={() => setActiveAction(activeAction === position.id ? null : position.id)}><MoreHorizontal size={19} /></Button><ActionPopover anchorRef={actionRef} open={activeAction === position.id} label={`Aksi ${position.name}`} onClose={() => setActiveAction(null)} actions={[{ label: 'Edit posisi', icon: <Edit3 size={15} />, onSelect: () => onNavigate(`/master-data/master-posisi-pekerjaan/${encodeURIComponent(position.id)}/edit`) }, { label: 'Hapus posisi', icon: <Trash2 size={15} />, onSelect: () => { if (isOrganizationPositionUsed(position.id)) { setToast({ id: Date.now(), text: 'Posisi masih digunakan di Struktur Organisasi dan tidak dapat dihapus.' }); return }; onPositionsChange(positions.filter((item) => item.id !== position.id)); setToast({ id: Date.now(), text: 'Posisi berhasil dihapus.' }) } }]} /></div></td></tr>)}{!filtered.length && <EmptyState asTableRow colSpan={6} className="empty-state--table" title={positions.length ? 'Posisi tidak ditemukan' : 'Belum ada posisi pekerjaan'} text={positions.length ? 'Coba kata kunci pencarian yang lain.' : 'Tambahkan posisi pekerjaan agar daftar dan kualifikasinya dapat dikelola di sini.'} action={!positions.length ? <Button variant="outline" onClick={() => onNavigate('/master-data/master-posisi-pekerjaan/new')}>Tambah posisi</Button> : undefined} />}</tbody></table></SharedDataTable></div></Surface>{toast && <Toast message={toast} onClose={() => setToast(null)} />}</main>
}
const chartPositionNames = [...companyOrganization, ...areaOrganization, ...projectOrganization].flatMap((root) => flattenOrganization([root]).map(({ node }) => node.position))
const uniqueChartPositionNames = [...new Map(chartPositionNames.map((name) => [positionTitleKey(name), name])).values()]
export const initialJobPositions: JobPosition[] = (() => {
  let serial = Math.max(0, ...seed.map((position) => Number(position.id.match(/\d+$/)?.[0] ?? 0)))
  const chartRecords = uniqueChartPositionNames.map((name) => {
    const existing = seed.find((position) => positionTitleKey(position.name) === positionTitleKey(name))
    if (existing) return { ...existing, name }
    const position = emptyPosition(`POS-${String(++serial).padStart(4, '0')}`)
    position.name = name
    return position
  })
  const chartKeys = new Set(uniqueChartPositionNames.map(positionTitleKey))
  return [...chartRecords, ...seed.filter((position) => !chartKeys.has(positionTitleKey(position.name)))]
})()
const seededOrganizationPositionIds = new Set(initialJobPositions.filter((position) => uniqueChartPositionNames.some((name) => positionTitleKey(name) === positionTitleKey(position.name))).map((position) => position.id))
function isOrganizationPositionUsed(id: string) {
  if (seededOrganizationPositionIds.has(id)) return true
  try {
    const saved = JSON.parse(window.sessionStorage.getItem('fixwork-organization-structure-v1') ?? 'null') as { company?: unknown; area?: unknown } | null
    const contains = (value: unknown): boolean => Array.isArray(value) ? value.some(contains) : Boolean(value && typeof value === 'object' && ('positionId' in value && (value as { positionId?: unknown }).positionId === id || 'children' in value && contains((value as { children?: unknown }).children)))
    return Boolean(saved && (contains(saved.company) || contains(saved.area)))
  } catch { return false }
}
function nextId(positions: JobPosition[]) { return `POS-${String(Math.max(0, ...positions.map((item) => Number(item.id.match(/\d+$/)?.[0] ?? 0))) + 1).padStart(4, '0')}` }
function parseCsvRow(line: string) { return line.match(/("(?:[^"]|"")*"|[^,]*)(?:,|$)/g)?.map((value) => value.replace(/,$/, '').replace(/^"|"$/g, '').replace(/""/g, '"')) ?? [] }
