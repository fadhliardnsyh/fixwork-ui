/** Demo request records created by the Employee List and data update wizard. */
export type EmployeeUpdateFieldId =
  | 'position' | 'department' | 'contractType' | 'area' | 'joinDate' | 'contractEndDate' | 'birthDate' | 'employmentStatus' | 'accountRole' | 'accountStatus' | 'retirementTargetDate'
  | 'user-full-name' | 'employment-email' | 'personal-email' | 'phone-number' | 'whatsapp-number'
  | 'identity-card-number' | 'family-card-number' | 'birth-place' | 'gender' | 'marital-status' | 'blood-type' | 'religion' | 'full-address' | 'domicile-address'
  | 'social-facebook' | 'social-instagram' | 'social-twitter' | 'social-linkedin'
  | 'emergency-contact-name' | 'emergency-contact-number' | 'emergency-contact-relation' | 'emergency-contact-address'
  | 'spouse-name' | 'spouse-gender' | 'spouse-birth-date' | 'children-data' | 'education-history' | 'work-experience-history'
  | 'document-ktp' | 'document-cv' | 'document-skck' | 'document-sim-a' | 'document-sim-b1' | 'document-sim-b2' | 'document-sim-c' | 'document-family-card' | 'document-diploma' | 'document-health-certificate' | 'document-tax-id' | 'document-certificate' | 'document-sim-d' | 'document-home-photo' | 'document-neighborhood-photo' | 'document-home-layout' | 'document-statement-letter' | 'document-portfolio' | 'document-recommendation-letter'
  | 'payroll-bank' | 'payroll-account-number' | 'payroll-account-name'

export type EmployeeUpdateRequestDemo = {
  id: string
  employeeId: string
  status: EmployeeUpdateRecipientStatus
  fieldIds: EmployeeUpdateFieldId[]
  createdAt: string
  /** Employee completion deadline (ISO date) for requests created in the updated flow. */
  deadline?: string
  /** Demo snapshots captured by a simulated submission, when available. */
  demoChanges?: EmployeeUpdateDemoChange[]
}

export type EmployeeUpdateRecipientStatus = 'Belum diselesaikan' | 'Selesai' | 'Dibatalkan'
export type EmployeeUpdateDemoChange = { fieldId: EmployeeUpdateFieldId; before: string[]; after: string[] }

/** Call only when the selected employee submits the requested update. */
export const markEmployeeUpdateRecipientComplete = (request: EmployeeUpdateRequestDemo, employeeId: string): EmployeeUpdateRequestDemo => {
  if (request.employeeId !== employeeId || request.status !== 'Belum diselesaikan') return request
  return { ...request, status: 'Selesai' }
}

export type EmployeeUpdateFieldOption = { id: EmployeeUpdateFieldId; label: string }

/** Original Employee List request fields remain available for its existing prototype flow. */
export const employeeUpdateFieldGroups: Array<{ label: string; fields: EmployeeUpdateFieldOption[] }> = [
  { label: 'Informasi karyawan', fields: [
    { id: 'position', label: 'Posisi' }, { id: 'department', label: 'Departemen' }, { id: 'contractType', label: 'Jenis pekerjaan' }, { id: 'area', label: 'Area kerja' },
  ] },
  { label: 'Data kepegawaian', fields: [
    { id: 'joinDate', label: 'Tanggal bergabung' }, { id: 'contractEndDate', label: 'Tanggal selesai kontrak' }, { id: 'retirementTargetDate', label: 'Target pensiun' }, { id: 'employmentStatus', label: 'Status pekerjaan' },
  ] },
  { label: 'Informasi pribadi', fields: [{ id: 'birthDate', label: 'Tanggal lahir' }] },
  { label: 'Informasi akun', fields: [{ id: 'accountRole', label: 'Role akun' }, { id: 'accountStatus', label: 'Status akun' }] },
]

export const employeeUpdateUserFields: EmployeeUpdateFieldOption[] = [
  { id: 'user-full-name', label: 'Nama lengkap' },
  { id: 'employment-email', label: 'Email kekaryawanan' },
  { id: 'personal-email', label: 'Email pribadi' },
  { id: 'phone-number', label: 'Nomor telepon' },
  { id: 'whatsapp-number', label: 'Nomor WhatsApp' },
]

export const employeeUpdatePersonalFields: EmployeeUpdateFieldOption[] = [
  { id: 'identity-card-number', label: 'Nomor KTP' },
  { id: 'family-card-number', label: 'Nomor KK' },
  { id: 'birth-place', label: 'Tempat lahir' },
  { id: 'birthDate', label: 'Tanggal lahir' },
  { id: 'gender', label: 'Jenis kelamin' },
  { id: 'marital-status', label: 'Status kawin' },
  { id: 'blood-type', label: 'Golongan darah' },
  { id: 'religion', label: 'Agama' },
  { id: 'full-address', label: 'Alamat lengkap' },
  { id: 'domicile-address', label: 'Alamat domisili' },
]

