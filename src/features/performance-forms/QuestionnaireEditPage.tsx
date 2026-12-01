import { useEffect, useState } from 'react'
import { Button, FormField, Surface, TextField } from '../../components/ui'
import type { QuestionnaireRecord } from './questionnaireDemoData'

type Props = {
  record: QuestionnaireRecord
  onBack: () => void
  onSave: (record: QuestionnaireRecord) => void
}

export function QuestionnaireEditPage({ record, onBack, onSave }: Props) {
  const [name, setName] = useState(record.name)
  const [description, setDescription] = useState(record.description)
  const [error, setError] = useState('')

  useEffect(() => {
    setName(record.name)
    setDescription(record.description)
    setError('')
  }, [record.id, record.name, record.description])

  const save = () => {
    if (!name.trim()) {
      setError('Isi nama kuesioner sebelum menyimpan.')
      return
    }
    onSave({ ...record, name: name.trim(), description: description.trim(), updatedAt: new Date().toISOString().slice(0, 10) })
  }

  return <main className="content performance-content">
    <div className="performance-editor-heading"><div><h1>Edit Kuesioner</h1><p>Perbarui informasi template {record.type}.</p></div><span className={`ui-badge ui-badge--${record.type === 'Psychotest' ? 'blue' : record.type === 'LMS' ? 'green' : 'purple'}`}>{record.type}</span></div>
    <Surface className="performance-form-card">
      <header className="performance-section-header"><span className="performance-step">01</span><div><h2>Informasi kuesioner</h2><p>Perbarui nama dan deskripsi template.</p></div></header>
      <div className="performance-form-grid">
        <FormField label="Nama kuesioner *" className="performance-form-wide"><TextField value={name} onChange={(event) => { setName(event.target.value); if (error) setError('') }} placeholder="Contoh: Evaluasi komunikasi kerja" aria-label="Nama kuesioner" aria-invalid={Boolean(error) || undefined} /></FormField>
        <FormField label="Deskripsi" className="performance-form-wide"><textarea className="performance-textarea" value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Jelaskan tujuan dan cakupan kuesioner." aria-label="Deskripsi kuesioner" /></FormField>
      </div>
      {error && <p className="performance-validation" role="alert">{error}</p>}
    </Surface>
    <footer className="form-action-bar performance-editor-footer"><div><Button variant="outline" onClick={onBack}>Batal</Button></div><div><Button variant="primary" onClick={save}>Simpan perubahan</Button></div></footer>
  </main>
}
