export type IssuedPurchaseOrderStatus = 'Draft' | 'In Approval' | 'Pending Vendor Response' | 'Vendor Revision' | 'Pending Client Confirmation' | 'Agreed' | 'Closed' | 'Canceled'
export const issuedPurchaseOrderStatuses: IssuedPurchaseOrderStatus[] = ['Draft', 'In Approval', 'Pending Vendor Response', 'Vendor Revision', 'Pending Client Confirmation', 'Agreed', 'Closed', 'Canceled']

export type IssuedPurchaseOrderActivity = {
  id: string
  poId?: string
  label: string
  actor: string
  actorRole: 'Client' | 'Vendor' | 'Sistem'
  occurredAt: string
  note?: string
}

export type IssuedPurchaseOrderChange = {
  id: string
  poId?: string
  field: string
  before: string
  after: string
  actor: string
  occurredAt: string
}

export type VendorPORevisionRequest = { id: string; requestedChange: string; note: string; actor: string; occurredAt: string; decision?: 'Accepted' | 'Rejected'; decidedBy?: string; decidedAt?: string }
export type POFulfillmentHistory = { id: string; poId?: string; label: string; actor: string; occurredAt: string; note?: string; previousDate?: string; newDate?: string }
export type POFulfillment = { id: string; poId?: string; candidateId?: number; employeeName: string; position: string; contract: string; vendorNip: string; plannedStartDate: string; startedAt?: string; canceledAt?: string; reporter?: string; note?: string; history?: POFulfillmentHistory[] }
export type POAttendanceEvidence = { photoUrl?: string; locationName?: string; geofenceStatus?: 'inside' | 'outside' | 'unknown'; fullAddress?: string; mapsUrl?: string; status?: string }
export type POAttendanceHistoryItem = { id: string; action: 'confirmed' | 'correction-requested'; note?: string; actor: string; occurredAt: string }
export type POAttendance = { id: string; poId?: string; fulfillmentId: string; employeeName: string; date: string; checkIn?: string; checkOut?: string; checkInEvidence?: POAttendanceEvidence; checkOutEvidence?: POAttendanceEvidence; confirmationStatus?: 'Belum Dikonfirmasi' | 'Terkonfirmasi' | 'Perlu Koreksi'; attendanceHistory?: POAttendanceHistoryItem[]; durationMinutes?: number; overtimeMinutes?: number; method?: string; status: string }
export type POGoodsReceipt = { id: string; poId?: string; number: string; period: string; startDate?: string; endDate?: string; attendanceCount: number; status: string; occurredAt?: string; submittedAt?: string; submittedBy?: string; /** Attendance records included in this GR, used to prevent duplicate submission. */ attendanceIds?: string[] }
export type POContextRole = 'Client' | 'Vendor'

export function isDraftGoodsReceipt(status: string) { return ['draft', 'draf'].includes(status.toLocaleLowerCase('id-ID')) }
export function isIssuedGoodsReceipt(status: string) { return status.toLocaleLowerCase('id-ID') === 'gr terbit' }
export function getGoodsReceiptsForRole(receipts: POGoodsReceipt[], role: POContextRole) {
  return receipts.filter((receipt) => role === 'Client' ? isIssuedGoodsReceipt(receipt.status) : isDraftGoodsReceipt(receipt.status) || isIssuedGoodsReceipt(receipt.status))
}
export type IssuedPOAllocation = { poId?: string; rowId: string; fpkNumber: string; startDate: string; position: string; contract: string; requestedQuota: number; approvedQuota: number; reservedQuota: number; availableQuota: number; quota: number }

export type IssuedPurchaseOrder = {
  /** Stable record identity used by detail routes and related demo data. */
  id?: string
  number: string
  client?: string
  vendor: string
  area: string
  quota: number
  requiredDate: string
  committedDate?: string
  status: IssuedPurchaseOrderStatus
  /** Demo-only lifecycle context; real workflows should provide actor and audit records. */
  statusContext?: string
  /** Session-only activity records for this local demo. */
  activities?: IssuedPurchaseOrderActivity[]
  /** Session-only field changes captured when an edited revision is resubmitted. */
  changes?: IssuedPurchaseOrderChange[]
  /** Saved Client revision request; retained while the PO is corrected and resubmitted. */
  revisionNote?: string
  /** Demo-only fields because the source project has no PO create API/model. */
  erpNumber?: string
  allocations?: IssuedPOAllocation[]
  /** Records are populated by fulfillment workflows; omitted records remain visibly unavailable. */
  fulfillments?: POFulfillment[]
  attendance?: POAttendance[]
  goodsReceipts?: POGoodsReceipt[]
  vendorRevisionRequests?: VendorPORevisionRequest[]
}

export function getIssuedPORevisionNote(order: IssuedPurchaseOrder) {
  if (order.revisionNote?.trim()) return order.revisionNote.trim()
  const marker = 'Catatan revisi:'
  const context = order.statusContext ?? ''
  const start = context.indexOf(marker)
  return start < 0 ? '' : context.slice(start + marker.length).trim()
}

export function isIssuedPOInRevision(order: IssuedPurchaseOrder) {
  return order.status === 'Draft' && Boolean(getIssuedPORevisionNote(order))
}

export function getLatestVendorRevision(order: IssuedPurchaseOrder) {
  return order.vendorRevisionRequests?.[order.vendorRevisionRequests.length - 1]
}

