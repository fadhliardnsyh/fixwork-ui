export type QuestionnaireType = 'Psychotest' | 'LMS' | 'Performance'
export type QuestionnaireStatus = 'Draft' | 'Aktif' | 'Diarsipkan'
export type QuestionnaireRecord = {
  id: string
  name: string
  type: QuestionnaireType
  description: string
  status: QuestionnaireStatus
  questionCount: number
  updatedAt: string
  assessmentFocus?: string
  isDemo?: true
}

type DemoSeed = [name: string, description: string, questionCount: number, status: QuestionnaireStatus, updatedAt: string]
const psychotest: DemoSeed[] = [
  ['Penalaran Numerik Dasar', 'Mengukur ketelitian membaca data, pola angka, dan perhitungan sederhana untuk kebutuhan administrasi.', 24, 'Aktif', '2026-10-21'],
  ['Logika dan Pola Abstrak', 'Latihan penalaran visual melalui urutan bentuk, hubungan simbol, dan pola yang berubah.', 30, 'Aktif', '2026-10-18'],
  ['Pemahaman Verbal Kerja', 'Menilai pemahaman instruksi, makna kalimat, dan kesimpulan dari bacaan singkat.', 22, 'Draft', '2026-10-14'],
  ['Konsentrasi dan Ketelitian Data', 'Mengukur fokus saat mencocokkan kode, angka, dan informasi yang mirip.', 28, 'Aktif', '2026-10-10'],
  ['Penalaran Analitis', 'Soal hubungan sebab akibat dan pemecahan masalah dalam situasi kerja sehari-hari.', 26, 'Diarsipkan', '2026-10-03'],
  ['Kemampuan Spasial', 'Menguji kemampuan membayangkan rotasi, susunan, dan perubahan bentuk dua dimensi.', 20, 'Aktif', '2026-09-28'],
  ['Akurasi Administrasi', 'Simulasi pemeriksaan formulir dan pencatatan untuk menemukan kesalahan yang terlewat.', 18, 'Draft', '2026-09-24'],
  ['Berpikir Kritis untuk Operasional', 'Mengukur cara memilah fakta, mengenali asumsi, dan menentukan keputusan logis.', 25, 'Aktif', '2026-09-19'],
  ['Pemecahan Masalah Berurutan', 'Menilai kemampuan menyusun langkah kerja berdasarkan aturan dan batasan sederhana.', 21, 'Aktif', '2026-09-13'],
  ['Memori Instruksi', 'Menguji daya ingat terhadap beberapa instruksi dan detail yang perlu dijalankan berurutan.', 16, 'Diarsipkan', '2026-09-08'],
  ['Numerik untuk Staf Gudang', 'Perhitungan stok, selisih jumlah, dan pembacaan tabel inventaris.', 27, 'Aktif', '2026-09-02'],
  ['Logika Situasional', 'Penalaran singkat untuk menentukan respons paling tepat dari informasi yang tersedia.', 19, 'Draft', '2026-08-27'],
  ['Kecepatan dan Akurasi Entri', 'Kombinasi pencocokan karakter dan pemeriksaan entri pada batas waktu yang wajar.', 32, 'Aktif', '2026-08-20'],
  ['Pemahaman Instruksi Lapangan', 'Menilai kemampuan mengikuti arahan kerja, simbol keselamatan, dan urutan tindakan.', 23, 'Aktif', '2026-08-14'],
  ['Pola Huruf dan Simbol', 'Mengenali aturan dalam deret huruf serta simbol untuk melihat ketajaman pola.', 20, 'Diarsipkan', '2026-08-08'],
  ['Penalaran Deduktif', 'Menarik kesimpulan yang tepat dari beberapa informasi dan aturan yang diberikan.', 29, 'Aktif', '2026-08-02'],
  ['Fokus Visual', 'Mengukur konsistensi perhatian saat membandingkan baris simbol dan menemukan perbedaan.', 17, 'Draft', '2026-07-26'],
]
const lms: DemoSeed[] = [
  ['Orientasi Budaya Kerja', 'Pemeriksaan pemahaman nilai kerja, kebiasaan kolaborasi, dan kanal komunikasi internal.', 12, 'Aktif', '2026-10-22'],
  ['Keselamatan Kerja Dasar', 'Materi dan evaluasi singkat mengenai APD, identifikasi bahaya, dan pelaporan insiden.', 15, 'Aktif', '2026-10-19'],
  ['Layanan Pelanggan yang Responsif', 'Skenario menyapa pelanggan, menggali kebutuhan, dan menindaklanjuti keluhan.', 14, 'Draft', '2026-10-15'],
  ['Keamanan Informasi Karyawan', 'Pemahaman pengelolaan kata sandi, data pribadi, dan tautan mencurigakan.', 10, 'Aktif', '2026-10-11'],
  ['Standar Layanan Operasional', 'Ulasan langkah layanan harian dan standar mutu pada titik operasional.', 18, 'Aktif', '2026-10-05'],
  ['Etika Komunikasi Digital', 'Panduan komunikasi profesional, penggunaan grup kerja, dan perlindungan informasi.', 11, 'Diarsipkan', '2026-09-29'],
  ['Pencegahan Kebakaran di Tempat Kerja', 'Mengenali sumber risiko, jalur evakuasi, dan tindakan awal keadaan darurat.', 13, 'Aktif', '2026-09-23'],
  ['Penanganan Barang dan Inventaris', 'Kuis tentang pencatatan pergerakan barang, label, dan pemeriksaan kondisi.', 16, 'Draft', '2026-09-18'],
  ['Penggunaan Sistem Absensi', 'Pengenalan proses masuk kerja, koreksi data, dan pengajuan ketidakhadiran.', 9, 'Aktif', '2026-09-12'],
  ['Privasi dan Data Pelanggan', 'Praktik menjaga informasi pelanggan saat melayani dan mencatat permintaan.', 14, 'Aktif', '2026-09-06'],
  ['Prosedur Serah Terima Shift', 'Daftar periksa informasi penting agar pergantian shift berjalan rapi.', 12, 'Diarsipkan', '2026-08-31'],
  ['Dasar Pencegahan Fraud', 'Mengenali konflik kepentingan, transaksi tidak wajar, dan jalur pelaporan.', 17, 'Aktif', '2026-08-25'],
  ['Komunikasi Aman di Lapangan', 'Latihan membaca instruksi radio dan melakukan konfirmasi pesan penting.', 10, 'Draft', '2026-08-18'],
  ['Pengelolaan Waktu dan Prioritas', 'Pengenalan cara menyusun prioritas tugas dan memberi kabar saat ada kendala.', 8, 'Aktif', '2026-08-12'],
  ['Kualitas Pencatatan Operasional', 'Memeriksa kelengkapan catatan kerja dan konsistensi informasi harian.', 13, 'Aktif', '2026-08-06'],
  ['Tanggap Darurat dan Evakuasi', 'Simulasi pemahaman peran, titik kumpul, dan komunikasi saat keadaan darurat.', 15, 'Diarsipkan', '2026-07-30'],
  ['Kolaborasi Lintas Tim', 'Materi singkat tentang koordinasi, penyelesaian hambatan, dan berbagi konteks.', 11, 'Aktif', '2026-07-24'],
]
type PerformanceSeed = [name: string, description: string, questionCount: number, status: QuestionnaireStatus, updatedAt: string, focus: string]
const performance: PerformanceSeed[] = [
  ['Evaluasi Perilaku Kerja Harian', 'Template untuk menilai konsistensi disiplin, tanggung jawab, dan sikap profesional.', 10, 'Aktif', '2026-10-20', 'Perilaku kerja'],
  ['Kualitas Hasil Pekerjaan', 'Formulir untuk meninjau akurasi, kerapian, dan kesesuaian hasil dengan standar.', 8, 'Draft', '2026-10-16', 'Kinerja pekerjaan'],
  ['Kompetensi Komunikasi dan Kolaborasi', 'Pertanyaan mengenai kejelasan komunikasi, mendengar aktif, dan kerja sama tim.', 12, 'Aktif', '2026-10-12', 'Kompetensi'],
  ['Pencapaian Sasaran Operasional', 'Template untuk mengulas target kerja dan kontribusi pada hasil unit.', 9, 'Aktif', '2026-10-07', 'Pencapaian KPI atau sasaran'],
  ['Penerapan Nilai Perusahaan', 'Meninjau contoh perilaku yang mencerminkan integritas, kepedulian, dan orientasi layanan.', 11, 'Diarsipkan', '2026-10-01', 'Nilai perusahaan'],
  ['Kepemimpinan Tim dan Coaching', 'Formulir evaluasi pemberian arahan, dukungan pengembangan, dan pengambilan keputusan.', 13, 'Aktif', '2026-09-25', 'Kepemimpinan'],
  ['Inisiatif Perbaikan Proses', 'Menilai kemampuan mengenali hambatan dan mengusulkan penyempurnaan alur kerja.', 7, 'Draft', '2026-09-20', 'Kinerja pekerjaan'],
  ['Kompetensi Pemecahan Masalah', 'Panduan penilaian analisis masalah, penggunaan data, dan tindak lanjut solusi.', 10, 'Aktif', '2026-09-14', 'Kompetensi'],
  ['Orientasi pada Pelanggan', 'Meninjau empati, kecepatan respons, dan kualitas penyelesaian kebutuhan pelanggan.', 9, 'Aktif', '2026-09-09', 'Perilaku kerja'],
  ['Konsistensi Target Mutu', 'Template untuk mengevaluasi ketepatan prosedur serta kestabilan mutu hasil kerja.', 8, 'Diarsipkan', '2026-09-03', 'Pencapaian KPI atau sasaran'],
  ['Kolaborasi Lintas Fungsi', 'Menilai keterbukaan berbagi informasi dan kontribusi pada pekerjaan lintas tim.', 12, 'Aktif', '2026-08-28', 'Kompetensi'],
  ['Akuntabilitas dan Kepemilikan Tugas', 'Pertanyaan tentang tindak lanjut komitmen, transparansi progres, dan tanggung jawab.', 7, 'Draft', '2026-08-22', 'Nilai perusahaan'],
  ['Pengembangan Anggota Tim', 'Meninjau dukungan belajar, umpan balik, dan delegasi yang jelas.', 10, 'Aktif', '2026-08-16', 'Kepemimpinan'],
  ['Efektivitas Pelaksanaan Tugas', 'Formulir untuk menilai prioritas, ketepatan penyelesaian, dan pemanfaatan sumber daya.', 9, 'Aktif', '2026-08-10', 'Kinerja pekerjaan'],
  ['Kontribusi pada Sasaran Layanan', 'Menghubungkan kualitas layanan harian dengan indikator hasil unit.', 11, 'Diarsipkan', '2026-08-04', 'Pencapaian KPI atau sasaran'],
  ['Fokus Penilaian Kustom: Adaptasi', 'Template untuk mengulas adaptasi pada perubahan proses dan kebutuhan kerja baru.', 6, 'Aktif', '2026-07-28', 'Lainnya: Adaptasi'],
]

export const questionnaireDemoData: QuestionnaireRecord[] = [
  ...psychotest.map(([name, description, questionCount, status, updatedAt], index) => ({ id: `demo-psych-${String(index + 1).padStart(3, '0')}`, name, type: 'Psychotest' as const, description, questionCount, status, updatedAt, isDemo: true as const })),
  ...lms.map(([name, description, questionCount, status, updatedAt], index) => ({ id: `demo-lms-${String(index + 1).padStart(3, '0')}`, name, type: 'LMS' as const, description, questionCount, status, updatedAt, isDemo: true as const })),
  ...performance.map(([name, description, questionCount, status, updatedAt, assessmentFocus], index) => ({ id: `demo-performance-${String(index + 1).padStart(3, '0')}`, name, type: 'Performance' as const, description, questionCount, status, updatedAt, assessmentFocus, isDemo: true as const })),
]
