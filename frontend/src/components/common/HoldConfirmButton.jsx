import { useEffect, useId, useRef, useState } from 'react'

const holdTime = 1200

// A deliberate hold protects destructive actions without changing their API calls.
export default function HoldConfirmButton({ onConfirm, loading, disabled = false }) {
  const hintId = useId()
  const frame = useRef(null)
  const [progress, setProgress] = useState(0)

  function cancel() {
    cancelAnimationFrame(frame.current)
    frame.current = null
    setProgress(0)
  }

  useEffect(() => {
    if (disabled || loading) {
      cancelAnimationFrame(frame.current)
      frame.current = null
    }
    return () => cancelAnimationFrame(frame.current)
  }, [disabled, loading])

  useEffect(() => {
    function stop() {
      if (document.hidden || !document.hasFocus()) {
        cancelAnimationFrame(frame.current)
        frame.current = null
        setProgress(0)
      }
    }
    window.addEventListener('blur', stop)
    document.addEventListener('visibilitychange', stop)
    return () => {
      window.removeEventListener('blur', stop)
      document.removeEventListener('visibilitychange', stop)
    }
  }, [])

  function start() {
    if (disabled || loading || frame.current !== null) return
    const started = performance.now()
    function tick(now) {
      const value = Math.min(1, (now - started) / holdTime)
      setProgress(value)
      if (value < 1) frame.current = requestAnimationFrame(tick)
      else {
        frame.current = null
        onConfirm()
      }
    }
    frame.current = requestAnimationFrame(tick)
  }

  return <div className="lh-hold-control">
    <button type="button" className="btn btn-danger lh-hold-button" disabled={disabled || loading}
      aria-busy={loading} aria-describedby={hintId} style={{ '--lh-hold': progress }}
      onPointerDown={event => {
        if (event.button !== 0) return
        event.preventDefault()
        event.currentTarget.focus()
        start()
      }}
      onPointerUp={cancel} onPointerLeave={cancel} onPointerCancel={cancel} onBlur={cancel}
      onContextMenu={event => event.preventDefault()}
      onKeyDown={event => {
        if (event.key !== ' ' && event.key !== 'Enter') return
        event.preventDefault()
        if (!event.repeat) start()
      }}
      onKeyUp={event => {
        if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); cancel() }
      }}
      onClick={event => event.preventDefault()}>
      <span aria-hidden="true" className="lh-hold-fill" />
      <span>{loading ? 'Confirming...' : progress > 0 ? 'Keep holding...' : 'Hold to confirm'}</span>
    </button>
    <small id={hintId}>Hold for 1.2 seconds. Use the pointer, Space or Enter. Release to cancel.</small>
  </div>
}
