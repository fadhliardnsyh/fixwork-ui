import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Building2, ChevronDown, ChevronRight, GitBranch, MapPin, Maximize2, Minus, Pencil, Plus, Search, Trash2, UserRoundPlus } from 'lucide-react'
import { Button, ConfirmationDialog, DialogModal, EmptyState, FormField, PresenceGate, SelectField, Surface, TextField, Toast, type ToastMessage } from '../../components/ui'
import type { EmployeeDirectoryRecord } from '../employees/employeeData'
import { areaOrganization, companyOrganization, findOrganizationPosition, flattenOrganization, projectOrganization, type OrganizationPosition } from './organizationDemoData'
import type { ScheduleKind } from '../schedule/scheduleData'
import { positionTitleKey, type JobPosition } from '../master-positions/jobPositionData'
import type { OrganizationPositionSeed } from './organizationDemoData'

type OrganizationScope = { id: string; label: string; structure: 'company' | 'area' | 'project'; positionId?: string; children?: OrganizationScope[] }

const organizationScopes: OrganizationScope[] = [
  { id: 'company', label: 'Struktur Perusahaan', structure: 'company', children: [
    { id: 'business-units', label: 'Unit Bisnis', structure: 'company', children: [
      { id: 'unit-operations', label: 'Operations', structure: 'company', positionId: 'coo' },
      { id: 'unit-technology', label: 'Technology', structure: 'company', positionId: 'cto' },
      { id: 'unit-finance', label: 'Finance', structure: 'company', positionId: 'cfo' },
      { id: 'unit-commercial', label: 'Commercial', structure: 'company', positionId: 'cco' },
      { id: 'unit-people', label: 'People', structure: 'company', positionId: 'cpo' },
      { id: 'unit-legal', label: 'Legal & Compliance', structure: 'company', positionId: 'chief-legal-compliance' },
      { id: 'unit-risk', label: 'Risk', structure: 'company', positionId: 'cro' },
    ] },
  ] },
  { id: 'areas', label: 'Struktur Area', structure: 'area', positionId: 'national-operations', children: [
    { id: 'regional-operations', label: 'Regional Operations', structure: 'area', positionId: 'regional-operations', children: [
      { id: 'western-region', label: 'Western Region', structure: 'area', positionId: 'western-region' },
      { id: 'central-region', label: 'Central Region', structure: 'area', positionId: 'central-region' },
      { id: 'eastern-region', label: 'Eastern Region', structure: 'area', positionId: 'eastern-region' },
    ] },
  ] },
  { id: 'projects', label: 'Struktur Project', structure: 'project', children: [
    { id: 'project-marketplace-revamp', label: 'Project: Marketplace Revamp', structure: 'project', positionId: 'project-marketplace-revamp' },
    { id: 'project-hris-implementation', label: 'Project: HRIS Implementation', structure: 'project', positionId: 'project-hris-implementation' },
  ] },
]

const allScopes = organizationScopes.flatMap(function flatten(scope): OrganizationScope[] { return [scope, ...(scope.children ?? []).flatMap(flatten)] })
const scopeById = new Map(allScopes.map((scope) => [scope.id, scope]))

function filterPositionTree(nodes: OrganizationPosition[], query: string, catalog: JobPosition[]): OrganizationPosition[] {
  if (!query) return nodes
  const normalized = query.toLocaleLowerCase('id-ID')
  return nodes.flatMap((node) => {
    const children = filterPositionTree(node.children, query, catalog)
    return positionName(node, catalog).toLocaleLowerCase('id-ID').includes(normalized) || node.areaOrUnit?.toLocaleLowerCase('id-ID').includes(normalized) || children.length
      ? [{ ...node, children }]
      : []
  })
}

type OrganizationStructureData = { company: OrganizationPosition[]; area: OrganizationPosition[]; project: OrganizationPosition[] }
type PositionDraft = { id?: string; positionId: string; areaOrUnit: string; reportsTo: string; managerOnly?: boolean }
const structureStorageKey = 'fixwork-organization-structure-v1'
const cloneTree = (tree: OrganizationPosition[]): OrganizationPosition[] => tree.map((node) => ({ ...node, children: cloneTree(node.children) }))
const positionName = (node: OrganizationPosition, catalog: JobPosition[]) => catalog.find((position) => position.id === node.positionId)?.name ?? node.legacyPositionName ?? 'Posisi tidak tersedia'
const normalizeTree = (nodes: Array<OrganizationPositionSeed | (Partial<OrganizationPosition> & { id: string; children: Array<OrganizationPositionSeed | OrganizationPosition> })>, jobPositions: JobPosition[]): OrganizationPosition[] => nodes.map((node) => {
  const legacyName = 'position' in node && typeof node.position === 'string' ? node.position : undefined
  const savedPositionId = 'positionId' in node && typeof node.positionId === 'string' ? node.positionId : undefined
  const resolved = savedPositionId ? jobPositions.find((position) => position.id === savedPositionId) : legacyName ? jobPositions.find((position) => positionTitleKey(position.name) === positionTitleKey(legacyName)) : undefined
  return { id: node.id, positionId: resolved?.id ?? savedPositionId ?? '', ...(node.areaOrUnit ? { areaOrUnit: node.areaOrUnit } : {}), employeeCount: node.employeeCount ?? 0, ...(legacyName && !resolved ? { legacyPositionName: legacyName } : {}), children: normalizeTree(node.children, jobPositions) }
})
const readOrganizationStructure = (jobPositions: JobPosition[]): OrganizationStructureData => {
  try {
    const saved = window.sessionStorage.getItem(structureStorageKey)
    if (saved) {
      const parsed = JSON.parse(saved) as Partial<OrganizationStructureData>
      if (Array.isArray(parsed.company) && Array.isArray(parsed.area)) return { company: normalizeTree(parsed.company as never, jobPositions), area: normalizeTree(parsed.area as never, jobPositions), project: normalizeTree(Array.isArray(parsed.project) ? parsed.project as never : projectOrganization, jobPositions) }
    }
  } catch { /* Use the demo structure when session storage is unavailable or invalid. */ }
  return { company: normalizeTree(companyOrganization, jobPositions), area: normalizeTree(areaOrganization, jobPositions), project: normalizeTree(projectOrganization, jobPositions) }
}

