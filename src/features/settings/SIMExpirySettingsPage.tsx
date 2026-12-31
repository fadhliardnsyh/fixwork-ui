import { useState } from 'react'
import { BellRing, Plus, Trash2 } from 'lucide-react'
import { Button, FormField, Surface, TextField } from '../../components/ui'
import { getSystemTimezone, type SIMReminderConfiguration } from './simExpiryReminders'

const storageKey = 'fixwork-sim-expiry-reminder-config-v1'
const emptyChannels = (): SIMReminderConfiguration['channels'] => ({
  email: { enabled: false, recipients: [] },
  whatsapp: { enabled: false, recipients: [] },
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
        email: { enabled: channels?.email?.enabled === true, recipients: Array.isArray(channels?.email?.recipients) ? channels.email.recipients.filter((item): item is string => typeof item === 'string') : [] },
        whatsapp: { enabled: channels?.whatsapp?.enabled === true, recipients: Array.isArray(channels?.whatsapp?.recipients) ? channels.whatsapp.recipients.filter((item): item is string => typeof item === 'string') : [] },
        push: { enabled: channels?.push?.enabled === true },
      },
    }
    if ('cadenceDays' in value) {
      try { window.localStorage.setItem(storageKey, JSON.stringify(configuration)) } catch { /* The settings remain available in this session. */ }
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

export function SIMExpirySettingsPage() {
  const [initialConfiguration] = useState(readConfiguration)
  const [configuration, setConfiguration] = useState(initialConfiguration)
  const [leadInput, setLeadInput] = useState(String(initialConfiguration.leadDays))
  const [postExpiryInput, setPostExpiryInput] = useState(initialConfiguration.postExpiryDays === null ? '' : String(initialConfiguration.postExpiryDays))
  const [emailDraft, setEmailDraft] = useState('')
  const [whatsappDraft, setWhatsappDraft] = useState('')
  const [errors, setErrors] = useState<{ lead?: string; postExpiry?: string; channel?: string; email?: string; whatsapp?: string }>({})
  const [saveError, setSaveError] = useState('')
  const [saved, setSaved] = useState(false)
  const timezone = getSystemTimezone()
  const clearFeedback = () => { setSaveError(''); setSaved(false) }
  const updateChannel = (channel: 'email' | 'whatsapp' | 'push', enabled: boolean) => {
    setConfiguration((current) => ({ ...current, channels: { ...current.channels, [channel]: { ...current.channels[channel], enabled } } }))
    setErrors((current) => ({ ...current, channel: undefined, email: undefined, whatsapp: undefined }))
    clearFeedback()
  }
  const addRecipient = (channel: 'email' | 'whatsapp') => {
    const value = (channel === 'email' ? emailDraft : whatsappDraft).trim()
    if (!value) { setErrors((current) => ({ ...current, [channel]: channel === 'email' ? 'Masukkan alamat email penerima.' : 'Masukkan nomor WhatsApp penerima.' })); return }
    if (channel === 'email' && !validEmail(value)) { setErrors((current) => ({ ...current, email: 'Masukkan alamat email yang valid.' })); return }
    const existing = configuration.channels[channel].recipients
    if (existing.some((recipient) => recipient.toLocaleLowerCase('id-ID') === value.toLocaleLowerCase('id-ID'))) { setErrors((current) => ({ ...current, [channel]: 'Penerima sudah ada dalam daftar.' })); return }
    setConfiguration((current) => ({ ...current, channels: { ...current.channels, [channel]: { ...current.channels[channel], recipients: [...current.channels[channel].recipients, value] } } }))
    if (channel === 'email') setEmailDraft('')
    else setWhatsappDraft('')
    setErrors((current) => ({ ...current, [channel]: undefined }))
    clearFeedback()
  }
  const removeRecipient = (channel: 'email' | 'whatsapp', recipient: string) => {
    setConfiguration((current) => ({ ...current, channels: { ...current.channels, [channel]: { ...current.channels[channel], recipients: current.channels[channel].recipients.filter((item) => item !== recipient) } } }))
    clearFeedback()
  }
  const save = () => {
    const nextErrors: typeof errors = {}
    if (configuration.enabled && !positiveInteger(leadInput)) nextErrors.lead = 'Masukkan bilangan bulat lebih dari 0.'
    if (!configuration.enabled && leadInput && !positiveInteger(leadInput)) nextErrors.lead = 'Masukkan bilangan bulat lebih dari 0.'
    if (postExpiryInput && (!/^\d+$/.test(postExpiryInput) || !Number.isSafeInteger(Number(postExpiryInput)))) nextErrors.postExpiry = 'Masukkan 0 atau bilangan bulat lebih dari 0.'
    if (configuration.enabled) {
      const activeChannel = configuration.channels.email.enabled || configuration.channels.whatsapp.enabled || configuration.channels.push.enabled
      if (!activeChannel) nextErrors.channel = 'Aktifkan minimal satu kanal notifikasi.'
      if (configuration.channels.email.enabled) {
        if (!configuration.channels.email.recipients.length) nextErrors.email = 'Tambahkan minimal satu email penerima.'
        else if (configuration.channels.email.recipients.some((recipient) => !validEmail(recipient))) nextErrors.email = 'Periksa kembali alamat email penerima.'
      }
      if (configuration.channels.whatsapp.enabled && !configuration.channels.whatsapp.recipients.length) nextErrors.whatsapp = 'Tambahkan minimal satu nomor WhatsApp penerima.'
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
  const renderRecipientList = (channel: 'email' | 'whatsapp', recipients: string[]) => <div className="sim-expiry-recipient-list">{recipients.map((recipient) => <span key={recipient}>{recipient}<Button variant="icon" aria-label={`Hapus penerima ${recipient}`} onClick={() => removeRecipient(channel, recipient)}><Trash2 size={13} aria-hidden="true" /></Button></span>)}{!recipients.length && <small>Belum ada penerima.</small>}</div>

  return <main className="content sim-expiry-settings-page">
    <header className="area-heading"><div><div className="eyebrow">PENGATURAN · PEMBERITAHUAN</div><h1>Jadwal Pengingat SIM</h1><p>Atur waktu pengingat sebelum masa berlaku SIM karyawan berakhir.</p></div></header>
    <Surface className="sim-expiry-settings-card">
      <header className="sim-expiry-settings-card-heading"><span><BellRing size={19} aria-hidden="true" /></span><div><h2>SIM akan kedaluwarsa</h2><p>Pengingat memakai tanggal masa berlaku SIM pada data personal karyawan.</p></div><button type="button" role="switch" aria-checked={configuration.enabled} aria-label="Aktifkan pengingat masa berlaku SIM" className={`mobile-app-switch${configuration.enabled ? ' is-on' : ''}`} onClick={toggleMain}><span /></button></header>
      <section className="sim-expiry-channel-section"><h3>Kanal Notifikasi</h3>
        <div className="sim-expiry-channel-row"><div className="sim-expiry-channel-heading"><div><strong>Email</strong></div><button type="button" role="switch" aria-checked={configuration.channels.email.enabled} aria-label="Aktifkan kanal Email" className={`mobile-app-switch${configuration.channels.email.enabled ? ' is-on' : ''}`} onClick={() => updateChannel('email', !configuration.channels.email.enabled)}><span /></button></div>
          {configuration.channels.email.enabled && <div className="sim-expiry-channel-content"><div className="sim-expiry-recipient-entry"><FormField label="Email penerima"><TextField type="email" value={emailDraft} onChange={(event) => { setEmailDraft(event.target.value); setErrors((current) => ({ ...current, email: undefined })); clearFeedback() }} aria-label="Email penerima" aria-invalid={Boolean(errors.email)} /></FormField><Button variant="outline" onClick={() => addRecipient('email')}><Plus size={15} aria-hidden="true" />Tambah</Button></div>{errors.email && <small className="sim-expiry-settings-error" role="alert">{errors.email}</small>}{renderRecipientList('email', configuration.channels.email.recipients)}</div>}
        </div>
        <div className="sim-expiry-channel-row"><div className="sim-expiry-channel-heading"><div><strong>WhatsApp</strong></div><button type="button" role="switch" aria-checked={configuration.channels.whatsapp.enabled} aria-label="Aktifkan kanal WhatsApp" className={`mobile-app-switch${configuration.channels.whatsapp.enabled ? ' is-on' : ''}`} onClick={() => updateChannel('whatsapp', !configuration.channels.whatsapp.enabled)}><span /></button></div>
          {configuration.channels.whatsapp.enabled && <div className="sim-expiry-channel-content"><div className="sim-expiry-recipient-entry"><FormField label="Nomor WhatsApp penerima"><TextField type="tel" value={whatsappDraft} onChange={(event) => { setWhatsappDraft(event.target.value); setErrors((current) => ({ ...current, whatsapp: undefined })); clearFeedback() }} aria-label="Nomor WhatsApp penerima" aria-invalid={Boolean(errors.whatsapp)} /></FormField><Button variant="outline" onClick={() => addRecipient('whatsapp')}><Plus size={15} aria-hidden="true" />Tambah</Button></div>{errors.whatsapp && <small className="sim-expiry-settings-error" role="alert">{errors.whatsapp}</small>}{renderRecipientList('whatsapp', configuration.channels.whatsapp.recipients)}</div>}
        </div>
        <div className="sim-expiry-channel-row"><div className="sim-expiry-channel-heading"><div><strong>Push Notification</strong></div><button type="button" role="switch" aria-checked={configuration.channels.push.enabled} aria-label="Aktifkan kanal Push Notification" className={`mobile-app-switch${configuration.channels.push.enabled ? ' is-on' : ''}`} onClick={() => updateChannel('push', !configuration.channels.push.enabled)}><span /></button></div></div>
        {errors.channel && <small className="sim-expiry-settings-error" role="alert">{errors.channel}</small>}
      </section>
      <section className="sim-expiry-interval-section"><h3>Interval Pengingat</h3><div className="sim-expiry-settings-grid">
        <FormField label="Pengingat pertama (hari sebelum masa berlaku)"><TextField type="number" inputMode="numeric" value={leadInput} onChange={(event) => { setLeadInput(event.target.value); setErrors((current) => ({ ...current, lead: undefined })); clearFeedback() }} aria-label="Hari pengingat pertama" aria-invalid={Boolean(errors.lead)} />{errors.lead && <small className="sim-expiry-settings-error" role="alert">{errors.lead}</small>}</FormField>
        <FormField label="Pengingat setelah masa berlaku (hari)"><TextField type="number" inputMode="numeric" value={postExpiryInput} onChange={(event) => { setPostExpiryInput(event.target.value); setErrors((current) => ({ ...current, postExpiry: undefined })); clearFeedback() }} aria-label="Lama pengingat setelah masa berlaku" aria-invalid={Boolean(errors.postExpiry)} />{errors.postExpiry && <small className="sim-expiry-settings-error" role="alert">{errors.postExpiry}</small>}</FormField>
        <FormField label="Zona waktu"><TextField value={timezone} readOnly aria-label="Zona waktu sistem" /></FormField>
      </div></section>
      {saveError && <p className="sim-expiry-settings-error" role="alert">{saveError}</p>}
      {saved && <p className="sim-expiry-settings-saved" role="status">Jadwal pengingat berhasil disimpan.</p>}
      <footer><Button variant="primary" onClick={save}>Simpan pengaturan</Button></footer>
    </Surface>
  </main>
}
