import { useEffect } from 'react'

// Share subtle CTA movement and skeleton handoff without adding animation libraries.
export default function InteractionEffects() {
  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const pointer = matchMedia('(hover: hover) and (pointer: fine)')
    let active = null
    let movement = null
    let handoff = null
    let animation = null
    let skeletons = document.querySelectorAll('.lh-skeletons').length
    function reset() {
      cancelAnimationFrame(movement)
      active?.style.removeProperty('--lh-magnet-x')
      active?.style.removeProperty('--lh-magnet-y')
      active?.classList.remove('lh-magnetic')
      active = null
    }
    function move(event) {
      if (reduced.matches || !pointer.matches || event.pointerType !== 'mouse') { reset(); return }
      const target = event.target.closest('.btn-primary, .lh-final-cta .btn')
      if (!target || target.disabled || target.getAttribute('aria-busy') === 'true') { reset(); return }
      if (active !== target) { reset(); active = target; target.classList.add('lh-magnetic') }
      cancelAnimationFrame(movement)
      const { clientX, clientY } = event
      movement = requestAnimationFrame(() => {
        const box = target.getBoundingClientRect()
        const limit = value => Math.max(-4, Math.min(4, value * 0.06)) + 'px'
        target.style.setProperty('--lh-magnet-x', limit(clientX - box.left - box.width / 2))
        target.style.setProperty('--lh-magnet-y', limit(clientY - box.top - box.height / 2))
      })
    }
    function leave(event) { if (!active?.contains(event.relatedTarget)) reset() }
    const observer = new MutationObserver(() => {
      const next = document.querySelectorAll('.lh-skeletons').length
      if (skeletons > 0 && next === 0 && !reduced.matches) {
        cancelAnimationFrame(handoff)
        handoff = requestAnimationFrame(() => {
          const main = document.querySelector('main')
          animation?.cancel()
          animation = main?.animate([{ opacity: 0.85, translate: '0 4px' }, { opacity: 1, translate: '0 0' }],
            { duration: 240, easing: 'ease-out' })
        })
      }
      skeletons = next
    })
    observer.observe(document.getElementById('root'), { childList: true, subtree: true })
    document.addEventListener('pointermove', move)
    document.addEventListener('pointerout', leave)
    window.addEventListener('blur', reset)
    reduced.addEventListener('change', reset)
    return () => {
      observer.disconnect()
      reset()
      cancelAnimationFrame(handoff)
      animation?.cancel()
      document.removeEventListener('pointermove', move)
      document.removeEventListener('pointerout', leave)
      window.removeEventListener('blur', reset)
      reduced.removeEventListener('change', reset)
    }
  }, [])
  return null
}