function findPositionParent(nodes: OrganizationPosition[], id: string, parentId: string | null = null): string | null | undefined {
  for (const node of nodes) {
    if (node.id === id) return parentId
    const parent = findPositionParent(node.children, id, node.id)
    if (parent !== undefined) return parent
  }
  return undefined
}

function removePosition(nodes: OrganizationPosition[], id: string): OrganizationPosition[] {
  return nodes.filter((node) => node.id !== id).map((node) => ({ ...node, children: removePosition(node.children, id) }))
}

function addPosition(nodes: OrganizationPosition[], parentId: string | null, position: OrganizationPosition): OrganizationPosition[] {
  if (!parentId) return [...nodes, position]
  return nodes.map((node) => node.id === parentId ? { ...node, children: [...node.children, position] } : { ...node, children: addPosition(node.children, parentId, position) })
}

function getPositionDescendantIds(position: OrganizationPosition): Set<string> {
  return new Set(flattenOrganization([position]).map(({ node }) => node.id))
}

export function OrganizationStructurePage(props: { employees: EmployeeDirectoryRecord[]; employeeScheduleCategories: Record<string, ScheduleKind>; onQualificationChange: (employeeId: string, category: ScheduleKind | '') => void; jobPositions: JobPosition[]; onJobPositionsChange: (positions: JobPosition[]) => void }) {
  const [structureData, setStructureData] = useState<OrganizationStructureData>(() => readOrganizationStructure(props.jobPositions))
  const [editStructureData, setEditStructureData] = useState<OrganizationStructureData | null>(null)
  const [isEditMode, setIsEditMode] = useState(false)
  const [selectedScopeId, setSelectedScopeId] = useState('company')
  const [expandedScopes, setExpandedScopes] = useState(() => new Set(['company', 'business-units', 'areas', 'regional-operations', 'projects']))
  const [collapsedPositions, setCollapsedPositions] = useState<Set<string>>(() => new Set([...flattenOrganization(companyOrganization), ...flattenOrganization(areaOrganization), ...flattenOrganization(projectOrganization)].filter(({ node, depth }) => depth >= 2 && node.children.length > 0).map(({ node }) => node.id)))
  const [selectedPositionId, setSelectedPositionId] = useState<string | null>(null)
  const [detailPosition, setDetailPosition] = useState<OrganizationPosition | null>(null)
  const [positionDraft, setPositionDraft] = useState<PositionDraft | null>(null)
  const [positionToRemove, setPositionToRemove] = useState<OrganizationPosition | null>(null)
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const [search, setSearch] = useState('')
  const [zoom, setZoom] = useState(1)
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 })
  const [isPanning, setIsPanning] = useState(false)
  const [canvasSize, setCanvasSize] = useState({ width: 700, height: 480 })
  const [viewportSize, setViewportSize] = useState({ width: 700, height: 480 })
  const [connectorPaths, setConnectorPaths] = useState<{ id: string; d: string; isClosing: boolean }[]>([])
  const [closingPositions, setClosingPositions] = useState<Set<string>>(() => new Set())
  const chartViewportRef = useRef<HTMLDivElement>(null)
  const chartContentRef = useRef<HTMLDivElement>(null)
  const hasInitialFit = useRef(false)
  const zoomRef = useRef(1)
  const panRef = useRef({ x: 0, y: 0 })
  const pointerDrag = useRef<{ id: number; x: number; y: number; panX: number; panY: number; moved: boolean } | null>(null)
  const selectedScope = scopeById.get(selectedScopeId) ?? organizationScopes[0]
  const activeStructureData = isEditMode && editStructureData ? editStructureData : structureData
  const sourceTree = selectedScope.structure === 'area' ? activeStructureData.area : selectedScope.structure === 'project' ? activeStructureData.project : activeStructureData.company
  const scopedRoots = selectedScope.positionId ? [findOrganizationPosition(sourceTree, selectedScope.positionId)].filter((node): node is OrganizationPosition => Boolean(node)) : sourceTree
  const positions = useMemo(() => filterPositionTree(scopedRoots, search.trim(), props.jobPositions), [scopedRoots, search, props.jobPositions])
  const visibleCollapsedPositions = useMemo(() => search.trim() ? new Set<string>() : collapsedPositions, [search, collapsedPositions])
  const allInScope = selectedScope.positionId ? [findOrganizationPosition(sourceTree, selectedScope.positionId)].filter((node): node is OrganizationPosition => Boolean(node)) : sourceTree
  const totalEmployees = flattenOrganization(allInScope).reduce((total, { node }) => total + node.employeeCount, 0)
  const selectedPosition = useMemo(() => {
    return selectedPositionId ? findOrganizationPosition(positions, selectedPositionId) : undefined
  }, [positions, selectedPositionId])
  const assignedEmployees = useMemo(() => {
    if (!detailPosition || selectedScope.structure === 'project') return []
    const title = positionTitleKey(positionName(detailPosition, props.jobPositions))
    return props.employees.filter((employee) => positionTitleKey(employee.position) === title)
  }, [detailPosition, props.employees, props.jobPositions, selectedScope.structure])

  // Migrate older saved structures that stored position names directly. Add any
  // user-created legacy roles to the shared catalog, then replace titles with IDs.
  useLayoutEffect(() => {
    const current = isEditMode && editStructureData ? editStructureData : structureData
    const allNodes = [...flattenOrganization(current.company), ...flattenOrganization(current.area), ...flattenOrganization(current.project)].map(({ node }) => node)
    const missingNames = [...new Map(allNodes.filter((node) => node.legacyPositionName && !props.jobPositions.some((position) => positionTitleKey(position.name) === positionTitleKey(node.legacyPositionName!))).map((node) => [positionTitleKey(node.legacyPositionName!), node.legacyPositionName!] as const)).values()]
    if (missingNames.length) {
      let serial = Math.max(0, ...props.jobPositions.map((position) => Number(position.id.match(/\d+$/)?.[0] ?? 0)))
      props.onJobPositionsChange([...props.jobPositions, ...missingNames.map((name) => ({ id: `POS-${String(++serial).padStart(4, '0')}`, name, scheduleId: '', description: '', qualifications: [], competencies: [], minEducation: '', maxEducation: '', minExperience: '', maxExperience: '', minAge: '', maxAge: '' }))])
      return
    }
    const migrate = (tree: OrganizationPosition[]): OrganizationPosition[] => tree.map((node): OrganizationPosition => {
      const match = node.legacyPositionName ? props.jobPositions.find((position) => positionTitleKey(position.name) === positionTitleKey(node.legacyPositionName!)) : undefined
      return { ...node, ...(match ? { positionId: match.id } : {}), legacyPositionName: undefined, children: migrate(node.children) }
    })
    if (allNodes.some((node) => node.legacyPositionName)) {
      const next = { company: migrate(current.company), area: migrate(current.area), project: migrate(current.project) }
      if (isEditMode && editStructureData) setEditStructureData(next)
      else setStructureData(next)
    }
  }, [structureData, editStructureData, isEditMode, props.jobPositions, props.onJobPositionsChange])

  useLayoutEffect(() => {
    try { window.sessionStorage.setItem(structureStorageKey, JSON.stringify(structureData)) } catch { /* Changes remain available for this page session. */ }
  }, [structureData])

  useLayoutEffect(() => {
    const content = chartContentRef.current
    if (!content) return
    const updateSize = () => {
      const layout = content.querySelector<HTMLElement>('.organization-chart-roots, .organization-chart-empty')
      const width = Math.max(1, layout?.scrollWidth ?? content.scrollWidth)
      const height = Math.max(1, layout?.scrollHeight ?? content.scrollHeight)
      setCanvasSize((current) => current.width === width && current.height === height ? current : { width, height })
    }
    updateSize()
    const observer = new ResizeObserver(updateSize)
    observer.observe(content)
    const layout = content.querySelector<HTMLElement>('.organization-chart-roots, .organization-chart-empty')
    if (layout) observer.observe(layout)
    return () => observer.disconnect()
  }, [positions, collapsedPositions])

  useLayoutEffect(() => {
    const viewport = chartViewportRef.current
    if (!viewport) return
    const measure = () => {
      const next = { width: viewport.clientWidth, height: viewport.clientHeight }
      setViewportSize((current) => current.width === next.width && current.height === next.height ? current : next)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(viewport)
    return () => observer.disconnect()
  }, [])

  useLayoutEffect(() => {
    const viewport = chartViewportRef.current
    const content = chartContentRef.current
    if (hasInitialFit.current || !viewport || !content) return
    const frame = requestAnimationFrame(() => {
      const layout = content.querySelector<HTMLElement>('.organization-chart-roots, .organization-chart-empty')
      const scale = zoomRef.current || 1
      const rect = layout?.getBoundingClientRect()
      const width = Math.max(1, (rect?.width ?? content.scrollWidth * scale) / scale)
      const height = Math.max(1, (rect?.height ?? content.scrollHeight * scale) / scale)
      const fitted = Math.max(0.35, Math.min(1.25, (viewport.clientWidth - 32) / width, (viewport.clientHeight - 32) / height))
      zoomRef.current = fitted
      setZoom(fitted)
      const nextPan = { x: Math.max(0, (viewport.clientWidth - width * fitted) / 2), y: Math.max(0, (viewport.clientHeight - height * fitted) / 2) }
      panRef.current = nextPan
      setPanOffset(nextPan)
      hasInitialFit.current = true
    })
    return () => cancelAnimationFrame(frame)
  }, [canvasSize])

  useLayoutEffect(() => {
    const content = chartContentRef.current
    const viewport = chartViewportRef.current
    if (!content || !viewport) return
    let frame = 0
    const measureConnectors = () => {
      const origin = content.getBoundingClientRect()
      const cards = new Map<string, DOMRect>()
      content.querySelectorAll<HTMLElement>('.organization-position-card[data-position-id]').forEach((card) => {
        if (card.dataset.positionId) cards.set(card.dataset.positionId, card.getBoundingClientRect())
      })
      const paths: { id: string; d: string; isClosing: boolean }[] = []
      const scale = zoom || 1
      const xCenter = (rect: DOMRect) => (rect.left + rect.width / 2 - origin.left) / scale
      const yTop = (rect: DOMRect) => (rect.top - origin.top) / scale
      const yBottom = (rect: DOMRect) => (rect.bottom - origin.top) / scale
      const visit = (node: OrganizationPosition) => {
        const parentRect = cards.get(node.id)
        const isCollapsed = visibleCollapsedPositions.has(node.id)
        if (parentRect && node.children.length && (!isCollapsed || closingPositions.has(node.id))) {
          const children = node.children.map((child) => ({ node: child, rect: cards.get(child.id) })).filter((child): child is { node: OrganizationPosition; rect: DOMRect } => Boolean(child.rect))
          if (children.length) {
            const parentX = xCenter(parentRect)
            const parentY = yBottom(parentRect)
            const childY = Math.min(...children.map((child) => yTop(child.rect)))
            const jointY = parentY + Math.max(8, (childY - parentY) / 2)
            let d = `M ${parentX.toFixed(2)} ${parentY.toFixed(2)} V ${jointY.toFixed(2)}`
            if (children.length > 1) {
              const childCenters = children.map((child) => xCenter(child.rect))
              d += ` M ${Math.min(...childCenters).toFixed(2)} ${jointY.toFixed(2)} H ${Math.max(...childCenters).toFixed(2)}`
            }
            children.forEach((child) => {
              const childX = xCenter(child.rect)
              d += ` M ${childX.toFixed(2)} ${jointY.toFixed(2)} V ${yTop(child.rect).toFixed(2)}`
            })
            paths.push({ id: node.id, d, isClosing: closingPositions.has(node.id) })
          }
        }
        if (isCollapsed) return
        node.children.forEach(visit)
      }
      positions.forEach(visit)
      setConnectorPaths((current) => current.length === paths.length && current.every((path, index) => path.id === paths[index].id && path.d === paths[index].d && path.isClosing === paths[index].isClosing) ? current : paths)
    }
    const scheduleMeasure = () => {
      if (frame) cancelAnimationFrame(frame)
      frame = requestAnimationFrame(measureConnectors)
    }
    measureConnectors()
    const observer = new ResizeObserver(scheduleMeasure)
    observer.observe(content)
    observer.observe(viewport)
    viewport.addEventListener('scroll', scheduleMeasure, { passive: true })
    window.addEventListener('resize', scheduleMeasure)
    let animationFrame = 0
    let endAt = 0
    const animateMeasurement = () => {
      measureConnectors()
      if (performance.now() < endAt) animationFrame = requestAnimationFrame(animateMeasurement)
      else animationFrame = 0
    }
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      endAt = performance.now() + 240
      animationFrame = requestAnimationFrame(animateMeasurement)
    }
    return () => {
      observer.disconnect()
      viewport.removeEventListener('scroll', scheduleMeasure)
      window.removeEventListener('resize', scheduleMeasure)
      if (frame) cancelAnimationFrame(frame)
      if (animationFrame) cancelAnimationFrame(animationFrame)
    }
  }, [positions, visibleCollapsedPositions, closingPositions, zoom])

  useLayoutEffect(() => {
    const viewport = chartViewportRef.current
    if (!viewport) return
    const handleWheel = (event: WheelEvent) => {
      event.preventDefault()
      const delta = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? event.deltaY * 16
        : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? event.deltaY * viewport.clientHeight
          : event.deltaY || event.deltaX
      if (!delta) return
      const rect = viewport.getBoundingClientRect()
      const x = event.clientX - rect.left
      const y = event.clientY - rect.top
      const nextZoom = Math.max(0.15, Math.min(2, zoomRef.current * Math.exp(-delta * 0.0012)))
      if (Math.abs(nextZoom - zoomRef.current) < 0.001) return
      const nextPan = { x: x - ((x - panRef.current.x) / zoomRef.current) * nextZoom, y: y - ((y - panRef.current.y) / zoomRef.current) * nextZoom }
      panRef.current = nextPan
      setPanOffset(nextPan)
      zoomRef.current = nextZoom
      setZoom(nextZoom)
    }
    viewport.addEventListener('wheel', handleWheel, { passive: false })
    return () => viewport.removeEventListener('wheel', handleWheel)
  }, [])

  const changeZoom = (nextZoom: number, clientX?: number, clientY?: number) => {
    const viewport = chartViewportRef.current
    if (!viewport) return
    const rect = viewport.getBoundingClientRect()
    const x = clientX === undefined ? viewport.clientWidth / 2 : clientX - rect.left
    const y = clientY === undefined ? viewport.clientHeight / 2 : clientY - rect.top
    const boundedZoom = Math.max(0.15, Math.min(2, nextZoom))
    if (boundedZoom === zoomRef.current) return
    const nextPan = { x: x - ((x - panRef.current.x) / zoomRef.current) * boundedZoom, y: y - ((y - panRef.current.y) / zoomRef.current) * boundedZoom }
    panRef.current = nextPan
    setPanOffset(nextPan)
    zoomRef.current = boundedZoom
    setZoom(boundedZoom)
  }

  const fitChartToScreen = () => {
    const viewport = chartViewportRef.current
    if (!viewport) return
    const availableWidth = Math.max(1, viewport.clientWidth - 32)
    const availableHeight = Math.max(1, viewport.clientHeight - 32)
    const fitted = Math.min(1.25, availableWidth / canvasSize.width, availableHeight / canvasSize.height)
    const nextZoom = Math.max(0.15, fitted)
    zoomRef.current = nextZoom
    setZoom(nextZoom)
    const nextPan = { x: Math.max(0, (viewport.clientWidth - canvasSize.width * nextZoom) / 2), y: Math.max(0, (viewport.clientHeight - canvasSize.height * nextZoom) / 2) }
    panRef.current = nextPan
    setPanOffset(nextPan)
  }

  const startCanvasPan = (event: React.PointerEvent<HTMLDivElement>) => {
    const viewport = chartViewportRef.current
    const target = event.target as HTMLElement
    if (!viewport || event.button !== 0 || target.closest('.organization-position-card,button,input,a,[role="button"]')) return
    pointerDrag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, panX: panRef.current.x, panY: panRef.current.y, moved: false }
    viewport.setPointerCapture(event.pointerId)
    event.preventDefault()
  }
  const moveCanvasPan = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = pointerDrag.current
    const viewport = chartViewportRef.current
    if (!drag || !viewport || drag.id !== event.pointerId) return
    const deltaX = event.clientX - drag.x
    const deltaY = event.clientY - drag.y
    if (!drag.moved && Math.abs(deltaX) + Math.abs(deltaY) < 3) return
    event.preventDefault()
    if (!drag.moved) {
      drag.moved = true
      setIsPanning(true)
    }
    const nextPan = { x: drag.panX + deltaX, y: drag.panY + deltaY }
    panRef.current = nextPan
    setPanOffset(nextPan)
  }
  const endCanvasPan = (event: React.PointerEvent<HTMLDivElement>) => {
    const viewport = chartViewportRef.current
    if (pointerDrag.current?.id !== event.pointerId) return
    pointerDrag.current = null
    setIsPanning(false)
    if (viewport?.hasPointerCapture(event.pointerId)) viewport.releasePointerCapture(event.pointerId)
  }

  const toggleScope = (scopeId: string) => setExpandedScopes((current) => {
    const next = new Set(current)
    if (next.has(scopeId)) next.delete(scopeId)
    else next.add(scopeId)
    return next
  })
  const selectScope = (scopeId: string) => {
    setSelectedScopeId(scopeId)
    setSelectedPositionId(null)
    const targetId = scopeById.get(scopeId)?.positionId
    if (targetId) setCollapsedPositions((current) => {
      const next = new Set(current)
      next.delete(targetId)
      return next
    })
  }
  const transitionTimeouts = useRef(new Map<string, number>())
  const expandFrames = useRef(new Map<string, number>())
  useLayoutEffect(() => () => {
    expandFrames.current.forEach((frame) => cancelAnimationFrame(frame))
    transitionTimeouts.current.forEach((timeout) => window.clearTimeout(timeout))
  }, [])

  const keepExpandedBranchVisible = (positionId: string) => {
    const viewport = chartViewportRef.current
    const parent = chartContentRef.current?.querySelector<HTMLElement>(`.organization-position-card[data-position-id="${CSS.escape(positionId)}"]`)
    const children = parent?.parentElement?.querySelector<HTMLElement>(':scope > .organization-position-children-wrap')
    if (!viewport || !parent || !children) return

    const parentRect = parent.getBoundingClientRect()
    const childRect = children.getBoundingClientRect()
    const left = Math.min(parentRect.left, childRect.left)
    const right = Math.max(parentRect.right, childRect.right)
    const top = Math.min(parentRect.top, childRect.top)
    const bottom = Math.max(parentRect.bottom, childRect.bottom)
    const margin = 24
    const availableWidth = viewport.clientWidth - margin * 2
    const availableHeight = viewport.clientHeight - margin * 2
    const viewRect = viewport.getBoundingClientRect()
    let dx = left < viewRect.left + margin ? viewRect.left + margin - left : right > viewRect.right - margin ? viewRect.right - margin - right : 0
    let dy = top < viewRect.top + margin ? viewRect.top + margin - top : bottom > viewRect.bottom - margin ? viewRect.bottom - margin - bottom : 0

    // A very wide branch cannot fit in the viewport at the current zoom. Keep
    // its parent in view and let users pan across the remaining children.
    if (right - left > availableWidth) {
      dx = parentRect.left < viewRect.left + margin ? viewRect.left + margin - parentRect.left
        : parentRect.right > viewRect.right - margin ? viewRect.right - margin - parentRect.right : 0
    }
    if (bottom - top > availableHeight) {
      dy = parentRect.top < viewRect.top + margin ? viewRect.top + margin - parentRect.top
        : parentRect.bottom > viewRect.bottom - margin ? viewRect.bottom - margin - parentRect.bottom : 0
    }
    if (dx || dy) {
      const nextPan = { x: panRef.current.x + dx, y: panRef.current.y + dy }
      panRef.current = nextPan
      setPanOffset(nextPan)
    }
  }

  const togglePosition = (positionId: string) => {
    const willCollapse = !collapsedPositions.has(positionId)
    const pendingExpandFrame = expandFrames.current.get(positionId)
    if (pendingExpandFrame !== undefined) cancelAnimationFrame(pendingExpandFrame)
    expandFrames.current.delete(positionId)
    const existingTimeout = transitionTimeouts.current.get(positionId)
    if (existingTimeout) window.clearTimeout(existingTimeout)
    if (willCollapse) {
      setClosingPositions((current) => new Set(current).add(positionId))
      transitionTimeouts.current.set(positionId, window.setTimeout(() => {
        setClosingPositions((current) => {
          const next = new Set(current)
          next.delete(positionId)
          return next
        })
        transitionTimeouts.current.delete(positionId)
      }, 190))
    } else {
      setClosingPositions((current) => {
        const next = new Set(current)
        next.delete(positionId)
        return next
      })
      transitionTimeouts.current.delete(positionId)
      let remainingFrames = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 16
      const reveal = () => {
        remainingFrames -= 1
        if (remainingFrames > 0) {
          const frame = requestAnimationFrame(reveal)
          expandFrames.current.set(positionId, frame)
          return
        }
        expandFrames.current.delete(positionId)
        keepExpandedBranchVisible(positionId)
      }
      const frame = requestAnimationFrame(reveal)
      expandFrames.current.set(positionId, frame)
    }
    setCollapsedPositions((current) => {
    const next = new Set(current)
    if (next.has(positionId)) next.delete(positionId)
    else next.add(positionId)
    return next
    })
  }

  const beginAddPosition = (reportsTo: string | null) => {
    if (!isEditMode) return
    setDetailPosition(null)
    setPositionDraft({ positionId: props.jobPositions[0]?.id ?? '', areaOrUnit: '', reportsTo: reportsTo ?? '' })
  }
  const beginEditPosition = (position: OrganizationPosition, managerOnly = false) => {
    if (!isEditMode) return
    const parentId = findPositionParent(sourceTree, position.id)
    setDetailPosition(null)
    setPositionDraft({ id: position.id, positionId: position.positionId, areaOrUnit: position.areaOrUnit ?? '', reportsTo: parentId ?? '', managerOnly })
  }
  const savePosition = (draft: PositionDraft): string | null => {
    if (!isEditMode) return 'Aktifkan mode Kelola Struktur sebelum mengubah posisi.'
    const tree = sourceTree
    const existing = draft.id ? findOrganizationPosition(tree, draft.id) : undefined
    if (draft.id && !existing) return 'Posisi tidak ditemukan. Muat ulang struktur lalu coba kembali.'
    if (!draft.managerOnly && !props.jobPositions.some((position) => position.id === draft.positionId)) return 'Pilih posisi dari Master Posisi Pekerjaan.'
    if (draft.reportsTo === draft.id) return 'Posisi tidak dapat melapor kepada dirinya sendiri.'
    if (existing && draft.reportsTo && getPositionDescendantIds(existing).has(draft.reportsTo)) return 'Relasi ini membuat rantai pelaporan berputar. Pilih posisi lain.'
    if (draft.reportsTo && !findOrganizationPosition(tree, draft.reportsTo)) return 'Manager yang dipilih tidak ada dalam struktur ini.'
    const id = existing?.id ?? `position-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    const updated: OrganizationPosition = existing
      ? { ...existing, positionId: draft.managerOnly ? existing.positionId : draft.positionId, areaOrUnit: draft.managerOnly ? existing.areaOrUnit : draft.areaOrUnit.trim() }
      : { id, positionId: draft.positionId, areaOrUnit: draft.areaOrUnit.trim(), employeeCount: 0, children: [] }
    const withoutPosition = existing ? removePosition(tree, id) : tree
    const nextTree = addPosition(withoutPosition, draft.reportsTo || null, updated)
    setEditStructureData((current) => current ? selectedScope.structure === 'area' ? { ...current, area: nextTree } : selectedScope.structure === 'project' ? { ...current, project: nextTree } : { ...current, company: nextTree } : current)
    if (draft.reportsTo) setCollapsedPositions((current) => { const next = new Set(current); next.delete(draft.reportsTo); return next })
    setPositionDraft(null)
    setDetailPosition(updated)
    setToast({ id: Date.now(), text: existing ? 'Perubahan posisi siap disimpan.' : 'Posisi baru siap disimpan.' })
    return null
  }
  const confirmRemovePosition = () => {
    if (!positionToRemove) return
    const ids = getPositionDescendantIds(positionToRemove)
    const tree = removePosition(sourceTree, positionToRemove.id)
    setEditStructureData((current) => current ? selectedScope.structure === 'area' ? { ...current, area: tree } : selectedScope.structure === 'project' ? { ...current, project: tree } : { ...current, company: tree } : current)
    setCollapsedPositions((current) => new Set([...current].filter((id) => !ids.has(id))))
    setPositionToRemove(null)
    setDetailPosition(null)
    setToast({ id: Date.now(), text: 'Posisi dihapus dari draf perubahan.' })
  }

  const enterEditMode = () => {
    setEditStructureData({ company: cloneTree(structureData.company), area: cloneTree(structureData.area), project: cloneTree(structureData.project) })
    setIsEditMode(true)
    setToast(null)
  }
  const cancelEditMode = () => {
    setEditStructureData(null)
    setIsEditMode(false)
    setPositionDraft(null)
    setPositionToRemove(null)
    setDetailPosition(null)
    setToast({ id: Date.now(), text: 'Perubahan struktur dibatalkan.' })
  }
  const saveEditMode = () => {
    if (!editStructureData) return
    setStructureData({ company: cloneTree(editStructureData.company), area: cloneTree(editStructureData.area), project: cloneTree(editStructureData.project) })
    setEditStructureData(null)
    setIsEditMode(false)
    setPositionDraft(null)
    setPositionToRemove(null)
    setDetailPosition(null)
    setToast({ id: Date.now(), text: 'Perubahan struktur berhasil disimpan.' })
  }

  return <main className={`content organization-page${isEditMode ? ' is-editing-structure' : ''}`}>
    <header className="page-heading organization-page-heading"><div><span className="eyebrow">PERUSAHAAN</span><h1>Struktur Organisasi</h1><p>Contoh organisasi marketplace fiktif untuk demo, bukan struktur perusahaan nyata.</p></div>
      {isEditMode ? <div className="organization-edit-mode-actions"><span className="organization-edit-mode-status"><Pencil size={14} />Mode edit · perubahan belum disimpan</span><Button variant="outline" onClick={cancelEditMode}>Batal</Button><Button variant="primary" onClick={saveEditMode}>Simpan perubahan</Button></div> : <Button variant="outline" className="organization-manage-button" onClick={enterEditMode}><Pencil size={15} />Kelola Struktur</Button>}
    </header>
    <div className="organization-workspace">
      <Surface className="organization-scope-panel">
        <header className="organization-scope-heading"><div><h2>Ruang lingkup</h2><p>Pilih struktur perusahaan, area, atau project</p></div><Building2 size={18} aria-hidden="true" /></header>
        <div className="organization-scope-body">
          <nav className="organization-scope-tree" aria-label="Ruang lingkup organisasi">
            {organizationScopes.map((scope) => <ScopeItem key={scope.id} scope={scope} depth={0} selectedScopeId={selectedScopeId} expandedScopes={expandedScopes} onSelect={selectScope} onToggle={toggleScope} />)}
          </nav>
        </div>
      </Surface>
      <Surface className="organization-chart-workspace">
        <header className="organization-chart-heading"><div className="organization-chart-title"><span className="organization-chart-icon"><MapPin size={16} aria-hidden="true" /></span><div><h2>{selectedScope.label}</h2><p>{selectedScope.structure === 'project' ? 'Struktur tim khusus project' : `${totalEmployees.toLocaleString('id-ID')} karyawan · ${positions.length ? 'Posisi dan hubungan pelaporan' : 'Struktur posisi'}`}</p></div></div>
          <div className="organization-chart-tools">{isEditMode && <Button variant="outline" className="organization-add-position" onClick={() => beginAddPosition(null)}><Plus size={15} />Tambah posisi</Button>}
            <div className="organization-zoom-tools" role="toolbar" aria-label="Kontrol bagan"><button type="button" aria-label="Perkecil bagan" title="Perkecil" disabled={zoom <= 0.15} onClick={() => changeZoom(zoom - 0.1)}><Minus size={15} aria-hidden="true" /></button><span aria-live="off">{Math.round(zoom * 100)}%</span><button type="button" aria-label="Perbesar bagan" title="Perbesar" disabled={zoom >= 2} onClick={() => changeZoom(zoom + 0.1)}><Plus size={15} aria-hidden="true" /></button><button type="button" className="organization-fit-button" onClick={fitChartToScreen}><Maximize2 size={14} aria-hidden="true" /><span>Fit chart</span></button></div>
          </div>
        </header>
        {selectedScope.structure === 'project' && <p className="organization-project-note">Penugasan project terpisah dari posisi utama karyawan dan struktur area. Struktur project contoh belum memiliki roster karyawan.</p>}
        {selectedPosition && <div className="organization-position-selection" role="status"><span>Posisi dipilih</span><strong>{positionName(selectedPosition, props.jobPositions)}</strong><small>{selectedPosition.employeeCount} karyawan</small></div>}
        <div ref={chartViewportRef} className={`organization-chart-viewport${isPanning ? ' is-panning' : ''}`} onPointerDown={startCanvasPan} onPointerMove={moveCanvasPan} onPointerUp={endCanvasPan} onPointerCancel={endCanvasPan} aria-label="Kanvas bagan organisasi. Seret area kosong untuk menggeser dan gunakan roda mouse untuk memperbesar atau memperkecil.">
          <div className="organization-chart-search-floating"><TextField className="organization-search" leading={<Search size={17} aria-hidden="true" />} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari posisi" aria-label="Cari posisi dalam bagan" /></div>
          <div className="organization-chart-stage" style={{ width: viewportSize.width, height: viewportSize.height }}>
            <div ref={chartContentRef} className="organization-chart-content" style={{ transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${zoom})` }}>
              <svg className="organization-chart-connectors" width={canvasSize.width} height={canvasSize.height} viewBox={`0 0 ${canvasSize.width} ${canvasSize.height}`} aria-hidden="true" focusable="false">
                {connectorPaths.map((path) => <path key={path.id} className={path.isClosing ? 'is-closing' : undefined} d={path.d} />)}
              </svg>
              {positions.length ? <div className="organization-chart-roots">{positions.map((node) => <PositionBranch key={node.id} node={node} jobPositions={props.jobPositions} collapsedPositions={visibleCollapsedPositions} selectedPositionId={selectedPositionId} onSelect={(id) => { setSelectedPositionId(id); setDetailPosition(findOrganizationPosition(positions, id) ?? null) }} onToggle={togglePosition} />)}</div> : search ? <div className="organization-chart-empty"><Search size={22} aria-hidden="true" /><strong>Posisi tidak ditemukan</strong><p>Coba kata kunci lain atau hapus pencarian untuk melihat seluruh struktur.</p></div> : <div className="organization-chart-empty"><Building2 size={22} aria-hidden="true" /><strong>Belum ada struktur organisasi</strong><p>Belum ada posisi yang terhubung ke ruang lingkup ini.</p></div>}
            </div>
          </div>
        </div>
      </Surface>
    </div>
    <PresenceGate show={Boolean(detailPosition)}>{detailPosition && <DialogModal title={positionName(detailPosition, props.jobPositions)} subtitle={`${detailPosition.employeeCount.toLocaleString('id-ID')} karyawan${detailPosition.areaOrUnit ? ` · ${detailPosition.areaOrUnit}` : ''}`} onClose={() => setDetailPosition(null)} className="organization-position-modal" footer={<footer className="onboarding-modal-footer employee-directory-modal-footer"><Button variant="outline" onClick={() => setDetailPosition(null)}>Tutup</Button></footer>}>
      <div className="onboarding-modal-body organization-position-modal-body">
        {isEditMode && <div className="organization-position-actions" aria-label="Aksi posisi">
          <Button variant="outline" onClick={() => beginAddPosition(detailPosition.id)}><UserRoundPlus size={15} />Tambah bawahan</Button>
          <Button variant="outline" onClick={() => beginEditPosition(detailPosition)}><Pencil size={15} />Edit posisi</Button>
          <Button variant="outline" onClick={() => beginEditPosition(detailPosition, true)}><GitBranch size={15} />Ubah manager</Button>
          <Button variant="outline" className="organization-position-remove" onClick={() => { setPositionToRemove(detailPosition); setDetailPosition(null) }}><Trash2 size={15} />Hapus posisi</Button>
        </div>}
        {assignedEmployees.length ? <div className="organization-position-employee-list" aria-label={`Karyawan pada posisi ${positionName(detailPosition, props.jobPositions)}`}>
          {assignedEmployees.map((employee) => <div className="organization-position-employee-row" key={employee.id}>
            <div className="employee-name-cell"><span className={`avatar avatar-${employee.avatarTone}`} aria-hidden="true">{employee.initials}</span><div><strong>{employee.name}</strong><small>{employee.id}</small></div></div>
            <div className="organization-position-employee-context">{[employee.area, employee.department].filter(Boolean).join(' · ')}</div>
          </div>)}
        </div> : <EmptyState className="organization-position-empty" title={selectedScope.structure === 'project' ? 'Roster project belum tersedia' : 'Belum ada karyawan tercatat'} text={selectedScope.structure === 'project' ? 'Penugasan project dikelola terpisah dan tidak mengubah posisi utama atau area karyawan.' : 'Tidak ada data karyawan direktori yang cocok dengan posisi ini.'} icon={<Building2 size={25} />} />}
      </div>
    </DialogModal>}</PresenceGate>
    <PresenceGate show={Boolean(positionDraft)}>{positionDraft && <PositionManagementDialog draft={positionDraft} structure={selectedScope.structure} positions={flattenOrganization(sourceTree).map(({ node }) => node)} jobPositions={props.jobPositions} onClose={() => setPositionDraft(null)} onSave={savePosition} />}</PresenceGate>
    <PresenceGate show={Boolean(positionToRemove)}>{positionToRemove && <div className="onboarding-modal-backdrop organization-position-confirm-backdrop"><ConfirmationDialog title="Hapus posisi?" description={`“${positionName(positionToRemove, props.jobPositions)}” dan ${positionToRemove.children.length ? 'seluruh posisi bawahannya' : 'posisi ini'} akan dihapus dari struktur ${selectedScope.structure === 'area' ? 'area' : selectedScope.structure === 'project' ? 'project' : 'perusahaan'}.`} icon={<Trash2 size={28} />} confirmLabel="Hapus posisi" cancelLabel="Kembali" actionTone="destructive" onCancel={() => setPositionToRemove(null)} onConfirm={confirmRemovePosition} /></div>}</PresenceGate>
    <Toast message={toast} onClose={() => setToast(null)} />
  </main>
}

