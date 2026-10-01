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
