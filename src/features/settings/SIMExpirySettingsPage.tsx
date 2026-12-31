import { useMemo, useState } from 'react'
import { BellRing } from 'lucide-react'
import { Button, FormField, MultiSelectField, Surface, TextField } from '../../components/ui'
import type { EmployeeDirectoryRecord } from '../employees/employeeData'
import { isEmployeeVendor } from '../employees/EmployeeDirectoryPage'
import { getSystemTimezone, type SIMReminderConfiguration } from './simExpiryReminders'

const storageKey = 'fixwork-sim-expiry-reminder-config-v1'
const emptyChannels = (): SIMReminderConfiguration['channels'] => ({
  email: { enabled: false, recipientEmployeeIds: [] },
  whatsapp: { enabled: false, recipientEmployeeIds: [] },
  push: { enabled: false },
})
const defaultConfiguration: SIMReminderConfiguration = { enabled: false, leadDays: 30, postExpiryDays: null, timezone: getSystemTimezone(), channels: emptyChannels() }
const readConfiguration = (): SIMReminderConfiguration => {
  try {
    const value = JSON.parse(window.localStorage.getItem(storageKey) ?? 'null') as Partial<SIMReminderConfiguration> | null
    if (!value || typeof value !== 'object') return defaultConfiguration
    const channels = value.channels as SIMReminderConfiguration['channels'] | undefined
    const configuration: SIMReminderConfiguration = {
      enabled: value.enabled === true,
      leadDays: Number.isInteger(value.leadDays) && Number(value.leadDays) > 0 ? Number(value.leadDays) : 30,
      postExpiryDays: Number.isInteger(value.postExpiryDays) && Number(value.postExpiryDays) > 0 ? Number(value.postExpiryDays) : null,
      timezone: getSystemTimezone(),
      enabledFrom: typeof value.enabledFrom === 'string' ? value.enabledFrom : undefined,
      channels: {
        email: { enabled: channels?.email?.enabled === true, recipientEmployeeIds: Array.isArray(channels?.email?.recipientEmployeeIds) ? channels.email.recipientEmployeeIds.filter((item): item is string => typeof item === 'string') : [] },
        whatsapp: { enabled: channels?.whatsapp?.enabled === true, recipientEmployeeIds: Array.isArray(channels?.whatsapp?.recipientEmployeeIds) ? channels.whatsapp.recipientEmployeeIds.filter((item): item is string => typeof item === 'string') : [] },
        push: { enabled: channels?.push?.enabled === true },
      },
    }
    if ('cadenceDays' in value) {
      try { window.localStorage.setItem(storageKey, JSON.stringify(configuration)) } catch { /* Keep the migrated settings available in this session. */ }
    }
    return configuration
  } catch { return defaultConfiguration }
}
const currentDateInTimezone = (timezone: string) => {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date())
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]))
  return `${values.year}-${values.month}-${values.day}`
}
const positiveInteger = (value: string) => /^\d+$/.test(value) && Number.isSafeInteger(Number(value)) && Number(value) > 0
const validEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)

