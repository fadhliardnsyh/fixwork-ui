import { useMemo, useState } from 'react'
import { Button, Checkbox, DialogModal, FormField, SelectField, TextField } from '../../components/ui'
import { readSpecialLeaveTypes, type LeavePolicies, type LeavePolicy, type LeavePolicyGrantPattern, type LeavePolicyUnit } from './leavePermissionData'

type LeaveTypeOption = { id: string; label: string }
type PolicyDraft = {
  active: boolean
  grantPattern: LeavePolicyGrantPattern
  minimumServiceValue: string
  minimumServiceUnit: LeavePolicyUnit
  yearGrantDay: string
  entitlementDays: string
  validityValue: string
  validityUnit: LeavePolicyUnit
}

const blankPolicy = (policyName: string): LeavePolicy => ({ policyName, active: false, grantPattern: 'tenure', minimumServiceValue: null, minimumServiceUnit: 'bulan', yearGrantDay: null, entitlementDays: null, validityValue: null, validityUnit: 'bulan' })
const toDraft = (policy: LeavePolicy): PolicyDraft => ({ active: policy.active, grantPattern: policy.grantPattern, minimumServiceValue: policy.minimumServiceValue === null ? '' : String(policy.minimumServiceValue), minimumServiceUnit: policy.minimumServiceUnit, yearGrantDay: policy.yearGrantDay === null ? '' : String(policy.yearGrantDay), entitlementDays: policy.entitlementDays === null ? '' : String(policy.entitlementDays), validityValue: policy.validityValue === null ? '' : String(policy.validityValue), validityUnit: policy.validityUnit })
const unitLabel = (unit: LeavePolicyUnit) => unit === 'bulan' ? 'bulan' : 'tahun'

function summaryFor(policy: LeavePolicy) {
  const minimumService = policy.minimumServiceValue === null
    ? 'masa kerja minimum belum diisi'
    : `masa kerja minimum ${policy.minimumServiceValue} ${unitLabel(policy.minimumServiceUnit)}`
  const grant = policy.grantPattern === 'year_start'
    ? `${minimumService}; ${policy.yearGrantDay === null ? 'tanggal pemberian awal tahun belum diisi' : `diberikan setiap ${policy.yearGrantDay} Januari`}`
    : policy.minimumServiceValue === null ? minimumService : `diberikan setelah ${policy.minimumServiceValue} ${unitLabel(policy.minimumServiceUnit)} masa kerja`
  const entitlement = policy.entitlementDays === null ? 'hak belum diisi' : `${policy.entitlementDays} hari`
  const validity = policy.validityValue === null ? 'masa berlaku belum diisi' : `${policy.validityValue} ${unitLabel(policy.validityUnit)}`
  return `${grant}; hak ${entitlement}; berlaku ${validity}.`
}

