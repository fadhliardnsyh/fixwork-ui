import { useEffect, useRef, useState } from 'react'
import { demoCurrentActor, getSidebarNavigationMatch, getSidebarNavigationRoute, Sidebar, Topbar } from './components/layout'
import { NavigationPlaceholderPage } from './components/NavigationPlaceholderPage'
import { Button, EmptyState, Surface } from './components/ui'
import { AreaPage } from './features/areas/AreaPage'
import { ApplicationDetailPage } from './features/candidates/ApplicationDetailPage'
import { CandidateDrawer } from './features/candidates/CandidateDrawer'
import { CandidatePage } from './features/candidates/CandidatePage'
import { candidateData, downloadCandidatesCsv, issuedPOCandidateData } from './features/candidates/data'
import type { CandidateTab } from './features/candidates/types'
import { PurchaseRequestDetailPage } from './features/purchase-orders/PurchaseRequestDetailPage'
import { PurchaseRequestsPage, receivedRequests, type PurchaseOrderDirection } from './features/purchase-orders/PurchaseRequestsPage'
import { IssuedPurchaseOrderDetailPage } from './features/purchase-orders/IssuedPurchaseOrderDetailPage'
import { GoodsReceiptDetailPage } from './features/purchase-orders/GoodsReceiptDetailPage'
import { ManpowerReductionPage } from './features/purchase-orders/ManpowerReductionPage'
import { ManpowerMonitoringPage } from './features/purchase-orders/ManpowerMonitoringPage'
import { EmployeeDirectoryPage } from './features/employees/EmployeeDirectoryPage'
import { EmployeeDataUpdatePage } from './features/employees/EmployeeDataUpdatePage'
import { EmployeeUpdateRequestCreatePage } from './features/employees/EmployeeUpdateRequestCreatePage'
import { EmployeeProfileEditWizard, EmployeeProfilePage } from './features/employees/EmployeeProfilePage'
import { EmployeeMiniProfileProvider } from './features/employees/EmployeeMiniProfile'
import { ExecutiveAnalyticsPage } from './features/analytics/ExecutiveAnalyticsPage'
import { DashboardPage } from './features/dashboard/DashboardPage'
import { AttendancePage } from './features/attendance/AttendancePage'
import { SchedulePage, ScheduleTemplateListPage, ScheduleTemplateEditorPage } from './features/schedule/SchedulePages'
import { flexibleScheduleAssignmentSeed, scheduleCategorySeed, scheduleTemplateSeed, type FlexibleScheduleAssignment, type ScheduleTemplate, type ScheduleKind } from './features/schedule/scheduleData'
import { PayrollComponentsPage } from './features/payroll/PayrollComponentsPage'
import { MobileAppSettingsPage } from './features/settings/MobileAppSettingsPage'
import { SIMExpirySettingsPage } from './features/settings/SIMExpirySettingsPage'
import { DriverFitToDrivePage } from './features/fit-to-drive/DriverFitToDrivePage'
import { createInitialDriverAssessmentConfiguration } from './features/fit-to-drive/fitToDrive'
import type { DriverAssessmentConfiguration } from './features/fit-to-drive/fitToDrive'
import { employeeDirectorySeed } from './features/employees/employeeData'
import { OrganizationStructurePage } from './features/organization/OrganizationStructurePage'
import type { EmployeeDirectoryRecord } from './features/employees/employeeData'
import type { EmployeeUpdateRequestDemo } from './features/employees/employeeUpdateRequests'
import { createEmployeeUpdateRequestFixtures } from './features/employees/employeeUpdateRequestFixtures'
import { getGoodsReceiptsForRole, getIssuedPOId, getIssuedPODetailOrder, getIssuedPORevisionNote, issuedPurchaseOrderSeed, type IssuedPurchaseOrder, type IssuedPurchaseOrderActivity, type IssuedPurchaseOrderChange, type POContextRole } from './features/purchase-orders/issuedPurchaseOrders'
import { MasterFormPage, type MasterFormTab, type QuestionnaireListState } from './features/performance-forms/MasterFormPage'
import { PerformanceFormPage } from './features/performance-forms/PerformanceFormPage'
import { QuestionnaireCreationNoticePage } from './features/performance-forms/QuestionnaireCreationNoticePage'
import { QuestionnaireEditPage } from './features/performance-forms/QuestionnaireEditPage'
import { initialPerformanceForms } from './features/performance-forms/performanceFormData'
import type { PerformanceFormTemplate } from './features/performance-forms/types'
import { questionnaireDemoData, type QuestionnaireRecord, type QuestionnaireStatus } from './features/performance-forms/questionnaireDemoData'
import { PerformanceAssessmentsPage, PerformanceAssessmentCreatePage, PerformanceAssessmentDetailPage, PerformanceAssessmentResultsPage, PerformanceAssessmentTaskPage, SelfAssessmentHrReviewPage } from './features/performance-assessments/PerformanceAssessmentPages'
import { AssessmentTemplateEditorPage, AssessmentTemplateListPage } from './features/performance-assessments/AssessmentTemplatePages'
import { KpiTemplateEditorPage, KpiTemplateListPage } from './features/performance-assessments/KpiTemplatePages'
import type { AssessmentCycle, AssessmentTemplate, KpiPeriodPlan, KpiTemplate } from './features/performance-assessments/types'
import { initialKpiTemplates } from './features/performance-assessments/kpiTemplateData'
import { createAssessmentDemoCycles, createAssessmentDemoKpiPeriodPlans } from './features/performance-assessments/assessmentData'
import { createAssessmentCycleTemplateDemoData, createAssessmentTemplateDemoData, createLegacyKpiPerformanceForm } from './features/performance-assessments/assessmentTemplateData'
import { defaultPerformanceScoringConfiguration, type PerformanceScoringConfiguration } from './features/performance-assessments/scoring'
import { altaAssessmentDemoForms } from './features/performance-assessments/altaAssessmentDemoData'

const poRoleContextKey = 'fixwork-po-role-context'
const simEmployeeStorageKey = 'fixwork-employee-sim-data-v1'
type StoredSIMData = Record<string, { simNumber: string; simExpiryDate: string }>
const readEmployeeSIMData = (): StoredSIMData => {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(simEmployeeStorageKey) ?? '{}')
    return value && typeof value === 'object' && !Array.isArray(value) ? value as StoredSIMData : {}
  } catch { return {} }
}
const employeeDirectoryWithStoredSIM = () => {
  const stored = readEmployeeSIMData()
  return employeeDirectorySeed.map((employee) => {
    const sim = stored[employee.id]
    return sim ? { ...employee, profileData: { ...employee.profileData, user: employee.profileData?.user ?? { employmentEmail: '', personalEmail: '', phoneNumber: '', whatsappNumber: '', profilePicture: null, company: '', homeBasedArea: '', workingAreas: [] }, personal: { ...(employee.profileData?.personal ?? {}), simNumber: sim.simNumber, simExpiryDate: sim.simExpiryDate } } as EmployeeDirectoryRecord['profileData'] } : employee
  })
}
const baseAssessmentForms: PerformanceFormTemplate[] = [...initialPerformanceForms, ...altaAssessmentDemoForms]
const legacyKpiForms = createAssessmentTemplateDemoData(baseAssessmentForms).filter((template) => template.componentType === 'KPI').map(createLegacyKpiPerformanceForm).filter((form): form is PerformanceFormTemplate => form !== null)
const initialAssessmentForms: PerformanceFormTemplate[] = [...baseAssessmentForms, ...legacyKpiForms]
const readPOContextRole = (): POContextRole => {
  const saved = window.sessionStorage.getItem(poRoleContextKey)
  return saved === 'Vendor' || saved === 'Client' ? saved : demoCurrentActor.role
}

