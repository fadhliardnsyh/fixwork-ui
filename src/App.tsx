import { useEffect, useState } from 'react'
import { Sidebar, Topbar } from './components/layout'
import { AreaPage } from './features/areas/AreaPage'
import { ApplicationDetailPage } from './features/candidates/ApplicationDetailPage'
import { CandidateDrawer } from './features/candidates/CandidateDrawer'
import { CandidatePage } from './features/candidates/CandidatePage'
import { candidateData, downloadCandidatesCsv } from './features/candidates/data'
import type { CandidateTab } from './features/candidates/types'
import { PurchaseRequestDetailPage } from './features/purchase-orders/PurchaseRequestDetailPage'
import { PurchaseRequestsPage, requests } from './features/purchase-orders/PurchaseRequestsPage'

const readHash = () => window.location.hash || '#/permintaan-po'
const goTo = (path: string) => { window.location.hash = path }

function App() {
  const [route, setRoute] = useState(readHash)
  const [onboarding, setOnboarding] = useState<{ candidateId: number; applicationId: number } | null>(null)
  useEffect(() => { const syncRoute = () => setRoute(readHash()); window.addEventListener('hashchange', syncRoute); return () => window.removeEventListener('hashchange', syncRoute) }, [])

  const [path, query = ''] = route.slice(1).split('?')
  const params = new URLSearchParams(query)
  const candidateDetailId = path.match(/^\/manajemen-kandidat\/(\d+)$/)?.[1]
  const poDetailNumber = path.match(/^\/permintaan-po\/(.+)$/)?.[1]
  const candidateTab: CandidateTab = params.get('tab') === 'finalisasi' ? 'finalization' : 'list'
  const activeItem = path.startsWith('/manajemen-kandidat') ? 'Manajemen Kandidat' : path.startsWith('/area') ? 'Area' : 'Permintaan PO'
  const candidates = candidateTab === 'list' ? candidateData : candidateData.filter((candidate) => candidate.phase === 'finalization')
  const selectedCandidate = candidateData.find((candidate) => candidate.id === Number(candidateDetailId))
  const selectedRequest = requests.find((request) => request.number === decodeURIComponent(poDetailNumber ?? ''))
  const onboardingCandidate = candidateData.find((candidate) => candidate.id === onboarding?.candidateId) ?? null
  const onboardingApplication = onboardingCandidate?.applications.find((application) => application.id === onboarding?.applicationId) ?? null
  const isDetail = Boolean(candidateDetailId || poDetailNumber)
  const handleNavigate = (label: string) => { if (label === 'Permintaan PO') goTo('/permintaan-po'); if (label === 'Manajemen Kandidat') goTo('/manajemen-kandidat'); if (label === 'Area') goTo('/area') }
  const backToCandidateManagement = () => { setOnboarding(null); goTo('/manajemen-kandidat') }

  return <div className="app-shell"><Sidebar activeItem={activeItem} onNavigate={handleNavigate} /><div className="workspace"><Topbar onBack={() => poDetailNumber ? goTo('/permintaan-po') : backToCandidateManagement()} canGoBack={isDetail} pageLabel={activeItem} />
    {path === '/area'
      ? <AreaPage />
      : candidateDetailId && selectedCandidate
        ? <ApplicationDetailPage candidate={selectedCandidate} onBack={backToCandidateManagement} onStartOnboarding={(candidate, application) => setOnboarding({ candidateId: candidate.id, applicationId: application.id })} />
        : poDetailNumber && selectedRequest
          ? <PurchaseRequestDetailPage request={selectedRequest} onBack={() => goTo('/permintaan-po')} />
          : path.startsWith('/manajemen-kandidat')
            ? <CandidatePage tab={candidateTab} candidates={candidates} onTabChange={(tab) => goTo(`/manajemen-kandidat?tab=${tab === 'finalization' ? 'finalisasi' : 'list'}`)} onViewApplications={(candidate) => goTo(`/manajemen-kandidat/${candidate.id}`)} onStartOnboarding={(candidate) => setOnboarding({ candidateId: candidate.id, applicationId: candidate.applications.find((application) => application.status === 'Accepted')?.id ?? candidate.applications[0].id })} onExport={downloadCandidatesCsv} onBankData={() => undefined} />
            : <PurchaseRequestsPage onViewDetail={(request) => goTo(`/permintaan-po/${encodeURIComponent(request.number)}`)} />}
    <CandidateDrawer candidate={onboardingCandidate} application={onboardingApplication} onClose={() => setOnboarding(null)} onSave={() => setOnboarding(null)} />
  </div></div>
}

export default App
