import type { Candidate, TalentBankCandidate } from './types'

export const candidateData: Candidate[] = [
  {
    id: 1, name: 'Siti Rahmawati', email: 'siti.rahmawati27@treffix.id', nik: '6371045207980003', source: 'Organik', phase: 'finalization', finalizationStage: 'Onboarding', finalizationStatus: 'Belum melakukan onboarding', contractType: 'PKWT', grade: 'Staff', initials: 'SR', avatar: 'rose',
    applications: [
      { id: 101, job: 'Project Management Officer', appliedOn: '28 Sep 2026', area: 'Head Office Treffix', stage: 'Quiz', status: 'Accepted' },
      { id: 102, job: 'Account Management Support', appliedOn: '27 Sep 2026', area: 'Head Office Treffix', stage: 'Interview HR', status: 'Pending' },
      { id: 103, job: 'Project Management Officer', appliedOn: '27 Sep 2026', area: 'Head Office Treffix', stage: 'Hasil', status: 'Archived' },
    ],
  },
  {
    id: 2, name: 'Nadira Putri Maheswari', email: 'nadira.maheswari2@treffix.id', nik: '7371096408950027', source: 'Vendor', vendor: 'PT Karya Mitra', po: 'PO-REC-24071', phase: 'finalization', finalizationStage: 'Kontrak', finalizationStatus: 'Menunggu tanda tangan kandidat', contractType: 'PKWT', grade: 'Officer', initials: 'NM', avatar: 'mint',
    applications: [
      { id: 201, job: 'Project Management Officer', appliedOn: '21 Sep 2026', area: 'Head Office Treffix', stage: 'Hasil', status: 'Accepted' },
      { id: 202, job: 'Customer Service', appliedOn: '19 Sep 2026', area: 'Head Office Treffix', stage: 'Interview HR', status: 'Archived' },
    ],
  },
  {
    id: 3, name: 'Dinda Anisa', email: 'dindanisa229@treffix.id', nik: '5764568779562435256', source: 'Organik', phase: 'finalization', finalizationStage: 'Offering', finalizationStatus: 'Menunggu respons kandidat', contractType: 'PKWT', grade: 'Staff', initials: 'DA', avatar: 'pink',
    applications: [
      { id: 301, job: 'Finance Staff', appliedOn: '19 Sep 2026', area: 'Head Office Treffix', stage: 'Hasil', status: 'Accepted' },
      { id: 302, job: 'Junior Accountant', appliedOn: '16 Sep 2026', area: 'Head Office Treffix', stage: 'Hasil', status: 'Archived' },
    ],
  },
  {
    id: 4, name: 'Virga Rahardjo', email: 'virga.rahardjo@treffix.id', nik: '9468534613271095', source: 'Vendor', vendor: 'CV Nusantara Talenta', po: 'PO-REC-24058', phase: 'finalization', finalizationStage: 'Offering', finalizationStatus: 'Belum membuat offering', contractType: 'PKWT', grade: 'Staff', initials: 'VR', avatar: 'slate',
    applications: [{ id: 401, job: 'Warehouse Admin', appliedOn: '18 Sep 2026', area: 'Warehouse Cakung', stage: 'Hasil', status: 'Accepted' }],
  },
  {
    id: 7, name: 'Rizky Maulana', email: 'rizky.maulana@treffix.id', nik: '3174082308960011', source: 'Vendor', vendor: 'PT Karya Mitra', po: 'PO-REC-24081', phase: 'finalization', finalizationStage: 'Kontrak', finalizationStatus: 'Belum membuat kontrak', contractType: 'PKWTT', grade: 'Staff', initials: 'RM', avatar: 'sky',
    applications: [{ id: 701, job: 'Customer Service', appliedOn: '17 Sep 2026', area: 'Operating Point Bandung', stage: 'Hasil', status: 'Accepted' }],
  },
  {
    id: 5, name: 'Rania Maharani', email: 'rania.m@treffix.id', nik: '3175026203990004', source: 'Organik', phase: 'list', initials: 'RM', avatar: 'lavender',
    applications: [{ id: 501, job: 'Product Designer', appliedOn: '29 Sep 2026', area: 'Head Office Treffix', stage: 'Interview HR', status: 'Pending' }],
  },
  {
    id: 6, name: 'Dimas Saputra', email: 'dimas.saputra@treffix.id', nik: '3271091408950005', source: 'Organik', phase: 'list', initials: 'DS', avatar: 'sky',
    applications: [{ id: 601, job: 'Customer Service', appliedOn: '28 Sep 2026', area: 'Head Office Treffix', stage: 'Review User', status: 'Pending' }],
  },
]

