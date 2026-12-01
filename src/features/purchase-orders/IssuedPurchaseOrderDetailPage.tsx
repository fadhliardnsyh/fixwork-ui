import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CalendarDays, CheckCircle2, CircleCheck, CircleX, Eye, FileSearch, MoreHorizontal, Plus, Send, Users } from 'lucide-react'
import { ActionPopover, Avatar, Button, Checkbox, EmptyState, motionDuration, PresenceGate, Surface, TextField, Toast, usePresence } from '../../components/ui'
import { DatePicker } from '../../components/DatePicker'
import type { ToastMessage } from '../../components/ui'
import { issuedPOCandidateData } from '../candidates/data'
import type { Candidate } from '../candidates/types'
import { demoCurrentActor } from '../../components/layout'
import { PurchaseOrderDetailShell, type PurchaseOrderDetailMetric } from './PurchaseOrderDetailShell'
import { getGoodsReceiptsForRole, getIssuedPODetailOrder, getIssuedPOId, getIssuedPORevisionNote, isDraftGoodsReceipt, isIssuedPOInRevision, type IssuedPurchaseOrder, type IssuedPurchaseOrderStatus, type POFulfillment, type POAttendance, type POGoodsReceipt, type POContextRole } from './issuedPurchaseOrders'
import { IssuedPOActionMenu } from './IssuedPOActionMenu'
import type { PurchaseOrderDirection } from './purchaseOrderTypes'
import { VendorPOActionMenu } from './VendorPOActionMenu'
import { FulfillmentActionModal, type FulfillmentAction, type FulfillmentActionValues } from './FulfillmentActionModal'
import { CandidateMiniProfileModal } from './CandidateMiniProfileModal'
import { AttendanceDetailModal, type AttendanceEventKey } from './AttendanceDetailModal'
import { AttendanceConfirmationModal, AttendanceCorrectionModal, BulkAttendanceConfirmationModal } from './AttendanceActionModals'
import { CreateGoodsReceiptModal } from './CreateGoodsReceiptModal'
import { SubmitGoodsReceiptModal } from './SubmitGoodsReceiptModal'
import { getAttendanceLocation, getAttendanceStatusClass } from './attendancePresentation'
import { formatGoodsReceiptPeriod, getGoodsReceiptEligibility, validateGoodsReceiptRange } from './goodsReceiptEligibility'
import { SharedDataTable } from '../../components/SharedDataTable'

const statusTone: Record<IssuedPurchaseOrderStatus, string> = { Draft: 'draft', 'In Approval': 'pending', 'Pending Vendor Response': 'progress', 'Vendor Revision': 'pending', 'Pending Client Confirmation': 'pending', Agreed: 'done', Closed: 'closed', Canceled: 'cancelled' }
const statusLabel: Record<IssuedPurchaseOrderStatus, string> = { Draft: 'Draf', 'In Approval': 'Menunggu Approval', 'Pending Vendor Response': 'Menunggu Approval Vendor', 'Vendor Revision': 'Revisi Vendor', 'Pending Client Confirmation': 'Menunggu Konfirmasi Klien', Agreed: 'Aktif', Closed: 'Ditutup', Canceled: 'Dibatalkan' }
const tabs = [
  { value: 'Ringkasan', label: 'Ringkasan' },
  { value: 'Kesepakatan', label: 'Kesepakatan' },
  { value: 'Pemenuhan & Penempatan', label: 'Pemenuhan & Penempatan' },
  { value: 'Layanan Harian', label: 'Layanan Harian' },
  { value: 'Realisasi Jasa & GR', label: 'Realisasi Jasa & GR' },
  { value: 'Perubahan PO', label: 'Perubahan PO' },
]

function AttendanceSelectionBar({ count, onClear, onConfirm }: { count: number; onClear: () => void; onConfirm: () => void }) {
  // Presence tracks only whether the toolbar is open. Count updates then reuse
  // the same portal node without restarting its entrance frame.
  const { rendered, visible } = usePresence(count > 0 ? true : null, motionDuration.modalExit)
  if (!rendered) return null
  return createPortal(<div className="attendance-selection-bar" data-visible={visible} role="region" aria-label="Tindakan absensi terpilih" aria-live="polite">
    <span className="attendance-selection-count"><Users size={17} aria-hidden="true" /><span>{count} kandidat dipilih</span></span>
    <Button variant="ghost" className="attendance-selection-clear" onClick={onClear}>Batal</Button>
    <Button variant="primary" className="attendance-selection-confirm" onClick={onConfirm}><CircleCheck size={16} />Konfirmasi Absensi</Button>
  </div>, document.body)
}

