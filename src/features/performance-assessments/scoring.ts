export type ScoreGrade = { label: string; min: number; max: number; color?: string; description?: string }
export type PerformanceScoringConfiguration = {
  version: number
  status: 'Draft' | 'Aktif'
  scaleType?: 'Numerik 1–5' | 'Kualitatif'
  formWeights: { KPI: number; '360': number; Self: number }
  reviewerWeights: { Peer: number; Head: number; HR: number; BoD: number }
  ratingScale: Array<{ value: number; label: string }>
  qualitativeMapping: Record<string, number>
  grades: ScoreGrade[]
  scoreCap: number
  minimumPeerResponses: number
  allowNotApplicable: boolean
  updatedAt: string
}

export const defaultPerformanceScoringConfiguration: PerformanceScoringConfiguration = {
  version: 1,
  status: 'Aktif',
  scaleType: 'Numerik 1–5',
  formWeights: { KPI: 65, '360': 25, Self: 10 },
  reviewerWeights: { Peer: 40, Head: 30, HR: 20, BoD: 10 },
  ratingScale: [
    { value: 1, label: 'Sangat perlu ditingkatkan' },
    { value: 2, label: 'Perlu ditingkatkan' },
    { value: 3, label: 'Sesuai harapan' },
    { value: 4, label: 'Melampaui harapan' },
    { value: 5, label: 'Istimewa' },
  ],
  qualitativeMapping: {
    'Sangat perlu ditingkatkan': 20,
    'Perlu ditingkatkan': 40,
    'Sesuai harapan': 60,
    'Melampaui harapan': 80,
    'Istimewa': 100,
  },
  grades: [
    { label: 'Very High', min: 91, max: 100 },
    { label: 'High', min: 81, max: 90.9999 },
    { label: 'Optimal', min: 71, max: 80.9999 },
    { label: 'Low', min: 61, max: 70.9999 },
    { label: 'Very Low', min: 0, max: 60.9999 },
  ],
  scoreCap: 100,
  minimumPeerResponses: 3,
  allowNotApplicable: false,
  updatedAt: new Date().toISOString(),
}

export const validatePerformanceScoringConfiguration = (config: PerformanceScoringConfiguration) => {
  const errors: string[] = []
  const componentWeights = Object.values(config.formWeights)
  const reviewerWeights = Object.values(config.reviewerWeights)
  if (componentWeights.some((weight) => !Number.isFinite(weight) || weight < 0) || componentWeights.reduce((sum, weight) => sum + weight, 0) !== 100) errors.push('Bobot komponen harus valid dan berjumlah 100%.')
  if (reviewerWeights.some((weight) => !Number.isFinite(weight) || weight < 0) || reviewerWeights.reduce((sum, weight) => sum + weight, 0) !== 100) errors.push('Bobot kelompok reviewer harus valid dan berjumlah 100%.')
  if (config.scoreCap <= 0 || config.scoreCap > 100) errors.push('Batas skor harus lebih dari 0 dan tidak melebihi 100.')
  if (!Number.isInteger(config.minimumPeerResponses) || config.minimumPeerResponses < 3) errors.push('Minimum respons Peer anonim tidak boleh kurang dari 3.')
  if (config.ratingScale.length < 2 || config.ratingScale.some((item) => !item.label.trim() || !Number.isFinite(item.value) || item.value < 1 || item.value > 5)) errors.push('Skala rating harus memiliki minimal dua label pada rentang 1–5.')
  if (Object.entries(config.qualitativeMapping).some(([label, value]) => !label.trim() || !Number.isFinite(value) || value < 0 || value > 100)) errors.push('Setiap label kualitatif harus memiliki pemetaan angka dari 0 sampai 100.')
  if (config.scaleType === 'Kualitatif' && config.ratingScale.some((item) => config.qualitativeMapping[item.label] === undefined)) errors.push('Lengkapi pemetaan angka untuk semua label kualitatif yang digunakan.')
  const ranges = [...config.grades].sort((a, b) => a.min - b.min)
  if (!ranges.length || ranges[0].min !== 0 || ranges[ranges.length - 1]?.max !== config.scoreCap) errors.push('Rentang grade harus mencakup skor 0 sampai batas skor.')
  if (ranges.some((range, index) => {
    const previous = ranges[index - 1]
    // The published defaults use a 0.0001 inclusive-range gap. Account for
    // floating-point representation at larger score boundaries without
    // accepting a real gap beyond the configured tolerance.
    const gap = previous ? Math.abs(previous.max - range.min) : 0
    const numericTolerance = previous ? Number.EPSILON * Math.max(1, Math.abs(previous.max), Math.abs(range.min)) * 2 : 0
    return !range.label.trim() || !Number.isFinite(range.min) || !Number.isFinite(range.max) || range.min < 0 || range.max > config.scoreCap || range.min >= range.max || (index > 0 && gap - 0.0001 > numericTolerance)
  })) errors.push('Rentang grade tidak boleh memiliki celah atau tumpang tindih.')
  return errors
}

