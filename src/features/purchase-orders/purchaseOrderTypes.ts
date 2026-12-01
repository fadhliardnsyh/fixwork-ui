export type RequestStatus = 'Belum Diproses' | 'Sedang Diproses' | 'Selesai' | 'Ditolak' | 'Dibatalkan'
export type PurchaseOrderDirection = 'issued' | 'received'

// Existing status values supported by the Purchase Order source model.
export const purchaseOrderStatuses: RequestStatus[] = ['Belum Diproses', 'Sedang Diproses', 'Selesai', 'Ditolak', 'Dibatalkan']