const pemutakhiranDataRoute = '/administrasi-karyawan/pemutakhiran-data'
const normalizeAppRoute = (route: string) => route.replace(/^\/administrasi-karyawan\/perubahan-karyawan(?=\/|$)/, pemutakhiranDataRoute)

const readRoute = () => {
  if (window.location.hash.startsWith('#/')) return normalizeAppRoute(window.location.hash.slice(1))
  if (window.location.pathname !== '/') return normalizeAppRoute(`${window.location.pathname}${window.location.search}`)
  return '/dashboard'
}

const createPOActivity = (label: string, note?: string, actor = demoCurrentActor.name, actorRole: IssuedPurchaseOrderActivity['actorRole'] = demoCurrentActor.role): IssuedPurchaseOrderActivity => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  label,
  actor,
  actorRole,
  occurredAt: new Date().toISOString(),
  ...(note ? { note } : {}),
})

const comparePORevision = (before: IssuedPurchaseOrder, after: IssuedPurchaseOrder): IssuedPurchaseOrderChange[] => {
  const summarizeAllocations = (order: IssuedPurchaseOrder) => (order.allocations ?? []).map((line) => `${line.fpkNumber} · ${line.position} · ${line.contract}: ${line.quota}`).join('; ') || 'Tidak ada alokasi'
  const values: Array<[string, string, string]> = [
    ['Area', before.area, after.area],
    ['Vendor', before.vendor, after.vendor],
    ['Tanggal dibutuhkan', before.requiredDate, after.requiredDate],
    ['Tanggal komitmen', before.committedDate ?? 'Belum diisi', after.committedDate ?? 'Belum diisi'],
    ['No. PO ERP', before.erpNumber ?? 'Belum diisi', after.erpNumber ?? 'Belum diisi'],
    ['Jumlah kuota', String(before.quota), String(after.quota)],
    ['Sumber FPK dan alokasi', summarizeAllocations(before), summarizeAllocations(after)],
  ]
  const occurredAt = new Date().toISOString()
  return values.filter(([, oldValue, newValue]) => oldValue !== newValue).map(([field, oldValue, newValue]) => ({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    field,
    before: oldValue,
    after: newValue,
    actor: demoCurrentActor.name,
    occurredAt,
  }))
}