function PositionManagementDialog({ draft: initialDraft, structure, positions, jobPositions, onClose, onSave }: {
  draft: PositionDraft
  structure: 'company' | 'area' | 'project'
  positions: OrganizationPosition[]
  jobPositions: JobPosition[]
  onClose: () => void
  onSave: (draft: PositionDraft) => string | null
}) {
  const [draft, setDraft] = useState(initialDraft)
  const [error, setError] = useState('')
  const current = draft.id ? findOrganizationPosition(positions, draft.id) : undefined
  const blockedIds = current ? getPositionDescendantIds(current) : new Set<string>()
  const managerOptions = [
    { value: '', label: 'Tidak ada · posisi tingkat atas' },
    ...positions.filter((position) => !blockedIds.has(position.id)).map((position) => ({ value: position.id, label: positionName(position, jobPositions) })),
  ]
  const title = draft.managerOnly ? 'Ubah manager pelapor' : draft.id ? 'Edit posisi' : structure === 'project' ? 'Tambah posisi project' : 'Tambah posisi'
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!draft.managerOnly && !jobPositions.some((position) => position.id === draft.positionId)) { setError('Pilih posisi dari Master Posisi Pekerjaan.'); return }
    if (!draft.managerOnly && !draft.areaOrUnit.trim()) { setError(structure === 'area' ? 'Area atau wilayah wajib diisi.' : structure === 'project' ? 'Project atau tim wajib diisi.' : 'Area atau unit organisasi wajib diisi.'); return }
    const result = onSave(draft)
    setError(result ?? '')
  }

  return <DialogModal title={title} subtitle={draft.managerOnly && current ? positionName(current, jobPositions) : structure === 'area' ? 'Struktur area' : structure === 'project' ? 'Penugasan khusus project' : 'Struktur perusahaan'} onClose={onClose} className="organization-position-form-modal" footer={<footer className="onboarding-modal-footer employee-directory-modal-footer"><Button variant="outline" onClick={onClose}>Batal</Button><Button variant="primary" type="submit" form="organization-position-management-form">{draft.id ? 'Simpan perubahan' : 'Tambah posisi'}</Button></footer>}>
    <form id="organization-position-management-form" className="onboarding-modal-body organization-position-form" onSubmit={submit} noValidate>
      {!draft.managerOnly && <>
        <FormField label="Nama posisi *"><SelectField value={draft.positionId} options={jobPositions.map((position) => ({ value: position.id, label: position.name }))} onValueChange={(value) => { setDraft((currentDraft) => ({ ...currentDraft, positionId: value })); setError('') }} ariaLabel="Nama posisi" placeholder="Pilih posisi master" searchable searchPlaceholder="Cari posisi pekerjaan" /></FormField>
        <FormField label={structure === 'area' ? 'Area / wilayah *' : structure === 'project' ? 'Project / tim *' : 'Area / unit organisasi *'}><TextField value={draft.areaOrUnit} onChange={(event) => { setDraft((currentDraft) => ({ ...currentDraft, areaOrUnit: event.currentTarget.value })); setError('') }} aria-label={structure === 'area' ? 'Area atau wilayah' : structure === 'project' ? 'Project atau tim' : 'Area atau unit organisasi'} /></FormField>
      </>}
      <FormField label="Reports to"><SelectField value={draft.reportsTo} options={managerOptions} onValueChange={(value) => { setDraft((currentDraft) => ({ ...currentDraft, reportsTo: value })); setError('') }} ariaLabel="Reports to" searchable searchPlaceholder="Cari posisi manager" maxMenuHeight={300} /></FormField>
      {error && <p className="organization-position-form-error" role="alert">{error}</p>}
    </form>
    </DialogModal>
}

