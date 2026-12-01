import type { PerformanceFormTemplate, QualitativeRating, PerformanceSection, PerformanceQuestion } from './types'

export const assessmentTypes = [
  'Penilaian diri', 'Evaluasi manajer ke karyawan', 'Ulasan rekan kerja', 'Evaluasi ke atasan',
  'Evaluasi 360 derajat', 'Evaluasi masa percobaan atau onboarding', 'Evaluasi proyek atau penugasan',
  'Penilaian berbasis kompetensi', 'Pencapaian target atau KPI', 'Nilai atau perilaku kerja',
  'Kesiapan promosi atau pengembangan karier',
]
export const reviewerOptions = ['Diri sendiri', 'Manajer', 'Rekan kerja', 'Atasan langsung', 'Bawahan langsung']
export const qualitativeRatingDefaults: QualitativeRating[] = [
  { id: 'rating-1', label: 'Perlu Peningkatan', description: 'Belum memenuhi ekspektasi dan membutuhkan pendampingan.' },
  { id: 'rating-2', label: 'Sesuai Ekspektasi', description: 'Memenuhi ekspektasi secara konsisten.' },
  { id: 'rating-3', label: 'Melampaui Ekspektasi', description: 'Secara konsisten memberikan hasil di atas ekspektasi.' },
]
export const quantitativeRatingDefaults = [
  { value: 1, description: 'Jauh di bawah ekspektasi; memerlukan banyak perbaikan.' },
  { value: 2, description: 'Di bawah ekspektasi pada beberapa aspek penting.' },
  { value: 3, description: 'Memenuhi sebagian besar ekspektasi.' },
  { value: 4, description: 'Memenuhi ekspektasi secara konsisten.' },
  { value: 5, description: 'Melampaui ekspektasi secara konsisten.' },
]

const question = (id: string, title: string, guidance = ''): PerformanceQuestion => ({ id, title, guidance })
const section = (id: string, title: string, description: string, questions: PerformanceQuestion[]): PerformanceSection => ({ id, title, description, questions })

