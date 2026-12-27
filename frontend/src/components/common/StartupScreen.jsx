import { useEffect, useRef, useState } from 'react'
import { leftArch, rightArch } from './brandPaths'
import '../../styles/startup.css'

// Clip the moving stroke and the soft highlight to the original window silhouette.
function LoadingMark() {
  return <svg viewBox="0 0 64 64" aria-hidden="true" className="lh-startup-mark">
    <defs>
      <clipPath id="lh-window-mask"><path d={leftArch} /><path d={rightArch} /></clipPath>
      <linearGradient id="lh-window-ink">
        <stop stopColor="var(--lh-espresso)" offset="50%" />
        <stop stopColor="var(--lh-walnut)" offset="50%" />
      </linearGradient>
      <linearGradient id="lh-window-shine" x1="0" x2="100%" y1="0" y2="36%">
        <stop stopColor="var(--lh-startup-light)" stopOpacity="0" />
        <stop stopColor="var(--lh-startup-light)" stopOpacity=".36" offset="50%" />
        <stop stopColor="var(--lh-startup-light)" stopOpacity="0" offset="100%" />
      </linearGradient>
    </defs>
    <g clipPath="url(#lh-window-mask)">
      <rect width="64" height="64" fill="var(--lh-sand-tint)" />
      <path className="lh-startup-trace" d="M13.5 65V31C13.5 8 50.5 8 50.5 31V50.5H14"
        pathLength="100" stroke="url(#lh-window-ink)" strokeWidth="16" fill="none" />
      <rect className="lh-startup-shine" x="-32" width="32" height="64" fill="url(#lh-window-shine)" />
    </g>
  </svg>
}

// Public pages load behind the dialog so visitors can continue browsing during a long wait.
export default function StartupScreen({ canBrowse = false }) {
  const dialog = useRef(null)
  const [slow, setSlow] = useState(false)

  useEffect(() => {
    const screen = dialog.current
    const show = setTimeout(() => {
      if (!canBrowse || document.activeElement === document.body) screen.showModal()
    }, canBrowse ? 450 : 0)
    const notice = setTimeout(() => setSlow(true), 5000)
    return () => {
      clearTimeout(show)
      clearTimeout(notice)
      screen.close()
    }
  }, [canBrowse])

  return <dialog className="lh-startup" ref={dialog} aria-label="Loading LearnHub"
    onCancel={event => { if (!canBrowse) event.preventDefault() }}>
    <div className="lh-startup-brand">
      <LoadingMark />
      <strong>LearnHub</strong>
      <div role="status">Loading<span aria-hidden="true"><i /><i /><i /></span></div>
    </div>
    {slow && <div className="lh-startup-delay">
      <p role="status">This is taking a little longer than usual.</p>
      {canBrowse && <button type="button" className="btn btn-outline-primary"
        onClick={() => dialog.current.close()}>Continue browsing</button>}
    </div>}
  </dialog>
}
