import type { AssessmentKpiRecord, KpiPeriodPlan, KpiTemplate, KpiTemplateIndicator, KpiTemplateSnapshot } from './types'

const indicator = (id: string, name: string, description: string, unit: string, direction: KpiTemplateIndicator['direction'], weight: number, evidenceGuidance: string): KpiTemplateIndicator => ({ id, name, description, unit, direction, weight, evidenceGuidance })

type IndicatorSeed = Omit<KpiTemplateIndicator, 'id'>
type FamilySeed = { key: string; label: string; description: string; indicators: IndicatorSeed[] }

const families: FamilySeed[] = [
  { key: 'SUPPORT', label: 'Customer Support Performance', description: 'Mutu layanan, efisiensi penyelesaian, dan pengalaman pelanggan.', indicators: [
    { name: 'Penyelesaian tiket sesuai SLA', description: 'Persentase tiket eligible yang selesai dalam batas SLA; hitung tiket sesuai SLA dibagi seluruh tiket eligible yang selesai.', unit: '%', direction: 'Lebih tinggi lebih baik', weight: 30, evidenceGuidance: 'Ekspor dashboard tiket dan konfigurasi SLA; cocokkan sampel timestamp.' },
    { name: 'Penyelesaian pada kontak pertama', description: 'Persentase kasus yang selesai tanpa tindak lanjut atau tiket dibuka kembali setelah interaksi pertama.', unit: '%', direction: 'Lebih tinggi lebih baik', weight: 25, evidenceGuidance: 'Riwayat tiket, catatan kontak, dan sampel kasus yang ditutup pada kontak pertama.' },
    { name: 'Kepuasan pelanggan', description: 'Rata-rata skor survei pelanggan setelah kasus ditutup dengan skala yang sama selama periode.', unit: 'skor', direction: 'Lebih tinggi lebih baik', weight: 25, evidenceGuidance: 'Ekspor survei yang terhubung ke tiket, termasuk skala dan jumlah respons.' },
    { name: 'Rata-rata waktu penyelesaian', description: 'Rata-rata jam kerja dari tiket dibuat hingga penyelesaian dikonfirmasi dengan aturan jeda yang konsisten.', unit: 'jam', direction: 'Lebih rendah lebih baik', weight: 20, evidenceGuidance: 'Timestamp sistem tiket, kalender jam kerja, dan aturan jeda SLA.' },
  ] },
  { key: 'ENGINEERING', label: 'Engineering', description: 'Keandalan implementasi, kualitas kode, dan ketepatan delivery teknis.', indicators: [
    { name: 'Penyelesaian pekerjaan terkomitmen', description: 'Persentase item kerja yang disetujui dan selesai memenuhi kriteria penerimaan pada periode.', unit: '%', direction: 'Lebih tinggi lebih baik', weight: 30, evidenceGuidance: 'Snapshot komitmen awal dan riwayat status pada project tracker.' },
    { name: 'Defect pascarilis', description: 'Jumlah defect terkonfirmasi yang terkait dengan perubahan yang dirilis selama jendela pemantauan.', unit: 'jumlah/unit', direction: 'Lebih rendah lebih baik', weight: 25, evidenceGuidance: 'Issue tracker, severity, tanggal rilis, dan hasil triase.' },
    { name: 'Keberhasilan tinjauan kode', description: 'Persentase pull request yang lolos kriteria review tanpa permintaan perubahan mayor berulang.', unit: '%', direction: 'Lebih tinggi lebih baik', weight: 25, evidenceGuidance: 'Riwayat pull request dan rubrik review kode yang berlaku.' },
    { name: 'Ketepatan dokumentasi teknis', description: 'Persentase perubahan yang memiliki dokumentasi implementasi dan operasional yang diperbarui.', unit: '%', direction: 'Lebih tinggi lebih baik', weight: 20, evidenceGuidance: 'Perubahan dokumentasi yang tertaut ke tiket atau pull request.' },
  ] },
  { key: 'PRODUCT', label: 'Product Management', description: 'Hasil roadmap, pemahaman pengguna, dan koordinasi pengembangan produk.', indicators: [
    { name: 'Milestone roadmap tepat waktu', description: 'Persentase milestone yang selesai sesuai tanggal terakhir yang disetujui.', unit: '%', direction: 'Lebih tinggi lebih baik', weight: 30, evidenceGuidance: 'Roadmap disetujui dan riwayat penyelesaian di tracker produk.' },
    { name: 'Adopsi fitur baru', description: 'Persentase pengguna sasaran yang menggunakan fitur sesuai definisi adopsi pada periode ukur.', unit: '%', direction: 'Lebih tinggi lebih baik', weight: 25, evidenceGuidance: 'Analitik produk dengan definisi cohort dan event yang terdokumentasi.' },
    { name: 'Temuan riset tervalidasi', description: 'Jumlah temuan pengguna unik yang didukung data dan ditinjau untuk keputusan produk.', unit: 'jumlah/unit', direction: 'Lebih tinggi lebih baik', weight: 20, evidenceGuidance: 'Repositori riset, catatan sesi, dan tautan keputusan yang terpengaruh.' },
    { name: 'Kepuasan stakeholder produk', description: 'Rata-rata skor stakeholder atas kejelasan prioritas dan kolaborasi produk menggunakan skala konsisten.', unit: 'skor', direction: 'Lebih tinggi lebih baik', weight: 25, evidenceGuidance: 'Hasil survei stakeholder beserta skala, responden, dan periode.' },
  ] },
  { key: 'DESIGN', label: 'UI/UX Design', description: 'Kualitas desain, kemudahan penggunaan, dan kesiapan handoff.', indicators: [
    { name: 'Milestone desain tepat waktu', description: 'Persentase milestone desain yang selesai pada atau sebelum tenggat yang disetujui.', unit: '%', direction: 'Lebih tinggi lebih baik', weight: 25, evidenceGuidance: 'Rencana milestone dan riwayat tanggal selesai pada project tracker.' },
    { name: 'Keberhasilan tugas usability', description: 'Persentase percobaan tugas valid yang diselesaikan peserta tanpa bantuan moderator.', unit: '%', direction: 'Lebih tinggi lebih baik', weight: 25, evidenceGuidance: 'Protokol uji, kriteria berhasil, data percobaan, dan catatan sesi.' },
    { name: 'Isu handoff desain', description: 'Jumlah isu terkonfirmasi yang memerlukan klarifikasi atau pengerjaan ulang akibat handoff tidak lengkap.', unit: 'jumlah/unit', direction: 'Lebih rendah lebih baik', weight: 20, evidenceGuidance: 'Tiket implementasi, file handoff, dan validasi penyebab bersama engineer.' },
    { name: 'Kepuasan stakeholder desain', description: 'Rata-rata skor stakeholder atas kualitas solusi desain dan proses kolaborasi pada skala konsisten.', unit: 'skor', direction: 'Lebih tinggi lebih baik', weight: 30, evidenceGuidance: 'Survei atau rubrik review yang mencantumkan responden, skala, dan periode.' },
  ] },
  { key: 'SALES', label: 'Sales & Account Management', description: 'Pencapaian sasaran komersial, kesehatan pipeline, dan pengelolaan akun.', indicators: [
    { name: 'Pencapaian target pendapatan', description: 'Pendapatan yang tercatat untuk portofolio dibagi target periode yang telah disetujui.', unit: '%', direction: 'Lebih tinggi lebih baik', weight: 35, evidenceGuidance: 'Laporan CRM dan finance yang direkonsiliasi terhadap target periode.' },
    { name: 'Konversi peluang berkualitas', description: 'Persentase peluang qualified yang menjadi won dibanding peluang qualified yang ditutup.', unit: '%', direction: 'Lebih tinggi lebih baik', weight: 25, evidenceGuidance: 'Ekspor CRM dengan kriteria qualified dan status peluang yang konsisten.' },
    { name: 'Akurasi proyeksi penjualan', description: 'Kedekatan proyeksi yang dikunci pada awal periode dengan nilai aktual yang tercatat.', unit: '%', direction: 'Lebih tinggi lebih baik', weight: 20, evidenceGuidance: 'Snapshot forecast dan laporan aktual untuk cohort periode yang sama.' },
    { name: 'Kepuasan pelanggan akun', description: 'Rata-rata skor umpan balik pelanggan pada akun yang dikelola dengan metode survei konsisten.', unit: 'skor', direction: 'Lebih tinggi lebih baik', weight: 20, evidenceGuidance: 'Hasil survei pelanggan yang ditautkan ke akun dan periode pengukuran.' },
  ] },
  { key: 'FINANCE', label: 'Finance & Accounting', description: 'Ketepatan rekonsiliasi, kepatuhan tenggat, dan kualitas dokumentasi keuangan.', indicators: [
    { name: 'Rekonsiliasi selesai tepat waktu', description: 'Persentase rekonsiliasi yang diselesaikan sesuai kalender tutup buku yang disetujui.', unit: '%', direction: 'Lebih tinggi lebih baik', weight: 30, evidenceGuidance: 'Checklist tutup buku, tanggal submit, dan persetujuan reviewer.' },
    { name: 'Akurasi rekonsiliasi', description: 'Persentase baris sampel yang cocok dengan sumber tanpa koreksi setelah review.', unit: '%', direction: 'Lebih tinggi lebih baik', weight: 30, evidenceGuidance: 'Kertas kerja rekonsiliasi dan hasil sampling kontrol.' },
    { name: 'Selisih belum terselesaikan', description: 'Jumlah selisih material yang belum memiliki penyelesaian terdokumentasi pada tenggat.', unit: 'jumlah/unit', direction: 'Lebih rendah lebih baik', weight: 20, evidenceGuidance: 'Daftar pengecualian, nilai materialitas, dan catatan tindak lanjut.' },
    { name: 'Kelengkapan bukti transaksi', description: 'Persentase transaksi sampel yang memiliki dokumen pendukung sesuai kebijakan.', unit: '%', direction: 'Lebih tinggi lebih baik', weight: 20, evidenceGuidance: 'Sampel transaksi dan tautan dokumen pada repositori keuangan.' },
  ] },
  { key: 'PEOPLE', label: 'People Operations', description: 'Kecepatan layanan HR, akurasi administrasi, dan pengalaman karyawan.', indicators: [
    { name: 'Permintaan karyawan sesuai SLA', description: 'Persentase permintaan eligible yang selesai dalam SLA layanan yang berlaku.', unit: '%', direction: 'Lebih tinggi lebih baik', weight: 30, evidenceGuidance: 'Ekspor service desk dan sampel timestamp terhadap matriks SLA.' },
    { name: 'Akurasi data karyawan', description: 'Persentase pembaruan data sampel yang benar dan lengkap setelah pemeriksaan.', unit: '%', direction: 'Lebih tinggi lebih baik', weight: 25, evidenceGuidance: 'Log perubahan HRIS dan hasil audit sampel yang disamarkan.' },
    { name: 'Waktu penyelesaian layanan HR', description: 'Rata-rata hari kerja dari permintaan diterima hingga penyelesaian dikonfirmasi.', unit: 'hari', direction: 'Lebih rendah lebih baik', weight: 20, evidenceGuidance: 'Timestamp service desk dan aturan jeda layanan.' },
    { name: 'Kepuasan layanan internal', description: 'Rata-rata skor pengguna internal setelah layanan selesai dengan skala survei tetap.', unit: 'skor', direction: 'Lebih tinggi lebih baik', weight: 25, evidenceGuidance: 'Ekspor survei, jumlah respons, dan periode pengumpulan.' },
  ] },
  { key: 'RECRUITMENT', label: 'Recruitment', description: 'Pemenuhan kebutuhan hiring, kecepatan seleksi, dan mutu pengalaman kandidat.', indicators: [
    { name: 'Posisi terisi terhadap rencana', description: 'Persentase requisition disetujui yang terisi dibanding rencana hiring yang ditugaskan.', unit: '%', direction: 'Lebih tinggi lebih baik', weight: 30, evidenceGuidance: 'Rencana hiring, persetujuan requisition, dan laporan ATS.' },
    { name: 'Waktu pengisian posisi', description: 'Rata-rata hari kalender dari persetujuan requisition sampai kandidat menerima penawaran.', unit: 'hari', direction: 'Lebih rendah lebih baik', weight: 25, evidenceGuidance: 'Tanggal requisition dan penerimaan penawaran pada ATS atau dokumen hiring.' },
    { name: 'Retensi karyawan baru 90 hari', description: 'Persentase cohort yang tetap bekerja pada hari ke-90 di antara yang mencapai masa observasi.', unit: '%', direction: 'Lebih tinggi lebih baik', weight: 25, evidenceGuidance: 'Tanggal mulai dan status kerja HRIS; keluarkan cohort yang belum mencapai 90 hari.' },
    { name: 'Kepuasan hiring manager', description: 'Rata-rata skor hiring manager terhadap shortlist, komunikasi, dan dukungan proses hiring.', unit: 'skor', direction: 'Lebih tinggi lebih baik', weight: 20, evidenceGuidance: 'Survei hiring manager yang ditautkan ke requisition beserta skala dan jumlah respons.' },
  ] },
  { key: 'TALENT', label: 'Talent Development', description: 'Pelaksanaan pembelajaran, relevansi materi, dan tindak lanjut pengembangan.', indicators: [
    { name: 'Program belajar terlaksana', description: 'Persentase program belajar yang selesai sesuai rencana dan memenuhi kriteria penyelenggaraan.', unit: '%', direction: 'Lebih tinggi lebih baik', weight: 25, evidenceGuidance: 'Kalender belajar, daftar hadir, materi, dan catatan penyelesaian.' },
    { name: 'Penyelesaian pelatihan peserta', description: 'Persentase peserta wajib yang menuntaskan pelatihan sebelum tenggat.', unit: '%', direction: 'Lebih tinggi lebih baik', weight: 25, evidenceGuidance: 'Laporan LMS dibanding daftar peserta dan tenggat yang disetujui.' },
    { name: 'Penerapan hasil belajar', description: 'Rata-rata skor evaluasi tindak lanjut terhadap penerapan kompetensi setelah program.', unit: 'skor', direction: 'Lebih tinggi lebih baik', weight: 25, evidenceGuidance: 'Rubrik evaluasi pascapelatihan dan respons atasan/peserta.' },
    { name: 'Waktu penyelesaian administrasi belajar', description: 'Rata-rata hari kerja untuk memproses pendaftaran, materi, dan bukti penyelesaian.', unit: 'hari', direction: 'Lebih rendah lebih baik', weight: 25, evidenceGuidance: 'Timestamp permintaan pada sistem pembelajaran dan sampel berkas.' },
  ] },
  { key: 'LEADERSHIP', label: 'People Leadership', description: 'Pengembangan anggota, kejelasan prioritas, dan penyelesaian komitmen tim.', indicators: [
    { name: 'Percakapan pengembangan terlaksana', description: 'Persentase anggota tim yang menerima percakapan pengembangan sesuai jadwal.', unit: '%', direction: 'Lebih tinggi lebih baik', weight: 25, evidenceGuidance: 'Kalender check-in dan catatan tindak lanjut tanpa isi pribadi sensitif.' },
    { name: 'Komitmen tim diselesaikan', description: 'Persentase sasaran tim yang selesai sesuai prioritas dan kriteria penerimaan.', unit: '%', direction: 'Lebih tinggi lebih baik', weight: 30, evidenceGuidance: 'Sasaran yang disetujui dan status tracker pada akhir periode.' },
    { name: 'Waktu tindak lanjut hambatan', description: 'Rata-rata hari kerja dari eskalasi hambatan sampai keputusan atau bantuan diberikan.', unit: 'hari', direction: 'Lebih rendah lebih baik', weight: 20, evidenceGuidance: 'Log eskalasi dan keputusan di project tracker atau catatan 1:1.' },
    { name: 'Kepuasan anggota tim', description: 'Rata-rata skor anggota tentang arahan, dukungan, dan komunikasi dengan skala konsisten.', unit: 'skor', direction: 'Lebih tinggi lebih baik', weight: 25, evidenceGuidance: 'Survei rahasia dengan jumlah respons, skala, dan periode.' },
  ] },
]

