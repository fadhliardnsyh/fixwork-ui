import { useState } from 'react'
import { ArrowLeft, Plus, Trash2 } from 'lucide-react'
import { Button, Checkbox, FormField, SelectField, Surface, TextField } from '../../components/ui'
import { createPositionAllowanceRule, readPositionAllowanceConfiguration, savePositionAllowanceConfiguration, type PositionAllowanceConfiguration, type PositionAllowanceRule } from './positionAllowanceData'

const typeOptions = [{ value: 'grade', label: 'Grade' }, { value: 'position', label: 'Posisi' }]
const methodOptions = [{ value: 'fixed', label: 'Nominal tetap (Rp)' }, { value: 'percentage', label: 'Persentase dari gaji pokok (%)' }]

export function PositionAllowancePage({ onNavigate }: { onNavigate: (route: string) => void }) {
  const [draft, setDraft] = useState<PositionAllowanceConfiguration>(readPositionAllowanceConfiguration)
  const [showErrors, setShowErrors] = useState(false)
  const [saved, setSaved] = useState(false)
  const errors = draft.rules.map((rule) => !rule.eligibilityValue.trim() ? 'Isi grade atau posisi.' : rule.amount === '' || !Number.isFinite(rule.amount) || rule.amount < 0 ? 'Masukkan nilai yang valid.' : '')
  const hasErrors = !draft.partialMonth || errors.some(Boolean) || draft.active && draft.rules.length === 0
  const updateRule = (id: string, patch: Partial<PositionAllowanceRule>) => {
    setDraft((current) => ({ ...current, rules: current.rules.map((rule) => rule.id === id ? { ...rule, ...patch } : rule) }))
    setSaved(false)
  }
  const save = () => {
    setShowErrors(true)
    if (hasErrors) return
    savePositionAllowanceConfiguration(draft)
    setSaved(true)
  }

  return <main className="content position-allowance-page">
    <header className="payroll-component-form-heading position-allowance-heading"><Button variant="ghost" onClick={() => onNavigate('/compensation-benefit/komponen-payroll')}><ArrowLeft size={16} />Kembali</Button><div><div className="eyebrow">KOMPENSASI &amp; BENEFIT</div><h1>Tunjangan Jabatan</h1><p>Komponen bawaan FixWork yang dapat diaktifkan sesuai kebijakan perusahaan.</p></div></header>
    <Surface className="position-allowance-card">
      <section className="position-allowance-settings-row"><div><strong>Status tunjangan</strong><p>Aktifkan agar tunjangan jabatan dapat ditugaskan kepada karyawan yang memenuhi aturan.</p></div><label className="position-allowance-toggle"><span>{draft.active ? 'Aktif' : 'Nonaktif'}</span><Checkbox role="switch" aria-label="Status Tunjangan Jabatan" aria-checked={draft.active} checked={draft.active} onChange={(event) => { setDraft({ ...draft, active: event.currentTarget.checked }); setSaved(false) }} /></label></section>

      <section className="position-allowance-section"><header><h2>Kebijakan pembayaran</h2><p>Frekuensi pembayaran Tunjangan Jabatan adalah bulanan secara default.</p></header>
        <div className="position-allowance-summary"><span>Frekuensi pembayaran</span><strong>Bulanan <small>Default</small></strong></div>
        <FormField label="Metode perhitungan *"><SelectField value={draft.calculation} options={methodOptions} onValueChange={(value) => { setDraft({ ...draft, calculation: value as PositionAllowanceConfiguration['calculation'] }); setSaved(false) }} ariaLabel="Metode perhitungan Tunjangan Jabatan" /></FormField>
        <fieldset className="position-allowance-policy"><legend>Jika karyawan hanya memenuhi syarat selama sebagian bulan *</legend><label><input type="radio" name="position-allowance-partial" value="full-month" checked={draft.partialMonth === 'full-month'} onChange={() => { setDraft({ ...draft, partialMonth: 'full-month' }); setSaved(false) }} /><span><strong>Bayar penuh</strong><small>Bayar nominal bulanan penuh untuk bulan tersebut.</small></span></label><label><input type="radio" name="position-allowance-partial" value="prorate" checked={draft.partialMonth === 'prorate'} onChange={() => { setDraft({ ...draft, partialMonth: 'prorate' }); setSaved(false) }} /><span><strong>Prorata berdasarkan tanggal efektif</strong><small>Sesuaikan pembayaran dengan tanggal efektif penugasan tunjangan.</small></span></label></fieldset>
        {showErrors && !draft.partialMonth && <small className="position-allowance-error" role="alert">Pilih cara menangani bulan yang tidak penuh.</small>}
      </section>

      <section className="position-allowance-section"><header><h2>Aturan kelayakan dan nilai</h2><p>Tentukan grade dan/atau posisi yang berhak menerima tunjangan. Nilai berlaku sesuai metode perhitungan di atas.</p></header>
        {draft.rules.length ? <div className="position-allowance-table-wrap"><table className="position-allowance-table"><thead><tr><th scope="col">Jenis kelayakan</th><th scope="col">Grade atau posisi</th><th scope="col">{draft.calculation === 'fixed' ? 'Nominal bulanan (Rp)' : 'Persentase dari gaji pokok (%)'}</th><th scope="col"><span className="sr-only">Aksi</span></th></tr></thead><tbody>{draft.rules.map((rule, index) => <tr key={rule.id}><td><SelectField value={rule.eligibilityType} options={typeOptions} onValueChange={(value) => updateRule(rule.id, { eligibilityType: value as PositionAllowanceRule['eligibilityType'] })} ariaLabel={`Jenis kelayakan baris ${index + 1}`} /></td><td><TextField value={rule.eligibilityValue} onChange={(event) => updateRule(rule.id, { eligibilityValue: event.target.value })} placeholder={rule.eligibilityType === 'grade' ? 'Masukkan nama grade' : 'Masukkan nama posisi'} aria-label={`${rule.eligibilityType === 'grade' ? 'Grade' : 'Posisi'} baris ${index + 1}`} aria-invalid={showErrors && Boolean(errors[index])} /></td><td><TextField type="number" min="0" step={draft.calculation === 'fixed' ? '1' : '0.01'} value={rule.amount} onChange={(event) => updateRule(rule.id, { amount: event.target.value === '' ? '' : Number(event.target.value) })} placeholder={draft.calculation === 'fixed' ? 'Contoh: 1000000' : 'Contoh: 5'} aria-label={draft.calculation === 'fixed' ? `Nominal bulanan baris ${index + 1}` : `Persentase baris ${index + 1}`} aria-invalid={showErrors && Boolean(errors[index])} /></td><td><Button variant="icon" aria-label={`Hapus aturan ${index + 1}`} onClick={() => { setDraft({ ...draft, rules: draft.rules.filter((item) => item.id !== rule.id) }); setSaved(false) }}><Trash2 size={16} /></Button>{showErrors && errors[index] && <small className="position-allowance-error" role="alert">{errors[index]}</small>}</td></tr>)}</tbody></table></div> : <div className="position-allowance-empty"><strong>Belum ada grade atau posisi yang dikonfigurasi</strong><p>Tambahkan aturan kelayakan untuk menentukan siapa yang dapat menerima Tunjangan Jabatan.</p><Button variant="outline" onClick={() => { setDraft({ ...draft, rules: [createPositionAllowanceRule()] }); setSaved(false) }}><Plus size={15} />Tambah grade atau posisi</Button></div>}
        {draft.rules.length > 0 && <Button variant="outline" className="position-allowance-add-rule" onClick={() => { setDraft({ ...draft, rules: [...draft.rules, createPositionAllowanceRule()] }); setSaved(false) }}><Plus size={15} />Tambah aturan</Button>}
        {showErrors && draft.active && draft.rules.length === 0 && <small className="position-allowance-error" role="alert">Tambahkan minimal satu aturan kelayakan sebelum mengaktifkan tunjangan.</small>}
      </section>
      <aside className="position-allowance-note"><strong>Penugasan karyawan</strong><p>Atur tanggal mulai dan selesai di profil karyawan. Kelayakan berakhir saat penugasan terkait berakhir atau berubah. Tidak ada tanggal pengganti yang dihitung otomatis.</p></aside>
      {saved && <p className="position-allowance-saved" role="status">Konfigurasi Tunjangan Jabatan tersimpan di prototipe ini.</p>}
      <footer className="payroll-component-form-footer form-action-bar performance-editor-footer"><div /> <div><Button variant="outline" onClick={() => onNavigate('/compensation-benefit/komponen-payroll')}>Kembali</Button><Button variant="primary" onClick={save}>Simpan konfigurasi</Button></div></footer>
    </Surface>
  </main>
}
