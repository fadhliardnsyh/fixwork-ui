export type CandidateSource = 'Organik' | 'Vendor'
export type CandidateTab = 'list' | 'finalization'
export type ApplicationStatus = 'Accepted' | 'Pending' | 'Archived' | 'Bank Data'

export type Application = {
  id: number
  job: string
  appliedOn: string
  area: string
  stage: string
  status: ApplicationStatus
}

export type Candidate = {
  id: number
  name: string
  email: string
  nik: string
  source: CandidateSource
  vendor?: string
  po?: string
  phase: CandidateTab
  finalizationStage?: 'Offering' | 'Kontrak' | 'Onboarding'
  finalizationStatus?: 'Belum membuat offering' | 'Menunggu respons kandidat' | 'Belum membuat kontrak' | 'Menunggu tanda tangan kandidat' | 'Belum melakukan onboarding' | 'Batal join'
  contractType?: string
  grade?: string
  initials: string
  avatar: string
  applications: Application[]
  profile?: {
    experience: string
    birthInfo: string
    age: number
    gender: 'Laki-laki' | 'Perempuan'
    maritalStatus: string
    religion: string
    cvUrl?: string
    portfolioUrl?: string
  }
}

export type OnboardingPlan = {
  workEmail: string
  employeeId: string
  workSchedule: string
  accountRole: string
}

export type TalentBankCandidate = {
  id: number
  name: string
  email: string
  initials: string
  avatar: string
  appliedPosition: string
  applicationCount: number
  age: number
  birthInfo: string
  domicile: string
  gender: 'Laki-laki' | 'Perempuan'
  experience: string
  applications: Application[]
}