const templateVariants = ['Kinerja Individu', 'Tinjauan Kuartalan', 'Tinjauan Semesteran', 'Tinjauan Tahunan', 'Fokus Mutu dan Pengembangan']
const templateId = (familyKey: string, variant: number) => familyKey === 'SUPPORT' && variant === 0 ? 'KPI-TPL-CUSTOMER-SUPPORT-01' : `KPI-TPL-${familyKey}-${String(variant + 1).padStart(2, '0')}`

/** Current local demo library: exactly fifty reusable individual templates. */
export const initialKpiTemplates: KpiTemplate[] = families.flatMap((family) => templateVariants.map((variant, variantIndex) => {
  const id = templateId(family.key, variantIndex)
  const prefix = family.key === 'SUPPORT' && variantIndex === 0 ? 'CSP' : `${family.key}-${variantIndex + 1}`
  const indicators = family.indicators.map((item, index) => indicator(`${prefix}-${index + 1}`, item.name, item.description, item.unit, item.direction, item.weight, item.evidenceGuidance))
  return {
    id, name: id === 'KPI-TPL-CUSTOMER-SUPPORT-01' ? 'Customer Support Performance' : `${family.label} — ${variant}`, description: `${family.description} Fokus: ${variant.toLocaleLowerCase('id-ID')}.`, scope: 'Individu' as const,
    status: 'Aktif' as const, version: 1, updatedAt: '2026-11-06', versionHistory: [], indicators,
  }
}))

