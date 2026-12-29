import { useState } from 'react'
import { BellRing } from 'lucide-react'
import { Button, FormField, Surface, TextField } from '../../components/ui'

const storageKey = 'fixwork-sim-expiry-reminder-config-v1'
type ReminderConfiguration = { enabled: boolean; leadDays: number; cadenceDays: number | null; timezone: string }
const defaultConfiguration: ReminderConfiguration = { enabled: false, leadDays: 30, cadenceDays: null, timezone: 'Asia/Jakarta' }
const readConfiguration = (): ReminderConfiguration => {
  try {
    const value = JSON.parse(window.localStorage.getItem(storageKey) ?? 'null') as Partial<ReminderConfiguration> | null
    if (!value || typeof value !== 'object') return defaultConfiguration
    return {
      enabled: value.enabled === true,
      leadDays: Number.isFinite(value.leadDays) && Number(value.leadDays) > 0 ? Number(value.leadDays) : 30,
      cadenceDays: Number.isFinite(value.cadenceDays) && Number(value.cadenceDays) > 0 ? Number(value.cadenceDays) : null,
      timezone: typeof value.timezone === 'string' && value.timezone ? value.timezone : 'Asia/Jakarta',
    }
  } catch { return defaultConfiguration }
}

export function SIMExpirySettingsPage() {
  const [configuration, setConfiguration] = useState(readConfiguration)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const save = () => {
    if (!Number.isFinite(configuration.leadDays) || configuration.leadDays <= 0) { setError('Masukkan jumlah hari pengingat awal yang valid.'); setSaved(false); return }
    if (configuration.enabled && (!configuration.cadenceDays || !Number.isFinite(configuration.cadenceDays) || configuration.cadenceDays <= 0)) { setError('Isi frekuensi pengingat berulang sebelum mengaktifkan alert.'); setSaved(false); return }
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(configuration))
      setError('')
      setSaved(true)
    } catch { setError('Pengaturan gagal disimpan di penyimpanan browser.') }
  }
  return <main className="content sim-expiry-settings-page">
    <header className="area-heading"><div><div className="eyebrow">PENGATURAN · PEMBERITAHUAN</div><h1>Jadwal Pengingat SIM</h1><p>Atur waktu pengingat sebelum masa berlaku SIM karyawan berakhir.</p></div></header>
    <Surface className="sim-expiry-settings-card">
      <header className="sim-expiry-settings-card-heading"><span><BellRing size={19} aria-hidden="true" /></span><div><h2>SIM akan kedaluwarsa</h2><p>Pengingat memakai tanggal masa berlaku SIM pada data personal karyawan.</p></div><button type="button" role="switch" aria-checked={configuration.enabled} aria-label="Aktifkan pengingat masa berlaku SIM" className={`mobile-app-switch${configuration.enabled ? ' is-on' : ''}`} onClick={() => { setConfiguration((current) => ({ ...current, enabled: !current.enabled })); setError(''); setSaved(false) }}><span /></button></header>
      <div className="sim-expiry-settings-grid">
        <FormField label="Pengingat pertama (hari sebelum masa berlaku)"><TextField type="number" inputMode="numeric" value={String(configuration.leadDays)} onChange={(event) => { setConfiguration((current) => ({ ...current, leadDays: Number(event.target.value) })); setSaved(false) }} aria-label="Hari pengingat pertama" /></FormField>
        <FormField label="Ulangi pengingat setiap (hari)"><TextField type="number" inputMode="numeric" value={configuration.cadenceDays === null ? '' : String(configuration.cadenceDays)} onChange={(event) => { const value = event.target.value; setConfiguration((current) => ({ ...current, cadenceDays: value ? Number(value) : null })); setError(''); setSaved(false) }} placeholder="Contoh: 7" aria-label="Frekuensi pengingat berulang" /></FormField>
        <FormField label="Zona waktu"><TextField value={configuration.timezone} readOnly aria-label="Zona waktu pengingat" /></FormField>
      </div>
      {error && <p className="sim-expiry-settings-error" role="alert">{error}</p>}
      {saved && <p className="sim-expiry-settings-saved" role="status">Jadwal pengingat berhasil disimpan.</p>}
      <footer><Button variant="primary" onClick={save}>Simpan pengaturan</Button></footer>
    </Surface>
  </main>
}
