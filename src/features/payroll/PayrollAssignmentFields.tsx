import { Plus, Trash2 } from 'lucide-react'
import { Button, FormField, SelectField } from '../../components/ui'
import { DatePicker } from '../../components/DatePicker'
import type { PayrollComponent } from './PayrollComponentsPage'
import type { PayrollAssignmentDurationPolicy, PayrollComponentAssignment } from './payrollAssignmentData'
import { validatePayrollComponentAssignments } from './payrollAssignmentData'

type Props = {
  components: PayrollComponent[]
  assignments: PayrollComponentAssignment[]
  onChange: (assignments: PayrollComponentAssignment[]) => void
  showErrors?: boolean
  idPrefix: string
  floatingSelects?: boolean
  avoidTopSelector?: string
  avoidBottomSelector?: string
}

const durationOptions = [
  { value: 'until-stopped', label: 'Berlaku terus sampai dihentikan' },
  { value: 'fixed-period', label: 'Berlaku untuk periode tertentu' },
]

export function PayrollAssignmentFields({ components, assignments, onChange, showErrors = false, idPrefix, floatingSelects = false, avoidTopSelector, avoidBottomSelector }: Props) {
  const errors = validatePayrollComponentAssignments(assignments)
  const update = (index: number, patch: Partial<PayrollComponentAssignment>) => onChange(assignments.map((assignment, rowIndex) => rowIndex === index ? { ...assignment, ...patch } : assignment))
  const add = () => onChange([...assignments, { id: crypto.randomUUID(), componentId: '', durationPolicy: '', startDate: '', endDate: '' }])
  const remove = (index: number) => onChange(assignments.filter((_, rowIndex) => rowIndex !== index))

  return <div className="payroll-assignment-editor">
    {assignments.length === 0 && <p className="payroll-assignment-empty">Belum ada komponen payroll di bagian ini. Tambahkan komponen jika diperlukan.</p>}
    {assignments.map((assignment, index) => {
      const rowErrors = showErrors ? errors[index] : {}
      const policyCopy = assignment.durationPolicy === 'fixed-period'
        ? 'Tanggal selesai wajib diisi untuk penugasan periode tertentu.'
        : assignment.durationPolicy === 'until-stopped'
          ? 'Tanggal selesai boleh dikosongkan untuk penugasan yang berlaku terus.'
          : 'Pilih durasi penugasan untuk melihat kebutuhan tanggal selesai.'
      const componentId = `${idPrefix}-component-${assignment.id}`
      const durationId = `${idPrefix}-duration-${assignment.id}`
      const startId = `${idPrefix}-start-${assignment.id}`
      const endId = `${idPrefix}-end-${assignment.id}`
      return <div className="payroll-assignment-row" key={assignment.id}>
        <div className="payroll-assignment-row-heading"><span>Komponen {index + 1}</span><Button variant="icon" aria-label={`Hapus komponen ${index + 1}`} onClick={() => remove(index)}><Trash2 size={15} /></Button></div>
        <FormField label="Komponen payroll *"><SelectField value={assignment.componentId} options={components.map((item) => ({ value: item.id, label: `${item.name || 'Komponen tanpa nama'}${item.code ? ` · ${item.code}` : ''}` }))} onValueChange={(value) => update(index, { componentId: value })} ariaLabel="Komponen payroll" ariaDescribedBy={rowErrors.component ? `${componentId}-error` : undefined} invalid={Boolean(rowErrors.component)} floating={floatingSelects} avoidTopSelector={avoidTopSelector} avoidBottomSelector={avoidBottomSelector} /></FormField>
        {rowErrors.component && <small className="payroll-assignment-field-error" id={`${componentId}-error`} role="alert">{rowErrors.component}</small>}
        <FormField label="Durasi penugasan *"><SelectField value={assignment.durationPolicy} options={durationOptions} onValueChange={(value) => update(index, { durationPolicy: value as PayrollAssignmentDurationPolicy })} ariaLabel="Durasi penugasan" ariaDescribedBy={rowErrors.durationPolicy ? `${durationId}-error` : undefined} invalid={Boolean(rowErrors.durationPolicy)} placeholder="Pilih durasi penugasan" floating={floatingSelects} avoidTopSelector={avoidTopSelector} avoidBottomSelector={avoidBottomSelector} /></FormField>
        {rowErrors.durationPolicy && <small className="payroll-assignment-field-error" id={`${durationId}-error`} role="alert">{rowErrors.durationPolicy}</small>}
        <p className="payroll-assignment-policy" role="status">{policyCopy}</p>
        <div className="payroll-assignment-date-grid">
          <div><FormField label="Tanggal mulai *"><DatePicker id={startId} value={assignment.startDate} onChange={(value) => update(index, { startDate: value })} ariaLabel="Tanggal mulai komponen" ariaDescribedBy={rowErrors.startDate ? `${startId}-error` : undefined} invalid={Boolean(rowErrors.startDate)} required /></FormField>{rowErrors.startDate && <small className="payroll-assignment-field-error" id={`${startId}-error`} role="alert">{rowErrors.startDate}</small>}</div>
          <div><FormField label={`Tanggal selesai${assignment.durationPolicy === 'fixed-period' ? ' *' : ''}`}><DatePicker id={endId} value={assignment.endDate} onChange={(value) => update(index, { endDate: value })} ariaLabel="Tanggal selesai komponen" ariaDescribedBy={rowErrors.endDate ? `${endId}-error` : undefined} invalid={Boolean(rowErrors.endDate)} required={assignment.durationPolicy === 'fixed-period'} /></FormField>{rowErrors.endDate && <small className="payroll-assignment-field-error" id={`${endId}-error`} role="alert">{rowErrors.endDate}</small>}</div>
        </div>
      </div>
    })}
    <Button variant="outline" className="payroll-assignment-add" onClick={add} disabled={components.length === 0}><Plus size={15} />Tambah komponen payroll</Button>
    {components.length === 0 && <p className="payroll-assignment-empty">Buat komponen payroll terlebih dahulu sebelum menambahkannya ke penugasan.</p>}
  </div>
}
