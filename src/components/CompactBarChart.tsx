import { useId } from 'react'

export type CompactBarDatum = { label: string; value: number; color?: string }

export function CompactBarChart({ data, unit = 'karyawan', showColorKey = false }: { data: CompactBarDatum[]; unit?: string; showColorKey?: boolean }) {
  const max = Math.max(...data.map((item) => item.value), 1)
  const formatCount = (value: number) => new Intl.NumberFormat('id-ID').format(value)
  const tooltipId = useId()
  return <div className={`compact-bar-chart${showColorKey ? ' compact-bar-chart--key' : ''}`}>
    {data.map((item) => {
      const color = item.color ?? 'var(--color-primary)'
      const value = formatCount(item.value)
      const description = `${item.label}: ${value} ${unit}`
      const itemTooltipId = `${tooltipId}-${item.label.toLocaleLowerCase('id-ID').replace(/[^a-z0-9]+/g, '-')}`
      return <div className="compact-bar-chart__row" key={item.label} tabIndex={0} role="img" aria-label={description} aria-describedby={itemTooltipId} title={description}>
        <span className="compact-bar-chart__label">{showColorKey && <i style={{ backgroundColor: color }} aria-hidden="true" />}{item.label}</span>
        <span className="compact-bar-chart__track" aria-hidden="true"><i className="compact-bar-chart__bar" style={{ width: `${item.value > 0 ? item.value / max * 100 : 0}%`, backgroundColor: color }} /></span>
        <strong className="compact-bar-chart__value">{value}</strong>
        <span className="compact-bar-chart__tooltip" id={itemTooltipId} role="tooltip">{showColorKey && <i style={{ backgroundColor: color }} aria-hidden="true" />}{description}</span>
      </div>
    })}
  </div>
}
