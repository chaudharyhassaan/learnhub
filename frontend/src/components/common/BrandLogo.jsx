import { Link } from 'react-router-dom'
import { leftArch, rightArch } from './brandPaths'

// Share the same geometry and accessible home link across the public and dashboard layouts.
export default function BrandLogo({ size = 32, variant = 'dark', onClick }) {
  const light = variant === 'light'
  const style = light ? { color: 'var(--lh-sand)', '--lh-ring': '2px solid var(--lh-sand)' } : undefined

  return <Link className="lh-wordmark" to="/" aria-label="LearnHub home" onClick={onClick} style={style}>
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <path fill="currentColor" d={leftArch} />
      <path fill={light ? 'currentColor' : 'var(--lh-walnut)'} d={rightArch} />
    </svg>
    LearnHub
  </Link>
}
