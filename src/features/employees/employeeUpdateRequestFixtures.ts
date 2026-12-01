import type { EmployeeDirectoryRecord } from './employeeData'
import type { EmployeeUpdateDemoChange, EmployeeUpdateRequestDemo } from './employeeUpdateRequests'

/** Synthetic, session-only history; no employee profile is changed. */
export function createEmployeeUpdateRequestFixtures(employees: EmployeeDirectoryRecord[]): EmployeeUpdateRequestDemo[] {
  const recipients = employees.filter((employee) => employee.id.startsWith('EMP-'))
  if (!recipients.length) return []
  const changes: EmployeeUpdateDemoChange[][] = [
    [{ fieldId: 'personal-email', before: ['pengguna.lama@example.com'], after: ['pengguna.baru@example.com'] }, { fieldId: 'phone-number', before: ['0800 000 0001'], after: ['0800 000 0002'] }],
    [{ fieldId: 'domicile-address', before: ['Jalan Melati No. 10'], after: ['Jalan Kenanga No. 25'] }, { fieldId: 'emergency-contact-relation', before: ['Saudara'], after: ['Pasangan'] }],
    [{ fieldId: 'document-cv', before: ['riwayat-hidup-2024.pdf'], after: ['riwayat-hidup-2025.pdf'] }, { fieldId: 'education-history', before: ['Sarjana Manajemen, 2020'], after: ['Sarjana Manajemen, 2020', 'Magister Manajemen, 2024'] }],
    [{ fieldId: 'children-data', before: [], after: ['Anak pertama, lahir 2020'] }, { fieldId: 'document-family-card', before: ['kartu-keluarga-lama.pdf'], after: ['kartu-keluarga-terbaru.pdf'] }],
    [{ fieldId: 'social-linkedin', before: ['linkedin.com/in/profil-lama'], after: ['linkedin.com/in/profil-baru'] }, { fieldId: 'document-portfolio', before: ['portfolio-2024.pdf'], after: ['portfolio-2025.pdf'] }],
    [{ fieldId: 'payroll-bank', before: ['Bank Arunika'], after: ['Bank Nusantara'] }, { fieldId: 'payroll-account-name', before: ['Nama pemilik rekening lama'], after: ['Nama pemilik rekening baru'] }],
    [{ fieldId: 'marital-status', before: ['Belum kawin'], after: ['Kawin'] }, { fieldId: 'spouse-name', before: [], after: ['Dewi Laras'] }],
    [{ fieldId: 'work-experience-history', before: ['PT Satu · Admin · 2019–2021'], after: ['PT Satu · Admin · 2019–2021', 'PT Dua · Staf Operasional · 2022–2025'] }, { fieldId: 'document-recommendation-letter', before: ['Surat-rekomendasi-lama.pdf'], after: ['Surat-rekomendasi-kerja.pdf'] }],
  ]
  const statusOrder = [false, true, false, true, true, false, true, false, false, true, false, true, true, false, true, false, true, false, false, true, true, false, true, false, true]
  return statusOrder.map((completed, index) => {
    const createdAt = new Date()
    createdAt.setHours(9 + index % 7, (index * 11) % 60, 0, 0)
    createdAt.setDate(createdAt.getDate() - index * 2)
    const deadline = new Date(createdAt)
    deadline.setDate(deadline.getDate() + 14)
    const selectedChanges = changes[index % changes.length]
    return {
      id: `UPD-${String(index + 1).padStart(4, '0')}`,
      employeeId: recipients[(index * 7) % recipients.length].id,
      status: completed ? 'Selesai' : 'Belum diselesaikan',
      fieldIds: selectedChanges.map((change) => change.fieldId),
      createdAt: createdAt.toISOString(),
      deadline: `${deadline.getFullYear()}-${String(deadline.getMonth() + 1).padStart(2, '0')}-${String(deadline.getDate()).padStart(2, '0')}`,
      ...(completed ? { demoChanges: selectedChanges.map((change) => ({ ...change, before: [...change.before], after: [...change.after] })) } : {}),
    }
  })
}
