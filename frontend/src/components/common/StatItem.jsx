import { formatNumber } from '../../utils/locale'

export default function StatItem({ value, label }) {
  return <div className="lh-stat"><dt>{label}</dt><dd>{typeof value === 'number' ? formatNumber(value) : value}</dd></div>
}
