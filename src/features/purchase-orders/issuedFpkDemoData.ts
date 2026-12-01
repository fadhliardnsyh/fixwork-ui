export type FpkSource = {
  /** Composite line key: one FPK may contain distinct position/contract allocations. */
  rowId: string
  fpkNumber: string
  startDate: string
  position: string
  contract: string
  requestedQuota: number
  approvedQuota: number
  reservedQuota: number
  availableQuota: number
}

type FpkDemoSource = Omit<FpkSource, 'availableQuota'> & { area: string; approvalStatus: 'Approved' }

// Demo fallback only. There is no FPK endpoint or source model in this project.
// The sample is explicitly approved and includes existing reservations so the chooser can
// demonstrate remaining source capacity; it is not production eligibility data.
const demoFpkSources: FpkDemoSource[] = [
  { rowId: 'fpk-26100152-driver-pkwt-staff', fpkNumber: 'FPK-26100152', startDate: '2026-10-21', position: 'Driver', contract: 'PKWT · Staff', requestedQuota: 5, approvedQuota: 5, reservedQuota: 0, area: 'Operating Point Bandung', approvalStatus: 'Approved' },
  { rowId: 'fpk-26100152-driver-freelance-staff', fpkNumber: 'FPK-26100152', startDate: '2026-10-21', position: 'Driver', contract: 'Freelance · Staff', requestedQuota: 5, approvedQuota: 5, reservedQuota: 2, area: 'Operating Point Bandung', approvalStatus: 'Approved' },
  { rowId: 'fpk-26100160-warehouse-pkwt-staff', fpkNumber: 'FPK-26100160', startDate: '2026-10-24', position: 'Warehouse Operator', contract: 'PKWT · Staff', requestedQuota: 8, approvedQuota: 6, reservedQuota: 1, area: 'Operating Point Bandung', approvalStatus: 'Approved' },
  { rowId: 'fpk-26100174-driver-pkwt-staff', fpkNumber: 'FPK-26100174', startDate: '2026-10-26', position: 'Driver', contract: 'PKWT · Staff', requestedQuota: 7, approvedQuota: 7, reservedQuota: 0, area: 'Operating Point Depok', approvalStatus: 'Approved' },
  { rowId: 'fpk-26100174-driver-freelance-staff', fpkNumber: 'FPK-26100174', startDate: '2026-10-26', position: 'Driver', contract: 'Freelance · Staff', requestedQuota: 4, approvedQuota: 4, reservedQuota: 0, area: 'Operating Point Depok', approvalStatus: 'Approved' },
  { rowId: 'fpk-26100188-sorter-pkwt-staff', fpkNumber: 'FPK-26100188', startDate: '2026-10-27', position: 'Sorter', contract: 'PKWT · Staff', requestedQuota: 6, approvedQuota: 6, reservedQuota: 0, area: 'Operating Point Depok', approvalStatus: 'Approved' },
  { rowId: 'fpk-26100191-customer-service-pkwt-staff', fpkNumber: 'FPK-26100191', startDate: '2026-10-28', position: 'Customer Service', contract: 'PKWT · Staff', requestedQuota: 3, approvedQuota: 3, reservedQuota: 0, area: 'Head Office Treffix', approvalStatus: 'Approved' },
]

const yieldToUi = () => new Promise<void>((resolve) => window.setTimeout(resolve, 0))

export async function loadDemoFpkSources(area: string): Promise<FpkSource[]> {
  await yieldToUi()
  return demoFpkSources
    .filter((source) => source.area === area && source.approvalStatus === 'Approved')
    .map(({ area: _area, approvalStatus: _approvalStatus, ...source }) => ({ ...source, availableQuota: Math.max(0, source.approvedQuota - source.reservedQuota) }))
    .filter((source) => source.availableQuota > 0)
}
