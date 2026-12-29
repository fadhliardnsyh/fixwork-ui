import { assessmentDirectoryEmployees } from '../performance-assessments/assessmentData'

export type EmployeeEmploymentStatus = 'Aktif' | 'Nonaktif'
export type EmployeeAccountStatus = 'Aktif' | 'Nonaktif'
export type EmployeeContractType = 'PKWT' | 'PKWTT' | 'Freelance' | 'Magang'

export type EmployeeWorkExperience = {
  id: string
  position: string
  company: string
  startDate: string
  endDate: string
  contactName: string
  contactNumber: string
  jobDescription: string
}

export type EmployeeEducation = {
  id: string
  level: string
  institution: string
  graduationDate: string
  gpa: string
  major: string
}

export type EmployeeProfileUpload = { id: string; name: string; size: number; type: string; url: string }
export type EmployeeProfileChild = { id: string; name: string; gender: string; birthDate: string }
export type EmployeeProfileCertificate = { id: string; name: string; file?: EmployeeProfileUpload | null }
export type EmployeeProfileAllowance = { id: string; name: string; amount: string }
export type EmployeeProfileData = {
  user: { employmentEmail: string; personalEmail: string; phoneNumber: string; whatsappNumber: string; profilePicture: EmployeeProfileUpload | null; company: string; homeBasedArea: string; workingAreas: string[] }
  personal: {
    identityCardNumber: string; familyCardNumber: string; ktpDocument: EmployeeProfileUpload | null; familyCardDocument: EmployeeProfileUpload | null; birthPlace: string; gender: string; maritalStatus: string; bloodType: string; religion: string; fullAddress: string; domicileAddress: string
    simNumber?: string; simExpiryDate?: string
    socialMedia: { facebook: string; instagram: string; twitter: string; linkedin: string }
    emergencyContact: { name: string; number: string; relation: string; address: string }
    spouse: { name: string; gender: string; birthDate: string }
    children: EmployeeProfileChild[]
    employeeDocuments: Array<{ id: string; name: string; file: EmployeeProfileUpload | null }>
    certificates: EmployeeProfileCertificate[]
    otherPhotos: EmployeeProfileUpload[]
  }
  employment: { alternatePosition: string; grade: string; directorate: string; department: string; unit: string; division: string; testingLevel: string; employeeNumber: string; otherEmployeeNumber: string; startDate: string; actualStartDate: string; bpjsEmploymentNumber: string; bpjsHealthNumber: string; npwp: string; taxStatus: string; medicalInsurance: string }
  payroll: { subGrade: string; salary: string; salaryType: string; salaryDate: string; allowances: EmployeeProfileAllowance[]; bpjsPrograms: string[]; deductionComponentIds: string[]; bank: string; accountNumber: string; accountName: string }
}

export type EmployeeDirectoryRecord = {
  id: string
  name: string
  photoUrl?: string
  position: string
  department: string
  area: string
  contractType: EmployeeContractType
  joinDate: string
  contractEndDate: string | null
  employmentStatus: EmployeeEmploymentStatus
  accountRole: string
  accountStatus: EmployeeAccountStatus
  birthDate: string
  exitReason?: string
  retirementTargetDate: string | null
  workExperienceHistory?: EmployeeWorkExperience[]
  educationHistory?: EmployeeEducation[]
  profileData?: EmployeeProfileData
  initials: string
  avatarTone: string
}

type EmployeeDemoDetails = Omit<EmployeeDirectoryRecord, 'id' | 'name' | 'position' | 'department' | 'initials' | 'avatarTone' | 'joinDate' | 'birthDate' | 'contractEndDate' | 'retirementTargetDate'> & {
  joinedDaysAgo: number
  contractEndDaysFromToday: number | null
  retirementDaysFromToday?: number
  age?: number
}