export function SIMExpirySettingsPage({ employees }: { employees: EmployeeDirectoryRecord[] }) {
  const [initialConfiguration] = useState(readConfiguration)
  const [configuration, setConfiguration] = useState(initialConfiguration)
  const [leadInput, setLeadInput] = useState(String(initialConfiguration.leadDays))
  const [postExpiryInput, setPostExpiryInput] = useState(initialConfiguration.postExpiryDays === null ? '' : String(initialConfiguration.postExpiryDays))
  const [errors, setErrors] = useState<{ lead?: string; postExpiry?: string; channel?: string; email?: string; whatsapp?: string }>({})
  const [saveError, setSaveError] = useState('')
  const [saved, setSaved] = useState(false)
  const timezone = getSystemTimezone()
  const emailEmployees = useMemo(() => employees.filter((employee) => !isEmployeeVendor(employee.id)).flatMap((employee) => {
    const email = employee.profileData?.user.employmentEmail.trim() || employee.profileData?.user.personalEmail.trim() || ''
    return email && validEmail(email) ? [{ employee, contact: email }] : []
  }), [employees])
  const whatsappEmployees = useMemo(() => employees.filter((employee) => !isEmployeeVendor(employee.id)).flatMap((employee) => {
    const contact = employee.profileData?.user.whatsappNumber.trim() || ''
    return contact ? [{ employee, contact }] : []
  }), [employees])
  const emailOptions = useMemo(() => emailEmployees.map(({ employee, contact }) => ({ value: employee.id, label: employee.name, description: contact })), [emailEmployees])
  const whatsappOptions = useMemo(() => whatsappEmployees.map(({ employee, contact }) => ({ value: employee.id, label: employee.name, description: contact })), [whatsappEmployees])
  const clearFeedback = () => { setSaveError(''); setSaved(false) }
  const updateChannel = (channel: 'email' | 'whatsapp' | 'push', enabled: boolean) => {
    setConfiguration((current) => ({ ...current, channels: { ...current.channels, [channel]: { ...current.channels[channel], enabled } } }))
    setErrors((current) => ({ ...current, channel: undefined, email: undefined, whatsapp: undefined }))
    clearFeedback()
  }
  const updateRecipients = (channel: 'email' | 'whatsapp', recipientEmployeeIds: string[]) => {
    setConfiguration((current) => ({ ...current, channels: { ...current.channels, [channel]: { ...current.channels[channel], recipientEmployeeIds } } }))
    setErrors((current) => ({ ...current, [channel]: undefined }))
    clearFeedback()
  }
  const save = () => {
    const nextErrors: typeof errors = {}
    if (configuration.enabled && !positiveInteger(leadInput)) nextErrors.lead = 'Masukkan bilangan bulat lebih dari 0.'
    if (!configuration.enabled && leadInput && !positiveInteger(leadInput)) nextErrors.lead = 'Masukkan bilangan bulat lebih dari 0.'
    if (postExpiryInput && (!/^\d+$/.test(postExpiryInput) || !Number.isSafeInteger(Number(postExpiryInput)))) nextErrors.postExpiry = 'Masukkan 0 atau bilangan bulat lebih dari 0.'
    if (configuration.enabled) {
      if (!configuration.channels.email.enabled && !configuration.channels.whatsapp.enabled && !configuration.channels.push.enabled) nextErrors.channel = 'Aktifkan minimal satu kanal notifikasi.'
      if (configuration.channels.email.enabled && !configuration.channels.email.recipientEmployeeIds.some((id) => emailEmployees.some(({ employee }) => employee.id === id))) nextErrors.email = 'Pilih minimal satu karyawan dengan alamat email terdaftar.'
      if (configuration.channels.whatsapp.enabled && !configuration.channels.whatsapp.recipientEmployeeIds.some((id) => whatsappEmployees.some(({ employee }) => employee.id === id))) nextErrors.whatsapp = 'Pilih minimal satu karyawan dengan nomor WhatsApp terdaftar.'
    }
    if (Object.keys(nextErrors).length) { setErrors(nextErrors); setSaveError(''); setSaved(false); return }
    const next: SIMReminderConfiguration = {
      ...configuration,
      leadDays: positiveInteger(leadInput) ? Number(leadInput) : configuration.leadDays,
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
  const toggleMain = () => { setConfiguration((current) => ({ ...current, enabled: !current.enabled, enabledFrom: current.enabled ? undefined : currentDateInTimezone(timezone) })); setErrors({}); clearFeedback() }

  return <main className="content sim-expiry-settings-page">
    <header className="area-heading"><div><div className="eyebrow">PENGATURAN · PEMBERITAHUAN</div><h1>Jadwal Pengingat SIM</h1><p>Atur waktu pengingat sebelum masa berlaku SIM karyawan berakhir.</p></div></header>
    <Surface className="sim-expiry-settings-card">
      <header className="sim-expiry-settings-card-heading"><span><BellRing size={19} aria-hidden="true" /></span><div><h2>SIM akan kedaluwarsa</h2><p>Pengingat memakai tanggal masa berlaku SIM pada data personal karyawan.</p></div><button type="button" role="switch" aria-checked={configuration.enabled} aria-label="Aktifkan pengingat masa berlaku SIM" className={`mobile-app-switch${configuration.enabled ? ' is-on' : ''}`} onClick={toggleMain}><span /></button></header>
      <section className="sim-expiry-channel-section"><h3>Kanal Notifikasi</h3>
        <div className="sim-expiry-channel-row"><div className="sim-expiry-channel-heading"><strong>Email</strong><button type="button" role="switch" aria-checked={configuration.channels.email.enabled} aria-label="Aktifkan kanal Email" className={`mobile-app-switch${configuration.channels.email.enabled ? ' is-on' : ''}`} onClick={() => updateChannel('email', !configuration.channels.email.enabled)}><span /></button></div>
          {configuration.channels.email.enabled && <div className="sim-expiry-channel-content"><FormField label="Email penerima"><MultiSelectField value={configuration.channels.email.recipientEmployeeIds} options={emailOptions} onValueChange={(value) => updateRecipients('email', value)} ariaLabel="Email penerima" selectionLabel="karyawan" searchPlaceholder="Cari nama atau email" /></FormField>{!emailOptions.length && <small className="sim-expiry-recipient-empty">Belum ada email karyawan terdaftar.</small>}{errors.email && <small className="sim-expiry-settings-error" role="alert">{errors.email}</small>}</div>}
        </div>
        <div className="sim-expiry-channel-row"><div className="sim-expiry-channel-heading"><strong>WhatsApp</strong><button type="button" role="switch" aria-checked={configuration.channels.whatsapp.enabled} aria-label="Aktifkan kanal WhatsApp" className={`mobile-app-switch${configuration.channels.whatsapp.enabled ? ' is-on' : ''}`} onClick={() => updateChannel('whatsapp', !configuration.channels.whatsapp.enabled)}><span /></button></div>
          {configuration.channels.whatsapp.enabled && <div className="sim-expiry-channel-content"><FormField label="Nomor WhatsApp penerima"><MultiSelectField value={configuration.channels.whatsapp.recipientEmployeeIds} options={whatsappOptions} onValueChange={(value) => updateRecipients('whatsapp', value)} ariaLabel="Nomor WhatsApp penerima" selectionLabel="karyawan" searchPlaceholder="Cari nama atau nomor WhatsApp" /></FormField>{!whatsappOptions.length && <small className="sim-expiry-recipient-empty">Belum ada nomor WhatsApp karyawan terdaftar.</small>}{errors.whatsapp && <small className="sim-expiry-settings-error" role="alert">{errors.whatsapp}</small>}</div>}
        </div>
        <div className="sim-expiry-channel-row"><div className="sim-expiry-channel-heading"><strong>Push Notification</strong><button type="button" role="switch" aria-checked={configuration.channels.push.enabled} aria-label="Aktifkan kanal Push Notification" className={`mobile-app-switch${configuration.channels.push.enabled ? ' is-on' : ''}`} onClick={() => updateChannel('push', !configuration.channels.push.enabled)}><span /></button></div></div>
        {errors.channel && <small className="sim-expiry-settings-error" role="alert">{errors.channel}</small>}
      </section>
      <section className="sim-expiry-interval-section"><h3>Interval Pengingat</h3><div className="sim-expiry-settings-grid">
        <FormField label="Pengingat pertama (hari sebelum masa berlaku)"><TextField type="number" inputMode="numeric" value={leadInput} onChange={(event) => { setLeadInput(event.target.value); setErrors((current) => ({ ...current, lead: undefined })); clearFeedback() }} aria-label="Hari pengingat pertama" aria-invalid={Boolean(errors.lead)} />{errors.lead && <small className="sim-expiry-settings-error" role="alert">{errors.lead}</small>}</FormField>
        <FormField label="Pengingat setelah masa berlaku (hari)"><TextField type="number" inputMode="numeric" value={postExpiryInput} onChange={(event) => { setPostExpiryInput(event.target.value); setErrors((current) => ({ ...current, postExpiry: undefined })); clearFeedback() }} aria-label="Lama pengingat setelah masa berlaku" aria-invalid={Boolean(errors.postExpiry)} />{errors.postExpiry && <small className="sim-expiry-settings-error" role="alert">{errors.postExpiry}</small>}</FormField>
      </div></section>
      {saveError && <p className="sim-expiry-settings-error" role="alert">{saveError}</p>}
      {saved && <p className="sim-expiry-settings-saved" role="status">Jadwal pengingat berhasil disimpan.</p>}
      <footer><Button variant="primary" onClick={save}>Simpan pengaturan</Button></footer>
    </Surface>
  </main>
}
