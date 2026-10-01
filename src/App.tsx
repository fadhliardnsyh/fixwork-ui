import { useState } from 'react'
import { Sidebar, Topbar } from './components/layout'
import { ApplicationDetailPage } from './features/candidates/ApplicationDetailPage'
import { CandidateDrawer } from './features/candidates/CandidateDrawer'
import { CandidatePage } from './features/candidates/CandidatePage'
import { candidateData, downloadCandidatesCsv } from './features/candidates/data'
import type { CandidateTab } from './features/candidates/types'
import { PurchaseRequestDetailPage } from './features/purchase-orders/PurchaseRequestDetailPage'
import { PurchaseRequestsPage } from './features/purchase-orders/PurchaseRequestsPage'
import type { PurchaseRequest } from './features/purchase-orders/PurchaseRequestsPage'

function App() {
  const [activeItem, setActiveItem] = useState('Permintaan PO')
  const [activePage, setActivePage] = useState<'purchase-orders' | 'purchase-order-detail' | 'candidate-management' | 'candidate-detail'>('purchase-orders')
  const [candidateTab, setCandidateTab] = useState<CandidateTab>('list')
  const [selectedCandidateId, setSelectedCandidateId] = useState<number | null>(null)
  const [onboarding, setOnboarding] = useState<{ candidateId: number; applicationId: number } | null>(null)
  const [selectedRequest, setSelectedRequest] = useState<PurchaseRequest | null>(null)
  const handleNavigate = (label: string) => {
    setActiveItem(label)
    if (label === 'Permintaan PO') setActivePage('purchase-orders')
    if (label === 'Manajemen Kandidat') setActivePage('candidate-management')
  }
  const candidates = candidateTab === 'list' ? candidateData : candidateData.filter((candidate) => candidate.phase === 'finalization')
  const selectedCandidate = candidateData.find((candidate) => candidate.id === selectedCandidateId)
  const onboardingCandidate = candidateData.find((candidate) => candidate.id === onboarding?.candidateId) ?? null
  const onboardingApplication = onboardingCandidate?.applications.find((application) => application.id === onboarding?.applicationId) ?? null
  const openCandidateDetail = (candidateId: number) => { setSelectedCandidateId(candidateId); setActiveItem('Manajemen Kandidat'); setActivePage('candidate-detail') }
  const backToCandidateManagement = () => { setOnboarding(null); setActivePage('candidate-management') }
  const backFromDetail = () => { if (activePage === 'purchase-order-detail') setActivePage('purchase-orders'); else backToCandidateManagement() }

  return <div className="app-shell"><Sidebar activeItem={activeItem} onNavigate={handleNavigate} /><div className="workspace"><Topbar onBack={backFromDetail} canGoBack={activePage === 'candidate-detail' || activePage === 'purchase-order-detail'} pageLabel={activePage === 'purchase-orders' || activePage === 'purchase-order-detail' ? 'Permintaan PO' : 'Manajemen Kandidat'} />
    {activePage === 'candidate-management'
      ? <CandidatePage tab={candidateTab} candidates={candidates} onTabChange={setCandidateTab} onViewApplications={(candidate) => openCandidateDetail(candidate.id)} onStartOnboarding={(candidate) => setOnboarding({ candidateId: candidate.id, applicationId: candidate.applications.find((application) => application.status === 'Accepted')?.id ?? candidate.applications[0].id })} onExport={downloadCandidatesCsv} onBankData={() => undefined} />
      : activePage === 'candidate-detail' && selectedCandidate
        ? <ApplicationDetailPage candidate={selectedCandidate} onBack={backToCandidateManagement} onStartOnboarding={(candidate, application) => setOnboarding({ candidateId: candidate.id, applicationId: application.id })} />
        : activePage === 'purchase-order-detail' && selectedRequest
          ? <PurchaseRequestDetailPage request={selectedRequest} onBack={() => setActivePage('purchase-orders')} />
          : <PurchaseRequestsPage onViewDetail={(request) => { setSelectedRequest(request); setActivePage('purchase-order-detail') }} />}
    <CandidateDrawer candidate={onboardingCandidate} application={onboardingApplication} onClose={() => setOnboarding(null)} onSave={() => setOnboarding(null)} />
  </div></div>
}

export default App