// Seed records are isolated to Penerbitan PO for local demonstration only.
const originalIssuedPurchaseOrderSeed: IssuedPurchaseOrder[] = [
  // Header PO demo. Detail terhubung lewat id pada issuedPurchaseOrderRecordSeed.
  {
    id: 'po-2026-10-00001',
    number: 'PO/2026/10/00001',
    client: 'Treffix',
    vendor: 'PT. Cahaya Mitra Abadi',
    area: 'Operating Point Bandung',
    quota: 10,
    requiredDate: '2026-10-21',
    committedDate: '2026-10-21',
    status: 'Agreed',
    erpNumber: 'ERP/2026/10/00001',
  },
  { number: 'PO/2026/10/00118', vendor: 'PT. Cahaya Mitra Abadi', area: 'Branch Bandung', quota: 5, requiredDate: '2026-11-21', status: 'In Approval', statusContext: 'Menunggu Alta Gibran' },
  { number: 'PO/2026/10/00117', vendor: 'PT. Sumber Daya Indah', area: 'Branch Bogor', quota: 7, requiredDate: '2026-11-21', status: 'In Approval', statusContext: 'Menunggu Alta Gibran' },
  { number: 'PO/2026/10/00116', vendor: 'PT. Cahaya Mitra Abadi', area: 'Branch Cikokol', quota: 12, requiredDate: '2026-11-21', committedDate: '2026-11-21', status: 'Agreed', erpNumber: 'ERP/2026/10/00116' },
  { number: 'PO/2026/10/00115', vendor: 'PT. Bangun Negara Bersama', area: 'Branch Bandung', quota: 3, requiredDate: '2026-11-21', status: 'Draft' },
  { number: 'PO/2026/10/00114', vendor: 'PT. Bangun Negara Bersama', area: 'Branch Sukabumi', quota: 25, requiredDate: '2026-11-21', status: 'Canceled', statusContext: 'Ditolak Vendor · alokasi dibuka kembali' },
  { number: 'PO/2026/10/00113', vendor: 'PT. Cahaya Mitra Abadi', area: 'Branch Banten', quota: 17, requiredDate: '2026-11-21', status: 'Canceled', statusContext: 'Ditolak Client · alokasi dibuka kembali' },
  { number: 'PO/2026/10/00112', vendor: 'PT. Sumber Daya Indah', area: 'Branch Bekasi', quota: 9, requiredDate: '2026-11-21', status: 'Canceled' },
  { number: 'PO/2026/10/00111', vendor: 'PT. Cahaya Mitra Abadi', area: 'Branch Depok', quota: 2, requiredDate: '2026-11-21', committedDate: '2026-11-21', status: 'Agreed', erpNumber: 'ERP/2026/10/00111' },
  { number: 'PO/2026/10/00110', vendor: 'PT. Bangun Negara Bersama', area: 'Branch Bandung', quota: 14, requiredDate: '2026-10-10', committedDate: '2026-10-08', status: 'Closed', erpNumber: 'ERP/2026/10/00110' },
  { number: 'PO/2026/10/00109', vendor: 'PT. Sumber Daya Indah', area: 'Branch Bogor', quota: 6, requiredDate: '2026-11-21', status: 'Canceled' },
  { number: 'PO/2026/10/00108', vendor: 'PT. Cahaya Mitra Abadi', area: 'Branch Cikokol', quota: 11, requiredDate: '2026-11-21', status: 'Draft' },
  { number: 'PO/2026/10/00107', vendor: 'PT. Bangun Negara Bersama', area: 'Branch Sukabumi', quota: 8, requiredDate: '2026-11-21', status: 'Pending Vendor Response' },
  { number: 'PO/2026/10/00106', vendor: 'PT. Cahaya Mitra Abadi', area: 'Branch Bandung', quota: 4, requiredDate: '2026-11-21', status: 'Pending Client Confirmation' },
]

const additionalStatusSeed: IssuedPurchaseOrderStatus[] = [
  'Draft', 'Draft', 'Draft',
  'In Approval', 'In Approval', 'In Approval', 'In Approval', 'In Approval',
  'Pending Vendor Response', 'Pending Vendor Response', 'Pending Vendor Response', 'Pending Vendor Response', 'Pending Vendor Response', 'Pending Vendor Response', 'Pending Vendor Response',
  'Vendor Revision', 'Vendor Revision', 'Vendor Revision', 'Vendor Revision', 'Vendor Revision',
  'Pending Client Confirmation', 'Pending Client Confirmation', 'Pending Client Confirmation',
  'Agreed', 'Agreed', 'Agreed', 'Agreed', 'Agreed', 'Agreed', 'Agreed',
  'Closed', 'Closed', 'Closed', 'Closed', 'Closed',
  'Canceled',
]

