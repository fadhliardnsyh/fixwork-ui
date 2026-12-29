import { assessmentDirectoryEmployees } from '../performance-assessments/assessmentData'

export type EmployeeEmploymentStatus = 'Aktif' | 'Nonaktif'
export type EmployeeAccountStatus = 'Aktif' | 'Nonaktif'
export type EmployeeRehireEligibility = 'whitelist' | 'blacklist'
export type EmployeeTerminationMethod = 'Kontrak Habis' | 'Pengunduran Diri' | 'Pemutusan Hubungan Kerja' | 'Pensiun'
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
  rehireEligibility?: EmployeeRehireEligibility
  terminationMethod?: EmployeeTerminationMethod
  blacklistDate?: string
  blacklistPic?: string
  blacklistPicEmployeeId?: string
  blacklistReason?: string
  blacklistNotes?: string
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
  'EMP-0104': { area: 'Kantor Pusat · Jakarta', contractType: 'PKWT', joinedDaysAgo: 720, contractEndDaysFromToday: -45, employmentStatus: 'Nonaktif', rehireEligibility: 'whitelist', terminationMethod: 'Kontrak Habis', accountRole: 'HR Manager', accountStatus: 'Nonaktif', exitReason: 'Kontrak habis' },
  'EMP-0201': { area: 'Kantor Pusat · Jakarta', contractType: 'PKWTT', joinedDaysAgo: 1200, contractEndDaysFromToday: null, employmentStatus: 'Aktif', accountRole: 'Manager', accountStatus: 'Aktif' },
  'EMP-0202': { area: 'Bandung', contractType: 'PKWT', joinedDaysAgo: 12, contractEndDaysFromToday: 28, employmentStatus: 'Aktif', accountRole: 'Staff', accountStatus: 'Aktif' },
  'EMP-0203': { area: 'Kantor Pusat · Jakarta', contractType: 'PKWT', joinedDaysAgo: 200, contractEndDaysFromToday: 65, employmentStatus: 'Aktif', accountRole: 'Staff', accountStatus: 'Aktif' },
  'EMP-0204': { area: 'Kantor Pusat · Jakarta', contractType: 'Freelance', joinedDaysAgo: 180, contractEndDaysFromToday: 6, employmentStatus: 'Aktif', accountRole: 'Staff', accountStatus: 'Aktif' },
  'EMP-0301': { area: 'Surabaya', contractType: 'PKWTT', joinedDaysAgo: 980, contractEndDaysFromToday: null, employmentStatus: 'Aktif', accountRole: 'Manager', accountStatus: 'Aktif', retirementDaysFromToday: 240 },
  'EMP-0302': { area: 'Kantor Pusat · Jakarta', contractType: 'PKWT', joinedDaysAgo: 410, contractEndDaysFromToday: -90, employmentStatus: 'Nonaktif', rehireEligibility: 'whitelist', terminationMethod: 'Pengunduran Diri', accountRole: 'Staff', accountStatus: 'Aktif', exitReason: 'Menerima tawaran lain' },
  'EMP-0303': { area: 'Kantor Pusat · Jakarta', contractType: 'PKWT', joinedDaysAgo: 150, contractEndDaysFromToday: 200, employmentStatus: 'Aktif', accountRole: 'Staff', accountStatus: 'Aktif' },
  'EMP-0304': { area: 'Kantor Pusat · Jakarta', contractType: 'PKWTT', joinedDaysAgo: 380, contractEndDaysFromToday: null, employmentStatus: 'Aktif', accountRole: 'HR Staff', accountStatus: 'Aktif' },
  'EMP-0401': { area: 'Kantor Pusat · Jakarta', contractType: 'PKWTT', joinedDaysAgo: 1750, contractEndDaysFromToday: null, employmentStatus: 'Aktif', accountRole: 'Manager', accountStatus: 'Aktif' },
  'EMP-0402': { area: 'Kantor Pusat · Jakarta', contractType: 'PKWT', joinedDaysAgo: 18, contractEndDaysFromToday: 10, employmentStatus: 'Aktif', accountRole: 'Staff', accountStatus: 'Nonaktif' },
  'EMP-0403': { area: 'Kantor Pusat · Jakarta', contractType: 'PKWTT', joinedDaysAgo: 1950, contractEndDaysFromToday: -360, employmentStatus: 'Nonaktif', rehireEligibility: 'blacklist', terminationMethod: 'Pemutusan Hubungan Kerja', blacklistDate: '2025-12-05', blacklistPic: 'Cinthya Ruhanto', blacklistPicEmployeeId: 'EMP-0304', blacklistReason: 'Pelanggaran kebijakan operasional', blacklistNotes: 'Keputusan telah ditinjau dan disetujui oleh HR Manager.', accountRole: 'Staff', accountStatus: 'Nonaktif', exitReason: 'Alasan pribadi' },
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