/** Resolve the intended job family embedded in the reusable catalog template names and IDs. */
export const getKpiTemplateJobFamily = (template: Pick<KpiTemplate, 'id' | 'name'>): string | undefined => families.find((family) => template.id.startsWith(`KPI-TPL-${family.key}-`) || template.name.startsWith(family.label))?.label

if (initialKpiTemplates.length !== 50 || new Set(initialKpiTemplates.map((template) => template.id)).size !== 50 || initialKpiTemplates.some((template) => template.scope !== 'Individu' || template.indicators.length < 3 || template.indicators.length > 5 || template.indicators.reduce((sum, item) => sum + item.weight, 0) !== 100)) {
  throw new Error('KPI demo seed must contain 50 unique individual templates with valid indicator weights.')
}

export const validateKpiTemplate = (template: KpiTemplate) => {
  const errors: string[] = []
  if (!template.name.trim()) errors.push('Isi nama template KPI.')
  if (!template.indicators.length) errors.push('Tambahkan minimal satu indikator KPI.')
  template.indicators.forEach((item, index) => {
    const label = item.name.trim() || `Indikator ${index + 1}`
    if (!item.name.trim()) errors.push(`${label}: isi nama indikator.`)
    if (!item.description.trim()) errors.push(`${label}: isi deskripsi indikator KPI.`)
    if (!item.unit.trim()) errors.push(`${label}: isi unit pengukuran.`)
    if (!Number.isInteger(item.weight) || item.weight <= 0 || item.weight > 100) errors.push(`${label}: bobot harus bilangan bulat antara 1% dan 100%.`)
    const thresholds = item.valueHandling === 'threshold' ? item.thresholds ?? [] : []
    if (item.valueHandling === 'threshold' && !thresholds.length) errors.push(`${label}: tambahkan minimal satu ambang indikator.`)
    thresholds.forEach((threshold, thresholdIndex) => {
      const thresholdLabel = `${label}: ambang ${thresholdIndex + 1}`
      const values = [threshold.minimum.trim(), threshold.maximum.trim(), threshold.value.trim()]
      if (!values.every((entry) => entry !== '' && Number.isFinite(Number(entry)))) errors.push(`${thresholdLabel}: minimum, maksimum, dan Nilai harus berupa angka.`)
      else if (Number(threshold.minimum) > Number(threshold.maximum)) errors.push(`${thresholdLabel}: minimum tidak boleh lebih besar dari maksimum.`)
    })
    thresholds.forEach((threshold, thresholdIndex) => {
      if (!threshold.minimum.trim() || !threshold.maximum.trim()) return
      const minimum = Number(threshold.minimum)
      const maximum = Number(threshold.maximum)
      if (!Number.isFinite(minimum) || !Number.isFinite(maximum) || minimum > maximum) return
      const overlaps = thresholds.slice(thresholdIndex + 1).some((other) => {
        const otherMinimum = Number(other.minimum)
        const otherMaximum = Number(other.maximum)
        return Number.isFinite(otherMinimum) && Number.isFinite(otherMaximum) && otherMinimum <= otherMaximum && minimum <= otherMaximum && maximum >= otherMinimum
      })
      if (overlaps) errors.push(`${label}: rentang ambang tidak boleh saling tumpang tindih.`)
    })
  })
  const total = template.indicators.reduce((sum, item) => sum + (Number.isFinite(item.weight) ? item.weight : 0), 0)
  if (template.indicators.length && total !== 100) errors.push(`Total bobot indikator harus tepat 100% (saat ini ${total}%).`)
  return errors
}