export const initialPerformanceForms: PerformanceFormTemplate[] = [
  {
    id: 'PF-2026-001', title: 'Evaluasi Kinerja Semester 1', description: 'Evaluasi kinerja dan kompetensi untuk periode Januari hingga Juni.',
    assessmentType: 'Evaluasi 360 derajat', reviewers: ['Diri sendiri', 'Manajer', 'Rekan kerja'], reviewPeriod: 'H1', customPeriodName: '', startDate: '2026-01-01', endDate: '2026-06-30',
    ratingMethod: 'Kuantitatif', ratingMin: 1, ratingMax: 5, quantitativeDescriptions: quantitativeRatingDefaults.map((item) => ({ ...item })), qualitativeRatings: qualitativeRatingDefaults.map((item) => ({ ...item })),
    sections: [section('sec-1', 'Pencapaian dan kualitas kerja', 'Tinjau hasil kerja selama periode evaluasi.', [question('q-1', 'Seberapa konsisten target kerja tercapai?', 'Pertimbangkan target, kualitas, dan ketepatan waktu.'), question('q-2', 'Bagaimana kualitas hasil kerja yang diberikan?')]), section('sec-2', 'Kolaborasi dan komunikasi', '', [question('q-3', 'Bagaimana kontribusi dalam kerja sama tim?')])],
    status: 'Aktif', updatedAt: '2026-06-20',
  },
  {
    id: 'PF-2026-002', title: 'Masa Percobaan Karyawan Baru', description: 'Panduan evaluasi onboarding dan kesiapan kerja karyawan baru.',
    assessmentType: 'Evaluasi masa percobaan atau onboarding', reviewers: ['Manajer'], reviewPeriod: 'Kustom', customPeriodName: 'Akhir masa percobaan', startDate: '', endDate: '',
    ratingMethod: 'Kualitatif', ratingMin: 1, ratingMax: 5, quantitativeDescriptions: quantitativeRatingDefaults.map((item) => ({ ...item })), qualitativeRatings: qualitativeRatingDefaults.map((item) => ({ ...item })),
    sections: [section('sec-3', 'Adaptasi dan pemahaman peran', '', [question('q-4', 'Sejauh mana karyawan memahami tanggung jawab perannya?'), question('q-5', 'Bagaimana kemampuan beradaptasi dengan proses kerja tim?')])],
    status: 'Draft', updatedAt: '2026-05-14',
  },
  {
    id: 'PF-DEMO-003', title: 'Refleksi Kinerja dan Kolaborasi (Contoh)', description: 'Template demo berbasis jawaban tertulis untuk mengulas kontribusi dan kolaborasi selama satu siklus.',
    assessmentFocus: 'Perilaku kerja',
    sections: [section('sec-demo-1', 'Kontribusi dan kolaborasi', 'Responsikan dengan contoh pekerjaan yang relevan.', [
      { ...question('q-demo-1', 'Apa kontribusi kerja yang paling berdampak selama periode ini?'), type: 'text', required: true },
      { ...question('q-demo-2', 'Bagaimana kolaborasi dengan rekan atau lintas tim dapat ditingkatkan?'), type: 'text', required: true },
    ])],
    status: 'Aktif', updatedAt: '2026-10-30',
  },
  {
    id: 'PF-DEMO-360-PEER', title: '360 Review · Peer', description: 'Form kontribusi dan kolaborasi untuk rekan sejawat.', reviewers: ['Rekan kerja'], assessmentFocus: 'Perilaku kerja',
    sections: [section('sec-peer', 'Kolaborasi rekan', '', [{ ...question('q-peer-rating', 'Konsistensi kolaborasi', 'Beri rating berdasarkan contoh interaksi kerja.'), type: 'rating', required: true }, { ...question('q-peer-example', 'Contoh kontribusi rekan'), type: 'text', required: true }])], status: 'Aktif', updatedAt: '2026-10-30',
  },
  {
    id: 'PF-DEMO-360-HEAD', title: '360 Review · Manager / Head', description: 'Form hasil kerja dan tanggung jawab untuk atasan langsung.', reviewers: ['Manajer'], assessmentFocus: 'Kinerja pekerjaan',
    sections: [section('sec-head', 'Hasil dan akuntabilitas', '', [{ ...question('q-head-rating', 'Pencapaian tanggung jawab peran', 'Nilai hasil dan konsistensi pelaksanaan peran.'), type: 'rating', required: true }, { ...question('q-head-example', 'Bukti pencapaian yang diamati'), type: 'text', required: true }])], status: 'Aktif', updatedAt: '2026-10-30',
  },
  {
    id: 'PF-DEMO-360-HR', title: '360 Review · HR', description: 'Form perilaku kerja dan kepatuhan proses.', reviewers: ['HR'], assessmentFocus: 'Perilaku kerja',
    sections: [section('sec-hr', 'Perilaku dan proses', '', [{ ...question('q-hr-rating', 'Konsistensi perilaku kerja', 'Nilai berdasarkan observasi dan bukti proses.'), type: 'rating', required: true }, { ...question('q-hr-example', 'Contoh perilaku atau tindak lanjut'), type: 'text', required: true }])], status: 'Aktif', updatedAt: '2026-10-30',
  },
  {
    id: 'PF-DEMO-360-BOD', title: '360 Review · BoD', description: 'Form dampak strategis dan kesiapan peran.', reviewers: ['Direksi'], assessmentFocus: 'Kinerja pekerjaan',
    sections: [section('sec-bod', 'Dampak dan kesiapan', '', [{ ...question('q-bod-rating', 'Dampak kontribusi terhadap prioritas perusahaan', 'Nilai dampak berdasarkan hasil yang tersedia.'), type: 'rating', required: true }, { ...question('q-bod-example', 'Dampak yang teramati'), type: 'text', required: true }])], status: 'Aktif', updatedAt: '2026-10-30',
  },
]

let nextId = 1
export const createPerformanceForm = (): PerformanceFormTemplate => ({
  id: `PF-${Date.now()}-${nextId++}`, title: '', description: '', assessmentFocus: '',
  sections: [section(`section-${Date.now()}-${nextId++}`, '', '', [{ ...question(`question-${Date.now()}-${nextId++}`, ''), type: 'text', required: true }])], status: 'Draft', updatedAt: new Date().toISOString().slice(0, 10),
})