export const roundHalfUp = (score: number) => Math.sign(score) * Math.round(Math.abs(score) * 100 + Number.EPSILON) / 100
export const convertRatingToScore = (rating: number) => rating / 5 * 100
export const classifyPerformanceScore = (score: number, config: PerformanceScoringConfiguration) => {
  const visibleScore = roundHalfUp(Math.min(config.scoreCap, score))
  return config.grades.find((grade) => visibleScore >= grade.min && visibleScore <= grade.max)?.label ?? null
}

export const performanceScoringFixture = (config = defaultPerformanceScoringConfiguration) => {
  const contributions = [89 * config.formWeights.KPI / 100, 90.48 * config.formWeights['360'] / 100, 92 * config.formWeights.Self / 100]
  return { kpi: 89, score360: 90.48, self: 92, final: roundHalfUp(contributions.reduce((sum, value) => sum + value, 0)) }
}

/** Contract renewal review fixture. All displayed values are calculated from these inputs and the cycle's scoring snapshot. */
import type { AssessmentCycle, AssessmentKpiRecord, AssessmentTask, AssessmentTemplate } from './types'

const submittedSelfAssessmentScore = (task: AssessmentTask, config: PerformanceScoringConfiguration) => {
  const evaluation = task.selfAssessmentHrEvaluation
  return evaluation?.status === 'Submitted' && typeof evaluation.score === 'number' && Number.isFinite(evaluation.score) && evaluation.score >= 0 && evaluation.score <= config.scoreCap
    ? evaluation.score
    : null
}