export const employeeUpdatePersonalNestedGroups: Array<{ label: string; fields: EmployeeUpdateFieldOption[] }> = [
  { label: 'Data sosial media', fields: [
    { id: 'social-facebook', label: 'Facebook' }, { id: 'social-instagram', label: 'Instagram' }, { id: 'social-twitter', label: 'Twitter' }, { id: 'social-linkedin', label: 'LinkedIn' },
  ] },
  { label: 'Kontak darurat', fields: [
    { id: 'emergency-contact-name', label: 'Nama kontak darurat' }, { id: 'emergency-contact-number', label: 'Nomor kontak darurat' }, { id: 'emergency-contact-relation', label: 'Relasi kontak darurat' }, { id: 'emergency-contact-address', label: 'Alamat kontak darurat' },
  ] },
  { label: 'Data pasangan', fields: [
    { id: 'spouse-name', label: 'Nama' }, { id: 'spouse-gender', label: 'Jenis kelamin' }, { id: 'spouse-birth-date', label: 'Tanggal lahir' },
  ] },
]

export const employeeUpdatePersonalGroupFields: EmployeeUpdateFieldOption[] = [
  { id: 'children-data', label: 'Data anak' },
  { id: 'education-history', label: 'Riwayat Pendidikan' },
  { id: 'work-experience-history', label: 'Riwayat Pengalaman Kerja' },
]

export const employeeUpdateDocumentFields: EmployeeUpdateFieldOption[] = [
  { id: 'document-ktp', label: 'KTP' },
  { id: 'document-cv', label: 'CV' },
  { id: 'document-skck', label: 'SKCK' },
  { id: 'document-sim-a', label: 'SIM A' },
  { id: 'document-sim-b1', label: 'SIM B1' },
  { id: 'document-sim-b2', label: 'SIM B2' },
  { id: 'document-sim-c', label: 'SIM C' },
  { id: 'document-family-card', label: 'Kartu Keluarga' },
  { id: 'document-diploma', label: 'Ijazah' },
  { id: 'document-health-certificate', label: 'Surat Keterangan Sehat' },
  { id: 'document-tax-id', label: 'NPWP' },
  { id: 'document-certificate', label: 'Sertifikat' },
  { id: 'document-sim-d', label: 'SIM D' },
  { id: 'document-home-photo', label: 'Foto Rumah' },
  { id: 'document-neighborhood-photo', label: 'Foto Lingkungan Rumah' },
  { id: 'document-home-layout', label: 'Foto Denah Rumah' },
  { id: 'document-statement-letter', label: 'Surat Pernyataan' },
  { id: 'document-portfolio', label: 'Portfolio' },
  { id: 'document-recommendation-letter', label: 'Surat rekomendasi kerja' },
]

export const employeeUpdatePayrollFields: EmployeeUpdateFieldOption[] = [
  { id: 'payroll-bank', label: 'Bank' },
  { id: 'payroll-account-number', label: 'Nomor rekening' },
  { id: 'payroll-account-name', label: 'Nama rekening' },
]

export const employeeUpdateRequestFields: EmployeeUpdateFieldOption[] = [
  ...employeeUpdateUserFields,
  ...employeeUpdatePersonalFields,
  ...employeeUpdatePersonalNestedGroups.flatMap((group) => group.fields),
  ...employeeUpdatePersonalGroupFields,
  ...employeeUpdateDocumentFields,
  ...employeeUpdatePayrollFields,
]

/** Combined lookup keeps old demo request details readable alongside the new wizard fields. */
export const employeeUpdateFields = [...new Map([...employeeUpdateFieldGroups.flatMap((group) => group.fields), ...employeeUpdateRequestFields].map((field) => [field.id, field])).values()]

/** Illustrative values only; these are not employee submissions or profile data. */
export const employeeUpdateComparisonExamples: EmployeeUpdateDemoChange[] = [
  { fieldId: 'user-full-name', before: ['Rina Contoh'], after: ['Rina Contoh Putri'] },
  { fieldId: 'personal-email', before: ['lama@example.com'], after: ['baru@example.com'] },
  { fieldId: 'phone-number', before: ['0812 0000 0001'], after: ['0812 0000 0002'] },
  { fieldId: 'domicile-address', before: ['Alamat contoh lama'], after: ['Alamat contoh baru'] },
  { fieldId: 'emergency-contact-relation', before: ['Saudara'], after: ['Pasangan'] },
  { fieldId: 'children-data', before: ['Anak contoh 1'], after: ['Anak contoh 1', 'Anak contoh 2'] },
  { fieldId: 'education-history', before: ['SMA - contoh'], after: ['SMA - contoh', 'Sarjana - contoh'] },
  { fieldId: 'document-cv', before: ['CV-contoh-lama.pdf'], after: ['CV-contoh-baru.pdf'] },
  { fieldId: 'document-diploma', before: ['Belum ada berkas contoh'], after: ['ijazah-contoh.pdf'] },
  { fieldId: 'payroll-bank', before: ['Bank Contoh A'], after: ['Bank Contoh B'] },
]
