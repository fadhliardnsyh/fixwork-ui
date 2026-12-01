import { useMemo, useRef, useState } from 'react'
import { ArrowLeft, CheckCircle2, X } from 'lucide-react'
import { Button, Checkbox, FormField, MultiSelectField, ProgressStepper } from '../../components/ui'
import { DatePicker } from '../../components/DatePicker'
import type { EmployeeDirectoryRecord } from './employeeData'
import {
  employeeUpdateDocumentFields,
  employeeUpdatePayrollFields,
  employeeUpdatePersonalFields,
  employeeUpdatePersonalGroupFields,
  employeeUpdatePersonalNestedGroups,
  employeeUpdateRequestFields,
  employeeUpdateUserFields,
  type EmployeeUpdateFieldId,
  type EmployeeUpdateRequestDemo,
} from './employeeUpdateRequests'

const historyRoute = '/administrasi-karyawan/pemutakhiran-data'
const requestSteps = [{ id: 'employees', label: 'Pilih karyawan & batas waktu' }, { id: 'fields', label: 'Pilih data yang diperbarui' }, { id: 'review', label: 'Tinjau permintaan' }] as const
const allAvailableFields = [...new Map(employeeUpdateRequestFields.map((field) => [field.id, field])).values()]

export function EmployeeUpdateRequestCreatePage({ employees, onCreate, onNavigate }: {
  employees: EmployeeDirectoryRecord[]
  onCreate: (requests: EmployeeUpdateRequestDemo[]) => void
  onNavigate: (route: string, replace?: boolean) => void
}) {
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [employeeIds, setEmployeeIds] = useState<string[]>([])
  const [fieldIds, setFieldIds] = useState<EmployeeUpdateFieldId[]>([])
  const [deadline, setDeadline] = useState('')
  const [submitError, setSubmitError] = useState('')
  const submitting = useRef(false)
  const selectedEmployees = useMemo(() => employeeIds.map((id) => employees.find((employee) => employee.id === id)).filter((employee): employee is EmployeeDirectoryRecord => Boolean(employee)), [employeeIds, employees])
  const selectedFieldSet = useMemo(() => new Set(fieldIds), [fieldIds])
  const selectedFields = useMemo(() => allAvailableFields.filter((field) => selectedFieldSet.has(field.id)), [selectedFieldSet])
  const employeeOptions = useMemo(() => employees.map((employee) => ({ value: employee.id, label: employee.name, description: `${employee.id} \u00b7 ${employee.position} \u00b7 ${employee.department}`, searchText: `${employee.name} ${employee.id} ${employee.position} ${employee.department} ${employee.area}` })), [employees])
  const toggleField = (fieldId: EmployeeUpdateFieldId, checked: boolean) => setFieldIds((current) => checked ? [...new Set([...current, fieldId])] : current.filter((id) => id !== fieldId))
  const toggleGroup = (fields: Array<{ id: EmployeeUpdateFieldId }>, checked: boolean) => setFieldIds((current) => {
    const fieldSet = new Set(current)
    fields.forEach(({ id }) => checked ? fieldSet.add(id) : fieldSet.delete(id))
    return [...fieldSet]
  })
  const allSelectedCount = allAvailableFields.filter((field) => selectedFieldSet.has(field.id)).length
  const allSelected = allSelectedCount === allAvailableFields.length
  const toggleAllFields = (checked: boolean) => setFieldIds(checked ? allAvailableFields.map((field) => field.id) : [])
  const renderField = (field: { id: EmployeeUpdateFieldId; label: string }) => <label className="employee-update-create-field" key={field.id}>
    <Checkbox checked={selectedFieldSet.has(field.id)} onChange={(event) => toggleField(field.id, event.currentTarget.checked)} aria-label={field.label} />
    <span>{field.label}</span>
  </label>
  const renderGroupSelectAll = (fields: Array<{ id: EmployeeUpdateFieldId }>, label: string) => {
    const selectedCount = fields.filter((field) => selectedFieldSet.has(field.id)).length
    const checked = selectedCount === fields.length
    return <label className="employee-update-create-select-all"><Checkbox checked={checked} indeterminate={selectedCount > 0 && !checked} onChange={(event) => toggleGroup(fields, event.currentTarget.checked)} aria-label={label} /><span>{label}</span></label>
  }
  const renderNestedGroup = (group: { label: string; fields: Array<{ id: EmployeeUpdateFieldId; label: string }> }) => {
    const selectedCount = group.fields.filter((field) => selectedFieldSet.has(field.id)).length
    const isChecked = selectedCount === group.fields.length
    return <section className="employee-update-create-nested-group" key={group.label} aria-label={group.label}>
      <header><label><Checkbox checked={isChecked} indeterminate={selectedCount > 0 && !isChecked} onChange={(event) => toggleGroup(group.fields, event.currentTarget.checked)} aria-label={`Pilih semua ${group.label}`} /><span>{group.label}</span></label></header>
      <div className="employee-update-create-field-grid">{group.fields.map(renderField)}</div>
    </section>
  }
  const selectedFrom = (fields: Array<{ id: EmployeeUpdateFieldId; label: string }>) => fields.filter((field) => selectedFieldSet.has(field.id))
  const groupSummaries = [
    { label: 'Data User', fields: selectedFrom(employeeUpdateUserFields), groups: [] as Array<{ label: string; fields: Array<{ id: EmployeeUpdateFieldId; label: string }> }> },
    { label: 'Data Personal', fields: selectedFrom(employeeUpdatePersonalFields), groups: [
      ...employeeUpdatePersonalNestedGroups.map((group) => ({ label: group.label, fields: selectedFrom(group.fields) })),
      ...employeeUpdatePersonalGroupFields.filter((field) => field.id === 'children-data').map((field) => ({ label: field.label, fields: selectedFrom([field]) })),
    ].filter((group) => group.fields.length > 0) },
    { label: 'Pengalaman dan Pendidikan', fields: selectedFrom(employeeUpdatePersonalGroupFields.filter((field) => field.id === 'education-history' || field.id === 'work-experience-history')), groups: [] as Array<{ label: string; fields: Array<{ id: EmployeeUpdateFieldId; label: string }> }> },
    { label: 'Berkas karyawan', fields: selectedFrom(employeeUpdateDocumentFields), groups: [] as Array<{ label: string; fields: Array<{ id: EmployeeUpdateFieldId; label: string }> }> },
    { label: 'Payroll', fields: selectedFrom(employeeUpdatePayrollFields), groups: [] as Array<{ label: string; fields: Array<{ id: EmployeeUpdateFieldId; label: string }> }> },
  ].filter((group) => group.fields.length > 0 || group.groups.length > 0)

  const submitRequest = () => {
    if (submitting.current || !selectedEmployees.length || !selectedFields.length || !deadline) return
    submitting.current = true
    setSubmitError('')
    const createdAt = new Date().toISOString()
    const batchId = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
    const requests: EmployeeUpdateRequestDemo[] = selectedEmployees.map((employee, index) => ({
      id: `UPD-${batchId}-${index + 1}`,
      employeeId: employee.id,
      status: 'Belum diselesaikan',
      fieldIds: selectedFields.map((field) => field.id),
      createdAt,
      deadline,
    }))
    try {
      onCreate(requests)
      onNavigate(`${historyRoute}?created=${encodeURIComponent(requests.map((request) => request.id).join(','))}`)
    } catch {
      submitting.current = false
      setSubmitError('Permintaan tidak dapat dibuat. Silakan coba lagi.')
    }
  }

  return <main className="content employee-data-update-page employee-update-create-page">
    <div className="page-heading employee-data-update-heading employee-update-create-heading">
      <div><div className="eyebrow">ADMINISTRASI KARYAWAN</div><h1>Buat Permintaan Pemutakhiran Data</h1><p>Pilih penerima dan data yang perlu ditinjau karyawan.</p></div>
    </div>
    <ProgressStepper steps={requestSteps} currentStep={step} ariaLabel={`Langkah ${step} dari 3`} />
    {step === 1 ? <section className="assessment-form-step employee-update-create-step" aria-labelledby="employee-update-create-step-heading">
      <header className="employee-update-create-step-heading"><div><h2 id="employee-update-create-step-heading">Pilih karyawan &amp; batas waktu</h2><p>Tentukan karyawan serta batas waktu untuk pemutakhiran data</p></div></header>
      <div className="employee-update-create-content">
        <section className="employee-update-create-section employee-update-create-employee-section" aria-labelledby="employee-update-employee-selection-heading">
          <header><h3 id="employee-update-employee-selection-heading">Karyawan penerima</h3><span aria-live="polite">{selectedEmployees.length} dipilih</span></header>
          <FormField label="Pilih karyawan">
            <MultiSelectField className="employee-update-create-multiselect" value={employeeIds} options={employeeOptions} onValueChange={setEmployeeIds} ariaLabel="Pilih karyawan" searchPlaceholder="Cari nama karyawan" selectionLabel="karyawan" showSelectedItems={false} maxMenuHeight={320} forceBelow searchByLabelOnly selectAllFiltered={{ label: 'Pilih semua', filteredLabel: 'Pilih semua hasil', onChange: (checked, matchingValues) => setEmployeeIds((current) => checked ? [...new Set([...current, ...matchingValues])] : current.filter((id) => !matchingValues.includes(id))) }} />
          </FormField>
          {selectedEmployees.length ? <div className="employee-update-create-selection-preview" aria-label="Karyawan terpilih">
            <ul className="employee-update-create-selected-list">{selectedEmployees.map((employee) => <li key={employee.id}>
              <span className={`avatar avatar-${employee.avatarTone}`} aria-hidden="true">{employee.initials}</span>
              <span className="employee-update-create-identity"><strong>{employee.name}</strong><small>{employee.id} {'\u00b7'} {employee.position}</small></span>
              <Button variant="icon" aria-label={`Hapus ${employee.name} dari pilihan`} onClick={() => setEmployeeIds((current) => current.filter((id) => id !== employee.id))}><X size={16} /></Button>
            </li>)}</ul>
          </div> : <p className="employee-update-create-no-selection">Belum ada karyawan dipilih.</p>}
          <p className="employee-update-create-help">Informasi posisi dan departemen ditampilkan untuk membantu memastikan karyawan yang dipilih.</p>
        </section>
        <section className="employee-update-create-section employee-update-create-deadline-section" aria-labelledby="employee-update-deadline-heading">
          <header><h3 id="employee-update-deadline-heading">Batas waktu</h3></header>
          <FormField label="Batas waktu penyelesaian *"><DatePicker value={deadline} onChange={setDeadline} ariaLabel="Batas waktu penyelesaian" required avoidTopSelector=".app-topbar" avoidBottomSelector=".employee-update-create-footer" /></FormField>
          <p className="employee-update-create-help">Batas waktu ini berlaku untuk semua karyawan yang dipilih.</p>
        </section>
        {employees.length === 0 && <p className="employee-update-create-empty">Belum ada data karyawan.</p>}
      </div>
    </section> : step === 2 ? <section className="assessment-form-step employee-update-create-step" aria-labelledby="employee-update-create-step-heading">
      <header className="employee-update-create-step-heading"><div><h2 id="employee-update-create-step-heading">Pilih data yang diperbarui</h2><p>Data yang sama akan diminta dari setiap karyawan terpilih.</p></div><span className="employee-update-create-count" aria-live="polite">{selectedFields.length} data dipilih</span></header>
      <div className="employee-update-create-content employee-update-create-fields-content">
        <div className="employee-update-create-section employee-update-create-field-section employee-update-create-select-all-section">
          <label className="employee-update-create-select-all"><Checkbox checked={allSelected} indeterminate={allSelectedCount > 0 && !allSelected} onChange={(event) => toggleAllFields(event.currentTarget.checked)} aria-label="Pilih semua data" /><span>Pilih semua data</span></label>
        </div>
        <div className="employee-update-create-section employee-update-create-field-section">
          <h3>Data User</h3><div className="employee-update-create-field-grid employee-update-create-user-grid">{employeeUpdateUserFields.map(renderField)}</div>
        </div>
        <div className="employee-update-create-section employee-update-create-field-section">
          <h3>Data Personal</h3><div className="employee-update-create-field-grid employee-update-create-personal-grid">{employeeUpdatePersonalFields.map(renderField)}</div>
          <div className="employee-update-create-nested-groups">{employeeUpdatePersonalNestedGroups.map(renderNestedGroup)}</div>
          <div className="employee-update-create-whole-groups" aria-label="Data keluarga"><div className="employee-update-create-whole-group">{renderField(employeeUpdatePersonalGroupFields.find((field) => field.id === 'children-data')!)}</div></div>
          {renderNestedGroup({ label: 'Pengalaman dan Pendidikan', fields: employeeUpdatePersonalGroupFields.filter((field) => field.id === 'education-history' || field.id === 'work-experience-history') })}
        </div>
        <div className="employee-update-create-section employee-update-create-field-section">
          <h3>Berkas karyawan</h3><p className="employee-update-create-help">SKCK dicantumkan satu kali sebagai satu jenis berkas.</p>{renderGroupSelectAll(employeeUpdateDocumentFields, 'Pilih semua berkas karyawan')}<div className="employee-update-create-field-grid employee-update-create-doc-grid">{employeeUpdateDocumentFields.map(renderField)}</div>
        </div>
        <div className="employee-update-create-section employee-update-create-field-section">
          <h3>Payroll</h3>
          {(() => { const count = employeeUpdatePayrollFields.filter((field) => selectedFieldSet.has(field.id)).length; const all = count === employeeUpdatePayrollFields.length; return <label className="employee-update-create-select-all"><Checkbox checked={all} indeterminate={count > 0 && !all} onChange={(event) => toggleGroup(employeeUpdatePayrollFields, event.currentTarget.checked)} aria-label="Pilih semua data payroll" /><span>Pilih semua data payroll</span></label> })()}
          <div className="employee-update-create-field-grid employee-update-create-payroll-grid">{employeeUpdatePayrollFields.map(renderField)}</div>
        </div>
      </div>
    </section> : <section className="assessment-form-step employee-update-create-step" aria-labelledby="employee-update-create-step-heading">
      <header className="employee-update-create-step-heading"><div><h2 id="employee-update-create-step-heading">Tinjau permintaan</h2><p>Pastikan penerima dan data yang diminta sudah benar. Permintaan tersimpan dalam sesi ini dan tidak mengirim notifikasi mobile.</p></div><span className="employee-update-create-count" aria-live="polite">{selectedFields.length} data</span></header>
      <div className="employee-update-create-review">
        <section className="employee-update-create-review-section" aria-labelledby="employee-update-create-review-employees-title">
          <header><h3 id="employee-update-create-review-employees-title">Karyawan penerima</h3><div><span>{selectedEmployees.length} karyawan</span><Button variant="link" className="employee-update-create-review-edit" onClick={() => setStep(1)}>Ubah</Button></div></header>
          {selectedEmployees.length ? <ul className="employee-update-create-review-employee-list">{selectedEmployees.map((employee) => <li key={employee.id}><span className={`avatar avatar-${employee.avatarTone}`} aria-hidden="true">{employee.initials}</span><span><strong>{employee.name}</strong><small>{employee.id}</small></span></li>)}</ul> : <p className="employee-update-create-review-empty">Belum ada karyawan dipilih.</p>}
        </section>
        <section className="employee-update-create-review-section" aria-labelledby="employee-update-create-review-fields-title">
          <header><h3 id="employee-update-create-review-fields-title">Data yang diminta</h3><div><span>{selectedFields.length} data</span><Button variant="link" className="employee-update-create-review-edit" onClick={() => setStep(2)}>Ubah</Button></div></header>
          {groupSummaries.length ? <ul className="employee-update-create-review-groups">{groupSummaries.map((group) => <li key={group.label || 'employee-core-fields'}>{group.label && <strong>{group.label}</strong>}{group.fields.length > 0 && <ul className="employee-update-create-review-field-chips">{group.fields.map((field) => <li key={field.id}>{field.label}</li>)}</ul>}{group.groups.length > 0 && <ul className="employee-update-create-review-subgroups">{group.groups.map((subgroup) => <li key={subgroup.label}><strong>{subgroup.label}</strong><ul className="employee-update-create-review-field-chips">{subgroup.fields.map((field) => <li key={field.id}>{field.label}</li>)}</ul></li>)}</ul>}</li>)}</ul> : <p className="employee-update-create-review-empty">Belum ada data yang dipilih.</p>}
        </section>
        {submitError && <p className="employee-update-create-error" role="alert">{submitError}</p>}
      </div>
    </section>}
    <footer className="employee-update-create-footer form-action-bar assessment-wizard-footer">
      {step === 1 ? <><Button variant="outline" onClick={() => onNavigate(historyRoute)}>Batal</Button><div><Button variant="primary" disabled={!selectedEmployees.length || !deadline} onClick={() => setStep(2)}>Lanjutkan<ArrowLeft className="employee-update-forward-icon" size={16} aria-hidden="true" /></Button></div></> : step === 2 ? <><Button variant="outline" onClick={() => setStep(1)}><ArrowLeft size={16} aria-hidden="true" />Kembali</Button><div><Button variant="outline" onClick={() => onNavigate(historyRoute)}>Batal</Button><Button variant="primary" disabled={!selectedEmployees.length || !selectedFields.length || !deadline} onClick={() => { setSubmitError(''); setStep(3) }}>Tinjau permintaan<ArrowLeft className="employee-update-forward-icon" size={16} aria-hidden="true" /></Button></div></> : <><Button variant="outline" onClick={() => setStep(2)}><ArrowLeft size={16} aria-hidden="true" />Kembali ke pilihan data</Button><div><Button variant="outline" onClick={() => onNavigate(historyRoute)}>Batal</Button><Button variant="primary" disabled={!selectedEmployees.length || !selectedFields.length || !deadline || submitting.current} onClick={submitRequest}><CheckCircle2 size={16} aria-hidden="true" />Kirim permintaan</Button></div></>}
    </footer>
  </main>
}