export const calculateContractRenewalResult = (config: PerformanceScoringConfiguration, tasks: AssessmentTask[], kpiRecords: AssessmentKpiRecord[] = []) => {
  if (validatePerformanceScoringConfiguration(config).length) return null
  const complete = tasks.filter((task) => task.status === 'Terkirim' || task.status === 'Terverifikasi')
  const peerTasks = complete.filter((task) => task.reviewerGroupLabel === 'Peer')
  const manager = complete.find((task) => task.reviewerGroupLabel === 'Manager')
  const hr = complete.find((task) => task.reviewerGroupLabel === 'HR')
  const boD = complete.find((task) => task.reviewerGroupLabel === 'BoD')
  const self = complete.find((task) => task.reviewerGroupLabel === 'Self-assessment')
  if (!kpiRecords.length || peerTasks.length < config.minimumPeerResponses || !manager || !hr || !boD || !self) return null

  const number = (task: AssessmentTask, key: string) => task.responses[key]?.numericValue
  const text = (task: AssessmentTask, key: string) => task.responses[key]?.text ?? ''
  const kpiBreakdown = kpiRecords.map((record) => {
    const target = record.targetValue
    const employeeActual = record.actualValue
    const managerActual = record.verifiedActualValue
    if (record.verificationStatus !== 'Terverifikasi' || !record.verifier?.trim() || !record.verificationNote?.trim() || target === undefined || employeeActual === undefined || managerActual === undefined) return null
    const raw = record.direction === 'Lebih rendah lebih baik' ? managerActual <= target ? config.scoreCap : target === 0 ? 0 : target / managerActual * config.scoreCap : target === 0 ? config.scoreCap : managerActual / target * config.scoreCap
    return { name: record.name, description: record.description, unit: record.unit, weight: record.weight, target, employeeActual, managerActual, verifiedScore: roundHalfUp(Math.min(config.scoreCap, Math.max(0, raw))), evidence: record.evidence, verificationNote: record.verificationNote ?? '', verifier: record.verifier ?? '' }
  })
  if (!kpiBreakdown.length || kpiBreakdown.some((metric) => metric === null) || kpiBreakdown.reduce((sum, metric) => sum + (metric?.weight ?? 0), 0) !== 100) return null
  const metrics = kpiBreakdown as NonNullable<typeof kpiBreakdown[number]>[]
  const kpiScore = metrics.reduce((sum, metric) => sum + metric.verifiedScore * metric.weight / 100, 0)
  const peerResponses = peerTasks.map((task) => ({ score: number(task, 'PEER-SCORE'), comment: text(task, 'PEER-COMMENT'), reviewerId: task.reviewerId }))
  if (peerResponses.some((response) => response.score === undefined || !response.comment.trim())) return null
  const completedPeerResponses = peerResponses as Array<{ score: number; comment: string; reviewerId: string }>
  const managerScore = number(manager, 'MANAGER-SCORE')
  const hrScore = number(hr, 'HR-SCORE')
  const boDScore = number(boD, 'BOD-SCORE')
  const selfScore = submittedSelfAssessmentScore(self, config)
  if (managerScore === undefined || hrScore === undefined || boDScore === undefined || selfScore === null) return null
  const peerScore = completedPeerResponses.reduce((sum, response) => sum + response.score, 0) / completedPeerResponses.length
  const score360 = peerScore * config.reviewerWeights.Peer / 100
    + managerScore * config.reviewerWeights.Head / 100
    + hrScore * config.reviewerWeights.HR / 100
    + boDScore * config.reviewerWeights.BoD / 100
  const contributions = [
    { key: 'KPI' as const, label: 'KPI', score: kpiScore, weight: config.formWeights.KPI, contribution: kpiScore * config.formWeights.KPI / 100 },
    { key: '360' as const, label: '360 Review', score: score360, weight: config.formWeights['360'], contribution: score360 * config.formWeights['360'] / 100 },
    { key: 'Self' as const, label: 'Self-assessment', score: selfScore, weight: config.formWeights.Self, contribution: selfScore * config.formWeights.Self / 100 },
  ]
  const finalScore = roundHalfUp(Math.min(config.scoreCap, contributions.reduce((sum, item) => sum + item.contribution, 0)))
  const reviewerBreakdown = [
    { key: 'Peer' as const, label: 'Peer', score: peerScore, weight: config.reviewerWeights.Peer, contribution: peerScore * config.reviewerWeights.Peer / 100, responseCount: completedPeerResponses.length },
    { key: 'Head' as const, label: 'Manager', score: managerScore, weight: config.reviewerWeights.Head, contribution: managerScore * config.reviewerWeights.Head / 100 },
    { key: 'HR' as const, label: 'HR', score: hrScore, weight: config.reviewerWeights.HR, contribution: hrScore * config.reviewerWeights.HR / 100 },
    { key: 'BoD' as const, label: 'BoD', score: boDScore, weight: config.reviewerWeights.BoD, contribution: boDScore * config.reviewerWeights.BoD / 100 },
  ]
  return {
    kpiScore, kpiBreakdown: metrics, selfScore, selfAnswers: { impact: text(self, 'SELF-IMPACT'), growth: text(self, 'SELF-GROWTH') },
    selfHrEvaluation: self.selfAssessmentHrEvaluation,
    peerScore, peerResponses: completedPeerResponses, peerComments: completedPeerResponses.map((response) => response.comment), score360, contributions, finalScore,
    grade: classifyPerformanceScore(finalScore, config), reviewerBreakdown,
    managerComment: text(manager, 'MANAGER-COMMENT'), hrComment: text(hr, 'HR-COMMENT'), boDComment: text(boD, 'BOD-COMMENT'),
    reviewerIdentities: { manager: manager.reviewerId, hr: hr.reviewerId, boD: boD.reviewerId },
    verificationNotes: { employee: kpiRecords.find((record) => record.name.includes('First-contact'))?.evidence ?? '', manager: kpiRecords.find((record) => record.name.includes('First-contact'))?.verificationNote ?? '' },
  }
}

