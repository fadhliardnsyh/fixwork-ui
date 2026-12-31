import { useState } from 'react'
import { BellRing } from 'lucide-react'
import { Button, FormField, Surface, TextField } from '../../components/ui'
import { getSystemTimezone, type SIMReminderConfiguration } from './simExpiryReminders'

const storageKey = 'fixwork-sim-expiry-reminder-config-v1'
const defaultConfiguration: SIMReminderConfiguration = { enabled: false, leadDays: 30, cadenceDays: null, postExpiryDays: null, timezone: getSystemTimezone() }
const readConfiguration = (): SIMReminderConfiguration => {
  try {
    const value = JSON.parse(window.localStorage.getItem(storageKey) ?? 'null') as Partial<SIMReminderConfiguration> | null
    if (!value || typeof value !== 'object') return defaultConfiguration
    return {
      enabled: value.enabled === true,
      leadDays: Number.isInteger(value.leadDays) && Number(value.leadDays) > 0 ? Number(value.leadDays) : 30,
      cadenceDays: Number.isInteger(value.cadenceDays) && Number(value.cadenceDays) > 0 ? Number(value.cadenceDays) : null,
      postExpiryDays: Number.isInteger(value.postExpiryDays) && Number(value.postExpiryDays) > 0 ? Number(value.postExpiryDays) : null,
      timezone: getSystemTimezone(),
      enabledFrom: typeof value.enabledFrom === 'string' ? value.enabledFrom : undefined,
    }
  } catch { return defaultConfiguration }
}
const currentDateInTimezone = (timezone: string) => {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date())
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]))
  return `${values.year}-${values.month}-${values.day}`
}
const positiveInteger = (value: string) => /^\d+$/.test(value) && Number.isSafeInteger(Number(value)) && Number(value) > 0

export function SIMExpirySettingsPage() {
  const [initialConfiguration] = useState(readConfiguration)
  const [configuration, setConfiguration] = useState(initialConfiguration)
  const [leadInput, setLeadInput] = useState(String(initialConfiguration.leadDays))
  const [cadenceInput, setCadenceInput] = useState(initialConfiguration.cadenceDays === null ? '' : String(initialConfiguration.cadenceDays))
  const [postExpiryInput, setPostExpiryInput] = useState(initialConfiguration.postExpiryDays === null ? '' : String(initialConfiguration.postExpiryDays))
  const [errors, setErrors] = useState<{ lead?: string; cadence?: string; postExpiry?: string }>({})
  const [saveError, setSaveError] = useState('')
  const [saved, setSaved] = useState(false)
  const timezone = getSystemTimezone()
  const save = () => {
    const nextErrors: typeof errors = {}
    if (configuration.enabled && !positiveInteger(leadInput)) nextErrors.lead = 'Masukkan bilangan bulat lebih dari 0.'
    if (!configuration.enabled && leadInput && !positiveInteger(leadInput)) nextErrors.lead = 'Masukkan bilangan bulat lebih dari 0.'
    if (configuration.enabled && !positiveInteger(cadenceInput)) nextErrors.cadence = 'Isi frekuensi pengingat dengan bilangan bulat lebih dari 0.'
    if (!configuration.enabled && cadenceInput && !positiveInteger(cadenceInput)) nextErrors.cadence = 'Masukkan bilangan bulat lebih dari 0.'
    if (postExpiryInput && (!/^\d+$/.test(postExpiryInput) || !Number.isSafeInteger(Number(postExpiryInput)))) nextErrors.postExpiry = 'Masukkan 0 atau bilangan bulat lebih dari 0.'
    if (Object.keys(nextErrors).length) { setErrors(nextErrors); setSaved(false); return }
    const next: SIMReminderConfiguration = {
      enabled: configuration.enabled,
      leadDays: positiveInteger(leadInput) ? Number(leadInput) : configuration.leadDays,
      cadenceDays: positiveInteger(cadenceInput) ? Number(cadenceInput) : cadenceInput === '' ? null : configuration.cadenceDays,
      postExpiryDays: positiveInteger(postExpiryInput) ? Number(postExpiryInput) : null,
      timezone,
      enabledFrom: configuration.enabled ? configuration.enabledFrom : undefined,
    }
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next))
      setConfiguration(next)
      setErrors({})
      setSaveError('')
      setSaved(true)
    } catch {
      setSaveError('Pengaturan gagal disimpan di penyimpanan browser.')
      setSaved(false)
    }
  }
  const switchEnabled = () => { setConfiguration((current) => ({ ...current, enabled: !current.enabled, enabledFrom: current.enabled ? undefined : currentDateInTimezone(timezone) })); setErrors({}); setSaveError(''); setSaved(false) }
  return <main className="content sim-expiry-settings-page">
    <header className="area-heading"><div><div className="eyebrow">PENGATURAN · PEMBERITAHUAN</div><h1>Jadwal Pengingat SIM</h1><p>Atur waktu pengingat sebelum masa berlaku SIM karyawan berakhir.</p></div></header>
    <Surface className="sim-expiry-settings-card">
      <header className="sim-expiry-settings-card-heading"><span><BellRing size={19} aria-hidden="true" /></span><div><h2>SIM akan kedaluwarsa</h2><p>Pengingat memakai tanggal masa berlaku SIM pada data personal karyawan.</p></div><button type="button" role="switch" aria-checked={configuration.enabled} aria-label="Aktifkan pengingat masa berlaku SIM" className={`mobile-app-switch${configuration.enabled ? ' is-on' : ''}`} onClick={switchEnabled}><span /></button></header>
      <div className="sim-expiry-settings-grid">
        <FormField label="Pengingat pertama (hari sebelum masa berlaku)"><TextField type="number" inputMode="numeric" value={leadInput} onChange={(event) => { setLeadInput(event.target.value); setErrors((current) => ({ ...current, lead: undefined })); setSaveError(''); setSaved(false) }} aria-label="Hari pengingat pertama" aria-invalid={Boolean(errors.lead)} />{errors.lead && <small className="sim-expiry-settings-error" role="alert">{errors.lead}</small>}</FormField>
        <FormField label="Ulangi pengingat setiap (hari)"><TextField type="number" inputMode="numeric" value={cadenceInput} onChange={(event) => { setCadenceInput(event.target.value); setErrors((current) => ({ ...current, cadence: undefined })); setSaveError(''); setSaved(false) }} placeholder="Contoh: 7" aria-label="Frekuensi pengingat berulang" aria-invalid={Boolean(errors.cadence)} />{errors.cadence && <small className="sim-expiry-settings-error" role="alert">{errors.cadence}</small>}</FormField>
        <FormField label="Pengingat setelah masa berlaku (hari)"><TextField type="number" inputMode="numeric" value={postExpiryInput} onChange={(event) => { setPostExpiryInput(event.target.value); setErrors((current) => ({ ...current, postExpiry: undefined })); setSaveError(''); setSaved(false) }} aria-label="Lama pengingat setelah masa berlaku" aria-invalid={Boolean(errors.postExpiry)} />{errors.postExpiry && <small className="sim-expiry-settings-error" role="alert">{errors.postExpiry}</small>}</FormField>
        <FormField label="Zona waktu"><TextField value={timezone} readOnly aria-label="Zona waktu sistem" /></FormField>
      </div>
      {saveError && <p className="sim-expiry-settings-error" role="alert">{saveError}</p>}
      {saved && <p className="sim-expiry-settings-saved" role="status">Jadwal pengingat berhasil disimpan.</p>}
      <footer><Button variant="primary" onClick={save}>Simpan pengaturan</Button></footer>
    </Surface>
  </main>
}