export const talentBankData: TalentBankCandidate[] = [
  { id: 701, name: 'Aulia Pratama', email: 'aulia.pratama@gmail.com', initials: 'AP', avatar: 'sky', appliedPosition: 'Account Management Support', applicationCount: 2, age: 25, birthInfo: 'Bandung, 18 Mei 2001', domicile: 'Bandung', gender: 'Laki-laki', experience: '2 tahun', applications: [{ id: 7011, job: 'Account Management Support', appliedOn: '15 Sep 2026', area: 'Head Office Treffix', stage: 'Hasil', status: 'Bank Data' }, { id: 7012, job: 'Customer Service', appliedOn: '7 Sep 2026', area: 'Head Office Treffix', stage: 'Interview HR', status: 'Archived' }] },
  { id: 702, name: 'Kirana Putri', email: 'kirana.putri@gmail.com', initials: 'KP', avatar: 'rose', appliedPosition: 'Customer Service', applicationCount: 1, age: 23, birthInfo: 'Jakarta, 2 Oktober 2003', domicile: 'Jakarta Selatan', gender: 'Perempuan', experience: '1 tahun', applications: [{ id: 7021, job: 'Customer Service', appliedOn: '12 Sep 2026', area: 'Head Office Treffix', stage: 'Hasil', status: 'Bank Data' }] },
  { id: 703, name: 'Fahri Ramadhan', email: 'fahri.ramadhan@gmail.com', initials: 'FR', avatar: 'mint', appliedPosition: 'Warehouse Admin', applicationCount: 3, age: 28, birthInfo: 'Bekasi, 12 Januari 1998', domicile: 'Bekasi', gender: 'Laki-laki', experience: '4 tahun', applications: [{ id: 7031, job: 'Warehouse Admin', appliedOn: '8 Sep 2026', area: 'Warehouse Cakung', stage: 'Hasil', status: 'Bank Data' }, { id: 7032, job: 'Inventory Staff', appliedOn: '1 Sep 2026', area: 'Warehouse Cakung', stage: 'Interview User', status: 'Archived' }, { id: 7033, job: 'Customer Service', appliedOn: '29 Agu 2026', area: 'Head Office Treffix', stage: 'Review HR', status: 'Archived' }] },
]

