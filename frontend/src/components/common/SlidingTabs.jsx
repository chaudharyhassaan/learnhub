import { useLayoutEffect, useRef } from 'react'

// Measure the selected control rather than assuming equal tab widths or one row.
export default function SlidingTabs({ label, children, className = '' }) {
  const group = useRef(null)
  const indicator = useRef(null)
  useLayoutEffect(() => {
    const node = group.current
    function measure() {
      const selected = node.querySelector('[aria-pressed="true"], [aria-current="page"], a.active')
      indicator.current.hidden = !selected
      if (!selected) return
      const box = node.getBoundingClientRect()
      const target = selected.getBoundingClientRect()
      indicator.current.style.width = target.width + 'px'
      indicator.current.style.height = target.height + 'px'
      indicator.current.style.translate = `${target.left - box.left + node.scrollLeft}px ${target.top - box.top + node.scrollTop}px`
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    node.querySelectorAll('.btn').forEach(item => observer.observe(item))
    return () => observer.disconnect()
  }, [children])
  return <nav ref={group} className={'lh-sliding-tabs ' + className} aria-label={label}>
    <span ref={indicator} className="lh-tab-indicator" aria-hidden="true" />
    {children}
  </nav>
}
