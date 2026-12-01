import type { RequestStatus } from './purchaseOrderTypes'
import type { IssuedPurchaseOrder } from './issuedPurchaseOrders'

export type PurchaseRequestActivity = {
  id: string
  label: string
  actor: string
  actorRole: 'Client' | 'Vendor' | 'Sistem'
  occurredAt: string
  note?: string
}

export type PurchaseRequestPosition = {
  role: string
  contract: string
  quota: number
}

export type PurchaseRequest = {
  number: string
  note: string
  company: string
  received: string
  activeUntil: string
  type: 'PO Baru' | 'Penyesuaian Kuota'
  needs: number
  quota: number
  area: string
  status: RequestStatus
  positions: PurchaseRequestPosition[]
  activities: PurchaseRequestActivity[]
}

export type ReceivedListRow = {
  request: PurchaseRequest
  statusLabel: string
  statusTone: string
  workflowGroup: 'Approval' | 'Revisi' | 'Aktif' | 'Ditolak' | 'Dibatalkan'
  issuedOrder?: IssuedPurchaseOrder
}

/** Data demo vendor yang stabil dan terpisah dari daftar PO yang diterbitkan Client. */
const initialVendorReceivedPOs: PurchaseRequest[] = [
  {
    number: 'PO-26090001', note: 'Diterbitkan Client', company: 'B-Log', received: '1 September 2026', activeUntil: '7 September 2026', type: 'PO Baru', needs: 3, quota: 50, area: 'Operating Point Bandung', status: 'Belum Diproses',
    positions: [{ role: 'Driver', contract: 'PKWT · Staff', quota: 20 }, { role: 'Driver', contract: 'Freelance · Staff', quota: 10 }, { role: 'Helper', contract: 'PKWT · Staff', quota: 20 }],
    activities: [{ id: 'received-po-26090001-issued', label: 'PO diterbitkan oleh Client', actor: 'B-Log', actorRole: 'Client', occurredAt: '2026-08-31T15:00:00+07:00' }, { id: 'received-po-26090001-sent', label: 'PO dikirim untuk respons Vendor', actor: 'Sistem', actorRole: 'Sistem', occurredAt: '2026-09-01T09:00:00+07:00' }],
  },
  {
    number: 'PO-26080199', note: 'Referensi PO-2608181', company: 'SPX Logistic', received: '31 Agustus 2026', activeUntil: '5 September 2026', type: 'Penyesuaian Kuota', needs: 2, quota: 10, area: 'Operating Point Depok', status: 'Sedang Diproses',
    positions: [{ role: 'Kurir', contract: 'PKWT · Staff', quota: 6 }, { role: 'Helper Gudang', contract: 'Freelance · Staff', quota: 4 }],
    activities: [{ id: 'received-po-26080199-issued', label: 'PO diterbitkan oleh Client', actor: 'SPX Logistic', actorRole: 'Client', occurredAt: '2026-08-31T08:30:00+07:00' }, { id: 'received-po-26080199-accepted', label: 'Vendor menyampaikan kesediaan', actor: 'PT. Cahaya Mitra Abadi', actorRole: 'Vendor', occurredAt: '2026-09-01T10:15:00+07:00', note: 'Kuota dan tanggal layanan telah disepakati.' }, { id: 'received-po-26080199-active', label: 'PO aktif', actor: 'Sistem', actorRole: 'Sistem', occurredAt: '2026-09-01T10:15:01+07:00' }],
  },
  {
    number: 'PO-26080197', note: 'Referensi PO-2608181', company: 'JNT', received: '31 Agustus 2026', activeUntil: '4 September 2026', type: 'Penyesuaian Kuota', needs: 2, quota: 50, area: 'Operating Point Surabaya', status: 'Ditolak',
    positions: [{ role: 'Kurir', contract: 'PKWT · Staff', quota: 35 }, { role: 'Kurir Motor', contract: 'Mitra · Staff', quota: 15 }],
    activities: [{ id: 'received-po-26080197-issued', label: 'PO diterbitkan oleh Client', actor: 'JNT', actorRole: 'Client', occurredAt: '2026-08-30T14:20:00+07:00' }, { id: 'received-po-26080197-rejected', label: 'Vendor menolak PO', actor: 'PT. Cahaya Mitra Abadi', actorRole: 'Vendor', occurredAt: '2026-08-31T11:40:00+07:00', note: 'Kapasitas tenaga kerja pada area belum tersedia.' }],
  },
  {
    number: 'PO-26080196', note: 'Diterbitkan Client', company: 'B-Log', received: '30 Agustus 2026', activeUntil: '4 September 2026', type: 'PO Baru', needs: 2, quota: 50, area: 'Operating Point Solo', status: 'Dibatalkan',
    positions: [{ role: 'Driver', contract: 'PKWT · Staff', quota: 30 }, { role: 'Helper', contract: 'PKWT · Staff', quota: 20 }],
    activities: [{ id: 'received-po-26080196-issued', label: 'PO diterbitkan oleh Client', actor: 'B-Log', actorRole: 'Client', occurredAt: '2026-08-29T16:30:00+07:00' }, { id: 'received-po-26080196-canceled', label: 'PO dibatalkan sebelum komitmen', actor: 'B-Log', actorRole: 'Client', occurredAt: '2026-08-30T09:10:00+07:00', note: 'Kebutuhan operasional berubah sebelum Vendor menyepakati PO.' }],
  },
  {
    number: 'PO-26080195', note: 'Diterbitkan Client', company: 'JNE', received: '29 Agustus 2026', activeUntil: '6 September 2026', type: 'PO Baru', needs: 2, quota: 18, area: 'Operating Point Cikarang', status: 'Belum Diproses',
    positions: [{ role: 'Kurir', contract: 'PKWT · Staff', quota: 12 }, { role: 'Sorter', contract: 'PKWT · Staff', quota: 6 }],
    activities: [{ id: 'received-po-26080195-issued', label: 'PO diterbitkan oleh Client', actor: 'JNE', actorRole: 'Client', occurredAt: '2026-08-28T16:00:00+07:00' }, { id: 'received-po-26080195-sent', label: 'PO dikirim untuk respons Vendor', actor: 'Sistem', actorRole: 'Sistem', occurredAt: '2026-08-29T08:00:00+07:00' }],
  },
  {
    number: 'PO-26080194', note: 'Referensi PO-2608181', company: 'SPX Logistic', received: '28 Agustus 2026', activeUntil: '10 September 2026', type: 'Penyesuaian Kuota', needs: 2, quota: 24, area: 'Operating Point Bekasi', status: 'Sedang Diproses',
    positions: [{ role: 'Kurir', contract: 'PKWT · Staff', quota: 16 }, { role: 'Helper Gudang', contract: 'PKWT · Staff', quota: 8 }],
    activities: [{ id: 'received-po-26080194-issued', label: 'PO diterbitkan oleh Client', actor: 'SPX Logistic', actorRole: 'Client', occurredAt: '2026-08-27T13:00:00+07:00' }, { id: 'received-po-26080194-accepted', label: 'Vendor menyampaikan kesediaan', actor: 'PT. Cahaya Mitra Abadi', actorRole: 'Vendor', occurredAt: '2026-08-28T09:20:00+07:00', note: 'Penyesuaian kuota mulai berjalan sesuai tanggal yang disepakati.' }, { id: 'received-po-26080194-active', label: 'PO aktif', actor: 'Sistem', actorRole: 'Sistem', occurredAt: '2026-08-28T09:20:01+07:00' }],
  },
  {
    number: 'PO-26080193', note: 'Diterbitkan Client', company: 'JNT', received: '27 Agustus 2026', activeUntil: '2 September 2026', type: 'PO Baru', needs: 1, quota: 8, area: 'Operating Point Tangerang', status: 'Ditolak',
    positions: [{ role: 'Kurir Motor', contract: 'Mitra · Staff', quota: 8 }],
    activities: [{ id: 'received-po-26080193-issued', label: 'PO diterbitkan oleh Client', actor: 'JNT', actorRole: 'Client', occurredAt: '2026-08-26T15:00:00+07:00' }, { id: 'received-po-26080193-rejected', label: 'Vendor menolak PO', actor: 'PT. Cahaya Mitra Abadi', actorRole: 'Vendor', occurredAt: '2026-08-27T10:00:00+07:00', note: 'Jadwal pemenuhan yang diminta berbenturan dengan kapasitas area.' }],
  },
  {
    number: 'PO-26080192', note: 'Diterbitkan Client', company: 'B-Log', received: '26 Agustus 2026', activeUntil: '1 September 2026', type: 'Penyesuaian Kuota', needs: 2, quota: 16, area: 'Operating Point Bandung', status: 'Dibatalkan',
    positions: [{ role: 'Driver', contract: 'PKWT · Staff', quota: 10 }, { role: 'Helper', contract: 'Freelance · Staff', quota: 6 }],
    activities: [{ id: 'received-po-26080192-issued', label: 'PO diterbitkan oleh Client', actor: 'B-Log', actorRole: 'Client', occurredAt: '2026-08-25T14:30:00+07:00' }, { id: 'received-po-26080192-canceled', label: 'PO dibatalkan sebelum komitmen', actor: 'B-Log', actorRole: 'Client', occurredAt: '2026-08-26T08:45:00+07:00', note: 'Penyesuaian kebutuhan ditarik sebelum Vendor mengirim respons.' }],
  },
]

