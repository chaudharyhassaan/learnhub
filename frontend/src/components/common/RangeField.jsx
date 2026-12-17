import { useEffect, useId, useRef, useState } from 'react'
import FormField from './FormField'

// Retain exact numeric entry while a native range offers keyboard and pointer adjustment.
export default function RangeField({ label, name, defaultValue = 0, min = 0, max = 100, step = 0.25,
  unit = '', disabled = false, error, required = false, allowBeyondMax = false }) {
  const id = useId()
  const [value, setValue] = useState(String(defaultValue))
  const [tilt, setTilt] = useState(0)
  const previous = useRef(null)
  const container = useRef(null)
  const numeric = Number(value) || 0
  const upper = allowBeyondMax ? Math.max(max, Math.ceil(numeric / 10) * 10) : max
  const clamped = Math.min(upper, Math.max(min, numeric))
  useEffect(() => {
    const form = container.current.closest('form')
    function reset() { setValue(String(defaultValue)); setTilt(0) }
    form?.addEventListener('reset', reset)
    return () => form?.removeEventListener('reset', reset)
  }, [defaultValue])
  function follow(event) {
    const now = performance.now()
    if (previous.current) {
      const velocity = (event.clientX - previous.current.x) / Math.max(1, now - previous.current.time)
      setTilt(Math.max(-12, Math.min(12, velocity * 8)))
    }
    previous.current = { x: event.clientX, time: now }
  }
  function settle() { previous.current = null; setTilt(0) }
  return <div ref={container} className="lh-range-field">
    <FormField id={id} label={label} name={name} type="number" min={min} max={allowBeyondMax ? undefined : max} step="any"
      value={value} required={required} disabled={disabled} error={error}
      onChange={event => setValue(event.target.value)} />
    <div className="lh-range-control" style={{ '--lh-range-position': (clamped - min) / (upper - min) * 100 + '%', '--lh-range-tilt': tilt + 'deg' }}>
      <output className="lh-range-tooltip" aria-hidden="true">{value || 0}{unit && ' ' + unit}</output>
      <input type="range" aria-label={label + ' slider'} aria-describedby={error ? id + '-error' : undefined}
        min={min} max={upper} step={step} value={clamped} disabled={disabled}
        onChange={event => setValue(event.target.value)} onPointerMove={follow}
        onPointerLeave={settle} onPointerUp={settle} onPointerCancel={settle} onBlur={settle} />
    </div>
  </div>
}