function addDays(isoDate: string, offset: number) {
  const date = new Date(`${isoDate}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + offset)
  return date.toISOString().slice(0, 10)
}

function createAdditionalPurchaseOrders(): IssuedPurchaseOrder[] {
  const vendors = ['PT. Cahaya Mitra Abadi', 'PT. Sumber Daya Indah', 'PT. Bangun Negara Bersama', 'PT. Karya Logistik Nusantara', 'PT. Mitra Tenaga Prima']
  const areas = ['Operating Point Bandung', 'Branch Bogor', 'Branch Cikokol', 'Branch Bekasi', 'Branch Depok', 'Branch Surabaya', 'Branch Semarang', 'Branch Tangerang']
  return additionalStatusSeed.map((status, index) => {
    const sequence = 119 + index
    const key = String(sequence).padStart(5, '0')
    const isCommitted = status === 'Agreed' || status === 'Closed'
    const requiredDate = isCommitted
      ? addDays('2026-10-03', (index * 3) % 23)
      : addDays('2026-11-03', (index * 5) % 48)
    const committedDate = isCommitted ? addDays(requiredDate, -2) : undefined
    const approver = ['Alta Gibran', 'Nadia Putri', 'Raka Prasetyo', 'Sinta Maharani'][index % 4]
    return {
      id: `po-2026-10-${key}`,
      number: `PO/2026/10/${key}`,
      client: 'Treffix',
      vendor: vendors[index % vendors.length],
      area: areas[(index * 3) % areas.length],
      quota: 4 + ((index * 7) % 22),
      requiredDate,
      ...(committedDate ? { committedDate } : {}),
      status,
      ...(status === 'In Approval' ? { statusContext: `Menunggu ${approver}` } : {}),
      ...(status === 'Pending Vendor Response' ? { statusContext: 'Menunggu persetujuan Vendor' } : {}),
      ...(status === 'Vendor Revision' ? { statusContext: 'Menunggu peninjauan Klien' } : {}),
      ...(status === 'Pending Client Confirmation' ? { statusContext: 'Menunggu konfirmasi komitmen dari Klien' } : {}),
      ...(status === 'Canceled' ? { statusContext: 'Dibatalkan sebelum komitmen oleh Client' } : {}),
      ...(isCommitted ? { erpNumber: `ERP/2026/10/${key}` } : {}),
    }
  })
}

const allocationProgressExamples: Record<string, { required: number; allocated: number; revisionNote?: string }> = {
  'PO/2026/10/00115': { required: 10, allocated: 0 },
  'PO/2026/10/00118': { required: 10, allocated: 2 },
  'PO/2026/10/00108': { required: 10, allocated: 4, revisionNote: 'Contoh PO yang sedang diperbaiki setelah menerima catatan revisi.' },
  'PO/2026/10/00107': { required: 10, allocated: 7 },
  'PO/2026/10/00106': { required: 10, allocated: 9 },
  'PO/2026/10/00110': { required: 10, allocated: 10 },
  'PO/2026/10/00114': { required: 10, allocated: 4 },
  'PO/2026/10/00134': { required: 10, allocated: 7 },
}

/** Stable local demo dataset: original records plus 36 lifecycle examples (50 total). */
export const issuedPurchaseOrderSeed: IssuedPurchaseOrder[] = [
  ...originalIssuedPurchaseOrderSeed,
  ...createAdditionalPurchaseOrders(),
].map((order) => {
  const example = allocationProgressExamples[order.number]
  return example ? { ...order, quota: example.required, ...(example.revisionNote ? { revisionNote: example.revisionNote } : {}) } : order
})

/** Demo detail records are keyed by the selected PO's stable ID, just like API child records. */
export type IssuedPODetailRecordSeed = {
  poId: string
  allocations: IssuedPOAllocation[]
  activities: IssuedPurchaseOrderActivity[]
  fulfillments: POFulfillment[]
  attendance: POAttendance[]
  goodsReceipts: POGoodsReceipt[]
  vendorRevisionRequests?: VendorPORevisionRequest[]
}

const activeDemoPOId = 'po-2026-10-00001'
const activePurchaseOrderRecordSeed: IssuedPODetailRecordSeed[] = [
  {
    poId: activeDemoPOId,
    allocations: [
      { poId: activeDemoPOId, rowId: 'po-00001-driver', fpkNumber: 'FPK-26100152', startDate: '2026-10-21', position: 'Driver', contract: 'PKWT · Staff', requestedQuota: 5, approvedQuota: 5, reservedQuota: 5, availableQuota: 0, quota: 5 },
      { poId: activeDemoPOId, rowId: 'po-00001-warehouse', fpkNumber: 'FPK-26100160', startDate: '2026-10-24', position: 'Warehouse Operator', contract: 'PKWT · Staff', requestedQuota: 8, approvedQuota: 6, reservedQuota: 5, availableQuota: 1, quota: 5 },
    ],
    activities: [
      { poId: activeDemoPOId, id: 'po-00001-created', label: 'PO dibuat', actor: 'Treffix', actorRole: 'Client', occurredAt: '2026-10-19T08:00:00+07:00' },
      { poId: activeDemoPOId, id: 'po-00001-approved', label: 'PO disetujui', actor: 'Treffix', actorRole: 'Client', occurredAt: '2026-10-19T09:15:00+07:00' },
      { poId: activeDemoPOId, id: 'po-00001-vendor-approved', label: 'PO disetujui oleh Vendor', actor: 'PT. Cahaya Mitra Abadi', actorRole: 'Vendor', occurredAt: '2026-10-20T10:30:00+07:00' },
      { poId: activeDemoPOId, id: 'po-00001-activated', label: 'PO aktif', actor: 'Sistem', actorRole: 'Sistem', occurredAt: '2026-10-20T10:30:01+07:00' },
    ],
    fulfillments: [
      { poId: activeDemoPOId, id: 'ful-00001-01', candidateId: 9001, employeeName: 'Alta Waluyo', position: 'Driver', contract: 'PKWT · Staff', vendorNip: '3273010101900001', plannedStartDate: '2026-10-21' },
      { poId: activeDemoPOId, id: 'ful-00001-02', candidateId: 9002, employeeName: 'Iqbal Zaenudin', position: 'Warehouse Operator', contract: 'PKWT · Staff', vendorNip: '3273010202900002', plannedStartDate: '2026-10-24' },
      { poId: activeDemoPOId, id: 'ful-00001-03', candidateId: 9003, employeeName: 'Rizky Firmansyah', position: 'Driver', contract: 'PKWT · Staff', vendorNip: '3273010303900003', plannedStartDate: '2026-10-21' },
      { poId: activeDemoPOId, id: 'ful-00001-04', candidateId: 9004, employeeName: 'Dewi Anggraini', position: 'Warehouse Operator', contract: 'PKWT · Staff', vendorNip: '3273010404900004', plannedStartDate: '2026-10-24' },
      { poId: activeDemoPOId, id: 'ful-00001-05', candidateId: 9005, employeeName: 'Fajar Ramadhan', position: 'Driver', contract: 'PKWT · Staff', vendorNip: '3273010505900005', plannedStartDate: '2026-10-21' },
      { poId: activeDemoPOId, id: 'ful-00001-06', candidateId: 9006, employeeName: 'Siti Nurhaliza', position: 'Warehouse Operator', contract: 'PKWT · Staff', vendorNip: '3273010606900006', plannedStartDate: '2026-10-24' },
      { poId: activeDemoPOId, id: 'ful-00001-07', candidateId: 9007, employeeName: 'Agus Setiawan', position: 'Driver', contract: 'PKWT · Staff', vendorNip: '3273010707900007', plannedStartDate: '2026-10-21' },
      { poId: activeDemoPOId, id: 'ful-00001-08', candidateId: 9008, employeeName: 'Nanda Putri', position: 'Warehouse Operator', contract: 'PKWT · Staff', vendorNip: '3273010808900008', plannedStartDate: '2026-10-24' },
      { poId: activeDemoPOId, id: 'ful-00001-09', candidateId: 9009, employeeName: 'Budi Santoso', position: 'Driver', contract: 'PKWT · Staff', vendorNip: '3273010909900009', plannedStartDate: '2026-10-21' },
      { poId: activeDemoPOId, id: 'ful-00001-10', candidateId: 9010, employeeName: 'Maya Lestari', position: 'Warehouse Operator', contract: 'PKWT · Staff', vendorNip: '3273011010900010', plannedStartDate: '2026-10-24' },
    ],
    attendance: [
      { poId: activeDemoPOId, id: 'att-00001-alta-20261019', fulfillmentId: 'ful-00001-01', employeeName: 'Alta Waluyo', date: '2026-10-19', checkIn: '08:52', checkOut: '17:18', checkInEvidence: { geofenceStatus: 'inside', locationName: 'Di Area Kantor', fullAddress: 'Ruko Perkantoran Foresta Business Loft 2, Jl. BSD Raya Utama No. 36, Pagedangan, Kabupaten Tangerang, Banten 15339', mapsUrl: 'https://maps.google.com/?q=Ruko+Perkantoran+Foresta+Business+Loft+2+Pagedangan' }, checkOutEvidence: { geofenceStatus: 'inside', locationName: 'Di Area Kantor', fullAddress: 'Ruko Perkantoran Foresta Business Loft 2, Jl. BSD Raya Utama No. 36, Pagedangan, Kabupaten Tangerang, Banten 15339', mapsUrl: 'https://maps.google.com/?q=Ruko+Perkantoran+Foresta+Business+Loft+2+Pagedangan' }, confirmationStatus: 'Terkonfirmasi', attendanceHistory: [{ id: 'att-history-20261019-confirmed', action: 'confirmed', actor: 'Cinthya Ruhanto', occurredAt: '2026-10-19T18:10:00+07:00' }], durationMinutes: 446, method: 'Aplikasi', status: 'Tepat Waktu' },
      { poId: activeDemoPOId, id: 'att-00001-iqbal-20261020', fulfillmentId: 'ful-00001-02', employeeName: 'Iqbal Zaenudin', date: '2026-10-20', checkIn: '09:07', checkOut: '18:11', checkInEvidence: { geofenceStatus: 'inside', locationName: 'Di Area Kantor', fullAddress: 'Ruko Perkantoran Foresta Business Loft 2, Jl. BSD Raya Utama No. 36, Pagedangan, Kabupaten Tangerang, Banten 15339', mapsUrl: 'https://maps.google.com/?q=Ruko+Perkantoran+Foresta+Business+Loft+2+Pagedangan' }, checkOutEvidence: { geofenceStatus: 'outside', locationName: 'Di Luar Area Kantor', fullAddress: 'Jl. BSD Raya Utama, Pagedangan, Kabupaten Tangerang, Banten', mapsUrl: 'https://maps.google.com/?q=Jl+BSD+Raya+Utama+Pagedangan' }, confirmationStatus: 'Belum Dikonfirmasi', durationMinutes: 484, method: 'Aplikasi', status: 'Terlambat' },
      { poId: activeDemoPOId, id: 'att-00001-rizky-20261021', fulfillmentId: 'ful-00001-03', employeeName: 'Rizky Firmansyah', date: '2026-10-21', checkIn: '08:41', checkOut: '17:06', checkInEvidence: { geofenceStatus: 'inside', locationName: 'Di Area Kantor', fullAddress: 'Ruko Perkantoran Foresta Business Loft 2, Jl. BSD Raya Utama No. 36, Pagedangan, Kabupaten Tangerang, Banten 15339', mapsUrl: 'https://maps.google.com/?q=Ruko+Perkantoran+Foresta+Business+Loft+2+Pagedangan' }, checkOutEvidence: { geofenceStatus: 'inside', locationName: 'Di Area Kantor', fullAddress: 'Ruko Perkantoran Foresta Business Loft 2, Jl. BSD Raya Utama No. 36, Pagedangan, Kabupaten Tangerang, Banten 15339', mapsUrl: 'https://maps.google.com/?q=Ruko+Perkantoran+Foresta+Business+Loft+2+Pagedangan' }, confirmationStatus: 'Terkonfirmasi', attendanceHistory: [{ id: 'att-history-20261021-confirmed', action: 'confirmed', actor: 'Cinthya Ruhanto', occurredAt: '2026-10-21T17:30:00+07:00' }], durationMinutes: 445, method: 'Aplikasi', status: 'Tepat Waktu' },
      { poId: activeDemoPOId, id: 'att-00001-dewi-20261022', fulfillmentId: 'ful-00001-04', employeeName: 'Dewi Anggraini', date: '2026-10-22', checkIn: '08:58', checkOut: '17:12', checkInEvidence: { geofenceStatus: 'inside', locationName: 'Di Area Kantor', fullAddress: 'Ruko Perkantoran Foresta Business Loft 2, Jl. BSD Raya Utama No. 36, Pagedangan, Kabupaten Tangerang, Banten 15339', mapsUrl: 'https://maps.google.com/?q=Ruko+Perkantoran+Foresta+Business+Loft+2+Pagedangan' }, checkOutEvidence: { geofenceStatus: 'inside', locationName: 'Di Area Kantor', fullAddress: 'Ruko Perkantoran Foresta Business Loft 2, Jl. BSD Raya Utama No. 36, Pagedangan, Kabupaten Tangerang, Banten 15339', mapsUrl: 'https://maps.google.com/?q=Ruko+Perkantoran+Foresta+Business+Loft+2+Pagedangan' }, confirmationStatus: 'Perlu Koreksi', attendanceHistory: [{ id: 'att-history-20261022-correction', action: 'correction-requested', note: 'Mohon periksa kembali catatan jam masuk.', actor: 'Cinthya Ruhanto', occurredAt: '2026-10-22T17:40:00+07:00' }], durationMinutes: 434, method: 'Aplikasi', status: 'Tepat Waktu' },
      { poId: activeDemoPOId, id: 'att-00001-fajar-20261023', fulfillmentId: 'ful-00001-05', employeeName: 'Fajar Ramadhan', date: '2026-10-23', checkIn: '08:46', checkOut: '17:20', checkInEvidence: { geofenceStatus: 'inside', locationName: 'Di Area Kantor', fullAddress: 'Ruko Perkantoran Foresta Business Loft 2, Jl. BSD Raya Utama No. 36, Pagedangan, Kabupaten Tangerang, Banten 15339', mapsUrl: 'https://maps.google.com/?q=Ruko+Perkantoran+Foresta+Business+Loft+2+Pagedangan' }, checkOutEvidence: { geofenceStatus: 'inside', locationName: 'Di Area Kantor', fullAddress: 'Ruko Perkantoran Foresta Business Loft 2, Jl. BSD Raya Utama No. 36, Pagedangan, Kabupaten Tangerang, Banten 15339', mapsUrl: 'https://maps.google.com/?q=Ruko+Perkantoran+Foresta+Business+Loft+2+Pagedangan' }, confirmationStatus: 'Belum Dikonfirmasi', durationMinutes: 454, method: 'QR Code', status: 'Tepat Waktu' },
      { poId: activeDemoPOId, id: 'att-00001-siti-20261024', fulfillmentId: 'ful-00001-06', employeeName: 'Siti Nurhaliza', date: '2026-10-24', checkIn: '09:13', checkOut: '18:02', checkInEvidence: { geofenceStatus: 'outside', locationName: 'Di Luar Area Kantor', fullAddress: 'Jl. BSD Raya Utama, Pagedangan, Kabupaten Tangerang, Banten', mapsUrl: 'https://maps.google.com/?q=Jl+BSD+Raya+Utama+Pagedangan' }, checkOutEvidence: { geofenceStatus: 'inside', locationName: 'Di Area Kantor', fullAddress: 'Ruko Perkantoran Foresta Business Loft 2, Jl. BSD Raya Utama No. 36, Pagedangan, Kabupaten Tangerang, Banten 15339', mapsUrl: 'https://maps.google.com/?q=Ruko+Perkantoran+Foresta+Business+Loft+2+Pagedangan' }, confirmationStatus: 'Belum Dikonfirmasi', durationMinutes: 469, method: 'Aplikasi', status: 'Terlambat' },
      { poId: activeDemoPOId, id: 'att-00001-agus-20261025', fulfillmentId: 'ful-00001-07', employeeName: 'Agus Setiawan', date: '2026-10-25', checkIn: '08:55', checkOut: '17:15', checkInEvidence: { geofenceStatus: 'inside', locationName: 'Di Area Kantor', fullAddress: 'Ruko Perkantoran Foresta Business Loft 2, Jl. BSD Raya Utama No. 36, Pagedangan, Kabupaten Tangerang, Banten 15339', mapsUrl: 'https://maps.google.com/?q=Ruko+Perkantoran+Foresta+Business+Loft+2+Pagedangan' }, checkOutEvidence: { geofenceStatus: 'outside', locationName: 'Di Luar Area Kantor', fullAddress: 'Area Operasional Bandung, Jl. Asia Afrika, Kota Bandung, Jawa Barat', mapsUrl: 'https://maps.google.com/?q=Jl+Asia+Afrika+Bandung' }, confirmationStatus: 'Terkonfirmasi', attendanceHistory: [{ id: 'att-history-20261025-confirmed', action: 'confirmed', actor: 'Cinthya Ruhanto', occurredAt: '2026-10-25T17:45:00+07:00' }], durationMinutes: 440, method: 'Aplikasi', status: 'Kunjungan' },
      { poId: activeDemoPOId, id: 'att-00001-nanda-20261026', fulfillmentId: 'ful-00001-08', employeeName: 'Nanda Putri', date: '2026-10-26', checkIn: '08:49', checkOut: '22:52', checkInEvidence: { geofenceStatus: 'inside', locationName: 'Di Area Kantor', fullAddress: 'Ruko Perkantoran Foresta Business Loft 2, Jl. BSD Raya Utama No. 36, Pagedangan, Kabupaten Tangerang, Banten 15339', mapsUrl: 'https://maps.google.com/?q=Ruko+Perkantoran+Foresta+Business+Loft+2+Pagedangan' }, checkOutEvidence: { geofenceStatus: 'inside', locationName: 'Di Area Kantor', fullAddress: 'Ruko Perkantoran Foresta Business Loft 2, Jl. BSD Raya Utama No. 36, Pagedangan, Kabupaten Tangerang, Banten 15339', mapsUrl: 'https://maps.google.com/?q=Ruko+Perkantoran+Foresta+Business+Loft+2+Pagedangan' }, confirmationStatus: 'Belum Dikonfirmasi', durationMinutes: 783, method: 'Aplikasi', status: 'Lembur' },
      { poId: activeDemoPOId, id: 'att-00001-budi-20261027', fulfillmentId: 'ful-00001-09', employeeName: 'Budi Santoso', date: '2026-10-27', checkIn: '08:51', checkOut: '17:09', checkInEvidence: { geofenceStatus: 'inside', locationName: 'Di Area Kantor', fullAddress: 'Ruko Perkantoran Foresta Business Loft 2, Jl. BSD Raya Utama No. 36, Pagedangan, Kabupaten Tangerang, Banten 15339', mapsUrl: 'https://maps.google.com/?q=Ruko+Perkantoran+Foresta+Business+Loft+2+Pagedangan' }, checkOutEvidence: { geofenceStatus: 'inside', locationName: 'Di Area Kantor', fullAddress: 'Ruko Perkantoran Foresta Business Loft 2, Jl. BSD Raya Utama No. 36, Pagedangan, Kabupaten Tangerang, Banten 15339', mapsUrl: 'https://maps.google.com/?q=Ruko+Perkantoran+Foresta+Business+Loft+2+Pagedangan' }, confirmationStatus: 'Belum Dikonfirmasi', durationMinutes: 438, method: 'Aplikasi', status: 'Tepat Waktu' },
      { poId: activeDemoPOId, id: 'att-00001-maya-20261028', fulfillmentId: 'ful-00001-10', employeeName: 'Maya Lestari', date: '2026-10-28', checkIn: '08:57', checkOut: '17:22', checkInEvidence: { geofenceStatus: 'inside', locationName: 'Di Area Kantor', fullAddress: 'Ruko Perkantoran Foresta Business Loft 2, Jl. BSD Raya Utama No. 36, Pagedangan, Kabupaten Tangerang, Banten 15339', mapsUrl: 'https://maps.google.com/?q=Ruko+Perkantoran+Foresta+Business+Loft+2+Pagedangan' }, checkOutEvidence: { geofenceStatus: 'inside', locationName: 'Di Area Kantor', fullAddress: 'Ruko Perkantoran Foresta Business Loft 2, Jl. BSD Raya Utama No. 36, Pagedangan, Kabupaten Tangerang, Banten 15339', mapsUrl: 'https://maps.google.com/?q=Ruko+Perkantoran+Foresta+Business+Loft+2+Pagedangan' }, confirmationStatus: 'Belum Dikonfirmasi', durationMinutes: 445, method: 'Aplikasi', status: 'Tepat Waktu' },
    ],
    goodsReceipts: [
      { poId: activeDemoPOId, id: 'gr-2026110001', number: 'GR2026110001', period: '27–28 Okt 2026', startDate: '2026-10-27', endDate: '2026-10-28', attendanceCount: 20, status: 'Draft', occurredAt: '2026-10-28T17:10:00+07:00' },
      { poId: activeDemoPOId, id: 'gr-2026100312', number: 'GR2026100312', period: '23–26 Okt 2026', startDate: '2026-10-23', endDate: '2026-10-26', attendanceCount: 40, status: 'GR Terbit', occurredAt: '2026-10-27T09:00:00+07:00' },
    ],
  },
]

const demoWorkers = [
  ['Rizky Firmansyah', 'Driver'], ['Dewi Anggraini', 'Warehouse Operator'], ['Fajar Ramadhan', 'Driver'], ['Siti Nurhaliza', 'Warehouse Operator'],
  ['Agus Setiawan', 'Driver'], ['Nanda Putri', 'Warehouse Operator'], ['Budi Santoso', 'Driver'], ['Maya Lestari', 'Warehouse Operator'],
  ['Rian Maulana', 'Driver'], ['Putri Amelia', 'Warehouse Operator'], ['Dimas Saputra', 'Driver'], ['Laras Wulandari', 'Warehouse Operator'],
  ['Andi Pratama', 'Driver'], ['Rina Oktaviani', 'Warehouse Operator'], ['Yoga Prakoso', 'Driver'], ['Citra Maharani', 'Warehouse Operator'],
  ['Hendra Wijaya', 'Driver'], ['Novi Kurniasih', 'Warehouse Operator'], ['Arif Nugroho', 'Driver'], ['Mila Safitri', 'Warehouse Operator'],
] as const

function createLifecycleRecordSeed(order: IssuedPurchaseOrder, index: number): IssuedPODetailRecordSeed {
  const poId = getIssuedPOId(order)
  const key = poId.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase()
  const requiredOn = new Date(`${order.requiredDate}T00:00:00Z`)
  const activityDate = (offset: number) => addDays(order.requiredDate, offset)
  const occurredAt = (offset: number, hour: number) => `${activityDate(offset)}T${String(hour).padStart(2, '0')}:15:00+07:00`
  const activities: IssuedPurchaseOrderActivity[] = [{ poId, id: `${key}-created`, label: 'PO dibuat', actor: order.client ?? 'Treffix', actorRole: 'Client', occurredAt: occurredAt(-21, 9) }]
  const addActivity = (id: string, label: string, actor: string, actorRole: IssuedPurchaseOrderActivity['actorRole'], offset: number, note?: string) => {
    activities.push({ poId, id: `${key}-${id}`, label, actor, actorRole, occurredAt: occurredAt(offset, 10), ...(note ? { note } : {}) })
  }
  const internalApprovers = ['Alta Gibran', 'Nadia Putri', 'Raka Prasetyo', 'Sinta Maharani']
  const assignedApprover = order.statusContext?.match(/^Menunggu\s+(.+)$/i)?.[1]
  const approver = assignedApprover ?? internalApprovers[index % internalApprovers.length]
  const clientName = order.client ?? 'Treffix'
  const vendorName = order.vendor

  if (order.status === 'Draft') {
    addActivity('saved-draft', 'PO disimpan sebagai Draft', clientName, 'Client', -20)
  } else if (order.status === 'Canceled') {
    addActivity('canceled', 'PO dibatalkan sebelum komitmen', index % 2 ? vendorName : clientName, index % 2 ? 'Vendor' : 'Client', -19, 'Dibatalkan sebelum tanggal komitmen dan tidak ada layanan yang dimulai.')
  } else {
    addActivity('submitted-internal', 'PO diajukan untuk persetujuan internal', clientName, 'Client', -20)
    if (order.status !== 'In Approval') addActivity('internal-approved', 'PO disetujui oleh approver internal', approver, 'Client', -18)
    if (['Pending Vendor Response', 'Vendor Revision', 'Pending Client Confirmation', 'Agreed', 'Closed'].includes(order.status)) {
      addActivity('sent-to-vendor', 'PO dikirim untuk respons Vendor', clientName, 'Client', -17)
    }
    if (['Vendor Revision', 'Pending Client Confirmation', 'Agreed', 'Closed'].includes(order.status)) {
      addActivity('vendor-response', order.status === 'Vendor Revision' ? 'Vendor mengajukan revisi PO' : 'Vendor menyampaikan persetujuan', vendorName, 'Vendor', -15,
        order.status === 'Vendor Revision' ? 'Vendor meminta penyesuaian jumlah kuota dan tanggal mulai layanan.' : 'Respons Vendor tercatat pada versi PO yang dikirim.')
    }
    if (order.status === 'Pending Client Confirmation') addActivity('client-confirmation-pending', 'Perubahan komitmen menunggu konfirmasi Klien', 'Sistem', 'Sistem', -14)
    if (order.status === 'Agreed' || order.status === 'Closed') addActivity('po-active', 'PO disepakati dan aktif', 'Sistem', 'Sistem', -14)
    if (order.status === 'Closed') addActivity('po-closed', 'PO ditutup setelah layanan selesai', clientName, 'Client', 4, 'Seluruh layanan pada PO ini telah direkonsiliasi.')
  }

  const sourceQuota = Math.ceil(order.quota / 2)
  const lineQuotas = [sourceQuota, order.quota - sourceQuota].filter((quota) => quota > 0)
  const isInternallyApproved = order.status !== 'Draft' && order.status !== 'In Approval' && order.status !== 'Canceled'
  const isVendorCommitted = order.status === 'Agreed' || order.status === 'Closed'
  const allocations: IssuedPOAllocation[] = lineQuotas.map((quota, lineIndex) => ({
    poId,
    rowId: `${key}-allocation-${lineIndex + 1}`,
    fpkNumber: `FPK-2610${String(400 + index).padStart(4, '0')}`,
    startDate: order.requiredDate,
    position: lineIndex % 2 === 0 ? 'Driver' : 'Warehouse Operator',
    contract: lineIndex % 2 === 0 ? 'PKWT · Staff' : 'Freelance · Staff',
    requestedQuota: quota + (index % 3),
    approvedQuota: isInternallyApproved ? quota : 0,
    reservedQuota: isVendorCommitted ? quota : 0,
    availableQuota: isVendorCommitted ? Math.max(0, quota - Math.floor(quota / 4)) : quota,
    quota,
  }))

  const vendorRevisionRequests: VendorPORevisionRequest[] = order.status === 'Vendor Revision' ? [{
    id: `${key}-vendor-revision-1`,
    requestedChange: 'Penyesuaian kuota dan tanggal mulai',
    note: 'Mohon sesuaikan kuota dengan ketersediaan tenaga kerja pada area ini.',
    actor: vendorName,
    occurredAt: occurredAt(-15, 14),
  }] : []

  const fulfillments: POFulfillment[] = []
  const attendance: POAttendance[] = []
  const goodsReceipts: POGoodsReceipt[] = []
  if (isVendorCommitted && order.requiredDate <= '2026-10-28') {
    const plannedStartDate = order.requiredDate
    const workers = Array.from({ length: 3 }, (_, workerIndex) => demoWorkers[(index + workerIndex) % demoWorkers.length])
    workers.forEach(([employeeName, position], workerIndex) => {
      const fulfillmentId = `${key}-fulfillment-${workerIndex + 1}`
      fulfillments.push({
        poId,
        id: fulfillmentId,
        candidateId: 10000 + index * 10 + workerIndex,
        employeeName,
        position,
        contract: workerIndex % 2 ? 'Freelance · Staff' : 'PKWT · Staff',
        vendorNip: `3273${String(100000000000 + index * 100 + workerIndex).slice(-12)}`,
        plannedStartDate,
        startedAt: plannedStartDate,
        reporter: clientName,
        history: [{ id: `${fulfillmentId}-started`, poId, label: 'Mulai kerja dikonfirmasi', actor: clientName, occurredAt: `${plannedStartDate}T08:30:00+07:00` }],
      })
      for (let dayIndex = 0; dayIndex < (order.status === 'Closed' ? 3 : 2); dayIndex += 1) {
        const date = addDays(plannedStartDate, dayIndex)
        const late = (index + workerIndex + dayIndex) % 4 === 0
        const checkIn = late ? '09:08' : `08:${String(42 + ((index + workerIndex + dayIndex) % 17)).padStart(2, '0')}`
        const checkOut = late ? `18:${String(5 + ((index + workerIndex * 3 + dayIndex) % 48)).padStart(2, '0')}` : `17:${String(5 + ((index + workerIndex * 3 + dayIndex) % 48)).padStart(2, '0')}`
        const checkInMinutes = Number(checkIn.slice(0, 2)) * 60 + Number(checkIn.slice(3))
        const checkOutMinutes = Number(checkOut.slice(0, 2)) * 60 + Number(checkOut.slice(3))
        const attendanceId = `${key}-attendance-${workerIndex + 1}-${date.split('-').join('')}`
        const inside = (index + workerIndex + dayIndex) % 5 !== 0
        const locationName = inside ? 'Di Area Kantor' : 'Di Luar Area Kantor'
        const address = inside ? `Kantor Operasional ${order.area}, Indonesia` : `Area layanan ${order.area}, Indonesia`
        attendance.push({
          poId,
          id: attendanceId,
          fulfillmentId,
          employeeName,
          date,
          checkIn,
          checkOut,
          checkInEvidence: { geofenceStatus: inside ? 'inside' : 'outside', locationName, fullAddress: address, mapsUrl: `https://maps.google.com/?q=${encodeURIComponent(order.area)}` },
          checkOutEvidence: { geofenceStatus: inside ? 'inside' : 'outside', locationName, fullAddress: address, mapsUrl: `https://maps.google.com/?q=${encodeURIComponent(order.area)}` },
          confirmationStatus: 'Terkonfirmasi',
          attendanceHistory: [{ id: `${attendanceId}-confirmed`, action: 'confirmed', actor: clientName, occurredAt: `${date}T18:00:00+07:00` }],
          durationMinutes: checkOutMinutes - checkInMinutes,
          method: (index + workerIndex) % 2 ? 'Aplikasi' : 'QR Code',
          status: late ? 'Terlambat' : 'Tepat Waktu',
        })
      }
    })

    if (order.status === 'Closed' || (order.status === 'Agreed' && index % 3 !== 0)) {
      const startDate = attendance[0]?.date
      const endDate = attendance[attendance.length - 1]?.date
      if (startDate && endDate) {
        const includedAttendance = attendance.filter((item) => item.date >= startDate && item.date <= endDate)
        const number = `GR202610${String(2000 + index).padStart(4, '0')}`
        goodsReceipts.push({
          poId,
          id: `${key}-gr-${index + 1}`,
          number,
          period: `${startDate} – ${endDate}`,
          startDate,
          endDate,
          attendanceCount: includedAttendance.length,
          status: order.status === 'Closed' ? 'GR Terbit' : 'Draft',
          occurredAt: `${endDate}T17:30:00+07:00`,
          ...(order.status === 'Closed' ? { submittedAt: `${endDate}T17:30:00+07:00`, submittedBy: vendorName } : {}),
          attendanceIds: includedAttendance.map((item) => item.id),
        })
      }
    }
  }

  return { poId, allocations, activities, fulfillments, attendance, goodsReceipts, vendorRevisionRequests }
}

