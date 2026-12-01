import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowLeft, ClipboardList, FileClock, Plus, UsersRound, X } from 'lucide-react'
import { Button, ConfirmationDialog, EmptyState, FormField, PresenceGate, SelectField, Surface, TextAreaField, TextField, motionDuration, usePresence } from '../../components/ui'
import { DatePicker } from '../../components/DatePicker'
import { getIssuedPODetailOrder, type IssuedPurchaseOrder, type POContextRole } from './issuedPurchaseOrders'
import { SharedDataTable } from '../../components/SharedDataTable'

type ReductionStatus = 'Menunggu Persetujuan Internal' | 'Menunggu Usulan Vendor' | 'Menunggu Tinjauan Klien' | 'Menunggu Respons Vendor' | 'Menunggu Persetujuan Amendment' | 'Terjadwal' | 'Efektif' | 'Ditolak'
type ReductionAllocation = { poId: string; poNumber: string; vendor: string; quantity: number; workers: string[]; proposedDate?: string; dateNote?: string; acceptedDate?: boolean }
type ReductionActivity = { id: string; label: string; actor: string; role: string; at: string; note?: string }
export type ManpowerReduction = {
  id: string; area: string; position: string; contract: string; targetBefore: number; targetAfter: number; requestedDate: string; agreedDate?: string; reason: string; unallocatedQuantity: number; allocations: ReductionAllocation[]; status: ReductionStatus; createdBy: string; activities: ReductionActivity[]; effectiveApplied?: boolean
}
const storageKey = 'fixwork-manpower-reductions-demo-v1'
const readRequests = (): ManpowerReduction[] => { try { const value = JSON.parse(sessionStorage.getItem(storageKey) ?? '[]'); return Array.isArray(value) ? value : [] } catch { return [] } }
const saveRequests = (records: ManpowerReduction[]) => sessionStorage.setItem(storageKey, JSON.stringify(records))
const reductionStatuses: ReductionStatus[] = ['Menunggu Persetujuan Internal', 'Menunggu Usulan Vendor', 'Menunggu Tinjauan Klien', 'Menunggu Respons Vendor', 'Menunggu Persetujuan Amendment', 'Terjadwal', 'Efektif', 'Ditolak']
const demoWorkers = ['Rizky Firmansyah', 'Dewi Anggraini', 'Fajar Ramadhan', 'Siti Nurhaliza', 'Agus Setiawan', 'Nanda Putri', 'Budi Santoso', 'Maya Lestari']
const sampleReasons = ['Penyesuaian volume operasional setelah evaluasi beban kerja bulanan.', 'Konsolidasi shift mengikuti perubahan jam layanan area.', 'Optimalisasi kebutuhan tenaga kerja berdasarkan realisasi permintaan.', 'Perubahan cakupan layanan pada periode operasional berikutnya.', 'Penyesuaian target setelah proses perbaikan produktivitas berjalan.']
function buildSampleRequests(orders: IssuedPurchaseOrder[]): ManpowerReduction[] {
  const usableOrders = orders.filter((order) => ['Agreed', 'Pending Client Confirmation'].includes(order.status) && order.number && order.vendor && order.quota > 0 && getIssuedPODetailOrder(order).allocations?.length)
  if (!usableOrders.length) return []
  return Array.from({ length: 50 }, (_, index) => {
    const order = usableOrders[(index * 7) % usableOrders.length]
    const orderLines = getIssuedPODetailOrder(order).allocations ?? []
    const line = orderLines[index % orderLines.length]
    const status = reductionStatuses[index % reductionStatuses.length]
    const reduction = 1 + (index % Math.min(3, line.quota))
    const createdOn = `2026-10-${String(1 + (index % 20)).padStart(2, '0')}`
    const activityAt = (daysAfterCreation: number, time: string) => {
      const date = new Date(`${createdOn}T00:00:00Z`)
      date.setUTCDate(date.getUTCDate() + daysAfterCreation)
      return `${date.toISOString().slice(0, 10)}T${time}+07:00`
    }
    const requestedDate = status === 'Efektif' ? `2026-10-${String(21 + (index % 8)).padStart(2, '0')}` : `2026-${index % 2 ? '11' : '12'}-${String(5 + ((index * 3) % 22)).padStart(2, '0')}`
    const agreedDate = ['Menunggu Persetujuan Amendment', 'Terjadwal', 'Efektif'].includes(status) ? (status === 'Efektif' ? requestedDate : requestedDate) : undefined
    const quantity = Math.min(reduction, order.quota)
    const workers = ['Menunggu Tinjauan Klien', 'Menunggu Respons Vendor', 'Menunggu Persetujuan Amendment', 'Terjadwal', 'Efektif'].includes(status)
      ? demoWorkers.slice(index % 4, (index % 4) + quantity)
      : []
    const allocation: ReductionAllocation = {
      poId: order.id ?? order.number,
      poNumber: order.number,
      vendor: order.vendor,
      quantity,
      workers,
      ...(status === 'Menunggu Tinjauan Klien' || status === 'Menunggu Persetujuan Amendment' || status === 'Terjadwal' || status === 'Efektif' ? { proposedDate: requestedDate, dateNote: 'Tanggal efektif mengikuti jadwal operasional yang diminta Client.', acceptedDate: true } : {}),
      ...(status === 'Menunggu Respons Vendor' ? { proposedDate: requestedDate, dateNote: 'Client mengajukan tanggal alternatif dan menunggu respons Vendor.', acceptedDate: false } : {}),
    }
    const history: ReductionActivity[] = [{ id: `PM-DEMO-${String(index + 1).padStart(3, '0')}-created`, label: 'Pengajuan pengurangan dibuat', actor: ['Nadia Putri', 'Raka Prasetyo', 'Sinta Maharani', 'Alta Gibran'][index % 4], role: 'Client', at: activityAt(0, '09:00:00'), note: sampleReasons[index % sampleReasons.length] }]
    const stageActivities: Partial<Record<ReductionStatus, ReductionActivity[]>> = {
      'Menunggu Usulan Vendor': [{ id: 'internal-approved', label: 'Persetujuan internal disetujui', actor: ['Alta Gibran', 'Nadia Putri'][index % 2], role: 'Client', at: activityAt(1, '10:30:00') }],
      'Menunggu Tinjauan Klien': [
        { id: 'internal-approved', label: 'Persetujuan internal disetujui', actor: 'Nadia Putri', role: 'Client', at: activityAt(1, '10:30:00') },
        { id: 'vendor-proposal', label: 'Vendor mengirim usulan pekerja dan tanggal', actor: order.vendor, role: 'Vendor', at: activityAt(2, '14:00:00'), note: `${workers.length} nama pekerja diusulkan untuk ${order.number}.` },
      ],
      'Menunggu Respons Vendor': [{ id: 'client-counter', label: 'Client mengajukan tanggal alternatif', actor: 'Raka Prasetyo', role: 'Client', at: activityAt(1, '11:00:00'), note: 'Menunggu konfirmasi Vendor atas tanggal efektif alternatif.' }],
      'Menunggu Persetujuan Amendment': [{ id: 'names-approved', label: 'Usulan nama dan tanggal disetujui Client', actor: 'Sinta Maharani', role: 'Client', at: activityAt(3, '15:00:00') }],
      'Terjadwal': [{ id: 'amendment-approved', label: 'Amendment disetujui dan dijadwalkan', actor: 'Simulasi lokal', role: 'Simulasi', at: activityAt(4, '16:00:00') }],
      'Efektif': [{ id: 'effective-applied', label: 'Penerapan efektif dicatat', actor: 'Simulasi lokal', role: 'Simulasi', at: `${requestedDate}T08:00:00+07:00` }],
      'Ditolak': [{ id: 'rejected', label: 'Pengajuan ditolak pada tinjauan internal', actor: 'Alta Gibran', role: 'Client', at: activityAt(1, '13:00:00'), note: 'Prioritas kebutuhan operasional saat ini belum memungkinkan pengurangan.' }],
    }
    for (const activity of stageActivities[status] ?? []) history.push({ ...activity, id: `PM-DEMO-${String(index + 1).padStart(3, '0')}-${activity.id}` })
    return {
      id: `PM-DEMO-${String(index + 1).padStart(3, '0')}`,
      area: order.area,
      position: line.position,
      contract: line.contract,
      targetBefore: 12 + reduction,
      targetAfter: 12,
      requestedDate,
      ...(agreedDate ? { agreedDate } : {}),
      reason: sampleReasons[index % sampleReasons.length],
      unallocatedQuantity: 0,
      allocations: [allocation],
      status,
      createdBy: ['Nadia Putri', 'Raka Prasetyo', 'Sinta Maharani', 'Alta Gibran'][index % 4],
      activities: history,
      ...(status === 'Efektif' ? { effectiveApplied: true } : {}),
    }
  })
}
const withMissingSamples = (records: ManpowerReduction[], orders: IssuedPurchaseOrder[]) => {
  const existingIds = new Set(records.map((record) => record.id))
  return [...records, ...buildSampleRequests(orders).filter((record) => !existingIds.has(record.id))]
}
const dateLabel = (value?: string) => value ? new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${value}T12:00:00`)) : 'Belum disepakati'
const timestampLabel = (value: string) => new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
const event = (label: string, actor: string, role: string, note?: string): ReductionActivity => ({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, label, actor, role, at: new Date().toISOString(), ...(note ? { note } : {}) })

type Props = { role: POContextRole; orders: IssuedPurchaseOrder[]; actorName: string; requestId?: string; onBack: () => void }
export function ManpowerReductionPage({ role, orders, actorName, requestId, onBack }: Props) {
  const [requests, setRequests] = useState<ManpowerReduction[]>(() => {
    const existing = readRequests()
    const seeded = withMissingSamples(existing, orders)
    if (seeded.length !== existing.length) saveRequests(seeded)
    return seeded
  })
  const [creating, setCreating] = useState(false)
  const createPresence = usePresence(creating ? true : null, motionDuration.modal)
  const [confirm, setConfirm] = useState<{ id: string; action: string; payload?: Record<string, unknown> } | null>(null)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('Semua')
  // The demo has role context but no authenticated vendor identity. Limit the
  // Vendor demo view to the vendor on the active detailed PO, never all vendors.
  const vendorContext = orders.find((order) => Boolean(order.fulfillments?.length))?.vendor
  const visibleRequests = useMemo(() => requests.filter((item) => (role === 'Client' || item.allocations.some((allocation) => allocation.vendor === vendorContext && orders.some((order) => order.number === allocation.poNumber && order.vendor === allocation.vendor))) && (statusFilter === 'Semua' || item.status === statusFilter) && `${item.id} ${item.area} ${item.position} ${item.allocations.filter((allocation) => role === 'Client' || allocation.vendor === vendorContext).map((allocation) => allocation.poNumber).join(' ')}`.toLocaleLowerCase('id-ID').includes(query.toLocaleLowerCase('id-ID'))), [orders, query, requests, role, statusFilter, vendorContext])
  const selected = requestId ? visibleRequests.find((item) => item.id === requestId) : undefined
  const update = (id: string, change: (item: ManpowerReduction) => ManpowerReduction) => setRequests((current) => { const next = current.map((item) => item.id === id ? change(item) : item); saveRequests(next); return next })
  const confirmAction = (action: string, payload?: Record<string, unknown>) => { if (!selected) return; setConfirm({ id: selected.id, action, payload }) }
  const runAction = () => {
    if (!confirm || !selected || confirm.id !== selected.id) return
    const action = confirm.action
    update(selected.id, (item) => {
      let status = item.status
      let allocations = item.allocations
      let agreedDate = item.agreedDate
      let effectiveApplied = item.effectiveApplied
      let label = action
      let note: string | undefined
      if (action === 'Setujui permintaan internal') { status = item.allocations.length ? 'Menunggu Usulan Vendor' : 'Terjadwal'; if (!item.allocations.length) agreedDate = item.requestedDate }
      else if (action === 'Setujui usulan nama') { const allDatesAgree = item.allocations.every((allocation) => allocation.proposedDate === item.requestedDate); const effectiveDate = item.requestedDate; status = allDatesAgree ? 'Menunggu Persetujuan Amendment' : 'Menunggu Respons Vendor'; if (allDatesAgree) agreedDate = effectiveDate }
      else if (action === 'Minta revisi usulan nama') { status = 'Menunggu Usulan Vendor'; note = typeof confirm.payload?.note === 'string' ? confirm.payload.note : 'Klien meminta Vendor meninjau kembali nama/slot yang diusulkan.' }
      else if (action === 'Ajukan tanggal counter') status = 'Menunggu Respons Vendor'
      else if (action === 'Ajukan usulan tanggal alternatif') {
        const date = typeof confirm.payload?.date === 'string' ? confirm.payload.date : item.requestedDate
        const note = typeof confirm.payload?.note === 'string' ? confirm.payload.note : ''
        status = 'Menunggu Respons Vendor'
        allocations = item.allocations.map((allocation) => ({ ...allocation, proposedDate: date, dateNote: note, acceptedDate: false }))
      }
      else if (action === 'Kirim usulan Vendor') {
        const workersByPO = confirm.payload?.workersByPO && typeof confirm.payload.workersByPO === 'object' ? confirm.payload.workersByPO as Record<string, string[]> : {}
        const date = typeof confirm.payload?.date === 'string' ? confirm.payload.date : ''
        const note = typeof confirm.payload?.note === 'string' ? confirm.payload.note : ''
        allocations = item.allocations.map((allocation) => allocation.vendor === vendorContext ? { ...allocation, workers: workersByPO[allocation.poNumber] ?? allocation.workers, proposedDate: date, dateNote: note, acceptedDate: false } : allocation)
        const ready = allocations.filter((allocation) => allocation.quantity > 0).every((allocation) => allocation.workers.length === allocation.quantity && Boolean(allocation.proposedDate))
        status = ready ? 'Menunggu Tinjauan Klien' : 'Menunggu Usulan Vendor'
      }
      else if (action === 'Setujui tanggal') { status = 'Menunggu Persetujuan Amendment'; agreedDate = item.allocations[0]?.proposedDate ?? item.requestedDate }
      else if (action === 'Vendor menyetujui tanggal') { status = 'Menunggu Persetujuan Amendment'; agreedDate = item.allocations[0]?.proposedDate ?? item.requestedDate }
      if (action === 'Vendor menyetujui tanggal') {
        allocations = item.allocations.map((allocation) => allocation.vendor === vendorContext ? { ...allocation, acceptedDate: true } : allocation)
        const allVendorsAccepted = allocations.filter((allocation) => allocation.quantity > 0).every((allocation) => allocation.acceptedDate)
        status = allVendorsAccepted ? 'Menunggu Persetujuan Amendment' : 'Menunggu Respons Vendor'
        if (allVendorsAccepted) agreedDate = allocations.find((allocation) => allocation.quantity > 0)?.proposedDate ?? item.requestedDate
      }
      else if (action === 'Sahkan amendment (simulasi lokal)') status = 'Terjadwal'
      else if (action === 'Catat penerapan efektif (simulasi lokal)') { status = 'Efektif'; effectiveApplied = true }
      else if (action === 'Tolak permintaan') status = 'Ditolak'
      if (action === 'Setujui usulan nama') allocations = item.allocations
      const activityNote = note ?? (typeof confirm.payload?.note === 'string' ? confirm.payload.note : undefined)
      return { ...item, status, allocations, agreedDate, effectiveApplied, activities: [...item.activities, event(label, action.includes('simulasi lokal') ? 'Simulasi lokal' : role === 'Client' ? actorName : vendorContext ?? 'Vendor terkait', action.includes('simulasi lokal') ? 'Simulasi' : role, activityNote)] }
    })
    setConfirm(null)
  }

  if (selected) return <><ReductionDetail request={selected} role={role} vendorContext={vendorContext} actorName={actorName} orders={orders} onBack={onBack} onUpdate={update} onConfirm={confirmAction} /><PresenceGate show={Boolean(confirm)}><ConfirmationDialog title={confirmationTitle(confirm?.action ?? '')} description={confirmationCopy(confirm?.action ?? '', selected)} confirmLabel={confirmLabel(confirm?.action ?? '')} onConfirm={runAction} onCancel={() => setConfirm(null)} /></PresenceGate></>

  return <main className="content reduction-content">
    <div className="reduction-heading"><div><span className="po-eyebrow">MANAJEMEN MANPOWER</span><h1>Pengurangan Manpower</h1><p>Kelola perubahan target kebutuhan, usulan pengurangan, dan tanggal efektif sesuai alur persetujuan.</p></div></div>
    <Surface className="reduction-list-card"><div className="po-search-row po-issued-toolbar reduction-toolbar"><div className="reduction-toolbar-filters"><TextField className="po-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari area, posisi, atau nomor PO" aria-label="Cari pengajuan pengurangan" /><SelectField className="reduction-status-filter" value={statusFilter} onValueChange={setStatusFilter} ariaLabel="Filter status" options={[{ value: 'Semua', label: 'Semua status' }, ...(['Menunggu Persetujuan Internal', 'Menunggu Usulan Vendor', 'Menunggu Tinjauan Klien', 'Menunggu Respons Vendor', 'Menunggu Persetujuan Amendment', 'Terjadwal', 'Efektif', 'Ditolak'] as ReductionStatus[]).map((value) => ({ value, label: value }))]} /></div>{role === 'Client' && <Button variant="primary" className="po-create-button" onClick={() => setCreating(true)}><Plus size={17} />Buat Pengajuan</Button>}</div><div className="reduction-table-wrap"><SharedDataTable dataCount={visibleRequests.length} caption="Pengajuan pengurangan manpower" stickyActionColumn><table className="reduction-table"><thead><tr><th>Area &amp; Posisi</th><th>Target Sebelum → Sesudah</th><th>Pengurangan</th><th>Vendor / PO Terdampak</th><th>Tanggal Efektif</th><th>Status</th><th>Aksi</th></tr></thead><tbody>{visibleRequests.map((item) => { const shownAllocations = role === 'Client' ? item.allocations : item.allocations.filter((allocation) => allocation.vendor === vendorContext); return <tr key={item.id}><td><strong>{item.area}</strong><small>{item.position} · {item.contract}</small></td><td>{item.targetBefore} → {item.targetAfter}</td><td><strong>{item.targetBefore - item.targetAfter}</strong><small>{role === 'Client' ? `${item.unallocatedQuantity} belum teralokasi` : 'Lingkup alokasi PO Anda'}</small></td><td>{shownAllocations.length ? shownAllocations.map((allocation) => <small key={allocation.poId}>{allocation.vendor} · {allocation.poNumber} ({allocation.quantity})</small>) : <small>Belum ada alokasi PO</small>}</td><td>{dateLabel(item.agreedDate ?? item.requestedDate)}</td><td><span className={`reduction-status reduction-status--${statusTone(item.status)}`}><i />{item.status}</span></td><td><Button variant="outline" onClick={() => { window.history.pushState(null, '', `/pengurangan-manpower/${encodeURIComponent(item.id)}`); window.dispatchEvent(new PopStateEvent('popstate')) }}>Lihat Detail</Button></td></tr>})}{visibleRequests.length === 0 && <EmptyState asTableRow colSpan={7} className="empty-state--table" title={query || statusFilter !== 'Semua' ? 'Tidak ada pengajuan yang cocok' : role === 'Client' ? 'Belum ada pengajuan pengurangan' : 'Belum ada alokasi pengurangan untuk Vendor ini'} text={query || statusFilter !== 'Semua' ? 'Coba ubah kata kunci atau filter status.' : role === 'Client' ? 'Pengajuan target yang dibuat akan tampil di sini.' : 'Pengajuan dari Client pada alokasi PO Anda akan tampil di sini.'} />}</tbody></table></SharedDataTable></div></Surface>
    {createPresence.rendered && createPortal(<div className="po-create-backdrop reduction-modal-backdrop" data-visible={createPresence.visible} onMouseDown={(event) => { if (event.target === event.currentTarget) setCreating(false) }}><CreateReductionModal orders={orders} actorName={actorName} onCancel={() => setCreating(false)} onCreate={(record) => { const next = [record, ...requests]; setRequests(next); saveRequests(next); setCreating(false) }} /></div>, document.body)}
    <PresenceGate show={Boolean(confirm)}><ConfirmationDialog title={confirm?.action ?? 'Konfirmasi tindakan'} description={confirmationCopy(confirm?.action ?? '', selected)} confirmLabel={confirm?.action?.includes('Tolak') ? 'Tolak Pengajuan' : 'Konfirmasi'} onConfirm={runAction} onCancel={() => setConfirm(null)} /></PresenceGate>
  </main>
}

function statusTone(status: ReductionStatus) { return status === 'Efektif' ? 'green' : status === 'Ditolak' ? 'red' : status === 'Terjadwal' ? 'blue' : 'amber' }
function confirmationTitle(action: string) { if (action.includes('Tolak')) return 'Tolak Pengajuan Pengurangan'; if (action.includes('usulan tanggal alternatif')) return 'Ajukan Usulan Tanggal Alternatif'; if (action.includes('Kirim usulan')) return 'Kirim Usulan Pengurangan'; if (action.includes('Setujui usulan')) return 'Setujui Nama Pengurangan'; if (action.includes('Minta revisi')) return 'Minta Revisi Usulan Vendor'; if (action.includes('Vendor menyetujui')) return 'Setujui Tanggal Efektif'; if (action.includes('Persetujuan Amendment')) return 'Setujui Amendment'; if (action.includes('amendment')) return 'Simulasikan Persetujuan Amendment'; if (action.includes('penerapan efektif')) return 'Catat Penerapan Efektif'; return 'Setujui Pengurangan Manpower' }
function confirmLabel(action: string) { if (action.includes('Tolak')) return 'Tolak Pengajuan'; if (action.includes('Kirim usulan')) return 'Kirim Usulan'; if (action.includes('usulan tanggal alternatif')) return 'Ajukan Usulan Tanggal Alternatif'; if (action.includes('Persetujuan Amendment')) return 'Setujui Amendment'; return 'Konfirmasi' }
function confirmationCopy(action: string, request?: ManpowerReduction) { return request ? `${action} untuk pengajuan ${request.id} pada ${request.area}, ${request.position}? Perubahan target dan PO tetap menunggu tahap yang diwajibkan.` : 'Tindakan ini akan diproses.' }

function CreateReductionModal({ orders, actorName, onCancel, onCreate }: { orders: IssuedPurchaseOrder[]; actorName: string; onCancel: () => void; onCreate: (record: ManpowerReduction) => void }) {
  const dialogRef = useRef<HTMLElement>(null)
  const eligibleOrders = orders.filter((order) => ['Agreed', 'Pending Client Confirmation'].includes(order.status) && order.allocations?.length)
  const areas = [...new Set(eligibleOrders.map((order) => order.area))]
  const [area, setArea] = useState(areas[0] ?? '')
  const matching = eligibleOrders.flatMap((order) => (order.allocations ?? []).filter((line) => order.area === area).map((line) => ({ order, line })))
  const positions = [...new Set(matching.map(({ line }) => line.position))]
  const [position, setPosition] = useState(positions[0] ?? '')
  const [contract, setContract] = useState('')
  const lineMatches = matching.filter(({ line }) => line.position === position && (!contract || line.contract === contract))
  const contracts = [...new Set(matching.filter(({ line }) => line.position === position).map(({ line }) => line.contract))]
  const groupedLines = new Map<string, { order: IssuedPurchaseOrder; max: number }>()
  for (const { order, line } of lineMatches) {
    const key = order.id ?? order.number
    const current = groupedLines.get(key)
    groupedLines.set(key, { order, max: (current?.max ?? 0) + line.quota })
  }
  const allocations = [...groupedLines.values()].map(({ order, max }) => {
    const activeAssignments = (order.fulfillments ?? []).filter((person) => !person.canceledAt && person.position === position && person.contract === contract).length
    return { poId: order.id ?? order.number, poNumber: order.number, vendor: order.vendor, max, activeAssignments, emptySlots: Math.max(0, max - activeAssignments) }
  })
  const [targetBefore, setTargetBefore] = useState('')
  const [targetAfter, setTargetAfter] = useState('')
  const [requestedDate, setRequestedDate] = useState('')
  const [reason, setReason] = useState('')
  const [qtyByPO, setQtyByPO] = useState<Record<string, string>>({})
  const [error, setError] = useState('')
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    const first = dialog.querySelector<HTMLElement>('input:not([type="hidden"]),button,textarea')
    first?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); onCancel(); return }
      if (event.key !== 'Tab') return
      const items = Array.from(dialog.querySelectorAll<HTMLElement>('button:not([disabled]),input:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'))
      if (!items.length) return
      if (event.shiftKey && document.activeElement === items[0]) { event.preventDefault(); items[items.length - 1].focus() }
      else if (!event.shiftKey && document.activeElement === items[items.length - 1]) { event.preventDefault(); items[0].focus() }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onCancel])
  const reduction = Math.max(0, Number(targetBefore) - Number(targetAfter))
  const assigned = allocations.reduce((sum, allocation) => sum + Math.max(0, Number(qtyByPO[allocation.poId] ?? 0)), 0)
  const maxAlloc = allocations.reduce((sum, allocation) => sum + allocation.max, 0)
  const currentUnallocated = Math.max(0, Number(targetBefore || 0) - maxAlloc)
  const vendorReductionRequired = Math.max(0, reduction - currentUnallocated)
  const unallocatedReduction = Math.min(reduction, currentUnallocated)
  const submit = () => {
    if (!area || !position || !contract || !targetBefore || !targetAfter || !Number.isInteger(Number(targetBefore)) || !Number.isInteger(Number(targetAfter)) || !requestedDate || !reason.trim()) return setError('Lengkapi seluruh data dan alasan pengajuan. Target harus berupa jumlah kandidat bulat.')
    if (Number(targetAfter) < 0 || Number(targetAfter) >= Number(targetBefore)) return setError('Target baru harus lebih kecil dari target saat ini dan tidak boleh kurang dari nol.')
    if (assigned > reduction || assigned > maxAlloc || allocations.some((allocation) => !Number.isInteger(Number(qtyByPO[allocation.poId] ?? 0)) || Number(qtyByPO[allocation.poId] ?? 0) < 0 || Number(qtyByPO[allocation.poId] ?? 0) > allocation.max)) return setError('Pembagian pengurangan per PO harus berupa jumlah kandidat bulat dan tidak boleh melebihi kuota terkait.')
    if (assigned !== vendorReductionRequired) return setError(`Jumlah pengurangan yang dibagi ke Vendor harus ${vendorReductionRequired} kandidat setelah memperhitungkan kebutuhan yang belum dialokasikan.`)
    const allocationRecords: ReductionAllocation[] = allocations.filter((allocation) => Number(qtyByPO[allocation.poId] ?? 0) > 0).map((allocation) => ({ ...allocation, quantity: Number(qtyByPO[allocation.poId]), workers: [] }))
    const now = new Date().toISOString()
    const record: ManpowerReduction = { id: `PM-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`, area, position, contract, targetBefore: Number(targetBefore), targetAfter: Number(targetAfter), requestedDate, reason: reason.trim(), unallocatedQuantity: unallocatedReduction, allocations: allocationRecords, status: 'Menunggu Persetujuan Internal', createdBy: actorName, activities: [event('Pengajuan pengurangan dibuat', actorName, 'Client', reason.trim()), event('Menunggu persetujuan proses pengurangan', 'Simulasi lokal', 'Simulasi', 'Konfigurasi proses persetujuan belum tersedia; status ini hanya tersimpan di sesi browser.')], }
    onCreate(record)
  }
  return <section ref={dialogRef} className="po-create-dialog po-create-dialog--allocation reduction-create-dialog" role="dialog" aria-modal="true" aria-labelledby="reduction-create-title" onMouseDown={(event) => event.stopPropagation()}>
    <header><div><span className="po-eyebrow">PENGAJUAN CLIENT</span><h2 id="reduction-create-title">Buat Pengajuan Pengurangan Manpower</h2><p>PO tidak perlu dipilih di tahap awal. Alokasi yang cocok ditampilkan sebagai referensi pembagian.</p></div><Button variant="icon" onClick={onCancel} aria-label="Tutup"><X size={21} /></Button></header>
    <form className="reduction-create-form" onSubmit={(event) => { event.preventDefault(); submit() }} noValidate>
    <div className="po-create-body reduction-create-body">
      <div className="reduction-form-grid"><FormField label="Area"><SelectField value={area} options={areas.map((value) => ({ value, label: value }))} onValueChange={(value) => { setArea(value); setPosition(''); setContract(''); setQtyByPO({}) }} ariaLabel="Area kebutuhan" /></FormField><FormField label="Posisi"><SelectField value={position} options={positions.map((value) => ({ value, label: value }))} onValueChange={(value) => { setPosition(value); setContract(''); setQtyByPO({}) }} ariaLabel="Posisi kebutuhan" /></FormField><FormField label="Jenis kontrak"><SelectField value={contract} options={contracts.map((value) => ({ value, label: value }))} onValueChange={setContract} ariaLabel="Jenis kontrak" /></FormField><FormField label="Target disetujui saat ini (FPK)"><TextField type="number" min="1" step="1" value={targetBefore} onChange={(event) => setTargetBefore(event.target.value)} placeholder="Masukkan target dari FPK" aria-label="Target disetujui saat ini (FPK)" /></FormField><FormField label="Target baru"><TextField type="number" min="0" step="1" value={targetAfter} onChange={(event) => setTargetAfter(event.target.value)} placeholder="Masukkan target baru" aria-label="Target baru" /></FormField><FormField label="Tanggal efektif yang diminta"><DatePicker value={requestedDate} onChange={setRequestedDate} ariaLabel="Tanggal efektif yang diminta" required /></FormField><FormField label="Alasan pengurangan" className="reduction-form-wide"><TextAreaField value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Jelaskan alasan perubahan kebutuhan" /></FormField></div>
      <section className="reduction-allocation-preview"><div><strong>Pembagian selisih kebutuhan</strong><small>Pengurangan {reduction} · target belum teralokasi saat ini {currentUnallocated} · perlu dibagi ke Vendor {vendorReductionRequired}</small></div>{allocations.length ? allocations.map(({ poId, poNumber, vendor, max, activeAssignments, emptySlots }) => <div className="reduction-allocation-row" key={poId}><span><strong>{vendor}</strong><small>{poNumber} · komitmen {max} · penempatan tercatat {activeAssignments} · slot belum terisi {emptySlots} · data kandidat menunggu keputusan/disetujui belum tersedia</small></span><TextField className="reduction-allocation-input" aria-label={`Jumlah pengurangan ${poNumber}`} type="number" min="0" max={max} value={qtyByPO[poId] ?? ''} onChange={(event) => setQtyByPO((current) => ({ ...current, [poId]: event.target.value }))} /></div>) : <p>Tidak ada alokasi PO yang cocok. Selisih akan dicatat sebagai pengurangan pada kebutuhan yang belum teralokasi.</p>}<div className="reduction-quantity-summary"><span>Pengurangan pada kebutuhan belum dialokasikan</span><strong>{unallocatedReduction}</strong><span>Pembagian pengurangan Vendor</span><strong>{assigned}/{vendorReductionRequired}</strong></div></section>
      {error && <p className="reduction-error" role="alert">{error}</p>}
    </div>
      <footer className="reduction-create-footer"><Button variant="outline" onClick={onCancel}>Cancel</Button><Button variant="primary" type="submit">Submit Reduction Request</Button></footer>
    </form>
  </section>
}

function ReductionDetail({ request, role, vendorContext, actorName, orders, onBack, onUpdate, onConfirm }: { request: ManpowerReduction; role: POContextRole; vendorContext?: string; actorName: string; orders: IssuedPurchaseOrder[]; onBack: () => void; onUpdate: (id: string, change: (item: ManpowerReduction) => ManpowerReduction) => void; onConfirm: (action: string, payload?: Record<string, unknown>) => void }) {
  const [proposedDate, setProposedDate] = useState(request.requestedDate)
  const [dateNote, setDateNote] = useState('')
  const [counterDate, setCounterDate] = useState(request.requestedDate)
  const [counterNote, setCounterNote] = useState('')
  const [revisionNote, setRevisionNote] = useState('')
  const [rejectionNote, setRejectionNote] = useState('')
  const [workflowError, setWorkflowError] = useState('')
  const isVendorRequest = request.allocations.some((allocation) => allocation.vendor === vendorContext && orders.some((order) => order.number === allocation.poNumber && order.vendor === allocation.vendor))
  const scopedAllocations = role === 'Client' ? request.allocations : request.allocations.filter((allocation) => allocation.vendor === vendorContext)
  const eligibleEmployees = orders.filter((order) => scopedAllocations.some((allocation) => allocation.poNumber === order.number && order.vendor === allocation.vendor)).flatMap((order) => (order.fulfillments ?? []).filter((person) => person.position === request.position && person.contract === request.contract).map((person) => ({ ...person, po: order })))
  const [selectedWorkers, setSelectedWorkers] = useState<Record<string, string[]>>(() => Object.fromEntries(scopedAllocations.map((allocation) => [allocation.poNumber, allocation.workers])))
  const chosen = Object.values(selectedWorkers).flat()
  const toggleWorker = (poNumber: string, name: string) => setSelectedWorkers((current) => { const allocation = scopedAllocations.find((item) => item.poNumber === poNumber); const selectedNames = current[poNumber] ?? []; return { ...current, [poNumber]: selectedNames.includes(name) ? selectedNames.filter((person) => person !== name) : selectedNames.length < (allocation?.quantity ?? 0) ? [...selectedNames, name] : selectedNames } })
  const setVendorProposal = () => {
    if (!proposedDate || !dateNote.trim()) { setWorkflowError('Tanggal usulan dan alasan/catatan wajib diisi.'); return }
    setWorkflowError('')
    const workersByPO: Record<string, string[]> = {}
    for (const [poNumber, workerNames] of Object.entries(selectedWorkers)) workersByPO[poNumber] = workerNames
    onConfirm('Kirim usulan Vendor', { workersByPO, date: proposedDate, note: dateNote.trim() })
  }
  const setCounterproposal = () => { if (!counterDate || !counterNote.trim()) { setWorkflowError('Tanggal alternatif dan alasannya wajib diisi.'); return }; setWorkflowError(''); onConfirm('Ajukan usulan tanggal alternatif', { date: counterDate, note: counterNote.trim() }) }
  const datesAgree = request.allocations.every((allocation) => !allocation.proposedDate || allocation.proposedDate === request.requestedDate)
  const canSimulateAmendment = request.status === 'Menunggu Persetujuan Amendment'
  const canApply = request.status === 'Terjadwal' && request.agreedDate && new Date(`${request.agreedDate}T00:00:00`) <= new Date(new Date().toDateString())
  return <main className="content reduction-content"><div className="reduction-detail-heading"><Button variant="outline" onClick={onBack}><ArrowLeft size={16} />Kembali ke daftar</Button><span className={`reduction-status reduction-status--${statusTone(request.status)}`}><i />{request.status}</span></div><div className="reduction-detail-title"><div><span className="po-eyebrow">{request.id}</span><h1>{request.area} · {request.position}</h1><p>{request.contract} · dibuat oleh {request.createdBy}</p></div></div><div className="reduction-demo-note"><FileClock size={17} /><span><strong>Mode demo lokal.</strong> Perubahan dan riwayat disimpan di sesi browser. Layanan server persetujuan, penempatan, dan perubahan PO belum tersedia; simulasi tidak mengubah data PO atau pekerja.</span></div>
    <div className="reduction-summary-grid"><Surface><small>Target sebelum → sesudah</small><strong>{request.targetBefore} → {request.targetAfter}</strong></Surface><Surface><small>Jumlah pengurangan</small><strong>{request.targetBefore - request.targetAfter} orang</strong></Surface><Surface><small>Belum teralokasi</small><strong>{request.unallocatedQuantity} orang</strong></Surface><Surface><small>Tanggal diminta / disepakati</small><strong>{dateLabel(request.agreedDate ?? request.requestedDate)}</strong></Surface></div>
    <div className="reduction-detail-grid"><Surface className="reduction-detail-card"><header><UsersRound size={18} /><div><h2>Alokasi dan usulan pekerja</h2><p>{role === 'Client' ? 'Rincian seluruh alokasi Vendor yang terdampak.' : 'Rincian alokasi yang menjadi lingkup Vendor ini.'}</p></div></header>{scopedAllocations.length ? scopedAllocations.map((allocation) => <section className="reduction-allocation-card" key={allocation.poId}><strong>{allocation.vendor}</strong><span>{allocation.poNumber}</span><span>Rencana pengurangan: {allocation.quantity}</span><span>Slot/nama diusulkan: {allocation.workers.length}/{allocation.quantity}</span><small>Nama: {allocation.workers.join(', ') || 'Belum diusulkan'}</small><small>Tanggal usulan Vendor: {dateLabel(allocation.proposedDate)}{allocation.dateNote ? ` · ${allocation.dateNote}` : ''}</small></section>) : <EmptyState title="Tidak ada alokasi Vendor" text="Seluruh pengurangan ini tercatat pada kebutuhan yang belum dialokasikan." />}</Surface>
      <Surface className="reduction-detail-card"><header><ClipboardList size={18} /><div><h2>Alasan &amp; aktivitas</h2><p>{request.reason}</p></div></header><div className="reduction-timeline">{request.activities.map((activity) => <article key={activity.id}><i /><div><strong>{activity.label}</strong><span>{activity.actor} · {activity.role}</span>{activity.note && <p>{activity.note}</p>}<small>{timestampLabel(activity.at)}</small></div></article>)}</div></Surface></div>
    {role === 'Vendor' && isVendorRequest && request.status === 'Menunggu Usulan Vendor' && <Surface className="reduction-workflow-card"><h2>Usulkan nama dan tanggal efektif</h2><p>Pilih slot/pekerja yang sesuai dengan pengurangan alokasi Anda. Sistem demo hanya menampilkan penempatan yang terkait dengan PO di daftar ini.</p>{eligibleEmployees.length ? <div className="reduction-worker-list">{eligibleEmployees.map((worker) => { const allocation = scopedAllocations.find((item) => item.poNumber === worker.po.number); const names = selectedWorkers[worker.po.number] ?? []; return <label key={`${worker.po.number}-${worker.id}`}><input type="checkbox" checked={names.includes(worker.employeeName)} disabled={!names.includes(worker.employeeName) && names.length >= (allocation?.quantity ?? 0)} onChange={() => toggleWorker(worker.po.number, worker.employeeName)} /><span><strong>{worker.employeeName}</strong><small>{worker.position} · {worker.po.number}</small></span></label>})}</div> : <EmptyState title="Data penempatan tidak tersedia" text="Usulan nama dinonaktifkan sampai data slot/penempatan tersedia." />}<div className="reduction-inline-fields"><FormField label="Tanggal efektif usulan Vendor"><DatePicker value={proposedDate} onChange={setProposedDate} ariaLabel="Tanggal efektif usulan Vendor" required /></FormField><FormField label="Alasan / catatan tanggal"><TextField value={dateNote} onChange={(event) => setDateNote(event.target.value)} placeholder="Jelaskan bila tanggal berbeda" /></FormField></div>{workflowError && <p className="reduction-error" role="alert">{workflowError}</p>}<Button variant="primary" disabled={!scopedAllocations.length || scopedAllocations.some((allocation) => (selectedWorkers[allocation.poNumber] ?? []).length !== allocation.quantity) || !proposedDate || !dateNote.trim()} onClick={setVendorProposal}>Kirim Usulan Vendor</Button></Surface>}
    {role === 'Client' && request.status === 'Menunggu Persetujuan Internal' && <Surface className="reduction-workflow-card"><h2>Persetujuan internal kebutuhan</h2><p>Alur `reduction` dan daftar pemberi persetujuan belum terhubung ke aplikasi. Tombol di bawah hanya memajukan demo lokal.</p><FormField label="Alasan penolakan (wajib jika ditolak)"><textarea className="reduction-workflow-textarea" value={rejectionNote} onChange={(event) => setRejectionNote(event.target.value)} /></FormField><div className="action-footer"><Button variant="outline" disabled={!rejectionNote.trim()} onClick={() => onConfirm('Tolak permintaan', { note: rejectionNote.trim() })}>Tolak Pengajuan</Button><Button variant="primary" onClick={() => onConfirm('Setujui permintaan internal')}>Simulasikan Persetujuan Internal</Button></div></Surface>}
    {role === 'Client' && request.status === 'Menunggu Tinjauan Klien' && <Surface className="reduction-workflow-card"><h2>Tinjau usulan Vendor</h2><p>Periksa pilihan nama dan tanggal. Persetujuan nama tidak langsung mengubah penempatan atau PO.</p><div className="action-footer"><Button variant="outline" disabled={!revisionNote.trim()} onClick={() => onConfirm('Minta revisi usulan nama', { note: revisionNote.trim() })}>Minta Revisi Nama</Button><Button variant="primary" onClick={() => onConfirm('Setujui usulan nama')}>Setujui Nama</Button></div><FormField label="Catatan revisi nama (wajib jika meminta revisi)"><textarea className="reduction-workflow-textarea" value={revisionNote} onChange={(event) => setRevisionNote(event.target.value)} /></FormField><div className="reduction-inline-fields"><FormField label="Tanggal alternatif Client"><DatePicker value={counterDate} onChange={setCounterDate} ariaLabel="Tanggal alternatif Client" required /></FormField><FormField label="Alasan tanggal alternatif"><TextField value={counterNote} onChange={(event) => setCounterNote(event.target.value)} placeholder="Alasan perubahan tanggal" /></FormField></div>{workflowError && <p className="reduction-error" role="alert">{workflowError}</p>}<Button variant="outline" disabled={!counterDate || !counterNote.trim()} onClick={setCounterproposal}>Ajukan Usulan Tanggal Alternatif</Button><FormField label="Alasan penolakan (wajib jika ditolak)"><textarea className="reduction-workflow-textarea" value={rejectionNote} onChange={(event) => setRejectionNote(event.target.value)} /></FormField><Button variant="outline" className="reduction-danger-action" disabled={!rejectionNote.trim()} onClick={() => onConfirm('Tolak permintaan', { note: rejectionNote.trim() })}>Tolak Pengajuan</Button></Surface>}
    {role === 'Vendor' && isVendorRequest && request.status === 'Menunggu Respons Vendor' && <Surface className="reduction-workflow-card"><h2>Respons tanggal Client</h2><p>Tanggal usulan Client: {dateLabel(scopedAllocations[0]?.proposedDate)}. Vendor dapat menerima tanggal tersebut.</p>{scopedAllocations.every((allocation) => allocation.acceptedDate) ? <span className="reduction-status reduction-status--green"><i />Tanggal sudah disetujui oleh Vendor ini</span> : <Button variant="primary" onClick={() => onConfirm('Vendor menyetujui tanggal')}>Setujui Tanggal</Button>}</Surface>}
    {role === 'Client' && request.status === 'Menunggu Persetujuan Amendment' && <Surface className="reduction-workflow-card"><h2>Rancangan perubahan PO per Vendor</h2><p>Amendment dibuat setelah nama/slot dan tanggal disepakati. Persetujuan Procurement harus mengikuti alur tenant. Karena hak akses dan layanan perubahan PO belum ada, aksi ini hanya simulasi sesi dan tidak mengubah PO.</p><div className="reduction-amendment-list">{request.allocations.map((allocation) => <div key={allocation.poId}><strong>{allocation.poNumber}</strong><span>{allocation.vendor}</span><small>Pengurangan kuota: {allocation.quantity} · tanggal efektif {dateLabel(request.agreedDate)}</small></div>)}</div><Button variant="primary" onClick={() => onConfirm('Sahkan amendment (simulasi lokal)')}>Simulasikan Persetujuan Procurement</Button></Surface>}
    {role === 'Client' && request.status === 'Terjadwal' && <Surface className="reduction-workflow-card"><h2>Amendment terjadwal</h2><p>Versi baru hanya dapat berlaku pada tanggal yang disepakati setelah pengesahan. Target/PO demo tidak akan berubah tanpa layanan amendment.</p><Button variant="primary" disabled={!canApply} onClick={() => onConfirm('Catat penerapan efektif (simulasi lokal)')}>{canApply ? 'Catat Penerapan Efektif (Demo)' : `Berlaku pada ${dateLabel(request.agreedDate)}`}</Button></Surface>}
    {request.status === 'Efektif' && <Surface className="reduction-workflow-card"><h2>Rekonsiliasi setelah tanggal efektif</h2><p>Catat akhir penempatan aktual melalui data penempatan. Status target efektif tidak menyatakan pekerja sudah berhenti. Layanan dan absensi historis tetap dipertahankan.</p><span className="reduction-status reduction-status--green"><i />Tanggal efektif tercapai · belum ada perubahan penempatan dalam demo</span></Surface>}
    {role === 'Client' && request.status === 'Menunggu Tinjauan Klien' && !datesAgree && <p className="reduction-inline-warning">Tanggal Vendor berbeda dari tanggal yang diminta Client. Tanggal efektif belum disepakati.</p>}
  </main>
}