function addDays(date: string, days: number) {
  const value = new Date(`${date}T00:00:00Z`)
  value.setUTCDate(value.getUTCDate() + days)
  return value.toISOString().slice(0, 10)
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`))
}

function createAdditionalVendorReceivedPOs(): PurchaseRequest[] {
  const companies = ['B-Log', 'SPX Logistic', 'JNE', 'JNT', 'Nusantara Express']
  const areas = ['Operating Point Bandung', 'Operating Point Depok', 'Operating Point Cikarang', 'Operating Point Surabaya', 'Operating Point Bekasi']
  const statuses: Exclude<RequestStatus, 'Selesai'>[] = ['Belum Diproses', 'Sedang Diproses', 'Ditolak', 'Dibatalkan']

  return Array.from({ length: 19 }, (_, index) => {
    const status = statuses[index % statuses.length]
    const receivedDate = addDays('2026-09-10', index)
    const activeUntilDate = addDays(receivedDate, 14 + (index % 7))
    const quota = 8 + ((index * 7) % 29)
    const firstQuota = Math.ceil(quota / 2)
    const secondQuota = quota - firstQuota
    const company = companies[(index * 3) % companies.length]
    const number = `PO-2609${String(100 + index).padStart(3, '0')}`
    const issuedAt = `${addDays(receivedDate, -1)}T09:00:00+07:00`
    const respondedAt = `${receivedDate}T10:30:00+07:00`
    const activities: PurchaseRequestActivity[] = [{ id: `${number}-issued`, label: 'PO diterbitkan oleh Client', actor: company, actorRole: 'Client', occurredAt: issuedAt }]
    if (status === 'Belum Diproses') {
      activities.push({ id: `${number}-sent`, label: 'PO dikirim untuk respons Vendor', actor: 'Sistem', actorRole: 'Sistem', occurredAt: respondedAt })
    } else if (status === 'Sedang Diproses') {
      activities.push({ id: `${number}-accepted`, label: 'Vendor menyampaikan kesediaan', actor: 'PT. Cahaya Mitra Abadi', actorRole: 'Vendor', occurredAt: respondedAt, note: 'Kuota dan tanggal layanan telah disepakati.' }, { id: `${number}-active`, label: 'PO aktif', actor: 'Sistem', actorRole: 'Sistem', occurredAt: `${receivedDate}T10:30:01+07:00` })
    } else if (status === 'Ditolak') {
      activities.push({ id: `${number}-rejected`, label: 'Vendor menolak PO', actor: 'PT. Cahaya Mitra Abadi', actorRole: 'Vendor', occurredAt: respondedAt, note: 'Kapasitas pemenuhan pada area belum tersedia.' })
    } else {
      activities.push({ id: `${number}-canceled`, label: 'PO dibatalkan sebelum komitmen', actor: company, actorRole: 'Client', occurredAt: respondedAt, note: 'Perubahan kebutuhan disampaikan sebelum komitmen Vendor.' })
    }

    return {
      number,
      note: status === 'Belum Diproses' ? 'Diterbitkan Client' : `Referensi kebutuhan ${company}`,
      company,
      received: formatDate(receivedDate),
      activeUntil: formatDate(activeUntilDate),
      type: index % 3 === 0 ? 'Penyesuaian Kuota' : 'PO Baru',
      needs: secondQuota ? 2 : 1,
      quota,
      area: areas[(index * 2) % areas.length],
      status,
      positions: [
        { role: index % 2 === 0 ? 'Driver' : 'Kurir', contract: 'PKWT · Staff', quota: firstQuota },
        ...(secondQuota ? [{ role: index % 2 === 0 ? 'Helper' : 'Sorter', contract: 'Freelance · Staff', quota: secondQuota }] : []),
      ],
      activities,
    }
  })
}

export const receivedPurchaseOrderDemoData: PurchaseRequest[] = [...initialVendorReceivedPOs, ...createAdditionalVendorReceivedPOs()]
