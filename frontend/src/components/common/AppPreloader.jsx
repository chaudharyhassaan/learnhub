import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import api from '../../services/api'
import StartupScreen from './StartupScreen'
import revealFromLogo from '../../utils/revealFromLogo'
import { StartupContext } from '../../context/StartupContext'

// Show one full logo cycle per document load while the initial page requests run behind it.
export default function AppPreloader({ children }) {
  const [visible, setVisible] = useState(true)
  const [cycleFinished, setCycleFinished] = useState(false)
  const [pageLoaded, setPageLoaded] = useState(document.readyState === 'complete')
  const [pending, setPending] = useState(0)
  const [revealing, setRevealing] = useState(false)
  const [cycle, setCycle] = useState(0)
  const requests = useRef(new Set())
  const stage = useRef(null)

  useLayoutEffect(() => {
    if (!visible) return
    const waiting = requests.current
    const requestId = api.interceptors.request.use(config => {
      waiting.add(config)
      setPending(waiting.size)
      return config
    }, undefined, { synchronous: true })
    function finish(config) {
      waiting.delete(config)
      setPending(waiting.size)
    }
    const responseId = api.interceptors.response.use(response => {
      finish(response.config)
      return response
    }, error => {
      finish(error.config)
      return Promise.reject(error)
    })
    return () => {
      api.interceptors.request.eject(requestId)
      api.interceptors.response.eject(responseId)
      waiting.clear()
    }
  }, [visible])

  useEffect(() => {
    const timer = setTimeout(() => setCycleFinished(true), 4400)
    const loaded = () => setPageLoaded(true)
    window.addEventListener('load', loaded)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('load', loaded)
    }
  }, [cycle])

  useEffect(() => {
    if (!visible || revealing || !cycleFinished || !pageLoaded || pending) return
    // Allow a restored session or lazy page to start its own initial requests.
    const settle = setTimeout(() => {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) setVisible(false)
      else setRevealing(true)
    }, 200)
    return () => clearTimeout(settle)
  }, [visible, revealing, cycleFinished, pageLoaded, pending])

  useLayoutEffect(() => {
    if (!visible || !revealing) return
    const logo = document.querySelector('.lh-startup-mark')
    return revealFromLogo(stage.current, logo, () => setVisible(false))
  }, [visible, revealing])

  function replay() {
    if (visible) return
    setCycleFinished(false)
    setRevealing(false)
    setPending(0)
    setVisible(true)
    setCycle(current => current + 1)
  }

  return <StartupContext.Provider value={{ replay }}>
    <div ref={stage} className={'lh-app-stage' + (visible ? ' is-loading' : '') + (revealing ? ' is-revealing' : '')}
      aria-hidden={visible || undefined} inert={visible}>{children}</div>
    {visible && <StartupScreen revealing={revealing} />}
  </StartupContext.Provider>
}
