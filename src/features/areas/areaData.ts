export type AreaAssignment = { vendor: string; role: string }
export type AreaRecord = { id: number; name: string; code: string; level: 'Head Office' | 'Branch' | 'Operating Point'; parent: string; address: string; latitude: string; longitude: string; radius: string; assignments: AreaAssignment[] }

// Shared local Area master data used by the Area screen and the PO demo flow.
export const initialAreas: AreaRecord[] = [
  { id: 1, name: 'Head Office Treffix', code: 'HO-JKT', level: 'Head Office', parent: 'Organisasi Utama', address: 'Jl. Jend. Sudirman, Jakarta Selatan', latitude: '-6.2249', longitude: '106.8116', radius: '150', assignments: [{ vendor: 'PT Trimitra Trans Persada', role: 'FICO Recruitment' }] },
  { id: 2, name: 'Operating Point Bandung', code: 'OP-BDG', level: 'Operating Point', parent: 'Branch Jawa Barat', address: 'Jl. Soekarno Hatta, Bandung', latitude: '-6.9410', longitude: '107.6235', radius: '120', assignments: [{ vendor: 'PT Trimitra Trans Persada', role: 'FICO Recruitment' }, { vendor: 'PT Karya Mitra', role: 'Vendor Coordinator' }] },
  { id: 3, name: 'Operating Point Depok', code: 'OP-DPK', level: 'Operating Point', parent: 'Branch Jabodetabek', address: 'Jl. Margonda Raya, Depok', latitude: '-6.4025', longitude: '106.7942', radius: '100', assignments: [{ vendor: 'PT Karya Mitra', role: 'FICO Recruitment' }] },
]

export const areaVendorOptions = [{ value: 'PT Trimitra Trans Persada', label: 'PT Trimitra Trans Persada' }, { value: 'PT Karya Mitra', label: 'PT Karya Mitra' }, { value: 'CV Nusantara Talenta', label: 'CV Nusantara Talenta' }]
