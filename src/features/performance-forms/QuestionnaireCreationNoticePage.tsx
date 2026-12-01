import { ArrowLeft, ClipboardList } from 'lucide-react'
import { Button, EmptyState, Surface } from '../../components/ui'

type QuestionnaireCreationNoticePageProps = {
  type: 'Psychotest' | 'LMS'
  onBack: () => void
}

export function QuestionnaireCreationNoticePage({ type, onBack }: QuestionnaireCreationNoticePageProps) {
  return <main className="content performance-content">
    <div className="performance-editor-heading">
      <div>
        <button className="performance-back-link" type="button" onClick={onBack}><ArrowLeft size={17} />Kembali ke Kuesioner</button>
        <div className="eyebrow">MASTER DATA / MASTER FORM / KUESIONER / {type.toLocaleUpperCase('id-ID')}</div>
        <h1>Buat Kuesioner {type}</h1>
        <p>Pengelolaan template {type} belum tersedia pada workspace ini.</p>
      </div>
    </div>
    <Surface className="master-form-placeholder">
      <EmptyState title={`Alur ${type} belum tersedia`} text="Anda dapat kembali ke daftar Kuesioner untuk meninjau template yang ada." icon={<ClipboardList size={27} />} />
      <div className="questionnaire-creation-notice-action"><Button variant="outline" onClick={onBack}>Kembali ke Kuesioner</Button></div>
    </Surface>
  </main>
}
