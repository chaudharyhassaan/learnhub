import { Link } from 'react-router-dom'

// Share the same geometry and accessible home link across the public and dashboard layouts.
export default function BrandLogo({ size = 32, variant = 'dark', onClick }) {
  const light = variant === 'light'
  const style = light ? { color: 'var(--lh-sand)', '--lh-ring': '2px solid var(--lh-sand)' } : undefined

  return <Link className="lh-wordmark" to="/" aria-label="LearnHub home" onClick={onClick} style={style}>
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <path fill="currentColor" d="M8 55V31C8 18 18 8 30 7v11c-6 1-11 6-11 13v24z" />
      <path fill={light ? 'currentColor' : 'var(--lh-walnut)'} d="M34 7c12 1 22 11 22 24v24H23v-9h22V31c0-7-5-12-11-13z" />
    </svg>
    LearnHub
  </Link>
}