function withAllocationProgressExample(order: IssuedPurchaseOrder, index: number): IssuedPODetailRecordSeed {
  const record = createLifecycleRecordSeed(order, index)
  const example = allocationProgressExamples[order.number]
  if (!example) return record

  const fulfillments = record.fulfillments.filter((fulfillment) => !fulfillment.canceledAt).slice(0, example.allocated)
  const poKey = order.number.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase()
  const sequence = Number(order.number.slice(-5)) || index
  while (fulfillments.length < example.allocated) {
    const candidateIndex = fulfillments.length
    const [employeeName, position] = demoWorkers[candidateIndex % demoWorkers.length]
    const id = `${poKey}-allocated-${candidateIndex + 1}`
    fulfillments.push({
      poId: record.poId,
      id,
      candidateId: 200000 + sequence * 10 + candidateIndex,
      employeeName,
      position,
      contract: candidateIndex % 2 ? 'Freelance · Staff' : 'PKWT · Staff',
      vendorNip: `3273${String(200000000000 + sequence * 100 + candidateIndex).slice(-12)}`,
      plannedStartDate: order.requiredDate,
    })
  }
  return { ...record, fulfillments }
}

export const issuedPurchaseOrderRecordSeed: IssuedPODetailRecordSeed[] = [
  ...activePurchaseOrderRecordSeed,
  ...issuedPurchaseOrderSeed.filter((order) => getIssuedPOId(order) !== activeDemoPOId).map(withAllocationProgressExample),
]