// Profil demo untuk penempatan PO aktif. Record terpisah ini mencegah data
// kandidat PO bercampur dengan daftar rekrutmen umum.
export const issuedPOCandidateData: Candidate[] = [
  { id: 9001, name: 'Alta Waluyo', email: 'altawaluyoo@gmail.com', nik: '3273010101900001', source: 'Vendor', vendor: 'PT. Cahaya Mitra Abadi', po: 'PO/2026/10/00001', phase: 'finalization', contractType: 'PKWT', grade: 'Staff', initials: 'AW', avatar: 'mint', applications: [{ id: 900101, job: 'Driver', appliedOn: '20 Okt 2026', area: 'Operating Point Bandung', stage: 'Penempatan', status: 'Accepted' }], profile: { experience: '3 Tahun', birthInfo: 'Jakarta, 6 Mei 1998', age: 28, gender: 'Laki-laki', maritalStatus: 'Belum Menikah', religion: 'Islam' } },
  { id: 9002, name: 'Iqbal Zaenudin', email: 'iqbal.zaenudin@gmail.com', nik: '3273010202900002', source: 'Vendor', vendor: 'PT. Cahaya Mitra Abadi', po: 'PO/2026/10/00001', phase: 'finalization', contractType: 'PKWT', grade: 'Staff', initials: 'IZ', avatar: 'sand', applications: [{ id: 900201, job: 'Warehouse Operator', appliedOn: '20 Okt 2026', area: 'Operating Point Bandung', stage: 'Penempatan', status: 'Accepted' }], profile: { experience: '4 Tahun', birthInfo: 'Bandung, 12 Februari 1996', age: 30, gender: 'Laki-laki', maritalStatus: 'Belum Menikah', religion: 'Islam' } },
  { id: 9003, name: 'Rizky Firmansyah', email: 'rizky.firmansyah@gmail.com', nik: '3273010303900003', source: 'Vendor', vendor: 'PT. Cahaya Mitra Abadi', po: 'PO/2026/10/00001', phase: 'finalization', contractType: 'PKWT', grade: 'Staff', initials: 'RF', avatar: 'sky', applications: [{ id: 900301, job: 'Driver', appliedOn: '20 Okt 2026', area: 'Operating Point Bandung', stage: 'Penempatan', status: 'Accepted' }], profile: { experience: '5 Tahun', birthInfo: 'Bandung, 3 Maret 1990', age: 36, gender: 'Laki-laki', maritalStatus: 'Menikah', religion: 'Islam' } },
  { id: 9004, name: 'Dewi Anggraini', email: 'dewi.anggraini@gmail.com', nik: '3273010404900004', source: 'Vendor', vendor: 'PT. Cahaya Mitra Abadi', po: 'PO/2026/10/00001', phase: 'finalization', contractType: 'PKWT', grade: 'Staff', initials: 'DA', avatar: 'rose', applications: [{ id: 900401, job: 'Warehouse Operator', appliedOn: '20 Okt 2026', area: 'Operating Point Bandung', stage: 'Penempatan', status: 'Accepted' }], profile: { experience: '3 Tahun', birthInfo: 'Jakarta, 4 April 1990', age: 36, gender: 'Perempuan', maritalStatus: 'Menikah', religion: 'Islam' } },
  { id: 9005, name: 'Fajar Ramadhan', email: 'fajar.ramadhan@gmail.com', nik: '3273010505900005', source: 'Vendor', vendor: 'PT. Cahaya Mitra Abadi', po: 'PO/2026/10/00001', phase: 'finalization', contractType: 'PKWT', grade: 'Staff', initials: 'FR', avatar: 'peach', applications: [{ id: 900501, job: 'Driver', appliedOn: '20 Okt 2026', area: 'Operating Point Bandung', stage: 'Penempatan', status: 'Accepted' }], profile: { experience: '2 Tahun', birthInfo: 'Bogor, 5 Mei 1990', age: 36, gender: 'Laki-laki', maritalStatus: 'Belum Menikah', religion: 'Islam' } },
  { id: 9006, name: 'Siti Nurhaliza', email: 'siti.nurhaliza@gmail.com', nik: '3273010606900006', source: 'Vendor', vendor: 'PT. Cahaya Mitra Abadi', po: 'PO/2026/10/00001', phase: 'finalization', contractType: 'PKWT', grade: 'Staff', initials: 'SN', avatar: 'lavender', applications: [{ id: 900601, job: 'Warehouse Operator', appliedOn: '20 Okt 2026', area: 'Operating Point Bandung', stage: 'Penempatan', status: 'Accepted' }], profile: { experience: '4 Tahun', birthInfo: 'Jakarta, 6 Juni 1990', age: 36, gender: 'Perempuan', maritalStatus: 'Belum Menikah', religion: 'Islam' } },
  { id: 9007, name: 'Agus Setiawan', email: 'agus.setiawan@gmail.com', nik: '3273010707900007', source: 'Vendor', vendor: 'PT. Cahaya Mitra Abadi', po: 'PO/2026/10/00001', phase: 'finalization', contractType: 'PKWT', grade: 'Staff', initials: 'AS', avatar: 'slate', applications: [{ id: 900701, job: 'Driver', appliedOn: '20 Okt 2026', area: 'Operating Point Bandung', stage: 'Penempatan', status: 'Accepted' }], profile: { experience: '6 Tahun', birthInfo: 'Depok, 7 Juli 1990', age: 36, gender: 'Laki-laki', maritalStatus: 'Menikah', religion: 'Islam' } },
  { id: 9008, name: 'Nanda Putri', email: 'nanda.putri@gmail.com', nik: '3273010808900008', source: 'Vendor', vendor: 'PT. Cahaya Mitra Abadi', po: 'PO/2026/10/00001', phase: 'finalization', contractType: 'PKWT', grade: 'Staff', initials: 'NP', avatar: 'pink', applications: [{ id: 900801, job: 'Warehouse Operator', appliedOn: '20 Okt 2026', area: 'Operating Point Bandung', stage: 'Penempatan', status: 'Accepted' }], profile: { experience: '2 Tahun', birthInfo: 'Bekasi, 8 Agustus 1990', age: 36, gender: 'Perempuan', maritalStatus: 'Belum Menikah', religion: 'Islam' } },
  { id: 9009, name: 'Budi Santoso', email: 'budi.santoso@gmail.com', nik: '3273010909900009', source: 'Vendor', vendor: 'PT. Cahaya Mitra Abadi', po: 'PO/2026/10/00001', phase: 'finalization', contractType: 'PKWT', grade: 'Staff', initials: 'BS', avatar: 'mint', applications: [{ id: 900901, job: 'Driver', appliedOn: '20 Okt 2026', area: 'Operating Point Bandung', stage: 'Penempatan', status: 'Accepted' }], profile: { experience: '7 Tahun', birthInfo: 'Tangerang, 9 September 1990', age: 36, gender: 'Laki-laki', maritalStatus: 'Menikah', religion: 'Islam' } },
  { id: 9010, name: 'Maya Lestari', email: 'maya.lestari@gmail.com', nik: '3273011010900010', source: 'Vendor', vendor: 'PT. Cahaya Mitra Abadi', po: 'PO/2026/10/00001', phase: 'finalization', contractType: 'PKWT', grade: 'Staff', initials: 'ML', avatar: 'lavender', applications: [{ id: 901001, job: 'Warehouse Operator', appliedOn: '20 Okt 2026', area: 'Operating Point Bandung', stage: 'Penempatan', status: 'Accepted' }], profile: { experience: '3 Tahun', birthInfo: 'Jakarta, 10 Oktober 1990', age: 36, gender: 'Perempuan', maritalStatus: 'Menikah', religion: 'Islam' } },
]

export const latestApplication = (candidate: Candidate) => candidate.applications[0]

export function downloadCandidatesCsv(rows: Candidate[]) {
  const quote = (value: string) => `"${value.replace(/"/g, '""')}"`
  const columns = ['Nama Kandidat', 'Email', 'NIK', 'Sumber', 'Vendor', 'Nomor PO', 'Lamaran Terbaru', 'Status Terbaru']
  const csv = [columns, ...rows.map((candidate) => {
    const latest = latestApplication(candidate)
    return [candidate.name, candidate.email, candidate.nik, candidate.source, candidate.vendor ?? '', candidate.po ?? '', latest.job, latest.status]
  })].map((line) => line.map(quote).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = 'fixwork-kandidat.csv'
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 0)
}
