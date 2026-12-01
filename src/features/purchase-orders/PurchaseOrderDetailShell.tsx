import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { SegmentedTabs } from '../../components/ui'

export type PurchaseOrderDetailTab = { value: string; label: string }
export type PurchaseOrderDetailMetric = { label: string; value: ReactNode; helper?: string; icon: LucideIcon }

export function PurchaseOrderDetailShell({
  number,
  direction,
  client,
  vendor,
  status,
  statusTone,
  statusContext,
  metrics,
  tabs,
  activeTab,
  onTabChange,
  actions,
  children,
}: {
  number: string
  direction: string
  client?: string
  vendor?: string
  status: string
  statusTone: string
  statusContext?: string
  metrics: PurchaseOrderDetailMetric[]
  tabs: PurchaseOrderDetailTab[]
  activeTab: string
  onTabChange: (tab: string) => void
  actions?: ReactNode
  children: ReactNode
}) {
  return <main className="content po-detail-content po-detail-shell">
    <header className="po-detail-page-header">
      <div className="po-detail-title-block">
        <span className="po-eyebrow">MANAJEMEN VENDOR</span>
        <h1>{number}</h1>
        <div className="po-detail-meta" aria-label="Informasi Purchase Order">
          <span className="po-detail-meta-chip">{direction}</span>
          <span className="po-detail-meta-chip">Klien: {client || 'Data tidak tersedia'}</span>
          <span className="po-detail-meta-chip">Vendor: {vendor || 'Data tidak tersedia'}</span>
          <span className={`po-status po-status--${statusTone}`}><i aria-hidden="true" />Status: {status}</span>
        </div>
        {statusContext && <p className="po-detail-status-context">{statusContext}</p>}
      </div>
      {actions && <div className="po-detail-page-actions">{actions}</div>}
    </header>

    <section className="po-detail-metrics" aria-label="Ringkasan Purchase Order">
      {metrics.map(({ label, value, helper, icon: Icon }) => <article className="po-detail-metric" key={label}>
        <div className="po-detail-metric-label"><span><Icon size={18} aria-hidden="true" /></span><strong>{label}</strong></div>
        <div className="po-detail-metric-value">{value}</div>
        {helper && <p>{helper}</p>}
      </article>)}
    </section>

    <SegmentedTabs className="po-detail-tabs" value={activeTab} onChange={onTabChange} ariaLabel="Bagian detail Purchase Order" options={tabs.map(({ value, label }) => ({ value, label }))} />
    <div key={activeTab} className="po-detail-tab-content po-tab-transition">{children}</div>
  </main>
}
