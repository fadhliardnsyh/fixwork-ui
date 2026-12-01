import type { AssessmentKpiRecord } from './types'
import type { PerformanceScoringConfiguration } from './scoring'
import { roundHalfUp } from './scoring'

/** Legacy period cloning no longer has seeded employee-specific KPI results. */
export const cloneContractKpisForPeriod = (_employeeId: string, _startDate: string, _endDate: string): AssessmentKpiRecord[] => []
export const calculateAssessmentKpiAchievement = (actual: number | undefined, target: number | undefined, direction: AssessmentKpiRecord['direction'], config: PerformanceScoringConfiguration) => {
  if (!Number.isFinite(actual) || !Number.isFinite(target)) return null
  const verifiedActual = actual as number
  const targetValue = target as number
  const achieved = direction === 'Lebih rendah lebih baik'
    ? verifiedActual <= targetValue ? config.scoreCap : targetValue === 0 ? 0 : Math.max(0, targetValue / verifiedActual * config.scoreCap)
    : targetValue === 0 ? verifiedActual >= 0 ? config.scoreCap : 0 : Math.min(config.scoreCap, Math.max(0, verifiedActual / targetValue * config.scoreCap))
  return roundHalfUp(achieved)
}

export const calculateAssessmentKpiScore = (records: AssessmentKpiRecord[], config: PerformanceScoringConfiguration) => {
  const verified = records.filter((record) => record.verificationStatus === 'Terverifikasi' && Boolean(record.verifier?.trim()) && Boolean(record.verificationNote?.trim()) && Number.isFinite(record.verifiedActualValue) && Number.isFinite(record.targetValue))
  if (!records.length || verified.length !== records.length || records.reduce((sum, item) => sum + item.weight, 0) !== 100) return null
  const score = verified.reduce((sum, record) => {
    const achieved = calculateAssessmentKpiAchievement(record.verifiedActualValue, record.targetValue, record.direction, config) ?? 0
    return sum + achieved * record.weight / 100
  }, 0)
  return roundHalfUp(score)
}
