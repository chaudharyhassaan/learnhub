// Move real elements from the loading logo into their measured positions, keeping the page usable afterward.
export default function revealFromLogo(stage, logo, onComplete) {
  const origin = logo.getBoundingClientRect()
  const centerX = origin.left + origin.width / 2
  const centerY = origin.top + origin.height / 2
  const home = stage.querySelector('.lh-home-hero')
  const selectors = home
    ? '.lh-nav-shell a, .lh-nav-shell button, .lh-home-hero h1, .lh-hero-copy, .lh-hero-actions a, .lh-hero-image, .lh-home-stats, .lh-home-course-intro'
    : '.lh-nav-shell a, .lh-nav-shell button, .lh-sidebar nav > *, .lh-sidebar .lh-wordmark, .lh-topbar > *, main > *, main > div > *'
  const candidates = [...stage.querySelectorAll(selectors)].filter(element => {
    const box = element.getBoundingClientRect()
    return box.width > 0 && box.height > 0 && box.top < innerHeight && box.bottom > 0 &&
      box.left < innerWidth && box.right > 0 && getComputedStyle(element).display !== 'none'
  })
  // Animating a parent and its children would move the children twice.
  const elements = candidates.filter(element => !candidates.some(parent => parent !== element && parent.contains(element)))
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const running = []
  const previousVisibility = elements.map(element => element.style.visibility)
  let stopped = false

  function restore() {
    running.forEach(animation => animation.cancel())
    elements.forEach((element, index) => { element.style.visibility = previousVisibility[index] })
  }
  function finish() {
    if (stopped) return
    stopped = true
    restore()
    reduced.removeEventListener('change', finish)
    onComplete()
  }

  elements.forEach((element, index) => {
    const box = element.getBoundingClientRect()
    const original = getComputedStyle(element)
    const finalTransform = original.transform
    const baseTransform = finalTransform === 'none' ? '' : ' ' + finalTransform
    const finalOpacity = original.opacity
    const x = centerX - box.left - box.width / 2
    const y = centerY - box.top - box.height / 2
    element.style.visibility = 'visible'
    running.push(element.animate([
      { transform: 'translate(' + x + 'px, ' + y + 'px) rotate(' + (index % 2 ? 7 : -7) + 'deg) scale(.035)' + baseTransform, opacity: 0 },
      { opacity: finalOpacity, offset: .18 },
      { transform: finalTransform, opacity: finalOpacity },
    ], { duration: 1700, delay: Math.min(index * 105, 1200), easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'both' }))
  })
  reduced.addEventListener('change', finish)
  Promise.allSettled(running.map(animation => animation.finished)).then(finish)
  return () => {
    stopped = true
    reduced.removeEventListener('change', finish)
    restore()
  }
}