const dateFromToday = (days: number) => {
  const date = new Date()
  date.setHours(12, 0, 0, 0)
  date.setDate(date.getDate() + days)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

const employeeDetails: Record<string, EmployeeDemoDetails> = {
  'EMP-0101': { area: 'Kantor Pusat · Jakarta', contractType: 'PKWTT', joinedDaysAgo: 1460, contractEndDaysFromToday: null, employmentStatus: 'Aktif', accountRole: 'HR Admin', accountStatus: 'Aktif', retirementDaysFromToday: 90 },
  'EMP-0102': { area: 'Kantor Pusat · Jakarta', contractType: 'PKWT', joinedDaysAgo: 480, contractEndDaysFromToday: 5, employmentStatus: 'Aktif', accountRole: 'HR Staff', accountStatus: 'Aktif' },
  'EMP-0103': { area: 'Kantor Pusat · Jakarta', contractType: 'PKWT', joinedDaysAgo: 230, contractEndDaysFromToday: 17, employmentStatus: 'Aktif', accountRole: 'HR Staff', accountStatus: 'Aktif' },
  'EMP-0104': { area: 'Kantor Pusat · Jakarta', contractType: 'PKWT', joinedDaysAgo: 720, contractEndDaysFromToday: -45, employmentStatus: 'Nonaktif', accountRole: 'HR Manager', accountStatus: 'Nonaktif', exitReason: 'Kontrak habis' },
  'EMP-0201': { area: 'Kantor Pusat · Jakarta', contractType: 'PKWTT', joinedDaysAgo: 1200, contractEndDaysFromToday: null, employmentStatus: 'Aktif', accountRole: 'Manager', accountStatus: 'Aktif' },
  'EMP-0202': { area: 'Bandung', contractType: 'PKWT', joinedDaysAgo: 12, contractEndDaysFromToday: 28, employmentStatus: 'Aktif', accountRole: 'Staff', accountStatus: 'Aktif' },
  'EMP-0203': { area: 'Kantor Pusat · Jakarta', contractType: 'PKWT', joinedDaysAgo: 200, contractEndDaysFromToday: 65, employmentStatus: 'Aktif', accountRole: 'Staff', accountStatus: 'Aktif' },
  'EMP-0204': { area: 'Kantor Pusat · Jakarta', contractType: 'Freelance', joinedDaysAgo: 180, contractEndDaysFromToday: 6, employmentStatus: 'Aktif', accountRole: 'Staff', accountStatus: 'Aktif' },
  'EMP-0301': { area: 'Surabaya', contractType: 'PKWTT', joinedDaysAgo: 980, contractEndDaysFromToday: null, employmentStatus: 'Aktif', accountRole: 'Manager', accountStatus: 'Aktif', retirementDaysFromToday: 240 },
  'EMP-0302': { area: 'Kantor Pusat · Jakarta', contractType: 'PKWT', joinedDaysAgo: 410, contractEndDaysFromToday: -90, employmentStatus: 'Nonaktif', accountRole: 'Staff', accountStatus: 'Nonaktif', exitReason: 'Menerima tawaran lain' },
  'EMP-0303': { area: 'Kantor Pusat · Jakarta', contractType: 'PKWT', joinedDaysAgo: 150, contractEndDaysFromToday: 200, employmentStatus: 'Aktif', accountRole: 'Staff', accountStatus: 'Aktif' },
  'EMP-0304': { area: 'Kantor Pusat · Jakarta', contractType: 'PKWTT', joinedDaysAgo: 380, contractEndDaysFromToday: null, employmentStatus: 'Aktif', accountRole: 'HR Staff', accountStatus: 'Aktif' },
  'EMP-0401': { area: 'Kantor Pusat · Jakarta', contractType: 'PKWTT', joinedDaysAgo: 1750, contractEndDaysFromToday: null, employmentStatus: 'Aktif', accountRole: 'Manager', accountStatus: 'Aktif' },
  'EMP-0402': { area: 'Kantor Pusat · Jakarta', contractType: 'PKWT', joinedDaysAgo: 18, contractEndDaysFromToday: 10, employmentStatus: 'Aktif', accountRole: 'Staff', accountStatus: 'Nonaktif' },
  'EMP-0403': { area: 'Kantor Pusat · Jakarta', contractType: 'PKWTT', joinedDaysAgo: 1950, contractEndDaysFromToday: -360, employmentStatus: 'Nonaktif', accountRole: 'Staff', accountStatus: 'Nonaktif', exitReason: 'Alasan pribadi' },
  'ALT-DEMO-001': { area: 'Bandung', contractType: 'PKWT', joinedDaysAgo: 14, contractEndDaysFromToday: 3, employmentStatus: 'Aktif', accountRole: 'Staff', accountStatus: 'Aktif' },
}

const avatarTones = ['rose', 'mint', 'pink', 'slate', 'sand', 'lavender', 'sky', 'peach']

/** HR-only demo employment fields extend the shared demo employee roster. */
export const employeeDirectorySeed: EmployeeDirectoryRecord[] = assessmentDirectoryEmployees.map((employee, index) => {
  const details = employeeDetails[employee.id] ?? {
    area: 'Kantor Pusat · Jakarta', contractType: 'PKWT' as const, joinedDaysAgo: 365, contractEndDaysFromToday: 120,
    employmentStatus: 'Aktif' as const, accountRole: 'Staff', accountStatus: 'Aktif' as const,
  }
  const { joinedDaysAgo, contractEndDaysFromToday, retirementDaysFromToday, age: demoAge, ...employmentDetails } = details
  const age = demoAge ?? [24, 28, 32, 37, 42, 51, 29, 34, 39, 46, 26, 31, 44, 55, 36, 23][index % 16]
  return {
    id: employee.id,
    name: employee.name,
    photoUrl: employee.photoUrl,
    position: employee.position,
    department: employee.departmentId.replace(/^DEPT-/, '').replace(/-/g, ' '),
    ...employmentDetails,
    joinDate: dateFromToday(-joinedDaysAgo),
    birthDate: dateFromToday(-(age * 365 + (index * 23) % 365)),
    contractEndDate: contractEndDaysFromToday === null ? null : dateFromToday(contractEndDaysFromToday),
    retirementTargetDate: retirementDaysFromToday === undefined ? null : dateFromToday(retirementDaysFromToday),
    initials: employee.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toLocaleUpperCase('id-ID'),
    avatarTone: avatarTones[index % avatarTones.length],
  }
})
