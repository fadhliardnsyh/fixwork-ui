export type PerformanceFormStatus = 'Draft' | 'Aktif' | 'Diarsipkan'
export type RatingMethod = 'Kuantitatif' | 'Kualitatif'
export type ReviewPeriod = 'Q1' | 'Q2' | 'Q3' | 'Q4' | 'H1' | 'H2' | 'Tahunan' | 'Kustom'
export type QualitativeRating = { id: string; label: string; description: string }
export type PerformanceQuestion = {
  id: string
  title: string
  guidance: string
  type?: 'rating' | 'text' | 'numeric' | 'kpi'
  required?: boolean
  weight?: number
  targetValue?: number
  kpiUnit?: string
  kpiDirection?: 'Higher is better' | 'Lower is better' | 'Target range'
  kpiTargetMode?: 'Fixed' | 'Per employee'
  kpiTargetMax?: number
  kpiEvidenceRequired?: boolean
}
export type PerformanceSection = { id: string; title: string; description: string; questions: PerformanceQuestion[] }

export type PerformanceFormTemplate = {
  id: string
  title: string
  description: string
  assessmentType?: string
  assessmentFocus?: string
  assessmentFocusOther?: string
  reviewers?: string[]
  reviewPeriod?: ReviewPeriod
  customPeriodName?: string
  startDate?: string
  endDate?: string
  ratingMethod?: RatingMethod
  ratingMin?: number
  ratingMax?: number
  quantitativeDescriptions?: { value: number; description: string }[]
  qualitativeRatings?: QualitativeRating[]
  sections: PerformanceSection[]
  status: PerformanceFormStatus
  updatedAt: string
}
