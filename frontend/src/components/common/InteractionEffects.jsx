import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'

// Give routes and button activation quick feedback without delaying navigation or requests.
export default function InteractionEffects() {
  const { pathname } = useLocation()
  const previousPath = useRef(pathname)

  useEffect(() => {
    if (previousPath.current === pathname) return
    previousPath.current = pathname
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const entrance = document.querySelector('main')?.animate(
      [{ translate: '0 4px' }, { translate: '0 0' }], { duration: 220, easing: 'ease-out' },
    )
    return () => entrance?.cancel()
  }, [pathname])

  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const mouse = matchMedia('(hover: hover) and (pointer: fine)')
    let active = null
    let bounds = null
    let frame = null

    function reset() {
      cancelAnimationFrame(frame)
      active?.style.removeProperty('--lh-magnet-x')
      active?.style.removeProperty('--lh-magnet-y')
      active = null
    }

    // Keep the original bounds so the moving button cannot pull itself further away.
    function follow(event) {
      if (reduced.matches || !mouse.matches || event.pointerType !== 'mouse') { reset(); return }
      const button = event.target.closest('.btn-primary')
      if (!button || button.matches(':disabled, [aria-disabled="true"], [aria-busy="true"], [data-loading="true"], .lh-hold-button')) {
        reset()
        return
      }
      if (active !== button) {
        reset()
        active = button
        bounds = button.getBoundingClientRect()
      }
      cancelAnimationFrame(frame)
      const { clientX, clientY } = event
      frame = requestAnimationFrame(() => {
        const limit = value => Math.max(-4, Math.min(4, value * 0.06)) + 'px'
        button.style.setProperty('--lh-magnet-x', limit(clientX - bounds.left - bounds.width / 2))
        button.style.setProperty('--lh-magnet-y', limit(clientY - bounds.top - bounds.height / 2))
      })
    }
    function leave(event) { if (!active?.contains(event.relatedTarget)) reset() }
    document.addEventListener('pointermove', follow)
    document.addEventListener('pointerout', leave)
    document.addEventListener('scroll', reset, true)
    window.addEventListener('blur', reset)
    window.addEventListener('resize', reset)
    reduced.addEventListener('change', reset)
    return () => {
      reset()
      document.removeEventListener('pointermove', follow)
      document.removeEventListener('pointerout', leave)
      document.removeEventListener('scroll', reset, true)
      window.removeEventListener('blur', reset)
      window.removeEventListener('resize', reset)
      reduced.removeEventListener('change', reset)
    }
  }, [])

  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const presses = new WeakMap()
    function press(event) {
      if (reduced.matches) return
      const control = event.target.closest('button, a.btn, [role="button"]')
      if (!control || control.matches(':disabled, [aria-disabled="true"], [aria-busy="true"], .lh-theme-toggle, .lh-hold-button')) return
      // Play the response alongside the click, so keyboard, touch and mouse stay equally fast.
      const duration = control.matches('.btn-primary, [type="submit"]') ? 220 : 160
      presses.get(control)?.cancel()
      presses.set(control, control.animate(
        [{ scale: 1 }, { scale: 0.97, offset: 0.3 }, { scale: 1 }], { duration, easing: 'ease-out' },
      ))
    }
    document.addEventListener('click', press, true)
    return () => document.removeEventListener('click', press, true)
  }, [])
  return null
}
