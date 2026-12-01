import { useState } from 'react'

export type DonutDatum = { label: string; value: number; color: string }
type ChartTip = { x: number; y: number; title: string; rows: { label: string; value: string; color?: string }[] }

const formatCount = (value: number) => new Intl.NumberFormat('id-ID').format(value)
const formatPercent = (value: number, total: number) => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(total ? value / total * 100 : 0)

function ChartTooltip({ tip, width, height }: { tip: ChartTip | null; width: number; height: number }) {
  if (!tip) return null
  const left = Math.max(18, Math.min(82, tip.x / width * 100))
  const top = Math.max(24, Math.min(88, tip.y / height * 100))
  return <div className="analytics-chart-tooltip" role="tooltip" style={{ left: `${left}%`, top: `${top}%` }}>
    <strong>{tip.title}</strong>
    {tip.rows.map((row) => <span key={row.label}>{row.color && <i style={{ backgroundColor: row.color }} aria-hidden="true" />}{row.label}<b>{row.value}</b></span>)}
  </div>
}

export function DonutChart({ data, totalLabel, itemName = 'Karyawan', className = '', showZeroTotal = false }: { data: DonutDatum[]; totalLabel: string; itemName?: string; className?: string; showZeroTotal?: boolean }) {
  const [tip, setTip] = useState<ChartTip | null>(null)
  const total = data.reduce((sum, item) => sum + item.value, 0)
  const circumference = 2 * Math.PI * 76
  let offset = 0
  return <div className={`analytics-donut-layout ${className}`.trim()}>
    <div className="analytics-donut-plot">{total || showZeroTotal ? <svg className="analytics-donut" viewBox="0 0 210 210" role="img" aria-label={`${totalLabel}: ${formatCount(total)}`}>
      <circle cx="105" cy="105" r="76" fill="none" stroke="#eef1f5" strokeWidth="29" />
      {total > 0 && data.filter((item) => item.value > 0).map((item) => {
        const segment = item.value / total * circumference
        const currentOffset = offset
        offset += segment
        const angle = (currentOffset + segment / 2) / circumference * Math.PI * 2 - Math.PI / 2
        const percent = formatPercent(item.value, total)
        const description = `${item.label}: ${formatCount(item.value)} ${itemName} (${percent}%)`
        const tipAt = () => setTip({ x: 105 + 76 * Math.cos(angle), y: 105 + 76 * Math.sin(angle), title: item.label, rows: [{ label: itemName, value: formatCount(item.value), color: item.color }, { label: 'Persentase', value: `${percent}%` }] })
        return <circle key={item.label} cx="105" cy="105" r="76" fill="none" stroke={item.color} strokeWidth="29" strokeDasharray={`${Math.max(0, segment - 2)} ${circumference - segment + 2}`} strokeDashoffset={-currentOffset} transform="rotate(-90 105 105)" className="analytics-donut-segment" tabIndex={0} role="img" onMouseEnter={tipAt} onMouseLeave={() => setTip(null)} onFocus={tipAt} onBlur={() => setTip(null)} aria-label={description}><title>{description}</title></circle>
      })}
      <text x="105" y="99" textAnchor="middle" className="analytics-donut-caption">{totalLabel}</text><text x="105" y="132" textAnchor="middle" className="analytics-donut-total">{formatCount(total)}</text>
    </svg> : <div className="analytics-donut-empty">Belum ada data</div>}{total > 0 && <ChartTooltip tip={tip} width={210} height={210} />}</div>
    <ul className="analytics-legend">{data.map((item) => <li key={item.label}><span className="analytics-legend-swatch" style={{ background: item.color }} /><span>{item.label}</span><strong>{formatCount(item.value)} <small>({formatPercent(item.value, total)}%)</small></strong></li>)}</ul>
  </div>
}