function ScopeItem({ scope, depth, selectedScopeId, expandedScopes, onSelect, onToggle }: {
  scope: OrganizationScope
  depth: number
  selectedScopeId: string
  expandedScopes: Set<string>
  onSelect: (scopeId: string) => void
  onToggle: (scopeId: string) => void
}) {
  const hasChildren = Boolean(scope.children?.length)
  const expanded = expandedScopes.has(scope.id)
  const selected = selectedScopeId === scope.id
  return <div className="organization-scope-group">
    <div className={`organization-scope-row${depth === 0 ? ' organization-scope-row--top-level' : ''}${selected ? ' is-selected' : ''}${hasChildren ? ' has-children' : ''}`} style={{ '--scope-depth': depth } as React.CSSProperties}>
      <button type="button" className="organization-scope-select" onClick={() => onSelect(scope.id)} aria-current={selected ? 'page' : undefined}>
        <span className="organization-scope-label">{scope.label}</span>
      </button>
      {hasChildren && <button type="button" className="organization-scope-toggle" onClick={() => onToggle(scope.id)} aria-label={`${expanded ? 'Ciutkan' : 'Bentangkan'} ${scope.label}`} aria-expanded={expanded}>{expanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}</button>}
    </div>
    {hasChildren && expanded && <div className="organization-scope-children">{scope.children!.map((child) => <ScopeItem key={child.id} scope={child} depth={depth + 1} selectedScopeId={selectedScopeId} expandedScopes={expandedScopes} onSelect={onSelect} onToggle={onToggle} />)}</div>}
  </div>
}