export const cloneKpiTemplate = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T
export const snapshotKpiTemplate = (template: KpiTemplate): KpiTemplateSnapshot => ({ version: template.version, name: template.name, description: template.description, scope: template.scope, indicators: cloneKpiTemplate(template.indicators) })

export const createKpiIndicator = (): KpiTemplateIndicator => ({
  id: `KPI-IND-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, name: '', description: '', unit: '%',
  direction: 'Lebih tinggi lebih baik', weight: 0, evidenceGuidance: '', valueHandling: 'direct', thresholds: [],
})

export const resolveKpiIndicatorValue = (indicator: Pick<KpiTemplateIndicator, 'valueHandling' | 'thresholds'>, enteredValue: number): number | undefined => {
  if (!Number.isFinite(enteredValue)) return undefined
  if (indicator.valueHandling !== 'threshold') return enteredValue
  const match = (indicator.thresholds ?? []).find((threshold) => {
    const minimum = Number(threshold.minimum)
    const maximum = Number(threshold.maximum)
    return Number.isFinite(minimum) && Number.isFinite(maximum) && minimum <= maximum && enteredValue >= minimum && enteredValue <= maximum
  })
  if (!match || !match.value.trim() || !Number.isFinite(Number(match.value))) return undefined
  return Number(match.value)
}

export const createKpiTemplate = (scope: KpiTemplate['scope'] = 'Individu'): KpiTemplate => ({
  id: `KPI-TPL-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`, name: '', description: '', scope,
  status: 'Draft', version: 1, updatedAt: new Date().toISOString().slice(0, 10), versionHistory: [], indicators: [],
})

export const findKpiPeriodPlan = (plans: KpiPeriodPlan[], templateId: string, scope: KpiTemplate['scope'], targetId: string, start: string, end: string) => plans.find((plan) => plan.templateId === templateId && plan.scope === scope && plan.targetId === targetId && plan.periodStartDate <= end && plan.periodEndDate >= start)

export const makeKpiBackfillRecords = (template: Pick<KpiTemplate, 'id' | 'scope' | 'indicators'>, targetId: string, start: string, end: string): AssessmentKpiRecord[] => template.indicators.map((item) => ({
  id: `KPI-PLAN-${Date.now()}-${item.id}-${targetId}`, templateId: template.id, indicatorId: item.id, employeeId: targetId, targetId, targetScope: template.scope,
  contractId: `PLAN-${targetId}-${start}-${end}`, contractPeriodLabel: 'Rencana KPI · target periode demo', contractStartDate: start, contractEndDate: end,
  actualsPeriodStart: start, actualsPeriodEnd: end, name: item.name, description: item.description, unit: item.unit, direction: item.direction,
  weight: item.weight, evidence: '', verificationGuidance: item.evidenceGuidance, verificationStatus: 'Menunggu verifikasi', enteredDuringAssessment: true,
  targetSource: 'Backfill saat setup', auditTrail: [{ actor: 'HR Demo', action: 'Target KPI ditetapkan untuk periode penilaian', occurredAt: new Date().toISOString() }],
}))

export const loadKpiTemplatePeriodRecords = (template: Pick<KpiTemplate, 'id' | 'scope' | 'indicators'>, targetId: string, start: string, end: string, plan?: KpiPeriodPlan): AssessmentKpiRecord[] => {
  const backfills = makeKpiBackfillRecords(template, targetId, start, end)
  return template.indicators.map((item) => {
    const planned = plan?.records.find((record) => record.indicatorId === item.id)
    if (!planned) return backfills.find((record) => record.indicatorId === item.id)!
    const record = { ...cloneKpiTemplate(planned), templateId: template.id, indicatorId: item.id, targetId, targetScope: template.scope, name: item.name, description: item.description, unit: item.unit, direction: item.direction, weight: item.weight, targetSource: 'Rencana KPI' as const }
    if (record.actualsPeriodStart !== start || record.actualsPeriodEnd !== end) {
      record.actualValue = undefined; record.verifiedActualValue = undefined; record.evidence = ''; record.verificationStatus = 'Menunggu verifikasi'; record.verifier = ''; record.verificationNote = ''
    }
    return record
  })
}