export function LeavePolicyDialog({ policies, onSave, onClose }: {
  policies: LeavePolicies
  onSave: (typeId: string, typeLabel: string, policy: LeavePolicy) => boolean
  onClose: () => void
}) {
  const leaveTypes = useMemo<LeaveTypeOption[]>(() => [
    { id: 'annual', label: 'Cuti Tahunan' },
    ...readSpecialLeaveTypes().map((name) => ({ id: `special:${name}`, label: `Cuti Spesial – ${name}` })),
  ], [])
  const [typeId, setTypeId] = useState('annual')
  const currentType = leaveTypes.find((type) => type.id === typeId) ?? leaveTypes[0]
  const savedPolicy = policies[typeId] ?? blankPolicy(currentType.label)
  const [draft, setDraft] = useState<PolicyDraft>(() => toDraft(policies.annual ?? blankPolicy('Cuti Tahunan')))
  const [error, setError] = useState('')
  const unitOptions = [{ value: 'bulan', label: 'Bulan' }, { value: 'tahun', label: 'Tahun' }]
  const grantPatternOptions = [{ value: 'tenure', label: 'Setelah masa kerja tertentu' }, { value: 'year_start', label: 'Pada awal tahun' }]
  const isDirty = JSON.stringify(draft) !== JSON.stringify(toDraft(savedPolicy))
  const setDraftField = <K extends keyof PolicyDraft>(field: K, value: PolicyDraft[K]) => {
    setDraft((current) => ({ ...current, [field]: value }))
    setError('')
  }

  const changeType = (nextTypeId: string) => {
    if (nextTypeId === typeId) return
    if (isDirty) { setError('Simpan perubahan untuk jenis cuti ini sebelum memilih jenis lain.'); return }
    const nextType = leaveTypes.find((type) => type.id === nextTypeId)
    if (!nextType) return
    setTypeId(nextTypeId)
    setDraft(toDraft(policies[nextTypeId] ?? blankPolicy(nextType.label)))
    setError('')
  }

  const save = () => {
    const toInteger = (value: string) => value.trim() === '' ? null : Number(value)
    const minimumServiceValue = toInteger(draft.minimumServiceValue)
    const entitlementDays = toInteger(draft.entitlementDays)
    const validityValue = toInteger(draft.validityValue)
    const yearGrantDay = draft.grantPattern === 'year_start' ? toInteger(draft.yearGrantDay) : null
    const validInteger = (value: number | null) => value !== null && Number.isInteger(value) && value >= 0
    const valid = validInteger(minimumServiceValue)
      && minimumServiceValue! >= 0
      && validInteger(entitlementDays)
      && entitlementDays! > 0
      && validInteger(validityValue)
      && validityValue! > 0
      && (draft.grantPattern !== 'year_start' || (validInteger(yearGrantDay) && yearGrantDay! >= 1 && yearGrantDay! <= 31))
    if (!valid) {
      setError('Lengkapi masa kerja minimum, hak cuti, dan masa berlaku dengan bilangan bulat yang valid. Untuk pemberian awal tahun, isi tanggal 1–31 Januari.')
      return
    }
    const policy: LeavePolicy = {
      policyName: currentType.label,
      active: draft.active,
      grantPattern: draft.grantPattern,
      minimumServiceValue,
      minimumServiceUnit: draft.minimumServiceUnit,
      yearGrantDay,
      entitlementDays,
      validityValue,
      validityUnit: draft.validityUnit,
    }
    if (!onSave(typeId, currentType.label, policy)) {
      setError('Kebijakan belum dapat disimpan. Coba lagi.')
      return
    }
    onClose()
  }

  const previewPolicy: LeavePolicy = {
    policyName: currentType.label,
    active: draft.active,
    grantPattern: draft.grantPattern,
    minimumServiceValue: draft.minimumServiceValue.trim() === '' ? null : Number(draft.minimumServiceValue),
    minimumServiceUnit: draft.minimumServiceUnit,
    yearGrantDay: draft.yearGrantDay.trim() === '' ? null : Number(draft.yearGrantDay),
    entitlementDays: draft.entitlementDays.trim() === '' ? null : Number(draft.entitlementDays),
    validityValue: draft.validityValue.trim() === '' ? null : Number(draft.validityValue),
    validityUnit: draft.validityUnit,
  }

  return <DialogModal title={`Kebijakan Cuti · ${currentType.label}`} onClose={onClose} className="leave-policy-modal" footer={<footer className="onboarding-modal-footer employee-directory-modal-footer leave-policy-modal-footer"><Button variant="outline" onClick={onClose}>Batal</Button><Button variant="primary" onClick={save}>Simpan</Button></footer>}>
    <div className="leave-policy-form-body">
      <p className="leave-policy-form-intro">Atur syarat, jumlah hak, masa berlaku, dan waktu pemberian untuk jenis cuti ini.</p>
      <div className="leave-policy-editor-grid">
        <FormField className="leave-policy-grant-pattern" label="Jenis cuti"><SelectField value={typeId} options={leaveTypes.map(({ id, label }) => ({ value: id, label }))} onValueChange={changeType} ariaLabel="Jenis cuti yang dikonfigurasi" /></FormField>
        <div className="leave-policy-active-row"><span><strong>Status kebijakan</strong><small>{draft.active ? 'Kebijakan aktif' : 'Kebijakan nonaktif'}</small></span><Checkbox className="payroll-component-status-switch" role="switch" aria-label={`${currentType.label}: ${draft.active ? 'aktif' : 'nonaktif'}`} aria-checked={draft.active} checked={draft.active} onChange={(event) => setDraftField('active', event.currentTarget.checked)} /></div>
        <FormField label="Masa kerja minimum"><div className="leave-policy-unit-field"><TextField type="number" min="0" step="1" value={draft.minimumServiceValue} onChange={(event) => setDraftField('minimumServiceValue', event.currentTarget.value)} aria-label="Nilai masa kerja minimum" /><SelectField value={draft.minimumServiceUnit} options={unitOptions} onValueChange={(value) => setDraftField('minimumServiceUnit', value as LeavePolicyUnit)} ariaLabel="Satuan masa kerja minimum" /></div><small className="leave-policy-field-help">Dihitung sejak tanggal mulai bekerja karyawan.</small></FormField>
        <FormField label="Jumlah hak cuti"><div className="leave-policy-unit-field leave-policy-days-field"><TextField type="number" min="1" step="1" value={draft.entitlementDays} onChange={(event) => setDraftField('entitlementDays', event.currentTarget.value)} aria-label="Jumlah hak cuti dalam hari" /><span>hari</span></div><small className="leave-policy-field-help">Jumlah hari yang diberikan setiap periode.</small></FormField>
        <FormField label="Masa berlaku hak cuti"><div className="leave-policy-unit-field"><TextField type="number" min="1" step="1" value={draft.validityValue} onChange={(event) => setDraftField('validityValue', event.currentTarget.value)} aria-label="Nilai masa berlaku hak cuti" /><SelectField value={draft.validityUnit} options={unitOptions} onValueChange={(value) => setDraftField('validityUnit', value as LeavePolicyUnit)} ariaLabel="Satuan masa berlaku hak cuti" /></div><small className="leave-policy-field-help">Hak kedaluwarsa setelah periode ini.</small></FormField>
        <FormField className="leave-policy-grant-pattern" label="Waktu pemberian hak"><SelectField value={draft.grantPattern} options={grantPatternOptions} onValueChange={(value) => setDraftField('grantPattern', value as LeavePolicyGrantPattern)} ariaLabel="Waktu pemberian hak cuti" /><small className="leave-policy-field-help">Pilih apakah hak mengikuti masa kerja atau jadwal tahunan.</small></FormField>
        {draft.grantPattern === 'year_start' && <FormField className="leave-policy-grant-pattern" label="Tanggal pemberian di bulan Januari"><TextField type="number" min="1" max="31" step="1" value={draft.yearGrantDay} onChange={(event) => setDraftField('yearGrantDay', event.currentTarget.value)} aria-label="Tanggal pemberian di bulan Januari" /><small className="leave-policy-field-help">Hak diberikan pada tanggal ini di awal setiap tahun.</small></FormField>}
      </div>
      {error && <p className="leave-policy-error" role="alert">{error}</p>}
      <div className="leave-policy-summary-preview"><strong>Ringkasan kebijakan</strong><span>{summaryFor(previewPolicy)}</span></div>
    </div>
  </DialogModal>
}