export type AltaAssessmentResult = {
  finalScore: number
  grade: string | null
  responseCount: number
  components: Array<{ key: 'KPI' | '360' | 'Self'; label: string; score: number; weight: number; contribution: number }>
  kpiRows: Array<{ id: string; name: string; target: number; employeeActual: number; verifiedActual: number; score: number; weight: number; evidence: string; verificationNote: string }>
  reviewerGroups: Array<{ key: string; label: string; score: number; weight: number; contribution: number; responses: Array<{ reviewerId: string; score: number; comment: string }> }>
  selfScore: number
  selfAnswers: { impact: string; improve: string }
  selfHrEvaluation?: AssessmentTask['selfAssessmentHrEvaluation']
}

/** Calculates the Alta fixture from its cycle snapshots and submitted tasks. */
export const calculateAltaAssessmentResult = (cycle: AssessmentCycle): AltaAssessmentResult | null => {
  const config = cycle.ratingConfigurationSnapshot
  if (!config || validatePerformanceScoringConfiguration(config).length) return null
  const selected = cycle.assessmentTemplates ?? []
  const kpiSelection = selected.find((item) => item.snapshot.componentType === 'KPI')
  const reviewSelection = selected.find((item) => item.snapshot.componentType === '360 Review')
  const selfSelection = selected.find((item) => item.snapshot.componentType === 'Self-assessment')
  if (!kpiSelection || !reviewSelection || !selfSelection || selected.reduce((sum, item) => sum + item.weight, 0) !== 100) return null
  const targetId = cycle.targetIds[0]
  const completed = cycle.tasks.filter((task) => task.targetId === targetId && (task.status === 'Terkirim' || task.status === 'Terverifikasi'))
  if (completed.length !== cycle.tasks.length || cycle.tasks.length !== 9) return null
  const kpiSubmission = completed.find((task) => task.assessmentTemplateId === kpiSelection.templateId && task.taskPurpose === 'KPI actual submission')
  const kpiVerification = completed.find((task) => task.assessmentTemplateId === kpiSelection.templateId && task.taskPurpose === 'KPI actual verification')
  const indicators = kpiSelection.snapshot.kpiIndicators ?? []
  if (!kpiSubmission || !kpiVerification || !indicators.length || indicators.reduce((sum, item) => sum + item.weight, 0) !== 100) return null
  const kpiRows = indicators.map((indicator) => {
    const target = Number(indicator.target)
    const employeeActual = kpiSubmission.responses[indicator.id]?.numericValue
    const verifiedActual = kpiVerification.responses[indicator.id]?.numericValue
    if (!Number.isFinite(target) || employeeActual === undefined || verifiedActual === undefined) return null
    const score = indicator.direction === 'Lebih rendah lebih baik'
      ? verifiedActual <= target ? config.scoreCap : Math.max(0, target / verifiedActual * config.scoreCap)
      : Math.min(config.scoreCap, Math.max(0, verifiedActual / target * config.scoreCap))
    return {
      id: indicator.id, name: indicator.name, target, employeeActual, verifiedActual, score: roundHalfUp(score), weight: indicator.weight,
      evidence: kpiSubmission.responses[`${indicator.id}-EVIDENCE`]?.text ?? '',
      verificationNote: kpiVerification.responses[`${indicator.id}-VERIFY-NOTE`]?.text ?? '',
    }
  })
  if (kpiRows.some((item) => item === null)) return null
  const verifiedKpiRows = kpiRows as NonNullable<(typeof kpiRows)[number]>[]
  const kpiScore = roundHalfUp(verifiedKpiRows.reduce((sum, item) => sum + item.score * item.weight / 100, 0))
  const numericTaskScore = (task: AssessmentTask) => {
    const scoredQuestions = task.templateSnapshot.sections.flatMap((section) => section.questions).filter((question) => question.type === 'numeric' && question.weight !== undefined)
    const totalWeight = scoredQuestions.reduce((sum, question) => sum + (question.weight ?? 0), 0)
    if (!scoredQuestions.length || totalWeight !== 100 || scoredQuestions.some((question) => !Number.isFinite(task.responses[question.id]?.numericValue))) return null
    return roundHalfUp(scoredQuestions.reduce((sum, question) => sum + (task.responses[question.id].numericValue ?? 0) * (question.weight ?? 0) / 100, 0))
  }
  const reviewerGroups = reviewSelection.snapshot.reviewerGroups.map((group) => {
    const groupTasks = completed.filter((task) => task.assessmentTemplateId === reviewSelection.templateId && task.reviewerGroupKind === group.kind && task.taskPurpose === 'Assessment')
    const responses = groupTasks.map((task) => ({
      reviewerId: task.reviewerId, score: numericTaskScore(task),
      comment: task.templateSnapshot.sections.flatMap((section) => section.questions).filter((question) => question.type === 'text').map((question) => task.responses[question.id]?.text ?? '').find(Boolean) ?? '',
    }))
    if (!responses.length || responses.some((item) => item.score === null)) return null
    const scoredResponses = responses as Array<{ reviewerId: string; score: number; comment: string }>
    const score = roundHalfUp(scoredResponses.reduce((sum, item) => sum + item.score, 0) / scoredResponses.length)
    return { key: group.kind === 'Rekan kerja' ? 'Peer' : group.kind === 'Manajer' ? 'Manager' : group.kind === 'Direksi' ? 'BoD' : group.kind, label: group.label, score, weight: group.weight ?? 0, contribution: score * (group.weight ?? 0) / 100, responses: scoredResponses }
  })
  if (reviewerGroups.some((item) => item === null) || reviewerGroups.reduce((sum, item) => sum + (item?.weight ?? 0), 0) !== 100) return null
  const validReviewerGroups = reviewerGroups as NonNullable<(typeof reviewerGroups)[number]>[]
  const score360 = roundHalfUp(validReviewerGroups.reduce((sum, item) => sum + item.contribution, 0))
  const selfTask = completed.find((task) => task.assessmentTemplateId === selfSelection.templateId && task.reviewerGroupKind === 'Diri sendiri' && task.taskPurpose === 'Assessment')
  if (!selfTask) return null
  const selfScore = submittedSelfAssessmentScore(selfTask, config)
  if (selfScore === null) return null
  const selfText = (id: string) => selfTask.responses[id]?.text ?? ''
  const components = [
    { key: 'KPI' as const, label: 'KPI & Target Kerja', score: kpiScore, weight: kpiSelection.weight, contribution: kpiScore * kpiSelection.weight / 100 },
    { key: '360' as const, label: '360 Review', score: score360, weight: reviewSelection.weight, contribution: score360 * reviewSelection.weight / 100 },
    { key: 'Self' as const, label: 'Self-assessment', score: selfScore, weight: selfSelection.weight, contribution: selfScore * selfSelection.weight / 100 },
  ]
  const finalScore = roundHalfUp(Math.min(config.scoreCap, components.reduce((sum, item) => sum + item.contribution, 0)))
  return {
    finalScore, grade: classifyPerformanceScore(finalScore, config), responseCount: completed.length, components, kpiRows: verifiedKpiRows,
    reviewerGroups: validReviewerGroups, selfScore, selfHrEvaluation: selfTask.selfAssessmentHrEvaluation,
    selfAnswers: { impact: selfText('ALTA-SELF-IMPACT'), improve: selfText('ALTA-SELF-IMPROVE') },
  }
}