export function IssuedPurchaseOrderDetailPage({ order: selectedOrder, orders, direction = 'issued', poContextRole, initialTab = 'Ringkasan', onCreate, onUpdate, onRequest, onCancel, onApprove, onReject, onRevision, onResubmitRevision, onVendorApprove, onVendorRevision, onResolveVendorRevision, onViewCandidateProfile, onViewGoodsReceipt }: {
  order: IssuedPurchaseOrder
  orders: IssuedPurchaseOrder[]
  direction?: PurchaseOrderDirection
  poContextRole: POContextRole
  initialTab?: string
  onCreate: (order: IssuedPurchaseOrder) => void
  onUpdate: (order: IssuedPurchaseOrder) => void
  onRequest: (order: IssuedPurchaseOrder) => void
  onCancel: (order: IssuedPurchaseOrder, reason: string) => void
  onApprove: (order: IssuedPurchaseOrder) => void
  onReject: (order: IssuedPurchaseOrder, reason: string) => void
  onRevision: (order: IssuedPurchaseOrder, note: string) => void
  onResubmitRevision: (order: IssuedPurchaseOrder) => void
  onVendorApprove: (order: IssuedPurchaseOrder) => void
  onVendorRevision: (order: IssuedPurchaseOrder, requestedChange: string, note: string) => void
  onResolveVendorRevision: (order: IssuedPurchaseOrder) => void
  onViewCandidateProfile: (candidate: Candidate) => void
  onViewGoodsReceipt: (receipt: POGoodsReceipt, direction: PurchaseOrderDirection) => void
}) {
  const order = getIssuedPODetailOrder(selectedOrder)
  const [tab, setTab] = useState(initialTab)
  const [erpNumber, setErpNumber] = useState(order.erpNumber ?? '')
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const [fulfillmentAction, setFulfillmentAction] = useState<{ id: string; action: FulfillmentAction } | null>(null)
  const [openFulfillmentMenu, setOpenFulfillmentMenu] = useState<string | null>(null)
  const [miniProfileCandidate, setMiniProfileCandidate] = useState<Candidate | null>(null)
  const [attendanceDetail, setAttendanceDetail] = useState<{ attendanceId: string; event: AttendanceEventKey } | null>(null)
  const [confirmAttendanceId, setConfirmAttendanceId] = useState<string | null>(null)
  const [correctionAttendanceId, setCorrectionAttendanceId] = useState<string | null>(null)
  const [attendanceProcessingId, setAttendanceProcessingId] = useState<string | null>(null)
  const [bulkAttendanceConfirmOpen, setBulkAttendanceConfirmOpen] = useState(false)
  const [selectedAttendanceIds, setSelectedAttendanceIds] = useState<string[]>([])
  const [selectionConfirmationOpen, setSelectionConfirmationOpen] = useState(false)
  const [selectedAttendanceProcessing, setSelectedAttendanceProcessing] = useState(false)
  const [createGoodsReceiptOpen, setCreateGoodsReceiptOpen] = useState(false)
  const [submitGoodsReceiptId, setSubmitGoodsReceiptId] = useState<string | null>(null)
  const [bulkAttendanceProcessing, setBulkAttendanceProcessing] = useState(false)
  const bulkAttendanceLock = useRef(false)
  const selectedAttendanceLock = useRef(false)
  const [openAttendanceMenu, setOpenAttendanceMenu] = useState<string | null>(null)
  const [openGoodsReceiptMenu, setOpenGoodsReceiptMenu] = useState<string | null>(null)
  const closeMiniProfile = useCallback(() => setMiniProfileCandidate(null), [])
  const closeCreateGoodsReceipt = useCallback(() => setCreateGoodsReceiptOpen(false), [])
  const [attendanceDate, setAttendanceDate] = useState(() => {
    const latestSampleDate = (order.attendance ?? []).reduce((latest, item) => item.date > latest ? item.date : latest, '')
    if (latestSampleDate) return latestSampleDate
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  })
  const fulfillmentMenuRef = useRef<HTMLDivElement>(null)
  const attendanceMenuRef = useRef<HTMLDivElement>(null)
  const goodsReceiptMenuRef = useRef<HTMLDivElement>(null)
  const formatDate = (date: string) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`))
  const formatLongDate = (date: string) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`))
  const formatActivityDate = (date: string) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }).format(new Date(date))
  const revisionNote = getIssuedPORevisionNote(order)
  const positions = useMemo(() => {
    const grouped = new Map<string, { position: string; contract: string; quota: number }>()
    for (const line of order.allocations ?? []) {
      const key = `${line.position}\u0000${line.contract}`
      const current = grouped.get(key)
      grouped.set(key, { position: line.position, contract: line.contract, quota: (current?.quota ?? 0) + line.quota })
    }
    return [...grouped.values()]
  }, [order.allocations])
  const metrics: PurchaseOrderDetailMetric[] = [
    { label: 'Qty PO', value: `${order.quota} kandidat`, helper: 'Total kuota pada PO', icon: Users },
    { label: 'Mulai kerja terverifikasi', value: order.fulfillments ? order.fulfillments.filter((item) => Boolean(item.startedAt)).length : 'Belum tersedia', helper: order.fulfillments ? 'Jumlah mulai kerja yang terverifikasi' : 'Data verifikasi belum tersedia', icon: CheckCircle2 },
    { label: 'Tanggal dibutuhkan', value: formatDate(order.requiredDate), icon: CalendarDays },
    { label: 'Tanggal komitmen', value: order.committedDate ? formatDate(order.committedDate) : 'Belum disepakati', icon: CalendarDays },
  ]
  const saveErpReference = () => {
    onUpdate({ ...order, erpNumber: erpNumber.trim() || undefined })
    setToast({ id: Date.now(), text: `Referensi PO ERP ${order.number} berhasil disimpan pada sesi demo.` })
  }
  const inactive = order.status !== 'Agreed'
  const inactiveTabMessages: Record<string, { title: string; text: string }> = {
    'Pemenuhan & Penempatan': { title: 'Belum Dapat Menampilkan Data Pemenuhan & Penempatan', text: 'Data pemenuhan & penempatan akan tampil jika PO sudah aktif.' },
    'Layanan Harian': { title: 'Belum Dapat Menampilkan Layanan Harian', text: 'Data layanan harian akan tampil jika PO sudah aktif.' },
    'Realisasi Jasa & GR': { title: 'Belum Dapat Menampilkan Realisasi Jasa & GR', text: 'Data realisasi jasa & GR akan tampil jika PO sudah aktif.' },
    'Perubahan PO': { title: 'Belum Dapat Menampilkan Perubahan PO', text: 'Data perubahan PO akan tampil jika terdapat perubahan pada PO ini.' },
  }

  const saveFulfillmentAction = (values: FulfillmentActionValues) => {
    if (!fulfillmentAction) return
    const employee = order.fulfillments?.find((item) => item.id === fulfillmentAction.id)
    if (!employee) throw new Error('Data pemenuhan tidak ditemukan.')
    const occurredAt = new Date().toISOString()
    const label = fulfillmentAction.action === 'start' ? 'Mulai kerja dikonfirmasi' : fulfillmentAction.action === 'reschedule' ? 'Jadwal mulai kerja diubah' : 'Kandidat membatalkan bergabung'
    const auditNote = fulfillmentAction.action === 'reschedule' ? `Tanggal rencana diubah dari ${employee.plannedStartDate} menjadi ${values.date}.` : values.note
    const historyItem = { id: `${Date.now()}`, label, actor: demoCurrentActor.name, occurredAt, ...(auditNote ? { note: auditNote } : {}), ...(fulfillmentAction.action === 'reschedule' ? { previousDate: employee.plannedStartDate, newDate: values.date } : {}) }
    const updatedFulfillments = order.fulfillments!.map((item) => item.id !== employee.id ? item : {
      ...item,
      ...(fulfillmentAction.action === 'start' ? { plannedStartDate: values.date!, startedAt: occurredAt, reporter: values.reporter, note: values.note } : {}),
      ...(fulfillmentAction.action === 'reschedule' ? { plannedStartDate: values.date! } : {}),
      ...(fulfillmentAction.action === 'cancel' ? { canceledAt: occurredAt, reporter: values.reporter, note: values.note } : {}),
      history: [...(item.history ?? []), historyItem],
    })
    onUpdate({ ...order, fulfillments: updatedFulfillments, activities: [...(order.activities ?? []), { id: historyItem.id, label, actor: demoCurrentActor.name, actorRole: demoCurrentActor.role, occurredAt, ...(auditNote ? { note: auditNote } : {}) }] })
    setFulfillmentAction(null)
    setToast({ id: Date.now(), text: `${label} untuk ${employee.employeeName}.` })
  }

  const fulfillmentCandidate = (person: POFulfillment) => issuedPOCandidateData.find((candidate) => candidate.id === person.candidateId) ?? issuedPOCandidateData.find((candidate) => candidate.name === person.employeeName)
  const fulfillmentCount = order.fulfillments?.length ?? 0
  const fulfillmentContent = <Surface className="po-detail-section"><div className="po-detail-section-heading"><div><h2>Pemenuhan &amp; Penempatan</h2><p>Data penempatan yang tercatat pada PO ini.</p></div><span className="po-detail-count">{fulfillmentCount} kandidat</span></div><div className="po-detail-table-wrap"><SharedDataTable dataCount={fulfillmentCount} caption="Pemenuhan dan penempatan PO" stickyActionColumn><table className="po-detail-table po-fulfillment-table"><thead><tr><th>Kandidat</th><th>Status</th><th>Rencana</th><th>Catatan</th><th>Aksi</th></tr></thead><tbody>{fulfillmentCount ? order.fulfillments!.map((person) => {
    const actions = [
      ...(person.startedAt || person.canceledAt ? [] : [{ label: 'Konfirmasi Mulai Kerja', icon: <CheckCircle2 size={16} />, onSelect: () => setFulfillmentAction({ id: person.id, action: 'start' }) }]),
      ...(person.canceledAt ? [] : [{ label: 'Jadwalkan Ulang', icon: <CalendarDays size={16} />, onSelect: () => setFulfillmentAction({ id: person.id, action: 'reschedule' }) }]),
      ...(person.canceledAt ? [] : [{ label: 'Batal Gabung', icon: <FileSearch size={16} />, onSelect: () => setFulfillmentAction({ id: person.id, action: 'cancel' }) }]),
    ]
    const lastChange = person.history?.[person.history.length - 1]
    const candidate = fulfillmentCandidate(person)
    const [contractType = person.contract, grade = ''] = (candidate?.contractType ? `${candidate.contractType} ${candidate.grade ?? ''}` : person.contract).split(/\s+/, 2)
    return <tr key={person.id}><td>{candidate ? <button type="button" className="po-candidate-trigger" onClick={() => setMiniProfileCandidate(candidate)} aria-label={`Lihat profil ${candidate.name}`}><Avatar candidate={candidate} /><span><strong>{candidate.name}</strong><small>{candidate.applications[0]?.job ?? person.position} · {candidate.contractType ?? contractType} · {candidate.grade ?? grade}</small></span></button> : <div className="po-candidate-trigger is-unavailable"><span className="avatar avatar-slate" aria-hidden="true">{person.employeeName.split(' ').map((part) => part[0]).join('').slice(0, 2)}</span><span><strong>{person.employeeName}</strong><small>{person.position} · {contractType} · {grade}</small></span></div>}</td><td><span className={`po-fulfillment-status${person.startedAt ? ' is-confirmed' : person.canceledAt ? ' is-canceled' : ''}`}>{person.startedAt ? 'Mulai kerja terverifikasi' : person.canceledAt ? 'Batal bergabung' : 'Disetujui'}</span>{person.reporter && <small>Pelapor: {person.reporter}</small>}</td><td>{formatDate(person.plannedStartDate)}{lastChange?.previousDate && <small>Jadwal sebelumnya: {formatDate(lastChange.previousDate)}</small>}</td><td>{person.note || '—'}</td><td><div className="po-action-control" ref={openFulfillmentMenu === person.id ? fulfillmentMenuRef : undefined}><Button variant="icon" className="po-action" aria-label={`Aksi ${person.employeeName}`} aria-expanded={openFulfillmentMenu === person.id} onClick={() => setOpenFulfillmentMenu(openFulfillmentMenu === person.id ? null : person.id)}><MoreHorizontal size={21} /></Button><ActionPopover open={openFulfillmentMenu === person.id} anchorRef={fulfillmentMenuRef} label={`Aksi ${person.employeeName}`} onClose={() => setOpenFulfillmentMenu(null)} actions={actions} /></div></td></tr>
  }) : <EmptyState asTableRow colSpan={5} className="empty-state--table" title="Belum ada data pemenuhan & penempatan" text="Data pemenuhan dan penempatan akan tampil setelah kandidat tercatat pada PO ini." />}</tbody></table></SharedDataTable></div></Surface>

  const selectedPOId = getIssuedPOId(order)
  const attendanceForPO = (order.attendance ?? []).filter((item) => !item.poId || item.poId === selectedPOId)
  const goodsReceiptEligibility = getGoodsReceiptEligibility(order)
  const goodsReceiptsForPO = getGoodsReceiptsForRole(goodsReceiptEligibility.receipts, poContextRole)
  const eligibleGoodsReceiptAttendance = goodsReceiptEligibility.eligibleAttendance
  const attendanceRows = attendanceForPO.filter((item) => item.date === attendanceDate)
  const getAttendanceCandidate = (item: POAttendance) => {
    const fulfillment = order.fulfillments?.find((person) => person.id === item.fulfillmentId && (!person.poId || person.poId === selectedPOId))
    return { candidate: fulfillment ? issuedPOCandidateData.find((person) => person.id === fulfillment.candidateId) : undefined, fulfillment }
  }
  const createGoodsReceipt = (fromDate: string, toDate: string, requestedAttendanceIds: string[]) => {
    const latestOrder = getIssuedPODetailOrder(orders.find((item) => getIssuedPOId(item) === selectedPOId || item.number === selectedPOId) ?? order)
    if (poContextRole !== 'Vendor' || direction !== 'received' || latestOrder.status !== 'Agreed') throw new Error('GR hanya dapat dibuat oleh Vendor pada konteks Penerimaan PO yang berstatus Aktif.')
    const latestEligibility = getGoodsReceiptEligibility(latestOrder)
    const validation = validateGoodsReceiptRange(fromDate, toDate, latestEligibility)
    if (!validation.valid) throw new Error(validation.message)
    const validIds = validation.attendance.map((item) => item.id).sort()
    const selectedIds = [...requestedAttendanceIds].sort()
    if (!selectedIds.length || selectedIds.length !== validIds.length || selectedIds.some((id, index) => id !== validIds[index])) {
      throw new Error('Data absensi pada periode tersebut berubah atau sudah tercatat pada GR lain. Periksa kembali tanggal yang dipilih.')
    }
    const currentReceipts = latestEligibility.receipts
    const allKnownReceipts = orders.flatMap((item) => getIssuedPODetailOrder(item).goodsReceipts ?? [])
    const generatedAt = new Date()
    const prefix = `GR${generatedAt.getFullYear()}${String(generatedAt.getMonth() + 1).padStart(2, '0')}`
    const sequence = allKnownReceipts.reduce((max, receipt) => {
      if (!receipt.number.startsWith(prefix)) return max
      const suffix = Number(receipt.number.slice(prefix.length))
      return Number.isFinite(suffix) ? Math.max(max, suffix) : max
    }, 0) + 1
    const number = `${prefix}${String(sequence).padStart(4, '0')}`
    const receipt: POGoodsReceipt = {
      id: `gr-${number.toLowerCase()}`,
      poId: selectedPOId,
      number,
      period: formatGoodsReceiptPeriod(fromDate, toDate),
      startDate: fromDate,
      endDate: toDate,
      attendanceCount: validation.attendance.length,
      status: 'Draft',
      occurredAt: generatedAt.toISOString(),
      attendanceIds: validIds,
    }
    const receiptsForOtherPOs = (latestOrder.goodsReceipts ?? []).filter((item) => item.poId && item.poId !== selectedPOId)
    onUpdate({ ...latestOrder, goodsReceipts: [...receiptsForOtherPOs, ...currentReceipts, receipt] })
    setCreateGoodsReceiptOpen(false)
    setToast({ id: Date.now(), text: `Draft ${receipt.number} berhasil dibuat dari ${validIds.length} catatan absensi terkonfirmasi.` })
  }
  const submitGoodsReceipt = async (receiptId: string) => {
    if (poContextRole !== 'Vendor' || direction !== 'received' || order.status !== 'Agreed') throw new Error('Hanya Vendor pada konteks Penerimaan PO yang dapat mengirim GR untuk PO berstatus Aktif.')
    const latestOrder = getIssuedPODetailOrder(orders.find((item) => getIssuedPOId(item) === selectedPOId || item.number === selectedPOId) ?? order)
    const latestReceipts = latestOrder.goodsReceipts ?? []
    const receipt = latestReceipts.find((item) => item.id === receiptId && (!item.poId || item.poId === selectedPOId))
    if (!receipt) throw new Error('Data GR tidak ditemukan pada Purchase Order ini.')
    if (!['draft', 'draf'].includes(receipt.status.toLocaleLowerCase('id-ID'))) throw new Error('GR ini sudah pernah dikirim dan tidak dapat dikirim kembali.')
    const ids = receipt.attendanceIds ?? []
    if (!ids.length) throw new Error('GR ini belum memiliki tautan ke catatan absensi. Buat GR baru dari periode yang memenuhi syarat.')
    const latestWithoutThisReceipt = { ...latestOrder, goodsReceipts: latestReceipts.filter((item) => item.id !== receipt.id) }
    const validationStart = receipt.startDate ?? ids.map((id) => latestOrder.attendance?.find((item) => item.id === id)?.date).filter((date): date is string => Boolean(date)).sort()[0] ?? ''
    const savedDates = ids.map((id) => latestOrder.attendance?.find((item) => item.id === id)?.date).filter((date): date is string => Boolean(date)).sort()
    const validationEnd = receipt.endDate ?? savedDates[savedDates.length - 1] ?? ''
    const eligibilityValidation = validateGoodsReceiptRange(validationStart, validationEnd, getGoodsReceiptEligibility(latestWithoutThisReceipt))
    if (!eligibilityValidation.valid) throw new Error(eligibilityValidation.message)
    const eligibleIds = eligibilityValidation.attendance.map((item) => item.id).sort()
    const savedIds = [...ids].sort()
    if (eligibleIds.length !== savedIds.length || eligibleIds.some((id, index) => id !== savedIds[index])) throw new Error('Daftar absensi pada GR tidak lagi sesuai dengan tanggal yang memenuhi syarat. Buat ulang GR dari data absensi terbaru.')
    const otherIncludedIds = new Set(latestReceipts.filter((item) => item.id !== receipt.id).flatMap((item) => item.attendanceIds ?? []))
    const attendanceById = new Map((latestOrder.attendance ?? []).map((item) => [item.id, item]))
    const selectedAttendance = ids.map((id) => attendanceById.get(id))
    if (selectedAttendance.some((item) => !item || item.confirmationStatus !== 'Terkonfirmasi' || item.poId && item.poId !== selectedPOId || otherIncludedIds.has(item.id))) {
      throw new Error('Sebagian absensi sudah berubah, belum dikonfirmasi Klien, atau telah dimasukkan ke GR lain. Periksa kembali data absensi.')
    }
    const submittedAt = new Date().toISOString()
    const updatedReceipts = latestReceipts.map((item) => item.id === receipt.id ? { ...item, status: 'Pending Client Confirmation', submittedAt, submittedBy: latestOrder.vendor } : item)
    onUpdate({ ...latestOrder, goodsReceipts: updatedReceipts })
    setSubmitGoodsReceiptId(null)
    setToast({ id: Date.now(), text: `${receipt.number} berhasil dikirim kepada Klien untuk ditinjau.` })
  }
  const formatDuration = (item: POAttendance) => {
    let minutes = item.durationMinutes
    if (minutes === undefined && item.checkIn && item.checkOut) {
      const [inHour, inMinute] = item.checkIn.split(':').map(Number)
      const [outHour, outMinute] = item.checkOut.split(':').map(Number)
      minutes = Math.max(0, (outHour * 60 + outMinute) - (inHour * 60 + inMinute))
    }
    return minutes === undefined ? 'Belum tersedia' : `${Math.floor(minutes / 60)} jam ${minutes % 60} menit`
  }
  const getAttendanceEmployeeDetails = (item: POAttendance) => {
    const { candidate, fulfillment } = getAttendanceCandidate(item)
    return {
      candidate,
      employeeName: item.employeeName,
      position: fulfillment?.position ?? candidate?.applications[0]?.job ?? 'Posisi belum tersedia',
      contract: fulfillment?.contract ?? candidate?.contractType ?? 'Kontrak belum tersedia',
      date: item.date,
    }
  }
  const saveAttendanceUpdate = async (selected: POAttendance, update: (record: POAttendance) => POAttendance) => {
    if (inactive) throw new Error('Absensi hanya dapat diproses pada PO aktif.')
    if (attendanceProcessingId) throw new Error('Permintaan absensi sedang diproses.')
    const records = order.attendance ?? []
    const selectedRecord = records.find((item) => item.id === selected.id && item.date === selected.date && (!item.poId || item.poId === selectedPOId))
    if (!selectedRecord) throw new Error('Catatan absensi terpilih tidak ditemukan.')
    setAttendanceProcessingId(selectedRecord.id)
    try {
      const nextAttendance = records.map((item) => item.id === selectedRecord.id && item.date === selectedRecord.date && (!item.poId || item.poId === selectedPOId) ? update(item) : item)
      await onUpdate({ ...order, attendance: nextAttendance })
    } finally {
      setAttendanceProcessingId(null)
    }
  }
  const confirmAttendance = async (selected: POAttendance) => {
    if (selected.confirmationStatus === 'Terkonfirmasi') return
    const occurredAt = new Date().toISOString()
    await saveAttendanceUpdate(selected, (record) => ({
      ...record,
      confirmationStatus: 'Terkonfirmasi',
      attendanceHistory: [...(record.attendanceHistory ?? []), { id: `attendance-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, action: 'confirmed', actor: demoCurrentActor.name, occurredAt }],
    }))
    setToast({ id: Date.now(), text: `Absensi ${selected.employeeName} pada ${formatDate(selected.date)} berhasil dikonfirmasi.` })
  }
  const requestAttendanceCorrection = async (selected: POAttendance, note: string) => {
    const occurredAt = new Date().toISOString()
    await saveAttendanceUpdate(selected, (record) => ({
      ...record,
      confirmationStatus: 'Perlu Koreksi',
      attendanceHistory: [...(record.attendanceHistory ?? []), { id: `attendance-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, action: 'correction-requested', note, actor: demoCurrentActor.name, occurredAt }],
    }))
    setToast({ id: Date.now(), text: `Permintaan koreksi absensi ${selected.employeeName} pada ${formatDate(selected.date)} berhasil dikirim.` })
  }
  const openAttendanceDetail = (attendanceId: string, event: AttendanceEventKey) => setAttendanceDetail({ attendanceId, event })
  const eligibleAttendanceRows = attendanceRows.filter((item) => !item.confirmationStatus || item.confirmationStatus === 'Belum Dikonfirmasi')
  const attendanceDatasetKey = attendanceRows.map((item) => [item.id, item.poId, item.fulfillmentId, item.employeeName, item.date, item.confirmationStatus, item.checkIn, item.checkOut, item.status].join('~')).join('|')
  useEffect(() => {
    setSelectedAttendanceIds([])
    setSelectionConfirmationOpen(false)
  }, [selectedPOId, attendanceDate, attendanceDatasetKey])
  useEffect(() => {
    if (tab !== 'Layanan Harian') {
      setSelectedAttendanceIds([])
      setSelectionConfirmationOpen(false)
    }
  }, [tab])
  const selectedIdSet = new Set(selectedAttendanceIds)
  const selectedEligibleRows = eligibleAttendanceRows.filter((item) => selectedIdSet.has(item.id))
  const allEligibleSelected = eligibleAttendanceRows.length > 0 && selectedEligibleRows.length === eligibleAttendanceRows.length
  const someEligibleSelected = selectedEligibleRows.length > 0 && !allEligibleSelected
  const toggleAttendanceSelection = (attendanceId: string, checked: boolean) => {
    setSelectedAttendanceIds((current) => checked ? [...new Set([...current, attendanceId])] : current.filter((id) => id !== attendanceId))
  }
  const toggleAllEligibleAttendance = (checked: boolean) => {
    setSelectedAttendanceIds(checked ? eligibleAttendanceRows.map((item) => item.id) : [])
  }
  const confirmSelectedAttendance = async () => {
    if (!selectedAttendanceIds.length || inactive || selectedAttendanceLock.current) return
    selectedAttendanceLock.current = true
    setSelectedAttendanceProcessing(true)
    try {
      const latestOrder = getIssuedPODetailOrder(orders.find((item) => getIssuedPOId(item) === selectedPOId || item.number === selectedPOId) ?? order)
      if (latestOrder.status !== 'Agreed') throw new Error('Konfirmasi absensi hanya dapat dilakukan pada PO aktif.')
      const currentAttendance = latestOrder.attendance ?? []
      const ids = [...new Set(selectedAttendanceIds)]
      const rows = currentAttendance.filter((item) => ids.includes(item.id) && item.date === attendanceDate && (!item.poId || item.poId === selectedPOId))
      if (rows.length !== ids.length || rows.some((item) => item.confirmationStatus && item.confirmationStatus !== 'Belum Dikonfirmasi')) {
        throw new Error('Pilihan absensi berubah atau tidak lagi memenuhi syarat. Tinjau kembali data pada tanggal ini.')
      }
      const occurredAt = new Date().toISOString()
      const selectedIds = new Set(ids)
      const updatedAttendance = currentAttendance.map((item) => selectedIds.has(item.id) && item.date === attendanceDate && (!item.poId || item.poId === selectedPOId)
        ? { ...item, confirmationStatus: 'Terkonfirmasi' as const, attendanceHistory: [...(item.attendanceHistory ?? []), { id: `attendance-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, action: 'confirmed' as const, actor: demoCurrentActor.name, occurredAt }] }
        : item)
      await onUpdate({ ...latestOrder, attendance: updatedAttendance })
      setSelectedAttendanceIds([])
      setToast({ id: Date.now(), text: `${ids.length} absensi berhasil dikonfirmasi untuk ${formatDate(attendanceDate)}.` })
    } finally {
      selectedAttendanceLock.current = false
      setSelectedAttendanceProcessing(false)
    }
  }
  const confirmAllAttendance = async () => {
    if (!eligibleAttendanceRows.length || inactive || bulkAttendanceLock.current) return
    bulkAttendanceLock.current = true
    setBulkAttendanceProcessing(true)
    try {
      const eligibleIds = new Set(eligibleAttendanceRows.map((item) => item.id))
      const nextAttendance = attendanceForPO.map((item) => eligibleIds.has(item.id) ? { ...item, confirmationStatus: 'Terkonfirmasi' as const } : item)
      await onUpdate({ ...order, attendance: [...(order.attendance ?? []).filter((item) => item.poId && item.poId !== selectedPOId), ...nextAttendance] })
      setToast({ id: Date.now(), text: `${eligibleIds.size} absensi berhasil dikonfirmasi untuk ${formatDate(attendanceDate)}.` })
    } finally {
      bulkAttendanceLock.current = false
      setBulkAttendanceProcessing(false)
    }
  }
  const pendingAttendance = eligibleAttendanceRows.length > 0
  const correctionNeeded = attendanceRows.some((item) => item.confirmationStatus === 'Perlu Koreksi')
  const attendanceEmptyTitle = attendanceForPO.length ? 'Tidak ada absensi pada tanggal ini' : 'Belum ada data absensi'
  const attendanceEmptyText = attendanceForPO.length ? 'Pilih tanggal lain untuk melihat catatan absensi PO ini.' : 'Catatan absensi akan tampil setelah kehadiran tercatat pada PO ini.'
  const selectedConfirmationRecord = attendanceRows.find((item) => item.id === confirmAttendanceId)
  const selectedCorrectionRecord = attendanceRows.find((item) => item.id === correctionAttendanceId)
  const selectionConfirmationRecord = selectedEligibleRows[0]
  const confirmationRecordForDialog = selectionConfirmationOpen ? selectionConfirmationRecord : selectedConfirmationRecord
  const confirmationRecordCount = selectionConfirmationOpen ? selectedEligibleRows.length : 1
  const attendanceSummaryLabel = correctionNeeded ? 'Perlu Koreksi' : pendingAttendance ? 'Butuh Konfirmasi' : 'Terkonfirmasi'
  const attendanceSummaryClass = attendanceRows.length && !pendingAttendance && !correctionNeeded ? ' is-confirmed' : correctionNeeded ? ' is-correction-requested' : ''
  const attendanceContent = <div className="po-detail-sections"><div className="po-attendance-toolbar"><DatePicker value={attendanceDate} onChange={setAttendanceDate} ariaLabel="Tanggal layanan harian" /><Button variant="primary" className="po-attendance-confirm-all" onClick={() => setBulkAttendanceConfirmOpen(true)} disabled={!eligibleAttendanceRows.length || Boolean(attendanceProcessingId) || bulkAttendanceProcessing || selectedAttendanceProcessing}>Konfirmasi Semua Absensi</Button></div><Surface className="po-detail-section po-attendance-section"><div className="po-detail-section-heading"><div><h2>Data Absensi</h2><p>Absensi kandidat pada {formatLongDate(attendanceDate)}.</p></div><div className={`po-attendance-summary${attendanceSummaryClass}`} role="status">{attendanceRows.length ? attendanceSummaryLabel : 'Tidak ada data'}</div></div><div className="po-attendance-table-wrap"><SharedDataTable dataCount={attendanceRows.length} caption="Data absensi PO" stickyActionColumn><table className="po-detail-table po-attendance-table"><caption className="sr-only">Data absensi, bukti masuk dan keluar, serta status kehadiran pada {formatLongDate(attendanceDate)}</caption><thead><tr><th><div className="po-attendance-select-heading"><Checkbox className="po-attendance-select-all-checkbox" indeterminate={someEligibleSelected} checked={allEligibleSelected} disabled={!eligibleAttendanceRows.length || inactive || selectedAttendanceProcessing || bulkAttendanceProcessing} onChange={(event) => toggleAllEligibleAttendance(event.currentTarget.checked)} aria-label="Pilih semua absensi yang memenuhi syarat pada tanggal ini" /><span>Kandidat</span></div></th><th>Status Konfirmasi Absensi</th><th>Absen Masuk</th><th>Absen Keluar</th><th>Status Kehadiran</th><th>Durasi Kerja</th><th>Metode Absensi</th><th>Aksi</th></tr></thead><tbody>{attendanceRows.length ? attendanceRows.map((item) => {
      const { candidate, fulfillment } = getAttendanceCandidate(item)
      const contract = fulfillment?.contract ?? candidate?.contractType ?? 'Belum tersedia'
      const confirmation = item.confirmationStatus ?? 'Belum Dikonfirmasi'
      const renderEvidence = (event: AttendanceEventKey) => {
        const time = event === 'checkIn' ? item.checkIn : item.checkOut
        const evidence = event === 'checkIn' ? item.checkInEvidence : item.checkOutEvidence
        const location = getAttendanceLocation(evidence)
        if (!time) return <div className="attendance-cell-empty" role="status">Data tidak tersedia</div>
        return <button type="button" className="attendance-evidence-trigger" onClick={() => openAttendanceDetail(item.id, event)} aria-label={`Lihat detail ${event === 'checkIn' ? 'absen masuk' : 'absen keluar'} ${item.employeeName}, ${time}`}>
          <span className="attendance-evidence-photo">{evidence?.photoUrl ? <img src={evidence.photoUrl} alt="" /> : <span>Foto tidak tersedia</span>}</span>
          <span className="attendance-evidence-copy"><strong>{time}</strong><small className={`attendance-location ${location.className}`}>{location.label}</small></span>
        </button>
      }
      const actions = [
        { label: 'Lihat Detail Absensi', icon: <Eye size={16} />, onSelect: () => openAttendanceDetail(item.id, item.checkIn ? 'checkIn' : 'checkOut') },
        { label: 'Konfirmasi Absensi', icon: <CircleCheck size={16} />, onSelect: () => { setSelectedAttendanceIds([]); setSelectionConfirmationOpen(false); setConfirmAttendanceId(item.id) }, disabled: inactive || item.confirmationStatus === 'Terkonfirmasi' || attendanceProcessingId === item.id || bulkAttendanceProcessing || selectedAttendanceProcessing },
        { label: 'Koreksi Absensi', icon: <CircleX size={16} />, onSelect: () => setCorrectionAttendanceId(item.id), disabled: inactive || attendanceProcessingId === item.id || bulkAttendanceProcessing },
      ]
      const isAttendanceSelectable = !inactive && (!item.confirmationStatus || item.confirmationStatus === 'Belum Dikonfirmasi') && !attendanceProcessingId && !bulkAttendanceProcessing && !selectedAttendanceProcessing
      const selectionDisabledReason = item.confirmationStatus === 'Terkonfirmasi' ? 'Absensi sudah dikonfirmasi' : item.confirmationStatus === 'Perlu Koreksi' ? 'Absensi memerlukan koreksi' : inactive ? 'PO belum aktif' : 'Absensi sedang diproses'
      return <tr key={item.id}><td className="po-attendance-candidate-cell"><div className="po-attendance-candidate-cell-inner"><Checkbox className="po-attendance-row-checkbox" checked={selectedIdSet.has(item.id) && isAttendanceSelectable} disabled={!isAttendanceSelectable} title={!isAttendanceSelectable ? selectionDisabledReason : `Pilih absensi ${item.employeeName}`} aria-label={`Pilih absensi ${item.employeeName} pada ${formatLongDate(item.date)}${!isAttendanceSelectable ? `, ${selectionDisabledReason}` : ''}`} onChange={(event) => toggleAttendanceSelection(item.id, event.currentTarget.checked)} /><div className="po-attendance-candidate">{candidate ? <Avatar candidate={candidate} /> : <span className="avatar avatar-slate" aria-hidden="true">{item.employeeName.split(/\s+/).map((part) => part[0]).join('').slice(0, 2)}</span>}<span><strong>{item.employeeName}</strong><small>{fulfillment?.position ?? candidate?.applications[0]?.job ?? 'Posisi belum tersedia'} · {contract}</small></span></div></div></td><td><span className={`po-attendance-confirmation${confirmation === 'Terkonfirmasi' ? ' is-confirmed' : confirmation === 'Perlu Koreksi' ? ' is-correction-requested' : ''}`}><i aria-hidden="true" />{confirmation}</span></td><td>{renderEvidence('checkIn')}</td><td>{renderEvidence('checkOut')}</td><td><span className={`po-attendance-status ${getAttendanceStatusClass(item.status)}`}><i aria-hidden="true" />{item.status}</span></td><td>{formatDuration(item)}</td><td>{item.method ?? 'Belum tersedia'}</td><td><div className="po-action-control" ref={openAttendanceMenu === item.id ? attendanceMenuRef : undefined}><Button variant="icon" className="po-action" aria-label={`Aksi absensi ${item.employeeName}`} aria-expanded={openAttendanceMenu === item.id} aria-haspopup="menu" onClick={() => setOpenAttendanceMenu(openAttendanceMenu === item.id ? null : item.id)}><MoreHorizontal size={21} /></Button><ActionPopover open={openAttendanceMenu === item.id} anchorRef={attendanceMenuRef} label={`Aksi absensi ${item.employeeName}`} onClose={() => setOpenAttendanceMenu(null)} actions={actions} /></div></td></tr>
    }) : <EmptyState asTableRow colSpan={8} className="empty-state--table" title={attendanceEmptyTitle} text={attendanceEmptyText} />}</tbody></table></SharedDataTable></div></Surface></div>

  const goodsReceiptCount = goodsReceiptsForPO.length
  const canCreateGoodsReceipt = poContextRole === 'Vendor' && direction === 'received' && !inactive
  const grStatusClass = (status: string) => status.toLocaleLowerCase('id-ID') === 'gr terbit' ? 'po-status--done' : ['draft', 'draf'].includes(status.toLocaleLowerCase('id-ID')) ? 'po-status--draft' : 'po-status--pending'
  const grStatusLabel = (status: string) => ['draft', 'draf'].includes(status.toLocaleLowerCase('id-ID')) ? 'Draf' : status.toLocaleLowerCase('id-ID') === 'pending client confirmation' ? 'Menunggu Konfirmasi Klien' : status
  const grContent = <Surface className="po-detail-section"><div className="po-detail-section-heading"><div><h2>Realisasi Jasa &amp; GR</h2><p>Goods Receipt yang tercatat untuk PO ini.</p></div><div className="gr-section-actions">{canCreateGoodsReceipt && <Button variant="primary" onClick={() => setCreateGoodsReceiptOpen(true)}><Plus size={16} />Buat GR</Button>}<span className="po-detail-count">{goodsReceiptCount} data</span></div></div><div className="po-detail-table-wrap"><SharedDataTable dataCount={goodsReceiptCount} caption="Realisasi Jasa dan GR" stickyActionColumn><table className="po-detail-table po-goods-receipt-table"><caption className="sr-only">Daftar Goods Receipt pada Purchase Order ini</caption><thead><tr><th>Nomor GR</th><th>Periode Absensi</th><th>Jumlah Data Absen</th><th>Status</th><th>Aksi</th></tr></thead><tbody>{goodsReceiptCount ? goodsReceiptsForPO.map((gr) => {
    const isDraft = isDraftGoodsReceipt(gr.status)
    const actions = [
      { label: 'Lihat Detail GR', icon: <Eye size={16} />, onSelect: () => onViewGoodsReceipt(gr, direction) },
      ...(isDraft ? [{ label: 'Kirim GR', icon: <Send size={16} />, onSelect: () => setSubmitGoodsReceiptId(gr.id) }] : []),
    ]
    return <tr key={gr.id}><td><button type="button" className="po-gr-number-link" onClick={() => onViewGoodsReceipt(gr, direction)}>{gr.number}</button></td><td>{gr.period}</td><td>{gr.attendanceCount} data</td><td><span className={`po-status ${grStatusClass(gr.status)}`}><i aria-hidden="true" />{grStatusLabel(gr.status)}</span></td><td><div className="po-action-control" ref={openGoodsReceiptMenu === gr.id ? goodsReceiptMenuRef : undefined}><Button variant="icon" className="po-action" aria-label={`Aksi ${gr.number}`} aria-expanded={openGoodsReceiptMenu === gr.id} aria-haspopup="menu" onClick={() => setOpenGoodsReceiptMenu(openGoodsReceiptMenu === gr.id ? null : gr.id)}><MoreHorizontal size={21} /></Button><ActionPopover open={openGoodsReceiptMenu === gr.id} anchorRef={goodsReceiptMenuRef} label={`Aksi ${gr.number}`} onClose={() => setOpenGoodsReceiptMenu(null)} actions={actions} /></div></td></tr>
  }) : <EmptyState asTableRow colSpan={5} className="empty-state--table" title="Belum ada data Realisasi Jasa & GR" text="Data realisasi jasa dan GR akan tampil setelah GR dibuat dari absensi terkonfirmasi." />}</tbody></table></SharedDataTable></div></Surface>

  const positionsTable = <Surface className="po-detail-section">
    <div className="po-detail-section-heading"><div><h2>Posisi Dalam PO</h2><p>Rincian kebutuhan dan kuota pada Purchase Order.</p></div><span className="po-detail-count">{positions.length} posisi</span></div>
    <div className="po-detail-table-wrap"><SharedDataTable dataCount={positions.length} caption="Posisi dalam PO"><table className="po-detail-table"><caption className="sr-only">Posisi, kontrak, kuota, dan SLA awal</caption><thead><tr><th>Posisi / Kebutuhan</th><th>Jenis Kontrak</th><th>Jumlah</th><th>SLA Awal</th></tr></thead><tbody>{positions.length ? positions.map((item) => <tr key={`${item.position}-${item.contract}`}><td>{item.position}</td><td>{item.contract}</td><td>{item.quota} kandidat</td><td>Belum tersedia</td></tr>) : <EmptyState asTableRow colSpan={4} className="empty-state--table" title="Data posisi belum tersedia" text="Rincian posisi untuk PO ini belum tersedia pada data yang diberikan." />}</tbody></table></SharedDataTable></div>
  </Surface>

  const sourceTable = <Surface className="po-detail-section">
    <div className="po-detail-section-heading"><div><h2>Sumber FPK</h2><p>Referensi FPK yang membentuk alokasi PO.</p></div><span className="po-detail-count">{order.allocations?.length ?? 0} sumber</span></div>
    <div className="po-detail-table-wrap"><SharedDataTable dataCount={order.allocations?.length ?? 0} caption="Sumber FPK dan alokasi PO"><table className="po-detail-table"><caption className="sr-only">Sumber FPK dan alokasi PO</caption><thead><tr><th>Referensi FPK</th><th>Mulai</th><th>Posisi &amp; Kontrak</th><th>Kuota diminta</th><th>Alokasi PO</th></tr></thead><tbody>{order.allocations?.length ? order.allocations.map((line) => <tr key={line.rowId}><td>{line.fpkNumber}</td><td>{formatDate(line.startDate)}</td><td>{line.position}<small>{line.contract}</small></td><td>{line.requestedQuota} kandidat</td><td>{line.quota} kandidat</td></tr>) : <EmptyState asTableRow colSpan={5} className="empty-state--table" title="Sumber FPK belum tersedia" text="Tidak ada rincian sumber FPK pada data PO ini." />}</tbody></table></SharedDataTable></div>
  </Surface>

  const changeHistory = order.changes?.length ? <Surface className="po-detail-section">
    <div className="po-detail-section-heading"><div><h2>Riwayat Perubahan PO</h2><p>Perubahan bidang yang tersimpan saat revisi dikirim kembali.</p></div><span className="po-detail-count">{order.changes.length} perubahan</span></div>
    <div className="po-detail-table-wrap"><SharedDataTable dataCount={order.changes?.length ?? 0} caption="Riwayat perubahan PO"><table className="po-detail-table po-change-table"><caption className="sr-only">Perubahan data Purchase Order</caption><thead><tr><th>Bagian</th><th>Sebelumnya</th><th>Sesudah</th><th>Diubah oleh</th><th>Waktu</th></tr></thead><tbody>{order.changes.map((change) => <tr key={change.id}><td><strong>{change.field}</strong></td><td>{change.before}</td><td>{change.after}</td><td>{change.actor}</td><td>{formatActivityDate(change.occurredAt)}</td></tr>)}</tbody></table></SharedDataTable></div>
  </Surface> : null

  const isChangesTab = tab === 'Perubahan PO'
  const inactiveTabMessage = inactiveTabMessages[tab]
  const emptyTitle = inactive && inactiveTabMessage
      ? inactiveTabMessage.title
      : isChangesTab
        ? inactiveTabMessage?.title ?? 'Belum ada perubahan PO'
        : `${tab} belum tersedia`
  const emptyText = isChangesTab
      ? inactiveTabMessage?.text ?? 'Data perubahan PO akan tampil jika terdapat perubahan pada PO ini.'
      : inactive && inactiveTabMessage
        ? inactiveTabMessage.text
        : 'Belum ada data untuk bagian ini pada PO tersebut.'
  const activeAttendance = attendanceDetail ? attendanceRows.find((item) => item.id === attendanceDetail.attendanceId) ?? null : null
  const canManageActiveAttendance = Boolean(activeAttendance && !inactive && (!activeAttendance.confirmationStatus || activeAttendance.confirmationStatus === 'Belum Dikonfirmasi'))
  const activeAttendanceLink = activeAttendance ? getAttendanceCandidate(activeAttendance) : undefined
  const activeAttendanceCandidate = activeAttendanceLink?.candidate
  const activeAttendanceFulfillment = activeAttendanceLink?.fulfillment

  return <><PurchaseOrderDetailShell number={order.number} direction={direction === 'received' ? 'Penerimaan PO' : 'Penerbitan PO'} client={order.client} vendor={order.vendor} status={isIssuedPOInRevision(order) ? 'Revisi' : statusLabel[order.status]} statusTone={statusTone[order.status]} statusContext={isIssuedPOInRevision(order) ? undefined : order.statusContext} metrics={metrics} tabs={tabs} activeTab={tab} onTabChange={setTab} actions={direction === 'received' ? <VendorPOActionMenu order={order} onApprove={onVendorApprove} onRequestRevision={onVendorRevision} /> : <IssuedPOActionMenu order={order} orders={orders} onCreate={onCreate} onUpdate={onUpdate} onRequest={onRequest} onCancel={onCancel} onApprove={onApprove} onReject={onReject} onRevision={onRevision} onResubmitRevision={onResubmitRevision} onResolveVendorRevision={onResolveVendorRevision} />}>
    {tab === 'Ringkasan' ? <div className="po-detail-grid po-detail-overview">
      <div className="po-detail-main">{positionsTable}{sourceTable}</div>
      <aside className="po-detail-side"><Surface className="po-detail-section po-activity-card"><div className="po-detail-section-heading"><div><h2>Aktivitas</h2><p>Riwayat yang tercatat untuk PO ini.</p></div></div>
        {revisionNote && <div className="po-revision-note-detail"><strong>Catatan Revisi</strong><p>{revisionNote}</p></div>}
        {order.activities?.length ? <ol className="po-activity-timeline" aria-label="Riwayat aktivitas PO">{order.activities.map((activity) => <li key={activity.id}><span className="po-activity-marker" aria-hidden="true" /><div><strong>{activity.label}</strong><small>{activity.actor} · {activity.actorRole} · {formatActivityDate(activity.occurredAt)}</small>{activity.note && <p>{activity.note}</p>}</div></li>)}</ol> : <EmptyState title="Belum ada data aktivitas" text="Riwayat aktivitas belum tersedia pada data PO ini." />}
      </Surface></aside>
  </div> : tab === 'Kesepakatan' ? <div className="po-detail-sections">
      <Surface className="po-detail-section po-erp-section">
        <div className="po-detail-section-heading"><div><h2>Referensi PO ERP</h2><p>Nomor referensi ERP yang tercatat pada data PO.</p></div><span className={`po-detail-state ${erpNumber.trim() ? 'is-present' : ''}`}>{erpNumber.trim() ? 'Sudah tercatat' : 'Belum diisi'}</span></div>
        <label className="po-detail-field-label" htmlFor="po-erp-number">Nomor Referensi PO ERP (Opsional)</label><div className="po-erp-edit-row"><TextField id="po-erp-number" value={erpNumber} onChange={(event) => setErpNumber(event.target.value)} placeholder="Masukkan Nomor Referensi PO ERP" aria-label="Nomor referensi PO ERP (opsional)" /><Button variant="primary" onClick={saveErpReference}>Simpan</Button></div>
        <p className="po-detail-helper">Nomor referensi ERP bersifat opsional.</p>
      </Surface>
      <Surface className="po-detail-section"><div className="po-detail-section-heading"><div><h2>Posisi dan Sumber Kebutuhan</h2><p>Hubungan posisi dalam PO dengan sumber FPK.</p></div></div><div className="po-detail-table-wrap"><SharedDataTable dataCount={order.allocations?.length ?? 0} caption="Posisi dan sumber kebutuhan"><table className="po-detail-table"><caption className="sr-only">Posisi dalam PO dan sumber kebutuhan</caption><thead><tr><th>Posisi / Kebutuhan</th><th>Jenis Kontrak</th><th>Jumlah PO</th><th>Sumber FPK</th></tr></thead><tbody>{order.allocations?.length ? order.allocations.map((line) => <tr key={line.rowId}><td>{line.position}</td><td>{line.contract}</td><td>{line.quota} kandidat</td><td>{line.fpkNumber}</td></tr>) : <EmptyState asTableRow colSpan={4} className="empty-state--table" title="Rincian posisi belum tersedia" text="Posisi dan sumber FPK belum tersedia pada data PO ini." />}</tbody></table></SharedDataTable></div></Surface>
    </div> : tab === 'Pemenuhan & Penempatan' ? (inactive ? <Surface className="po-detail-empty-panel"><EmptyState title={inactiveTabMessage.title} text={inactiveTabMessage.text} /></Surface> : fulfillmentContent)
      : tab === 'Layanan Harian' ? (inactive ? <Surface className="po-detail-empty-panel"><EmptyState title={inactiveTabMessage.title} text={inactiveTabMessage.text} /></Surface> : attendanceContent)
        : tab === 'Realisasi Jasa & GR' ? (inactive ? <Surface className="po-detail-empty-panel"><EmptyState title={inactiveTabMessage.title} text={inactiveTabMessage.text} /></Surface> : grContent)
          : tab === 'Perubahan PO' && changeHistory ? <div className="po-detail-sections">{changeHistory}</div> : <Surface className="po-detail-empty-panel"><EmptyState title={emptyTitle} text={emptyText} /></Surface>}
    </PurchaseOrderDetailShell>
    <AttendanceDetailModal key={activeAttendance ? `${activeAttendance.id}-${attendanceDetail?.event}` : 'attendance-detail-closed'} attendance={activeAttendance} candidate={activeAttendanceCandidate} position={activeAttendanceFulfillment?.position ?? activeAttendanceCandidate?.applications[0]?.job ?? 'Posisi belum tersedia'} contract={activeAttendanceFulfillment?.contract ?? activeAttendanceCandidate?.contractType ?? 'Kontrak belum tersedia'} initialEvent={attendanceDetail?.event ?? 'checkIn'} canManageAttendance={canManageActiveAttendance} onConfirmAttendance={() => { if (!activeAttendance) return; setAttendanceDetail(null); setCorrectionAttendanceId(null); setConfirmAttendanceId(activeAttendance.id) }} onRequestCorrection={() => { if (!activeAttendance) return; setAttendanceDetail(null); setConfirmAttendanceId(null); setCorrectionAttendanceId(activeAttendance.id) }} onClose={() => setAttendanceDetail(null)} />
    <PresenceGate show={Boolean(confirmationRecordForDialog)}>{confirmationRecordForDialog && <AttendanceConfirmationModal employee={getAttendanceEmployeeDetails(confirmationRecordForDialog)} covered={Boolean(attendanceDetail)} recordCount={confirmationRecordCount} poNumber={order.number} onClose={() => { setConfirmAttendanceId(null); setSelectionConfirmationOpen(false) }} onConfirm={() => selectionConfirmationOpen ? confirmSelectedAttendance() : confirmAttendance(confirmationRecordForDialog)} />}</PresenceGate>
    <PresenceGate show={Boolean(selectedCorrectionRecord)}>{selectedCorrectionRecord && <AttendanceCorrectionModal employee={getAttendanceEmployeeDetails(selectedCorrectionRecord)} covered={Boolean(attendanceDetail)} onClose={() => setCorrectionAttendanceId(null)} onSubmit={(note) => requestAttendanceCorrection(selectedCorrectionRecord, note)} />}</PresenceGate>
    <PresenceGate show={bulkAttendanceConfirmOpen}>{bulkAttendanceConfirmOpen && <BulkAttendanceConfirmationModal poNumber={order.number} date={attendanceDate} recordCount={eligibleAttendanceRows.length} onClose={() => setBulkAttendanceConfirmOpen(false)} onConfirm={confirmAllAttendance} />}</PresenceGate>
    <AttendanceSelectionBar count={selectedEligibleRows.length} onClear={() => setSelectedAttendanceIds([])} onConfirm={() => setSelectionConfirmationOpen(true)} />
    <CreateGoodsReceiptModal open={createGoodsReceiptOpen} poNumber={order.number} eligibleDates={goodsReceiptEligibility.eligibleDates} disabledDates={goodsReceiptEligibility.disabledDates} minDate={goodsReceiptEligibility.minDate} maxDate={goodsReceiptEligibility.maxDate} dateEligibility={goodsReceiptEligibility.dateEligibility} eligibleAttendance={eligibleGoodsReceiptAttendance} onClose={closeCreateGoodsReceipt} onCreate={createGoodsReceipt} />
    <SubmitGoodsReceiptModal open={Boolean(submitGoodsReceiptId)} receiptNumber={goodsReceiptsForPO.find((item) => item.id === submitGoodsReceiptId)?.number ?? ''} onClose={() => setSubmitGoodsReceiptId(null)} onConfirm={() => submitGoodsReceiptId ? submitGoodsReceipt(submitGoodsReceiptId) : undefined} />
    <CandidateMiniProfileModal candidate={miniProfileCandidate} onClose={closeMiniProfile} onViewProfile={onViewCandidateProfile} />
    <PresenceGate show={Boolean(fulfillmentAction)}>{fulfillmentAction && order.fulfillments?.find((item) => item.id === fulfillmentAction.id) && <FulfillmentActionModal action={fulfillmentAction.action} employee={order.fulfillments.find((item) => item.id === fulfillmentAction.id)!} onClose={() => setFulfillmentAction(null)} onSave={saveFulfillmentAction} />}</PresenceGate>
    <Toast message={toast} onClose={() => setToast(null)} />
  </>
}