function PositionBranch({ node, jobPositions, collapsedPositions, selectedPositionId, onSelect, onToggle }: { node: OrganizationPosition; jobPositions: JobPosition[]; collapsedPositions: Set<string>; selectedPositionId: string | null; onSelect: (id: string) => void; onToggle: (id: string) => void }) {
  const collapsed = collapsedPositions.has(node.id)
  const hasChildren = node.children.length > 0
  const childrenRef = useRef<HTMLDivElement>(null)
  const [childrenSize, setChildrenSize] = useState({ width: 0, height: 0 })

  useLayoutEffect(() => {
    const children = childrenRef.current
    if (!children || !hasChildren) return
    const measure = () => {
      const next = { width: children.scrollWidth, height: children.scrollHeight }
      setChildrenSize((current) => current.width === next.width && current.height === next.height ? current : next)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(children)
    return () => observer.disconnect()
  }, [hasChildren, node.children, collapsed])

  return <div className={`organization-position-branch${hasChildren ? ` has-reports${collapsed ? ' is-collapsed' : ''}` : ''}`}>
    <article data-position-id={node.id} className={`organization-position-card${selectedPositionId === node.id ? ' is-selected' : ''}`}>
      <button type="button" className="organization-position-select" aria-pressed={selectedPositionId === node.id} onClick={() => onSelect(node.id)}><strong>{positionName(node, jobPositions)}</strong>{node.areaOrUnit && <small className="organization-position-unit">{node.areaOrUnit}</small>}<span>{node.employeeCount} {node.employeeCount === 1 ? 'karyawan' : 'karyawan'}</span></button>
      {hasChildren && <button type="button" className="organization-position-toggle" onClick={() => onToggle(node.id)} aria-label={`${collapsed ? 'Tampilkan' : 'Sembunyikan'} posisi di bawah ${positionName(node, jobPositions)}`} aria-expanded={!collapsed}>{collapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}</button>}
    </article>
    {hasChildren && <div className={`organization-position-children-wrap${collapsed ? ' is-collapsed' : ''}`} style={{ width: collapsed ? 0 : childrenSize.width, height: collapsed ? 0 : childrenSize.height }} aria-hidden={collapsed} inert={collapsed}>
      <div ref={childrenRef} className="organization-position-children">{node.children.map((child) => <PositionBranch key={child.id} node={child} jobPositions={jobPositions} collapsedPositions={collapsedPositions} selectedPositionId={selectedPositionId} onSelect={onSelect} onToggle={onToggle} />)}</div>
    </div>}
  </div>
}