/** Calculates the multi-target People & Culture demo exclusively from its submitted task records. */
export const calculateTeamPerformanceTargetResult = (config: PerformanceScoringConfiguration, tasks: AssessmentTask[], targetId: string) => {
  if (validatePerformanceScoringConfiguration(config).length) return null
  const targetTasks = tasks.filter((task) => task.targetId === targetId)
  if (targetTasks.length !== 9 || targetTasks.some((task) => task.status !== 'Terkirim' && task.status !== 'Terverifikasi')) return null
  const taskByLabel = (label: string) => targetTasks.find((task) => task.reviewerGroupLabel === label)
  const kpiSubmission = taskByLabel('KPI actual submission')
  const kpiVerification = taskByLabel('KPI actual verification')
  const peerTasks = targetTasks.filter((task) => task.reviewerGroupLabel === 'Peer')
  const manager = taskByLabel('Manager')
  const hr = taskByLabel('HR')
  const boD = taskByLabel('BoD')
  const self = taskByLabel('Self-assessment')
  if (!kpiSubmission || !kpiVerification || peerTasks.length < config.minimumPeerResponses || !manager || !hr || !boD || !self) return null

  const getNumber = (task: AssessmentTask, id: string) => task.responses[id]?.numericValue
  const getText = (task: AssessmentTask, id: string) => task.responses[id]?.text?.trim() ?? ''
  const verifiedQuestions = kpiVerification.templateSnapshot.sections.flatMap((section) => section.questions).filter((question) => question.id.endsWith('-VERIFIED'))
  const kpiBreakdown = verifiedQuestions.map((question) => {
    const actualKey = question.id.replace(/-VERIFIED$/, '')
    const employeeActual = getNumber(kpiSubmission, actualKey)
    const managerActual = getNumber(kpiVerification, question.id)
    if (employeeActual === undefined || managerActual === undefined || !question.weight) return null
    const target = question.targetValue ?? 100
    return { name: question.title.replace(/ · verified actual$/, ''), target, weight: question.weight, employeeActual, managerActual, verifiedScore: Math.min(config.scoreCap, managerActual / target * 100) }
  })
  if (kpiBreakdown.length !== 4 || kpiBreakdown.some((item) => item === null) || kpiBreakdown.reduce((sum, item) => sum + (item?.weight ?? 0), 0) !== 100) return null
  const metrics = kpiBreakdown as NonNullable<typeof kpiBreakdown[number]>[]
  const kpiScore = metrics.reduce((sum, metric) => sum + metric.verifiedScore * metric.weight / 100, 0)

  const scoredReview = (task: AssessmentTask) => {
    const collaboration = getNumber(task, 'ASPECT-COLLAB')
    const accountability = getNumber(task, 'ASPECT-ACCOUNT')
    const comment = getText(task, 'REVIEW-COMMENT')
    if (collaboration === undefined || accountability === undefined || !comment) return null
    return { score: (collaboration + accountability) / 2, comment, reviewerId: task.reviewerId }
  }
  const peerReviews = peerTasks.map(scoredReview)
  const managerReview = scoredReview(manager)
  const hrReview = scoredReview(hr)
  const boDReview = scoredReview(boD)
  const impact = getText(self, 'SELF-IMPACT')
  const growth = getText(self, 'SELF-GROWTH')
  const selfScore = submittedSelfAssessmentScore(self, config)
  if (peerReviews.some((item) => item === null) || !managerReview || !hrReview || !boDReview || selfScore === null || !impact || !growth) return null
  const peers = peerReviews as Array<NonNullable<typeof peerReviews[number]>>
  const peerScore = peers.reduce((sum, item) => sum + item.score, 0) / peers.length
  const score360 = peerScore * config.reviewerWeights.Peer / 100
    + managerReview.score * config.reviewerWeights.Head / 100
    + hrReview.score * config.reviewerWeights.HR / 100
    + boDReview.score * config.reviewerWeights.BoD / 100
  const contributions = [
    { key: 'KPI' as const, label: 'KPI', score: kpiScore, weight: config.formWeights.KPI, contribution: kpiScore * config.formWeights.KPI / 100 },
    { key: '360' as const, label: '360 Review', score: score360, weight: config.formWeights['360'], contribution: score360 * config.formWeights['360'] / 100 },
    { key: 'Self' as const, label: 'Self-assessment', score: selfScore, weight: config.formWeights.Self, contribution: selfScore * config.formWeights.Self / 100 },
  ]
  const finalScore = roundHalfUp(Math.min(config.scoreCap, contributions.reduce((sum, item) => sum + item.contribution, 0)))
  return {
    targetId, responseCount: targetTasks.length, kpiScore, kpiBreakdown: metrics, verificationNote: getText(kpiVerification, 'KPI-MANAGER-NOTE'),
    peerScore, peerReviews: peers, managerReview, hrReview, boDReview, score360, selfScore, selfAnswers: { impact, growth }, selfHrEvaluation: self.selfAssessmentHrEvaluation,
    contributions, finalScore, grade: classifyPerformanceScore(finalScore, config),
  }
}