const inactiveEmployeeDemoRows: Array<[string, string, string, string, string, EmployeeRehireEligibility]> = [
  ['EMP-WL-0001', 'Aditya Pranowo', 'Staf Administrasi', 'Jakarta Selatan', '2025-11-28', 'whitelist'],
  ['EMP-WL-0002', 'Nadia Kusumawati', 'Analis Keuangan', 'Bandung', '2025-10-31', 'whitelist'],
  ['EMP-WL-0003', 'Rizky Mahendra', 'Teknisi Lapangan', 'Surabaya', '2025-10-15', 'whitelist'],
  ['EMP-WL-0004', 'Citra Maharani', 'Staf Layanan Pelanggan', 'Yogyakarta', '2025-09-30', 'whitelist'],
  ['EMP-WL-0005', 'Fajar Nugraha', 'Koordinator Gudang', 'Semarang', '2025-09-12', 'whitelist'],
  ['EMP-WL-0006', 'Intan Permatasari', 'Spesialis Rekrutmen', 'Jakarta Pusat', '2025-08-29', 'whitelist'],
  ['EMP-WL-0007', 'Bagas Firmansyah', 'Pengemudi Operasional', 'Medan', '2025-08-08', 'whitelist'],
  ['EMP-WL-0008', 'Dewi Larasati', 'Staf Pengadaan', 'Makassar', '2025-07-31', 'whitelist'],
  ['EMP-WL-0009', 'Rendra Saputra', 'Desainer Grafis', 'Tangerang', '2025-07-18', 'whitelist'],
  ['EMP-WL-0010', 'Maya Puspitasari', 'Staf Pajak', 'Bekasi', '2025-06-30', 'whitelist'],
  ['EMP-WL-0011', 'Yoga Pratama', 'Analis Data', 'Jakarta Selatan', '2025-06-13', 'whitelist'],
  ['EMP-WL-0012', 'Siti Rahmawati', 'Perawat Klinik', 'Bogor', '2025-05-30', 'whitelist'],
  ['EMP-WL-0013', 'Dimas Kurniawan', 'Teknisi Mesin', 'Cikarang', '2025-05-16', 'whitelist'],
  ['EMP-WL-0014', 'Putri Maharani', 'Staf Komunikasi', 'Denpasar', '2025-04-30', 'whitelist'],
  ['EMP-WL-0015', 'Andri Setiawan', 'Supervisor Produksi', 'Karawang', '2025-04-11', 'whitelist'],
  ['EMP-WL-0016', 'Laras Wulandari', 'Staf Legal', 'Jakarta Pusat', '2025-03-31', 'whitelist'],
  ['EMP-WL-0017', 'Hendra Wijaya', 'Petugas Keamanan', 'Palembang', '2025-03-14', 'whitelist'],
  ['EMP-WL-0018', 'Tiara Oktaviani', 'Staf Akuntansi', 'Malang', '2025-02-28', 'whitelist'],
  ['EMP-WL-0019', 'Arif Hidayat', 'Analis Operasional', 'Pontianak', '2025-02-14', 'whitelist'],
  ['EMP-WL-0020', 'Melati Safitri', 'Admin Penjualan', 'Depok', '2025-01-31', 'whitelist'],
  ['EMP-WL-0021', 'Galih Ramadhan', 'Spesialis Pemasaran', 'Solo', '2025-01-17', 'whitelist'],
  ['EMP-WL-0022', 'Vina Aprilia', 'Staf Pengelola Data', 'Balikpapan', '2024-12-31', 'whitelist'],
  ['EMP-WL-0023', 'Ilham Maulana', 'Petugas Logistik', 'Pekanbaru', '2024-12-13', 'whitelist'],
  ['EMP-BL-0001', 'Surya Adinata', 'Koordinator Operasional', 'Jakarta Utara', '2025-11-21', 'blacklist'],
  ['EMP-BL-0002', 'Rani Kharisma', 'Staf Kasir', 'Bandung', '2025-10-24', 'blacklist'],
  ['EMP-BL-0003', 'Eko Purnomo', 'Pengawas Proyek', 'Surabaya', '2025-09-19', 'blacklist'],
  ['EMP-BL-0004', 'Niken Amalia', 'Staf Pengiriman', 'Tangerang', '2025-08-22', 'blacklist'],
  ['EMP-BL-0005', 'Wahyu Santoso', 'Teknisi Jaringan', 'Medan', '2025-07-25', 'blacklist'],
  ['EMP-BL-0006', 'Ayu Maharani', 'Staf Administrasi', 'Semarang', '2025-06-20', 'blacklist'],
  ['EMP-BL-0007', 'Bima Prakoso', 'Pengemudi Operasional', 'Makassar', '2025-05-23', 'blacklist'],
  ['EMP-BL-0008', 'Anisa Fitriani', 'Petugas Layanan Pelanggan', 'Bekasi', '2025-04-18', 'blacklist'],
  ['EMP-BL-0009', 'Rafi Akbar', 'Staf Gudang', 'Palembang', '2025-03-21', 'blacklist'],
]

