import { useStartup } from '../../context/StartupContext'
import { leftArch, rightArch } from './brandPaths'

// Keep failures readable and reuse the branded preloader when the user retries a request.
export default function ErrorState({ message, onRetry, fullPage = false }) {
  const startup = useStartup()
  const connectionError = message?.startsWith('Cannot reach the server.')
  function retry() {
    startup?.replay()
    onRetry()
  }

  return <div className={'lh-error-state' + (fullPage ? ' lh-error-page' : '')}>
    <svg className="lh-error-mark" viewBox="0 0 64 64" aria-hidden="true">
      <path fill="var(--lh-espresso)" d={leftArch} />
      <path fill="var(--lh-walnut)" d={rightArch} />
    </svg>
    <div role="alert">
      <h2>{connectionError ? 'Let’s try that again' : 'We couldn’t finish loading'}</h2>
      <p>{connectionError ? 'We couldn’t connect to LearnHub. Check your connection, then try again.' : message}</p>
    </div>
    <button type="button" className="btn btn-primary" onClick={retry}>Try again</button>
  </div>
}
