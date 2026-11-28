import { useRef } from 'react'
import { ChevronLeft, ChevronRight } from 'react-bootstrap-icons'

// Keep scrolling native so touch, trackpads and keyboard work without a slider library.
export default function Carousel({ title, children }) {
  const track = useRef(null)
  function move(direction) {
    const node = track.current
    if (node) node.scrollBy({ left: direction * node.clientWidth })
  }
  return <section className="lh-v2-section">
    <div className="lh-section-heading">
      <h2>{title}</h2>
      <div className="lh-v2-actions">
        <button type="button" className="btn btn-outline-primary" aria-label={'Previous ' + title} onClick={() => move(-1)}>
          <ChevronLeft aria-hidden="true" />
        </button>
        <button type="button" className="btn btn-outline-primary" aria-label={'Next ' + title} onClick={() => move(1)}>
          <ChevronRight aria-hidden="true" />
        </button>
      </div>
    </div>
    <div className="lh-v2-carousel" tabIndex={0} ref={track} role="region" aria-label={title}>{children}</div>
  </section>
}