const inactiveAvatarTones = ['rose', 'mint', 'pink', 'slate', 'sand', 'lavender', 'sky', 'peach']
const whitelistDemoTerminationMethods: EmployeeTerminationMethod[] = [
  'Kontrak Habis', 'Kontrak Habis', 'Kontrak Habis', 'Kontrak Habis', 'Kontrak Habis', 'Kontrak Habis',
  'Pengunduran Diri', 'Pengunduran Diri', 'Pengunduran Diri', 'Pengunduran Diri', 'Pengunduran Diri',
  'Pemutusan Hubungan Kerja', 'Pemutusan Hubungan Kerja', 'Pemutusan Hubungan Kerja', 'Pemutusan Hubungan Kerja', 'Pemutusan Hubungan Kerja', 'Pemutusan Hubungan Kerja',
  'Pensiun', 'Pensiun', 'Pensiun', 'Pensiun', 'Pensiun', 'Pensiun',
]
const blacklistDemoTerminationMethods: EmployeeTerminationMethod[] = [
  'Kontrak Habis', 'Kontrak Habis', 'Kontrak Habis',
  'Pengunduran Diri', 'Pengunduran Diri', 'Pengunduran Diri',
  'Pensiun', 'Pensiun', 'Pemutusan Hubungan Kerja',
]
const blacklistPicNames = ['Cinthya Ruhanto', 'Raka Wibisono', 'Mira Handayani', 'Dian Purnama', 'Bagus Setiaji', 'Sari Kusuma', 'Fikri Ramadhan', 'Tania Prameswari', 'Andika Putra']
const blacklistPicEmployeeIds: Record<string, string> = {
  'Cinthya Ruhanto': 'EMP-0304',
  'Raka Wibisono': 'EMP-PIC-0001',
  'Mira Handayani': 'EMP-PIC-0002',
  'Dian Purnama': 'EMP-PIC-0003',
  'Bagus Setiaji': 'EMP-PIC-0004',
  'Sari Kusuma': 'EMP-PIC-0005',
  'Fikri Ramadhan': 'EMP-PIC-0006',
  'Tania Prameswari': 'EMP-PIC-0007',
  'Andika Putra': 'EMP-PIC-0008',
}
const blacklistDates = ['2026-06-20', '2026-05-18', '2026-04-22', '2026-03-17', '2026-02-19', '2026-01-16', '2025-11-28', '2025-10-20', '2025-09-12']
const blacklistReasons = ['Pelanggaran kebijakan perusahaan', 'Ketidaksesuaian proses kerja', 'Pelanggaran disiplin berulang', 'Penyalahgunaan aset perusahaan']
let nextBlacklistDemoIndex = 0
let nextWhitelistDemoIndex = 0
const inactiveEmployeeDemoRecords: EmployeeDirectoryRecord[] = inactiveEmployeeDemoRows.map(([id, name, position, area, contractEndDate, rehireEligibility], index) => {
  const blacklistIndex = rehireEligibility === 'blacklist' ? nextBlacklistDemoIndex++ : -1
  const whitelistIndex = rehireEligibility === 'whitelist' ? nextWhitelistDemoIndex++ : -1
  const terminationMethod = rehireEligibility === 'blacklist' ? blacklistDemoTerminationMethods[blacklistIndex] : whitelistDemoTerminationMethods[whitelistIndex]
  const blacklistReason = blacklistIndex >= 0 ? blacklistReasons[blacklistIndex % blacklistReasons.length] : undefined
  return {
    id,
    name,
    position,
    department: position,
    area,
    contractType: 'PKWT',
    joinDate: `${2021 + index % 4}-01-10`,
    contractEndDate,
    employmentStatus: 'Nonaktif',
    rehireEligibility,
    terminationMethod,
    ...(blacklistIndex >= 0 ? {
      blacklistDate: blacklistDates[blacklistIndex],
      blacklistPic: blacklistPicNames[blacklistIndex],
      blacklistPicEmployeeId: blacklistPicEmployeeIds[blacklistPicNames[blacklistIndex]],
      blacklistReason,
      blacklistNotes: `Catatan HR: ${blacklistReason?.toLocaleLowerCase('id-ID')}; keputusan sudah ditinjau oleh tim HR.`,
    } : {}),
    accountRole: 'Staf',
    accountStatus: whitelistIndex >= 0 && whitelistIndex % 3 === 0 ? 'Aktif' : 'Nonaktif',
    birthDate: `${1988 + index % 12}-06-15`,
    retirementTargetDate: null,
    initials: name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toLocaleUpperCase('id-ID'),
    avatarTone: inactiveAvatarTones[index % inactiveAvatarTones.length],
  }
})

