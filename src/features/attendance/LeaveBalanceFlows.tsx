import { useMemo, useState } from 'react'
import { ArrowLeft, Download, FileSpreadsheet, Plus, Trash2, Upload } from 'lucide-react'
import { Button, EmptyState, FormField, ProgressStepper, Surface, TextField } from '../../components/ui'
import type { EmployeeDirectoryRecord } from '../employees/employeeData'
import { readLeaveBalances, readSpecialLeaveTypes, saveLeaveBalances, saveSpecialLeaveTypes, type LeaveBalance } from './leavePermissionData'

const managementRoute = '/hr-core/cuti-izin'

export function SpecialLeaveConfigPage({ onNavigate }: { onNavigate: (route: string) => void }) {
  const [types, setTypes] = useState(readSpecialLeaveTypes)
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const addType = () => {
    const value = name.trim()
    if (!value) { setError('Masukkan nama jenis cuti spesial.'); return }
    if (types.some((type) => type.toLocaleLowerCase('id-ID') === value.toLocaleLowerCase('id-ID'))) { setError('Jenis cuti ini sudah tersedia.'); return }
    const next = [...types, value]
    try {
      saveSpecialLeaveTypes(next)
      setTypes(next)
      setName('')
      setError('')
      setNotice('Jenis cuti spesial berhasil disimpan di prototype.')
    } catch { setError('Konfigurasi tidak dapat disimpan di penyimpanan prototype.') }
  }
  const removeType = (value: string) => {
    const next = types.filter((type) => type !== value)
    try { saveSpecialLeaveTypes(next); setTypes(next); setNotice('Jenis cuti spesial dihapus dari prototype.') }
    catch { setError('Konfigurasi tidak dapat disimpan di penyimpanan prototype.') }
  }
  return <main className="content leave-flow-page">
    <div className="page-heading leave-flow-heading"><div><div className="eyebrow">HR CORE · CUTI</div><h1>Konfigurasi Cuti Spesial</h1><p>Kelola nama jenis cuti spesial yang tersedia pada prototype.</p></div></div>
    <div className="leave-flow-back-row"><Button variant="outline" onClick={() => onNavigate(managementRoute)}><ArrowLeft size={16} />Kembali ke Manajemen Cuti dan Izin</Button></div>
    <Surface className="leave-flow-card">
      <header className="leave-flow-card-heading"><span className="leave-flow-icon"><FileSpreadsheet size={18} /></span><div><h2>Jenis cuti spesial</h2><p>Tambahkan atau hapus jenis yang dapat dipilih pada data cuti spesial.</p></div></header>
      <div className="leave-flow-form-row"><FormField label="Nama jenis cuti"><TextField value={name} onChange={(event) => { setName(event.currentTarget.value); setError('') }} placeholder="Contoh: Cuti Melahirkan" aria-label="Nama jenis cuti spesial" /></FormField><Button variant="primary" onClick={addType}><Plus size={16} />Tambah jenis</Button></div>
      {error && <p className="leave-flow-error" role="alert">{error}</p>}{notice && <p className="leave-flow-notice" role="status">{notice}</p>}
      <div className="leave-flow-list" aria-label="Jenis cuti spesial tersimpan">{types.length ? types.map((type) => <div className="leave-flow-list-row" key={type}><span><strong>{type}</strong><small>Cuti Spesial – {type}</small></span><Button variant="icon" aria-label={`Hapus ${type}`} onClick={() => removeType(type)}><Trash2 size={16} /></Button></div>) : <EmptyState className="empty-state--compact" title="Belum ada jenis cuti spesial" text="Tambahkan nama jenis cuti untuk menyimpannya di prototype." />}</div>
    </Surface>
  </main>
}

type BalancePreviewRow = { line: number; employee: EmployeeDirectoryRecord; balance: LeaveBalance }