export function getIssuedPOId(order: IssuedPurchaseOrder) {
  return order.id ?? order.number
}

function expandDailyAttendance(record: IssuedPODetailRecordSeed): POAttendance[] {
  const templates = new Map<string, POAttendance>()
  record.attendance.forEach((item) => { if (!templates.has(item.fulfillmentId)) templates.set(item.fulfillmentId, item) })
  const dates = [...new Set(record.attendance.map((item) => item.date))].sort()
  const employees = record.fulfillments
  const formatTime = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
  const shiftTime = (value: string, offset: number) => { const [hours, minutes] = value.split(':').map(Number); return Math.max(0, Math.min(1439, hours * 60 + minutes + offset)) }
  return dates.flatMap((date, dateIndex) => employees.map((employee, employeeIndex) => {
    const existing = record.attendance.find((item) => item.date === date && item.fulfillmentId === employee.id)
    const template = existing ?? templates.get(employee.id)
    if (!template) return null
    const pattern = (dateIndex * 7 + employeeIndex * 11) % 37
    const shiftedIn = template.checkIn ? shiftTime(template.checkIn, ((dateIndex * 13 + employeeIndex * 7) % 25) - 12) : 8 * 60 + 45
    const status = existing?.status ?? (pattern < 3 ? ['Cuti', 'Unpaid Leave', 'Izin'][pattern] : pattern === 3 ? 'Kunjungan' : pattern === 4 ? 'Lembur' : shiftedIn >= 9 * 60 ? 'Terlambat' : 'Tepat Waktu')
    const leave = ['Cuti', 'Unpaid Leave', 'Izin'].includes(status)
    const checkIn = leave ? undefined : existing?.checkIn ?? formatTime(shiftedIn)
    const overtimeMinutes = !leave && (status === 'Lembur' || (!existing && pattern === 5)) ? 60 + ((dateIndex + employeeIndex) % 3) * 30 : undefined
    const checkOutMinutes = checkIn ? shiftTime(checkIn, 8 * 60 + (overtimeMinutes ?? 0)) : 0
    const checkOut = leave ? undefined : existing?.checkOut ?? formatTime(checkOutMinutes)
    const sourceConfirmationStatus = date === '2026-10-19' || date === '2026-10-21' || (date >= '2026-10-23' && date <= '2026-10-28') ? 'Terkonfirmasi' : existing?.confirmationStatus ?? (date === '2026-10-22' && employeeIndex === 3 ? 'Perlu Koreksi' : 'Belum Dikonfirmasi')
    const confirmationStatus: POAttendance['confirmationStatus'] = 'Belum Dikonfirmasi'
    const inside = status === 'Kunjungan' ? false : (dateIndex + employeeIndex) % 4 !== 0
    const makeEvidence = (source?: POAttendance['checkInEvidence']) => ({
      ...(source?.photoUrl ? { photoUrl: source.photoUrl } : {}),
      geofenceStatus: inside ? 'inside' as const : 'outside' as const,
      locationName: inside ? 'Di Area Kantor' : 'Di Luar Area Kantor',
      fullAddress: inside ? 'Ruko Perkantoran Foresta Business Loft 2, Jl. BSD Raya Utama No. 36, Pagedangan, Kabupaten Tangerang, Banten 15339' : 'Jl. BSD Raya Utama, Pagedangan, Kabupaten Tangerang, Banten',
      mapsUrl: inside ? 'https://maps.google.com/?q=Ruko+Perkantoran+Foresta+Business+Loft+2+Pagedagan' : 'https://maps.google.com/?q=Jl+BSD+Raya+Utama+Pagedangan',
    })
    const occurredAt = `${date}T18:00:00+07:00`
    const attendanceHistory = existing?.attendanceHistory ?? (sourceConfirmationStatus === 'Terkonfirmasi' ? [{ id: `${template.id}-${date}-confirmed`, action: 'confirmed' as const, actor: 'Cinthya Ruhanto', occurredAt }] : sourceConfirmationStatus === 'Perlu Koreksi' ? [{ id: `${template.id}-${date}-correction`, action: 'correction-requested' as const, note: 'Mohon periksa kembali data absensi.', actor: 'Cinthya Ruhanto', occurredAt }] : [])
    return {
      ...template,
      id: existing?.id ?? `${record.poId}-${employee.id}-${date}`,
      poId: record.poId,
      fulfillmentId: employee.id,
      employeeName: employee.employeeName,
      date,
      checkIn,
      checkOut,
      checkInEvidence: checkIn ? existing?.checkInEvidence ?? makeEvidence(template.checkInEvidence) : undefined,
      checkOutEvidence: checkOut ? existing?.checkOutEvidence ?? makeEvidence(template.checkOutEvidence) : undefined,
      confirmationStatus,
      attendanceHistory,
      durationMinutes: existing?.durationMinutes ?? (checkIn && checkOut ? checkOutMinutes - shiftedIn : 0),
      overtimeMinutes,
      method: existing?.method ?? template.method ?? 'Aplikasi',
      status,
    }
  }).filter((item): item is NonNullable<typeof item> => item !== null))
}