employeeDirectorySeed.push(...inactiveEmployeeDemoRecords)

const blacklistPicRoles = ['Spesialis Hubungan Industrial', 'Staf HR Operasional', 'Analis Kebijakan SDM', 'Koordinator Administrasi SDM', 'Spesialis Kepatuhan SDM', 'Staf Hubungan Karyawan', 'Analis Pengelolaan SDM', 'Koordinator Layanan SDM']
employeeDirectorySeed.push(...blacklistPicNames.slice(1).map((name, index) => ({
  id: blacklistPicEmployeeIds[name],
  name,
  position: blacklistPicRoles[index],
  department: 'Sumber Daya Manusia',
  area: 'Kantor Pusat · Jakarta',
  contractType: 'PKWTT' as const,
  joinDate: `${2020 + index % 5}-03-01`,
  contractEndDate: null,
  employmentStatus: 'Aktif' as const,
  accountRole: 'HR Staff',
  accountStatus: 'Aktif' as const,
  birthDate: `${1987 + index % 10}-05-12`,
  retirementTargetDate: null,
  initials: name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toLocaleUpperCase('id-ID'),
  avatarTone: inactiveAvatarTones[(index + 2) % inactiveAvatarTones.length],
})))

const fallbackTerminationMethods: EmployeeTerminationMethod[] = ['Kontrak Habis', 'Pengunduran Diri', 'Pemutusan Hubungan Kerja', 'Pensiun']
employeeDirectorySeed.forEach((employee, index) => {
  if (employee.employmentStatus === 'Nonaktif' && employee.rehireEligibility && !employee.terminationMethod) {
    employee.terminationMethod = fallbackTerminationMethods[index % fallbackTerminationMethods.length]
  }
})