export function BulkLeaveBalancePage({ employees, onNavigate }: { employees: EmployeeDirectoryRecord[]; onNavigate: (route: string) => void }) {
  const [fileName, setFileName] = useState('')
  const [rows, setRows] = useState<BalancePreviewRow[]>([])
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [parsing, setParsing] = useState(false)
  const employeeById = useMemo(() => new Map(employees.map((employee) => [employee.id.toLocaleLowerCase('id-ID'), employee])), [employees])
  const template = () => {
    const blob = new Blob(['employeeId,remainingDays,entitledDays\nEMP-0101,8,12\n'], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'template-bulk-data-cuti.csv'
    anchor.click()
    URL.revokeObjectURL(url)
  }
  const parseFile = async (file?: File) => {
    if (!file) return
    setFileName(file.name)
    setRows([])
    setNotice('')
    setError('')
    setParsing(true)
    try {
      const lines = (await file.text()).replace(/^\uFEFF/, '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
      const startIndex = lines[0]?.toLocaleLowerCase('id-ID').replace(/\s/g, '').startsWith('employeeid,') ? 1 : 0
      const parsed: BalancePreviewRow[] = []
      const issues: string[] = []
      const seen = new Set<string>()
      lines.slice(startIndex).forEach((line, index) => {
        const cells = line.split(',').map((cell) => cell.trim())
        const employee = employeeById.get((cells[0] ?? '').toLocaleLowerCase('id-ID'))
        const remaining = Number(cells[1])
        const entitled = Number(cells[2])
        const lineNumber = startIndex + index + 1
        if (cells.length !== 3 || !cells[0] || !cells[1] || !cells[2] || !employee || !Number.isInteger(remaining) || remaining < 0 || !Number.isInteger(entitled) || entitled < 0) {
          issues.push(`Baris ${lineNumber}: isi ID karyawan, sisa, dan hak cuti dengan benar.`)
        } else if (seen.has(employee.id)) {
          issues.push(`Baris ${lineNumber}: ID ${employee.id} muncul lebih dari sekali.`)
        } else {
          seen.add(employee.id)
          parsed.push({ line: lineNumber, employee, balance: { remainingDays: remaining, entitledDays: entitled } })
        }
      })
      setRows(parsed)
      setError(issues.join(' '))
      if (!lines.length || (startIndex === lines.length && !parsed.length)) setError('File CSV belum berisi baris saldo karyawan.')
    } catch { setError('File tidak dapat dibaca. Pilih file CSV yang valid.') }
    finally { setParsing(false) }
  }
  const applyRows = () => {
    if (!rows.length || error) return
    try {
      const next = { ...readLeaveBalances(), ...Object.fromEntries(rows.map(({ employee, balance }) => [employee.id, balance])) }
      saveLeaveBalances(next)
      setNotice(`${rows.length} saldo cuti berhasil diperbarui di prototype.`)
      setError('')
    } catch { setError('Saldo belum dapat disimpan di penyimpanan prototype.') }
  }
  return <main className="content leave-flow-page">
    <div className="page-heading leave-flow-heading"><div><div className="eyebrow">HR CORE · CUTI</div><h1>Bulk Data Cuti</h1><p>Unggah CSV untuk memperbarui pasangan sisa dan hak cuti karyawan.</p></div></div>
    <div className="leave-flow-back-row"><Button variant="outline" onClick={() => onNavigate(managementRoute)}><ArrowLeft size={16} />Kembali ke Manajemen Cuti dan Izin</Button></div>
    <ProgressStepper steps={[{ id: 'upload', label: 'Unggah data' }, { id: 'review', label: 'Tinjau & simpan' }]} currentStep={rows.length ? 2 : 1} ariaLabel={rows.length ? 'Langkah 2 dari 2' : 'Langkah 1 dari 2'} />
    <Surface className="leave-flow-card">
      <header className="leave-flow-card-heading"><span className="leave-flow-icon"><Upload size={18} /></span><div><h2>Unggah saldo cuti</h2><p>Gunakan kolom employeeId, remainingDays, dan entitledDays. Nilai disimpan apa adanya tanpa perhitungan.</p></div></header>
      <div className="leave-flow-form-row leave-flow-upload-row"><FormField label="File CSV"><input className="leave-flow-file-input" type="file" accept=".csv,text/csv" aria-label="Pilih file CSV saldo cuti" disabled={parsing} onChange={(event) => { void parseFile(event.currentTarget.files?.[0]); event.currentTarget.value = '' }} /></FormField><Button variant="outline" onClick={template}><Download size={16} />Unduh template</Button></div>
      {fileName && <p className="leave-flow-file-name" role="status">{parsing ? 'Membaca file…' : `File dipilih: ${fileName}`}</p>}
      {error && <p className="leave-flow-error" role="alert">{error}</p>}{notice && <p className="leave-flow-notice" role="status">{notice}</p>}
      {rows.length > 0 && <div className="leave-flow-preview"><h3>Pratinjau perubahan <span>{rows.length} karyawan</span></h3><div className="leave-flow-preview-scroll"><table><thead><tr><th>Karyawan</th><th>Sisa / hak cuti</th></tr></thead><tbody>{rows.map(({ line, employee, balance }) => <tr key={employee.id}><td><strong>{employee.name}</strong><small>{employee.id} · Baris {line}</small></td><td>{balance.remainingDays}/{balance.entitledDays}</td></tr>)}</tbody></table></div></div>}
      <footer className="leave-flow-footer"><Button variant="outline" onClick={() => onNavigate(managementRoute)}>Batal</Button><Button variant="primary" onClick={applyRows} disabled={!rows.length || Boolean(error) || parsing}>Simpan saldo</Button></footer>
    </Surface>
  </main>
}