function App() {
  const [route, setRoute] = useState(readRoute)
  const performanceBackHandler = useRef<((nextPath?: string) => boolean) | null>(null)
  const performanceReturnRoute = useRef<string | null>(null)
  const routeRef = useRef(route)
  routeRef.current = route
  const [onboarding, setOnboarding] = useState<{ candidateId: number; applicationId: number } | null>(null)
  const [issuedOrders, setIssuedOrders] = useState<IssuedPurchaseOrder[]>(issuedPurchaseOrderSeed)
  const [employeeDirectory, setEmployeeDirectory] = useState<EmployeeDirectoryRecord[]>(employeeDirectoryWithStoredSIM)
  const [scheduleTemplates, setScheduleTemplates] = useState<ScheduleTemplate[]>(scheduleTemplateSeed)
  const [flexibleScheduleAssignments, setFlexibleScheduleAssignments] = useState<FlexibleScheduleAssignment[]>(flexibleScheduleAssignmentSeed)
  const [employeeScheduleCategories, setEmployeeScheduleCategories] = useState<Record<string, ScheduleKind>>(scheduleCategorySeed)
  const [employeeUpdateRequests, setEmployeeUpdateRequests] = useState<EmployeeUpdateRequestDemo[]>(() => createEmployeeUpdateRequestFixtures(employeeDirectorySeed))
  const [performanceForms, setPerformanceForms] = useState<PerformanceFormTemplate[]>(initialAssessmentForms)
  const [assessmentTemplates, setAssessmentTemplates] = useState<AssessmentTemplate[]>(() => createAssessmentTemplateDemoData(initialAssessmentForms))
  const [kpiTemplates, setKpiTemplates] = useState<KpiTemplate[]>(initialKpiTemplates)
  const [performanceAssessments, setPerformanceAssessments] = useState<AssessmentCycle[]>(() => createAssessmentDemoCycles(initialAssessmentForms, createAssessmentCycleTemplateDemoData(initialAssessmentForms)))
  const [kpiPeriodPlans, setKpiPeriodPlans] = useState<KpiPeriodPlan[]>(() => createAssessmentDemoKpiPeriodPlans(performanceAssessments))
  const [performanceScoringConfiguration, setPerformanceScoringConfiguration] = useState<PerformanceScoringConfiguration>(defaultPerformanceScoringConfiguration)
  const [performanceScoringConfigurationVersions, setPerformanceScoringConfigurationVersions] = useState<PerformanceScoringConfiguration[]>([defaultPerformanceScoringConfiguration])
  const [driverAssessmentConfiguration, setDriverAssessmentConfiguration] = useState<DriverAssessmentConfiguration>(() => createInitialDriverAssessmentConfiguration(0))
  const [driverAssessmentDraft, setDriverAssessmentDraft] = useState<DriverAssessmentConfiguration>(() => createInitialDriverAssessmentConfiguration(1))
  const [questionnaireRecords, setQuestionnaireRecords] = useState<QuestionnaireRecord[]>(questionnaireDemoData)
  const [questionnaireListState, setQuestionnaireListState] = useState<QuestionnaireListState>({ search: '', typeFilter: 'Semua jenis', statusFilter: 'Semua status', page: 1, pageSize: 10 })
  const [poContextRole, setPOContextRoleState] = useState<POContextRole>(readPOContextRole)
  const setPOContextRole = (role: POContextRole) => { window.sessionStorage.setItem(poRoleContextKey, role); setPOContextRoleState(role) }
  const updateEmployeeScheduleQualification = (employeeId: string, category: ScheduleKind | '') => {
    setEmployeeScheduleCategories((current) => { const next = { ...current }; if (category) next[employeeId] = category; else delete next[employeeId]; return next })
    setScheduleTemplates((current) => {
      const targetTemplateId = category && category !== 'Jadwal Fleksibel' ? current.find((template) => template.kind === category && template.status === 'Aktif')?.id : undefined
      return current.map((template) => template.kind === 'Jadwal Fleksibel' ? template : ({ ...template, employeeIds: template.id === targetTemplateId ? [...new Set([...template.employeeIds, employeeId])] : template.employeeIds.filter((id) => id !== employeeId) }))
    })
  }
  const updateQuestionnaire = (record: QuestionnaireRecord) => setQuestionnaireRecords((current) => current.map((item) => item.id === record.id ? record : item))
  const changeQuestionnaireStatus = (record: QuestionnaireRecord, status: QuestionnaireStatus) => {
    const updatedAt = new Date().toISOString().slice(0, 10)
    if (record.isDemo) setQuestionnaireRecords((current) => current.map((item) => item.id === record.id ? { ...item, status, updatedAt } : item))
    else setPerformanceForms((current) => current.map((item) => item.id === record.id ? { ...item, status, updatedAt } : item))
  }
  const deleteQuestionnaire = (record: QuestionnaireRecord) => {
    if (record.isDemo) setQuestionnaireRecords((current) => current.filter((item) => item.id !== record.id))
    else setPerformanceForms((current) => current.filter((item) => item.id !== record.id))
  }
  const savePerformanceAssessment = (cycle: AssessmentCycle) => setPerformanceAssessments((current) => current.some((item) => item.id === cycle.id) ? current.map((item) => item.id === cycle.id ? cycle : item) : [cycle, ...current])
  const deletePerformanceAssessment = (id: string) => setPerformanceAssessments((current) => current.filter((item) => item.id !== id || item.tasks.some((task) => task.status === 'Terkirim')))
  useEffect(() => {
    const currentBrowserRoute = window.location.hash.startsWith('#/')
      ? window.location.hash.slice(1)
      : window.location.pathname !== '/'
        ? `${window.location.pathname}${window.location.search}`
        : routeRef.current
    const normalizedBrowserRoute = normalizeAppRoute(currentBrowserRoute)
    if (normalizedBrowserRoute !== currentBrowserRoute) window.history.replaceState(null, '', normalizedBrowserRoute)
    const syncRoute = () => {
      if (/^\/master-data\/master-form\/performance\/[^/]+$/.test(routeRef.current) || /[?&]template=/.test(routeRef.current)) {
        const moved = performanceBackHandler.current?.(performanceReturnRoute.current ?? '/master-data/master-form?tab=quiz')
        if (moved === false) window.history.pushState(null, '', routeRef.current)
        return
      }
      setRoute(readRoute())
    }
    window.addEventListener('popstate', syncRoute)
    window.addEventListener('hashchange', syncRoute)
    return () => { window.removeEventListener('popstate', syncRoute); window.removeEventListener('hashchange', syncRoute) }
  }, [])
  const goTo = (nextRoute: string, replace = false) => {
    const enteringPerformanceEditor = /^\/master-data\/master-form\/performance\/[^/?]+/.test(nextRoute)
    const alreadyInPerformanceEditor = /^\/master-data\/master-form\/performance\/[^/?]+/.test(routeRef.current)
    if (enteringPerformanceEditor && !alreadyInPerformanceEditor) performanceReturnRoute.current = routeRef.current
    const normalizedRoute = normalizeAppRoute(nextRoute)
    if (replace) window.history.replaceState(null, '', normalizedRoute)
    else window.history.pushState(null, '', normalizedRoute)
    setRoute(normalizedRoute)
  }
  const [path, query = ''] = route.split('?')
  const params = new URLSearchParams(query)
  const legacyAssessmentStep = Math.max(1, Math.min(4, Number(params.get('step') ?? '1') - 1 || 1))
  const assessmentRouteStep = Number(params.get('wizardStep') ?? legacyAssessmentStep)
  const candidateDetailId = path.match(/^\/manajemen-kandidat\/(\d+)$/)?.[1]
  const reductionDetailId = path.match(/^\/pengurangan-manpower\/([^/]+)$/)?.[1]
  const employeeEditEmployeeId = path.match(/^\/manajemen-manpower\/daftar-karyawan\/([^/]+)\/edit$/)?.[1]
  const employeeProfileRouteId = path.match(/^\/manajemen-manpower\/daftar-karyawan\/([^/]+)$/)?.[1]
  const employeeProfileId = employeeProfileRouteId === 'new' ? undefined : employeeProfileRouteId
  const employeeEditReturnRoute = employeeEditEmployeeId && params.get('from') === 'profile'
    ? `/manajemen-manpower/daftar-karyawan/${encodeURIComponent(decodeURIComponent(employeeEditEmployeeId))}${params.get('tab') ? `?tab=${encodeURIComponent(params.get('tab')!)}` : ''}`
    : '/manajemen-manpower/daftar-karyawan'
  const masterFormRoute = path === '/master-data/master-form'
  const assessmentListPage = path === '/performa/penilaian'
  const assessmentListPath = '/performa/penilaian'
  const assessmentTemplateListPath = '/performa/template-penilaian'
  const assessmentTemplateListPage = path === assessmentTemplateListPath
  const assessmentTemplateNewRoute = path === `${assessmentTemplateListPath}/new`
  const assessmentTemplateEditId = path.match(/^\/performa\/template-penilaian\/([^/]+)\/edit$/)?.[1]
  const assessmentTemplateEditorRoute = assessmentTemplateNewRoute || Boolean(assessmentTemplateEditId)
  const kpiTemplateListPath = '/performa/key-performance-indicator'
  const kpiTemplateListPage = path === kpiTemplateListPath
  const kpiTemplateNewRoute = path === `${kpiTemplateListPath}/new`
  const kpiTemplateEditId = path.match(/^\/performa\/key-performance-indicator\/([^/]+)\/edit$/)?.[1]
  const kpiTemplateEditorRoute = kpiTemplateNewRoute || Boolean(kpiTemplateEditId)
  const assessmentNewRoute = path === '/performa/penilaian/new'
  const assessmentEditId = path.match(/^\/performa\/penilaian\/([^/]+)\/edit$/)?.[1]
  const assessmentTaskMatch = path.match(/^\/performa\/penilaian\/([^/]+)\/tasks\/([^/]+)$/)
  const assessmentHrReviewMatch = path.match(/^\/performa\/penilaian\/([^/]+)\/hr-review\/([^/]+)$/)
  const assessmentResultsTargetMatch = path.match(/^\/performa\/penilaian\/([^/]+)\/results\/([^/]+)$/)
  const assessmentResultsId = path.match(/^\/performa\/penilaian\/([^/]+)\/results$/)?.[1]
  const reviewerLinkMatch = path.match(/^\/performa\/review\/([^/]+)$/)
  const isReviewerLinkRoute = Boolean(reviewerLinkMatch)
  const assessmentDetailId = path.match(/^\/performa\/penilaian\/([^/]+)$/)?.[1]
  const assessmentRoute = path.startsWith('/performa/penilaian')
  const activeAssessmentId = assessmentEditId ?? assessmentTaskMatch?.[1] ?? assessmentHrReviewMatch?.[1] ?? assessmentResultsTargetMatch?.[1] ?? assessmentResultsId ?? assessmentDetailId
  const selectedAssessment = performanceAssessments.find((item) => item.id === decodeURIComponent(activeAssessmentId ?? ''))
  const selectedAssessmentTask = selectedAssessment?.tasks.find((task) => task.id === decodeURIComponent(assessmentTaskMatch?.[2] ?? ''))
  const selectedHrReviewTask = selectedAssessment?.tasks.find((task) => task.id === decodeURIComponent(assessmentHrReviewMatch?.[2] ?? ''))
  const reviewerAssignment = reviewerLinkMatch ? performanceAssessments.flatMap((cycle) => cycle.tasks.map((task) => ({ cycle, task }))).find(({ task }) => task.reviewerLink?.token === decodeURIComponent(reviewerLinkMatch[1])) : undefined
  const canManagePerformanceAssessments = demoCurrentActor.permissions.includes('performance:manage')
  const questionnaireRoute = path.match(/^\/master-data\/master-form\/(performance|psychotest|lms)(?:\/([^/]+)(?:\/(edit))?)?$/)
  const legacyPerformanceRoute = masterFormRoute && params.get('kind') === 'performance'
  const performanceTab = questionnaireRoute?.[1] === 'performance' || legacyPerformanceRoute
  const performanceFormId = performanceTab ? (questionnaireRoute?.[2] ? decodeURIComponent(questionnaireRoute[2]) : params.get('template') ?? undefined) : undefined
  const requestedMasterFormTab = params.get('tab')
  const masterFormTab: MasterFormTab = requestedMasterFormTab === 'interview' || requestedMasterFormTab === 'test' ? requestedMasterFormTab : 'quiz'
  const masterFormEditor = Boolean(performanceTab && performanceFormId && !questionnaireRoute?.[3])
  const goodsReceiptRoute = path.match(/^\/purchase-orders\/([^/]+)\/goods-receipts\/([^/]+)$/)
  const poDetailNumber = goodsReceiptRoute?.[1] ?? path.match(/^\/(?:purchase-orders|permintaan-po)\/(.+)$/)?.[1]
  const requestedDirection: PurchaseOrderDirection = params.get('direction') === 'received' ? 'received' : 'issued'
  const directionForRole: PurchaseOrderDirection = poContextRole === 'Vendor' ? 'received' : 'issued'
  const direction: PurchaseOrderDirection = params.has('direction') && requestedDirection === directionForRole ? requestedDirection : directionForRole
  const roleDirectionMatches = requestedDirection === directionForRole
  const listRoute = (nextDirection = direction, extra: { status?: string; search?: string } = {}) => {
    const next = new URLSearchParams({ direction: nextDirection })
    if (extra.status && extra.status !== 'Semua') next.set('status', extra.status)
    if (extra.search) next.set('q', extra.search)
    return `/purchase-orders?${next.toString()}`
  }
  const candidateTab: CandidateTab = params.get('tab') === 'finalisasi' ? 'finalization' : 'list'
  const candidates = candidateTab === 'list' ? candidateData : candidateData.filter((candidate) => candidate.phase === 'finalization')
  const selectedCandidate = [...candidateData, ...issuedPOCandidateData].find((candidate) => candidate.id === Number(candidateDetailId))
  const selectedQuestionnaire = questionnaireRecords.find((record) => record.id === decodeURIComponent(questionnaireRoute?.[2] ?? ''))
  const selectedRequest = direction === 'received' ? receivedRequests.find((request) => request.number === decodeURIComponent(poDetailNumber ?? '')) : undefined
  // An internally approved PO is the same transaction in both tabs. Resolve it
  // from issuedOrders regardless of the active direction so the Vendor view
  // never needs a second, divergent PO record.
  const selectedPOId = decodeURIComponent(poDetailNumber ?? '')
  const selectedIssuedOrder = issuedOrders.find((order) => getIssuedPOId(order) === selectedPOId || order.number === selectedPOId)
  const selectedGoodsReceipt = goodsReceiptRoute && selectedIssuedOrder
    ? getGoodsReceiptsForRole(getIssuedPODetailOrder(selectedIssuedOrder).goodsReceipts ?? [], poContextRole).find((receipt) => receipt.id === decodeURIComponent(goodsReceiptRoute[2]) && (!receipt.poId || receipt.poId === getIssuedPOId(selectedIssuedOrder)))
    : undefined
  const onboardingCandidate = candidateData.find((candidate) => candidate.id === onboarding?.candidateId) ?? null
  const onboardingApplication = onboardingCandidate?.applications.find((application) => application.id === onboarding?.applicationId) ?? null
  const isQuestionnaireCreation = Boolean(questionnaireRoute?.[2])
  const unsupportedGroupAssessmentRoute = Boolean(selectedAssessment && selectedAssessment.scope !== 'Individu')
  const payrollComponentEditorRoute = path === '/compensation-benefit/komponen-payroll/new' || path === '/compensation-benefit/komponen-payroll/position-allowance' || /^\/compensation-benefit\/komponen-payroll\/[^/]+\/edit$/.test(path)
  const employeeUpdateCreateRoute = path === `${pemutakhiranDataRoute}/buat`
  const scheduleTemplatesRoute = path === '/hr-core/jadwal-kerja/templates'
  const scheduleEditorId = path.match(/^\/hr-core\/jadwal-kerja\/templates\/([^/]+)$/)?.[1]
  const scheduleEditorTemplate = scheduleTemplates.find((item) => item.id === decodeURIComponent(scheduleEditorId ?? ''))
  const scheduleEditorRoute = Boolean(scheduleEditorId)
  const driverFitToDriveRoute = path === '/pengaturan/kehadiran' || path === '/pengaturan/kehadiran/formulir-tambahan'
  const driverFitToDriveView = params.get('view') === 'preview' ? 'preview' : 'config'
  const isDetail = Boolean(candidateDetailId || poDetailNumber || reductionDetailId || employeeProfileId || employeeEditEmployeeId || isQuestionnaireCreation || (legacyPerformanceRoute && performanceFormId) || assessmentRoute && !assessmentListPage || assessmentTemplateEditorRoute || kpiTemplateEditorRoute || payrollComponentEditorRoute || employeeUpdateCreateRoute || scheduleEditorRoute)
  const routeTransitionKey = path
  const scoringConfigurationPage = path === '/performa/konfigurasi-penilaian'
  const sidebarMatch = getSidebarNavigationMatch(path)
  const activeItem = sidebarMatch?.label ?? (path === '/dashboard' ? 'Dashboard' : kpiTemplateListPage || kpiTemplateEditorRoute ? 'Key Performance Indicator' : assessmentTemplateListPage || assessmentTemplateEditorRoute || scoringConfigurationPage ? 'Template Penilaian' : assessmentRoute ? 'Penilaian' : masterFormRoute || questionnaireRoute ? 'Master Form' : path.startsWith('/manajemen-kandidat') ? 'Manajemen Kandidat' : path.startsWith('/area') ? 'Area' : path.startsWith('/pengurangan-manpower') ? 'Pengurangan Manpower' : path.startsWith('/vendor-manpower/monitoring') ? 'Monitoring Manpower' : 'Purchase Order')
  const navigateFromSidebar = (nextRoute: string) => { if (masterFormEditor && performanceBackHandler.current) { performanceBackHandler.current(nextRoute); return } goTo(nextRoute) }
  const handleNavigate = (label: string) => {
    if (label === 'Permintaan PO' || label === 'Purchase Order') { navigateFromSidebar(listRoute(direction)); return }
    const destination = getSidebarNavigationRoute(label)
    if (destination) { navigateFromSidebar(destination); return }
    if (label === 'Pengurangan Manpower') navigateFromSidebar('/pengurangan-manpower')
    else if (label === 'Monitoring Manpower') navigateFromSidebar('/vendor-manpower/monitoring')
    else if (label === 'Manajemen Kandidat') navigateFromSidebar('/manajemen-kandidat')
    else if (label === 'Area') navigateFromSidebar('/area')
    else if (label === 'Master Form') navigateFromSidebar('/master-data/master-form?tab=quiz')
    else if (label === 'Penilaian') navigateFromSidebar('/performa/penilaian')
    else if (label === 'Template Penilaian') navigateFromSidebar(assessmentTemplateListPath)
    else if (label === 'Key Performance Indicator') navigateFromSidebar(kpiTemplateListPath)
  }
  useEffect(() => {
    if (!scoringConfigurationPage) return
    window.history.replaceState(null, '', assessmentTemplateListPath)
    setRoute(assessmentTemplateListPath)
  }, [scoringConfigurationPage])
  const savePerformanceScoringConfiguration = (configuration: PerformanceScoringConfiguration) => {
    setPerformanceScoringConfiguration(configuration)
    setPerformanceScoringConfigurationVersions((current) => current.some((item) => item.version === configuration.version) ? current.map((item) => item.version === configuration.version ? configuration : item) : [...current, configuration])
  }
  const backToCandidateManagement = () => { setOnboarding(null); goTo('/manajemen-kandidat') }
  const createIssued = (order: IssuedPurchaseOrder) => {
    const created = { ...order, activities: [...(order.activities ?? []), createPOActivity('PO berhasil dibuat')] }
    goTo(listRoute('issued', { status: order.status }))
    setIssuedOrders((current) => [created, ...current])
  }
  const updateIssued = (updated: IssuedPurchaseOrder) => setIssuedOrders((current) => current.map((order) => order.number === updated.number ? updated : order))
  const requestIssued = (order: IssuedPurchaseOrder) => setIssuedOrders((current) => current.map((item) => item.number === order.number ? { ...item, status: 'In Approval', statusContext: 'Menunggu persetujuan internal', activities: [...(item.activities ?? []), createPOActivity('Menunggu persetujuan internal')] } : item))
  const cancelIssued = (order: IssuedPurchaseOrder, reason: string) => setIssuedOrders((current) => current.map((item) => item.number === order.number ? { ...item, status: 'Canceled', statusContext: `Alasan pembatalan: ${reason}`, activities: [...(item.activities ?? []), createPOActivity('Permintaan PO dibatalkan', reason)] } : item))
  const approveIssued = (order: IssuedPurchaseOrder) => setIssuedOrders((current) => current.map((item) => item.number === order.number ? { ...item, status: 'Pending Vendor Response', statusContext: 'Menunggu persetujuan Vendor', activities: [...(item.activities ?? []), createPOActivity('PO Disetujui'), createPOActivity('Menunggu persetujuan vendor')] } : item))
  const approveVendorIssued = (order: IssuedPurchaseOrder) => setIssuedOrders((current) => current.map((item) => item.number === order.number && item.status === 'Pending Vendor Response' ? { ...item, status: 'Agreed', statusContext: undefined, activities: [...(item.activities ?? []), createPOActivity('PO disetujui oleh Vendor', undefined, item.vendor, 'Vendor'), createPOActivity('PO aktif', undefined, 'Sistem', 'Sistem')] } : item))
  const requestVendorRevision = (order: IssuedPurchaseOrder, requestedChange: string, note: string) => setIssuedOrders((current) => current.map((item) => item.number === order.number && item.status === 'Pending Vendor Response' ? { ...item, status: 'Vendor Revision', statusContext: 'Menunggu peninjauan Klien', vendorRevisionRequests: [...(item.vendorRevisionRequests ?? []), { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, requestedChange, note, actor: item.vendor, occurredAt: new Date().toISOString() }], activities: [...(item.activities ?? []), createPOActivity('Vendor mengajukan revisi PO', `${requestedChange}\n${note}`, item.vendor, 'Vendor')] } : item))
  const resolveVendorRevision = (updated: IssuedPurchaseOrder) => setIssuedOrders((current) => current.map((item) => {
    if (item.number !== updated.number || item.status !== 'Vendor Revision') return item
    const changes = comparePORevision(item, updated)
    const requests = [...(item.vendorRevisionRequests ?? [])]
    const latest = requests[requests.length - 1]
    if (latest) requests[requests.length - 1] = { ...latest, decision: 'Accepted', decidedBy: demoCurrentActor.name, decidedAt: new Date().toISOString() }
    return { ...updated, status: 'In Approval', statusContext: 'Menunggu persetujuan internal', vendorRevisionRequests: requests, activities: [...(item.activities ?? []), createPOActivity('Klien menerima permintaan revisi Vendor'), createPOActivity('PO diperbarui dan menunggu persetujuan internal')], changes: [...(item.changes ?? []), ...changes] }
  }))
  const rejectIssued = (order: IssuedPurchaseOrder, reason: string) => setIssuedOrders((current) => current.map((item) => item.number === order.number ? { ...item, status: 'Canceled', statusContext: `Ditolak Client · ${reason}`, activities: [...(item.activities ?? []), createPOActivity('Permintaan PO ditolak', reason)] } : item))
  const reviseIssued = (order: IssuedPurchaseOrder, note: string) => setIssuedOrders((current) => current.map((item) => item.number === order.number ? { ...item, status: 'Draft', revisionNote: note, statusContext: `Catatan revisi: ${note}`, activities: [...(item.activities ?? []), createPOActivity('PO diminta untuk direvisi', note)] } : item))
  const resubmitRevisionIssued = (updated: IssuedPurchaseOrder) => {
    const note = getIssuedPORevisionNote(updated)
    setIssuedOrders((current) => current.map((item) => {
      if (item.number !== updated.number) return item
      const changes = comparePORevision(item, updated)
      return { ...updated, status: 'In Approval', revisionNote: note || undefined, statusContext: `Menunggu persetujuan internal${note ? ` · Catatan revisi: ${note}` : ''}`, activities: [...(item.activities ?? []), createPOActivity('PO dikirim kembali untuk persetujuan internal', note || undefined)], changes: [...(item.changes ?? []), ...changes] }
    }))
  }

  const poDetailRoute = (poId: string, directionValue = 'received', tab?: string) => `/purchase-orders/${encodeURIComponent(poId)}?${new URLSearchParams({ direction: directionValue, ...(tab ? { tab } : {}) }).toString()}`
  const goodsReceiptDetailRoute = (receipt: { id: string }, orderId: string, contextDirection: PurchaseOrderDirection) => `/purchase-orders/${encodeURIComponent(orderId)}/goods-receipts/${encodeURIComponent(receipt.id)}?direction=${contextDirection}`

  const handleTopbarBack = () => { if (employeeEditEmployeeId) { goTo(employeeEditReturnRoute); return } if (employeeProfileId) { goTo('/manajemen-manpower/daftar-karyawan'); return } if (employeeUpdateCreateRoute) { goTo(pemutakhiranDataRoute); return } if (scheduleEditorRoute) { goTo(`/hr-core/jadwal-kerja/templates?kind=${encodeURIComponent((params.get('kind') as ScheduleKind | null) ?? scheduleEditorTemplate?.kind ?? 'Office Hours')}`); return } if (assessmentResultsTargetMatch) { goTo(`${assessmentListPath}/${encodeURIComponent(decodeURIComponent(assessmentResultsTargetMatch[1]))}/results`); return } if (assessmentHrReviewMatch) { goTo(`${assessmentListPath}/${encodeURIComponent(decodeURIComponent(assessmentHrReviewMatch[1]))}`); return } if (assessmentTaskMatch || assessmentResultsId) { goTo(`${assessmentListPath}/${encodeURIComponent(decodeURIComponent(activeAssessmentId ?? ''))}`); return } if (assessmentEditId) { goTo(`${assessmentListPath}/${encodeURIComponent(decodeURIComponent(assessmentEditId))}`); return } if (assessmentNewRoute || assessmentDetailId) { goTo(assessmentListPath); return } if (assessmentTemplateEditorRoute) { goTo(assessmentTemplateListPath); return } if (kpiTemplateEditorRoute) { goTo(kpiTemplateListPath); return } if (payrollComponentEditorRoute) { goTo(`/compensation-benefit/komponen-payroll?category=${params.get('category') === 'deduction' ? 'deduction' : 'earning'}`); return } if (masterFormEditor) { performanceBackHandler.current?.(performanceReturnRoute.current ?? '/master-data/master-form?tab=quiz'); return } if (questionnaireRoute) { goTo('/master-data/master-form?tab=quiz'); return } if (reductionDetailId) goTo('/pengurangan-manpower'); else if (goodsReceiptRoute && selectedIssuedOrder) goTo(poDetailRoute(getIssuedPOId(selectedIssuedOrder), direction, 'Realisasi Jasa & GR')); else if (poDetailNumber) goTo(listRoute(direction, { status: params.get('status') ?? undefined, search: params.get('q') ?? undefined })); else backToCandidateManagement() }
  return <EmployeeMiniProfileProvider employees={employeeDirectory} onViewProfile={(employeeId) => goTo(`/manajemen-manpower/daftar-karyawan/${encodeURIComponent(employeeId)}`)}><div className={`app-shell${isReviewerLinkRoute ? ' assessment-reviewer-shell' : ''}`}>{!isReviewerLinkRoute && <Sidebar activeItem={activeItem} onNavigate={handleNavigate} />}<div className="workspace">{!isReviewerLinkRoute && <Topbar onBack={handleTopbarBack} canGoBack={isDetail} pageLabel={activeItem} />}
    <div key={routeTransitionKey} className="route-transition">
    {reviewerLinkMatch
      ? reviewerAssignment
        ? <PerformanceAssessmentTaskPage cycle={reviewerAssignment.cycle} task={reviewerAssignment.task} onNavigate={goTo} onUpdate={savePerformanceAssessment} reviewerLinkMode />
        : <main className="content performance-content assessment-content"><Surface><EmptyState title="Tautan reviewer tidak tersedia" text="Tautan ini tidak valid atau tidak terhubung ke penugasan demo." /></Surface></main>
      : questionnaireRoute?.[3] === 'edit'
      ? selectedQuestionnaire
        ? <QuestionnaireEditPage record={selectedQuestionnaire} onBack={() => goTo('/master-data/master-form?tab=quiz')} onSave={(record) => { updateQuestionnaire(record); goTo('/master-data/master-form?tab=quiz') }} />
        : <main className="content performance-content"><section className="surface-card po-detail-empty-panel"><EmptyState title="Kuesioner tidak ditemukan" text="Kuesioner ini mungkin telah dihapus atau tautannya tidak valid." /></section></main>
      : questionnaireRoute?.[1] === 'performance'
      ? <PerformanceFormPage templateId={performanceFormId} templates={performanceForms} scoringConfiguration={performanceScoringConfiguration} onTemplatesChange={setPerformanceForms} onNavigate={goTo} backHandlerRef={performanceBackHandler} />
      : questionnaireRoute && (questionnaireRoute[1] === 'psychotest' || questionnaireRoute[1] === 'lms')
        ? <QuestionnaireCreationNoticePage type={questionnaireRoute[1] === 'lms' ? 'LMS' : 'Psychotest'} onBack={() => goTo('/master-data/master-form?tab=quiz')} />
      : legacyPerformanceRoute
        ? <PerformanceFormPage templateId={performanceFormId} templates={performanceForms} scoringConfiguration={performanceScoringConfiguration} onTemplatesChange={setPerformanceForms} onNavigate={goTo} backHandlerRef={performanceBackHandler} />
      : masterFormRoute
      ? <MasterFormPage activeTab={masterFormTab} templates={performanceForms} questionnaires={questionnaireRecords} onQuestionnaireStatusChange={changeQuestionnaireStatus} onQuestionnaireDelete={deleteQuestionnaire} listState={questionnaireListState} onListStateChange={setQuestionnaireListState} onTabChange={(tab) => { if (tab !== masterFormTab) navigateFromSidebar(`/master-data/master-form?tab=${tab}`) }} onNavigate={goTo} />
      : assessmentTemplateListPage
        ? <AssessmentTemplateListPage templates={assessmentTemplates} performanceForms={performanceForms} assessmentCycles={performanceAssessments} onChange={setAssessmentTemplates} onNavigate={goTo} />
      : assessmentTemplateEditorRoute
        ? <AssessmentTemplateEditorPage templates={assessmentTemplates} performanceForms={performanceForms} onChange={setAssessmentTemplates} onNavigate={goTo} templateId={assessmentTemplateEditId ? decodeURIComponent(assessmentTemplateEditId) : undefined} routeStep={Number(params.get('step') ?? '1')} scoringConfiguration={performanceScoringConfiguration} scoringConfigurationVersions={performanceScoringConfigurationVersions} onSaveScoringConfiguration={savePerformanceScoringConfiguration} canEditCompanyScoring={demoCurrentActor.permissions.includes('performance:manage')} />
      : kpiTemplateListPage
        ? <KpiTemplateListPage templates={kpiTemplates} kpiPlans={kpiPeriodPlans} assessmentCycles={performanceAssessments} onChange={setKpiTemplates} onNavigate={goTo} />
      : kpiTemplateEditorRoute
        ? <KpiTemplateEditorPage templates={kpiTemplates} onChange={setKpiTemplates} onNavigate={goTo} templateId={kpiTemplateEditId ? decodeURIComponent(kpiTemplateEditId) : undefined} />
      : assessmentListPage
        ? <PerformanceAssessmentsPage assessments={performanceAssessments} templates={performanceForms} assessmentTemplates={assessmentTemplates} scoringConfiguration={performanceScoringConfiguration} onSaveScoringConfiguration={savePerformanceScoringConfiguration} canManageScoring={demoCurrentActor.permissions.includes('performance:manage')} onUpdateAssessment={savePerformanceAssessment} onDeleteAssessment={deletePerformanceAssessment} onNavigate={goTo} />
      : assessmentHrReviewMatch
        ? <SelfAssessmentHrReviewPage cycle={selectedAssessment} task={selectedHrReviewTask} onNavigate={goTo} onUpdate={savePerformanceAssessment} evaluatorName={demoCurrentActor.name} canManage={canManagePerformanceAssessments} />
      : assessmentNewRoute || assessmentEditId
        ? assessmentEditId && (!selectedAssessment || unsupportedGroupAssessmentRoute || selectedAssessment.status !== 'Draft')
          ? <main className="content performance-content assessment-content"><Surface><EmptyState title="Draf penilaian tidak tersedia" text="Hanya draf penilaian karyawan individu yang dapat dilanjutkan pada MVP ini." /></Surface></main>
          : <PerformanceAssessmentCreatePage key={assessmentEditId ?? 'new-assessment'} templates={performanceForms} assessmentTemplates={assessmentTemplates} kpiTemplates={kpiTemplates} kpiPlans={kpiPeriodPlans} onKpiPlansChange={setKpiPeriodPlans} scoringConfiguration={performanceScoringConfiguration} initialDraft={assessmentEditId ? selectedAssessment : undefined} editingId={assessmentEditId ? decodeURIComponent(assessmentEditId) : undefined} routeStep={assessmentRouteStep} onNavigate={goTo} onSaveDraft={savePerformanceAssessment} onPublish={savePerformanceAssessment} />
      : assessmentTaskMatch
        ? unsupportedGroupAssessmentRoute
          ? <main className="content performance-content assessment-content"><Surface><EmptyState title="Tugas penilaian tidak tersedia" text="MVP ini hanya mendukung tugas untuk target karyawan individu." /></Surface></main>
          : <PerformanceAssessmentTaskPage cycle={selectedAssessment} task={selectedAssessmentTask} onNavigate={goTo} onUpdate={savePerformanceAssessment} />
      : assessmentResultsTargetMatch
        ? unsupportedGroupAssessmentRoute
          ? <main className="content performance-content assessment-content"><Surface><EmptyState title="Hasil tidak tersedia" text="Hasil hanya tersedia per karyawan pada MVP ini." /></Surface></main>
          : <PerformanceAssessmentResultsPage cycle={selectedAssessment} targetId={decodeURIComponent(assessmentResultsTargetMatch[2])} currentScoreGrades={performanceScoringConfiguration.grades} onUpdate={savePerformanceAssessment} onNavigate={goTo} />
      : assessmentResultsId
        ? unsupportedGroupAssessmentRoute
          ? <main className="content performance-content assessment-content"><Surface><EmptyState title="Hasil siklus tidak tersedia" text="Siklus dengan target tim atau departemen tidak tersedia pada MVP ini." /></Surface></main>
          : <PerformanceAssessmentResultsPage cycle={selectedAssessment} currentScoreGrades={performanceScoringConfiguration.grades} onUpdate={savePerformanceAssessment} onNavigate={goTo} />
      : assessmentDetailId
        ? unsupportedGroupAssessmentRoute
          ? <main className="content performance-content assessment-content"><Surface><EmptyState title="Siklus tidak tersedia" text="MVP ini hanya mendukung siklus dengan target karyawan individu." /></Surface></main>
          : <PerformanceAssessmentDetailPage cycle={selectedAssessment} published={params.get('published') === '1'} onNavigate={goTo} onCloseCycle={savePerformanceAssessment} canManageHrReview={canManagePerformanceAssessments} />
      : path.startsWith('/pengurangan-manpower')
      ? <ManpowerReductionPage role={poContextRole} orders={issuedOrders} actorName={demoCurrentActor.name} requestId={reductionDetailId ? decodeURIComponent(reductionDetailId) : undefined} onBack={() => goTo('/pengurangan-manpower')} />
      : path === '/area'
      ? <AreaPage />
      : path.startsWith('/vendor-manpower/monitoring')
      ? <ManpowerMonitoringPage role={poContextRole} orders={issuedOrders} onViewOrder={(order) => { setPOContextRole(poContextRole); goTo(`/purchase-orders/${encodeURIComponent(getIssuedPOId(order))}?${new URLSearchParams({ direction: poContextRole === 'Vendor' ? 'received' : 'issued', tab: 'Ringkasan' })}`) }} />
      : goodsReceiptRoute && roleDirectionMatches && selectedIssuedOrder && selectedGoodsReceipt
        ? <GoodsReceiptDetailPage order={selectedIssuedOrder} receipt={selectedGoodsReceipt} />
        : goodsReceiptRoute
          ? <main className="content po-detail-content"><section className="surface-card po-detail-empty-panel"><EmptyState title="GR tidak tersedia pada konteks ini" text="Pastikan Anda membuka GR dari tampilan PO yang sesuai dengan peran dan status GR." /></section></main>
      : candidateDetailId && selectedCandidate
        ? <ApplicationDetailPage candidate={selectedCandidate} onBack={backToCandidateManagement} onStartOnboarding={(candidate, application) => setOnboarding({ candidateId: candidate.id, applicationId: application.id })} />
        : poDetailNumber && selectedIssuedOrder
        ? direction === directionForRole ? <IssuedPurchaseOrderDetailPage order={selectedIssuedOrder} orders={issuedOrders} direction={direction} poContextRole={poContextRole} initialTab={params.get('tab') ?? 'Ringkasan'} onCreate={createIssued} onUpdate={updateIssued} onRequest={requestIssued} onCancel={cancelIssued} onApprove={approveIssued} onReject={rejectIssued} onRevision={reviseIssued} onResubmitRevision={resubmitRevisionIssued} onVendorApprove={approveVendorIssued} onVendorRevision={requestVendorRevision} onResolveVendorRevision={resolveVendorRevision} onViewCandidateProfile={(candidate) => goTo(`/manajemen-kandidat/${candidate.id}`)} onViewGoodsReceipt={(receipt, contextDirection) => goTo(goodsReceiptDetailRoute(receipt, getIssuedPOId(selectedIssuedOrder), contextDirection))} /> : <main className="content po-detail-content"><section className="surface-card po-detail-empty-panel"><EmptyState title="PO tidak tersedia pada konteks ini" text="Buka Purchase Order melalui daftar yang sesuai dengan peran Anda." /></section></main>
        : poDetailNumber && !selectedRequest && direction === 'issued'
          ? <main className="content po-detail-content"><div className="po-detail-heading"><div className="po-detail-heading-copy"><span className="po-eyebrow">PO DITERBITKAN · KLIEN</span><h1>{decodeURIComponent(poDetailNumber)}</h1></div></div><section className="surface-card po-detail-empty-panel"><EmptyState title="PO tidak ditemukan" text="Nomor tersebut tidak ada pada data Penerbitan PO di sesi demo ini." /></section></main>
        : poDetailNumber && selectedRequest
          ? <PurchaseRequestDetailPage request={selectedRequest} direction={direction} />
        : path.startsWith('/manajemen-kandidat')
            ? <CandidatePage tab={candidateTab} candidates={candidates} onTabChange={(tab) => goTo(`/manajemen-kandidat?tab=${tab === 'finalization' ? 'finalisasi' : 'list'}`)} onViewApplications={(candidate) => goTo(`/manajemen-kandidat/${candidate.id}`)} onStartOnboarding={(candidate) => setOnboarding({ candidateId: candidate.id, applicationId: candidate.applications.find((application) => application.status === 'Accepted')?.id ?? candidate.applications[0].id })} onExport={downloadCandidatesCsv} onBankData={() => undefined} />
        : path === '/manajemen-manpower/daftar-karyawan/new'
          ? <NavigationPlaceholderPage title="Tambah Karyawan" parent="Administrasi Karyawan" />
        : employeeEditEmployeeId
          ? employeeDirectory.find((employee) => employee.id === decodeURIComponent(employeeEditEmployeeId))
            ? <EmployeeProfileEditWizard key={employeeEditEmployeeId} employee={employeeDirectory.find((employee) => employee.id === decodeURIComponent(employeeEditEmployeeId))!} employees={employeeDirectory} areas={[...new Set(employeeDirectory.map((employee) => employee.area))].sort()} roles={[...new Set(employeeDirectory.map((employee) => employee.accountRole))].sort()} onBack={() => goTo(employeeEditReturnRoute)} onSave={(draft) => { const employeeId = decodeURIComponent(employeeEditEmployeeId); const personal = draft.profileData?.personal; if (personal) { const stored = readEmployeeSIMData(); if (personal.simNumber || personal.simExpiryDate) stored[employeeId] = { simNumber: personal.simNumber ?? '', simExpiryDate: personal.simExpiryDate ?? '' }; else delete stored[employeeId]; try { window.localStorage.setItem(simEmployeeStorageKey, JSON.stringify(stored)) } catch { /* The edit stays available for this app session. */ } } setEmployeeDirectory((current) => current.map((employee) => employee.id === employeeId ? { ...employee, ...draft } : employee)); goTo(employeeEditReturnRoute) }} />
            : <main className="content employee-profile-page"><Surface><EmptyState title="Karyawan tidak ditemukan" text="Data karyawan ini tidak tersedia untuk diperbarui." action={<Button variant="outline" onClick={() => goTo('/manajemen-manpower/daftar-karyawan')}>Kembali ke daftar karyawan</Button>} /></Surface></main>
        : employeeProfileId
          ? employeeDirectory.find((employee) => employee.id === decodeURIComponent(employeeProfileId))
            ? <EmployeeProfilePage employee={employeeDirectory.find((employee) => employee.id === decodeURIComponent(employeeProfileId))!} employees={employeeDirectory} requests={employeeUpdateRequests} assessments={performanceAssessments} activeTab={params.get('tab')} onNavigate={goTo} />
            : <main className="content employee-profile-page"><Surface><EmptyState title="Karyawan tidak ditemukan" text="Profil karyawan ini tidak tersedia di direktori." action={<Button variant="outline" onClick={() => goTo('/manajemen-manpower/daftar-karyawan')}>Kembali ke daftar karyawan</Button>} /></Surface></main>
        : path === '/manajemen-manpower/daftar-karyawan'
          ? <EmployeeDirectoryPage employees={employeeDirectory} onEmployeesChange={setEmployeeDirectory} onNavigate={goTo} profileEmployeeId={params.get('employeeId') ?? undefined} updateRequests={employeeUpdateRequests} onCreateUpdateRequest={(request) => setEmployeeUpdateRequests((current) => [request, ...current])} />
        : employeeUpdateCreateRoute
          ? <EmployeeUpdateRequestCreatePage employees={employeeDirectory} onCreate={(requests) => setEmployeeUpdateRequests((current) => [...requests, ...current])} onNavigate={goTo} />
        : path === pemutakhiranDataRoute
          ? <EmployeeDataUpdatePage employees={employeeDirectory} requests={employeeUpdateRequests} createdRequestId={params.get('created')} onNavigate={goTo} onCancelRequest={(requestId) => setEmployeeUpdateRequests((current) => current.map((request) => request.id === requestId && request.status === 'Belum diselesaikan' ? { ...request, status: 'Dibatalkan' } : request))} />
        : path === '/hr-core/jadwal-kerja'
          ? <SchedulePage employees={employeeDirectory} templates={scheduleTemplates} assignments={flexibleScheduleAssignments} employeeScheduleCategories={employeeScheduleCategories} onSaveAssignment={(assignment) => setFlexibleScheduleAssignments((current) => current.some((item) => item.id === assignment.id) ? current.map((item) => item.id === assignment.id ? assignment : item) : [...current, assignment])} onNavigate={goTo} />
        : scheduleTemplatesRoute
          ? <ScheduleTemplateListPage templates={scheduleTemplates} employees={employeeDirectory} assignments={flexibleScheduleAssignments} employeeScheduleCategories={employeeScheduleCategories} onNavigate={goTo} initialKind={(params.get('kind') as ScheduleKind | null) ?? 'Office Hours'} />
        : scheduleEditorRoute
          ? <ScheduleTemplateEditorPage key={scheduleEditorId} template={scheduleEditorTemplate} kind={params.get('kind') as ScheduleKind | undefined} initialEmployeeId={params.get('employeeId') ?? undefined} onCancel={() => goTo(`/hr-core/jadwal-kerja/templates?kind=${encodeURIComponent(params.get('kind') ?? scheduleEditorTemplate?.kind ?? 'Office Hours')}`)} onSave={(template) => { setScheduleTemplates((current) => { const transferredIds = new Set(template.employeeIds); const withoutTransferred = current.map((item) => item.id === template.id ? item : { ...item, employeeIds: item.employeeIds.filter((id) => !transferredIds.has(id)) }); return withoutTransferred.some((item) => item.id === template.id) ? withoutTransferred.map((item) => item.id === template.id ? template : item) : [template, ...withoutTransferred] }); goTo(`/hr-core/jadwal-kerja/templates?kind=${encodeURIComponent(template.kind)}`) }} />
        : path === '/hr-core/absensi'
          ? <AttendancePage employees={employeeDirectory} orders={issuedOrders} employeeId={params.get('employeeId') ?? undefined} />
        : path === '/konfigurasi-perusahaan/struktur-organisasi'
          ? <OrganizationStructurePage employees={employeeDirectory} employeeScheduleCategories={employeeScheduleCategories} onQualificationChange={updateEmployeeScheduleQualification} />
        : driverFitToDriveRoute
          ? <DriverFitToDrivePage configuration={driverAssessmentConfiguration} draftConfiguration={driverAssessmentDraft} view={driverFitToDriveView} onNavigate={(view) => goTo(`/pengaturan/kehadiran${view === 'config' ? '' : `?view=${view}`}`)} onSaveDraftConfiguration={setDriverAssessmentDraft} onActivateConfiguration={(next) => { setDriverAssessmentConfiguration(next); setDriverAssessmentDraft(next) }} onDisableConfiguration={() => { setDriverAssessmentConfiguration((current) => ({ ...current, enabled: false })); setDriverAssessmentDraft((current) => ({ ...current, enabled: false })) }} />
        : path === '/pengaturan/mobile-app'
          ? <MobileAppSettingsPage employees={employeeDirectory} />
        : path === '/pengaturan/pemberitahuan'
          ? <SIMExpirySettingsPage />
        : path.startsWith('/compensation-benefit/komponen-payroll')
          ? <PayrollComponentsPage route={route} onNavigate={goTo} />
        : path === '/analytics'
          ? <ExecutiveAnalyticsPage employees={employeeDirectory} candidates={candidateData} assessments={performanceAssessments} questionnaires={questionnaireRecords} onNavigate={goTo} />
        : path === '/dashboard'
          ? <DashboardPage employees={employeeDirectory} candidates={candidateData} assessments={performanceAssessments} purchaseOrders={issuedOrders} actorName={demoCurrentActor.name} actorId={employeeDirectory.find((employee) => employee.name === demoCurrentActor.name)?.id} poRole={poContextRole} onNavigate={goTo} onViewEmployee={(employeeId) => goTo(`/manajemen-manpower/daftar-karyawan/${encodeURIComponent(employeeId)}`)} />
        : sidebarMatch?.placeholder
          ? <NavigationPlaceholderPage title={sidebarMatch.label} parent={sidebarMatch.parentLabel} />
        : <PurchaseRequestsPage direction={direction} issuedOrders={issuedOrders} status={params.get('status') ?? 'Semua'} search={params.get('q') ?? ''} onDirectionChange={(nextDirection) => { setPOContextRole(nextDirection === 'received' ? 'Vendor' : 'Client'); goTo(listRoute(nextDirection)) }} onViewDetail={(request) => { setPOContextRole('Vendor'); goTo(`/purchase-orders/${encodeURIComponent(request.number)}?${new URLSearchParams({ direction: 'received', ...(params.get('status') ? { status: params.get('status')! } : {}), ...(params.get('q') ? { q: params.get('q')! } : {}) }).toString()}`) }} onViewVendorIssuedDetail={(order) => { setPOContextRole('Vendor'); goTo(`/purchase-orders/${encodeURIComponent(getIssuedPOId(order))}?${new URLSearchParams({ direction: 'received', ...(params.get('status') ? { status: params.get('status')! } : {}), ...(params.get('q') ? { q: params.get('q')! } : {}) }).toString()}`) }} onViewIssuedDetail={(order) => { setPOContextRole('Client'); goTo(`/purchase-orders/${encodeURIComponent(getIssuedPOId(order))}?${new URLSearchParams({ direction: 'issued', ...(params.get('status') ? { status: params.get('status')! } : {}), ...(params.get('q') ? { q: params.get('q')! } : {}) }).toString()}`) }} onCreateIssued={createIssued} onUpdateIssued={updateIssued} onRequestIssued={requestIssued} onCancelIssued={cancelIssued} onApproveIssued={approveIssued} onRejectIssued={rejectIssued} onRevisionIssued={reviseIssued} onResubmitRevisionIssued={resubmitRevisionIssued} onVendorApprove={approveVendorIssued} onVendorRevision={requestVendorRevision} onResolveVendorRevision={resolveVendorRevision} onStatusChange={(status) => goTo(listRoute(direction, { status, search: params.get('q') ?? '' }))} onSearchChange={(search) => goTo(listRoute(direction, { status: params.get('status') ?? undefined, search }), true)} />}
    </div>
    <CandidateDrawer candidate={onboardingCandidate} application={onboardingApplication} onClose={() => setOnboarding(null)} onSave={() => setOnboarding(null)} />
  </div></div></EmployeeMiniProfileProvider>
}

export default App
