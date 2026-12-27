import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import api from '../../services/api'
import StartupScreen from './StartupScreen'

// Show one full logo cycle per document load while the initial page requests run behind it.
export default function AppPreloader({ children }) {
  const [visible, setVisible] = useState(true)
  const [cycleFinished, setCycleFinished] = useState(false)
  const [pageLoaded, setPageLoaded] = useState(document.readyState === 'complete')
  const [pending, setPending] = useState(0)
  const requests = useRef(new Set())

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
  }, [])

  useEffect(() => {
    if (!visible || !cycleFinished || !pageLoaded || pending) return
    // Allow a restored session or lazy page to start its own initial requests.
    const settle = setTimeout(() => setVisible(false), 200)
    return () => clearTimeout(settle)
  }, [visible, cycleFinished, pageLoaded, pending])

  return <>{children}{visible && <StartupScreen />}</>
}