export function getIssuedPODetailOrder(order: IssuedPurchaseOrder): IssuedPurchaseOrder {
  const poId = getIssuedPOId(order)
  const demoRecords = issuedPurchaseOrderRecordSeed.find((record) => record.poId === poId)
  if (!demoRecords) return order
  const attendance = order.attendance ?? expandDailyAttendance(demoRecords)
  const goodsReceipts = order.goodsReceipts ?? demoRecords.goodsReceipts.filter((record) => record.poId === poId).map((receipt) => {
    const attendanceIds = attendance.filter((item) => item.date >= (receipt.startDate ?? '') && item.date <= (receipt.endDate ?? '')).map((item) => item.id)
    return { ...receipt, attendanceIds, attendanceCount: attendanceIds.length }
  })
  return {
    ...order,
    allocations: order.allocations ?? demoRecords.allocations.filter((record) => record.poId === poId),
    activities: order.activities ?? demoRecords.activities.filter((record) => record.poId === poId),
    fulfillments: order.fulfillments ?? demoRecords.fulfillments.filter((record) => record.poId === poId),
    attendance,
    goodsReceipts,
    vendorRevisionRequests: order.vendorRevisionRequests ?? demoRecords.vendorRevisionRequests ?? [],
  }
}

export const issuedVendors = [...new Set(issuedPurchaseOrderSeed.map((order) => order.vendor))]
export const issuedAreas = [...new Set(issuedPurchaseOrderSeed.map((order) => order.area))]
