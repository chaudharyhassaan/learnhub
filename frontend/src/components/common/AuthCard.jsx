import { useEffect, useRef } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import '../../styles/auth.css'

// Both routes share the same panel, so it stays mounted and can slide between them.
export default function AuthCard() {
  const { pathname, search, state } = useLocation()
  const register = pathname.toLowerCase().replace(/\/$/, '') === '/register'
  const heading = useRef(null)
  const previousMode = useRef(register)

  useEffect(() => {
    if (previousMode.current !== register) heading.current?.focus({ preventScroll: true })
    previousMode.current = register
  }, [register])

  return (
    <div className="card auth-page lh-auth-card" data-mode={register ? 'register' : 'login'}>
      <div className="lh-auth-form">
        <h1 className="page-title" ref={heading} tabIndex={-1}>{register ? 'Sign up' : 'Log in'}</h1>
        <Outlet />
      </div>
      <aside className="lh-auth-panel">
        <h2>{register ? 'Welcome back' : 'New here?'}</h2>
        <p>{register ? 'Log in to continue your courses.' : 'Create an account to enroll in courses.'}</p>
        <Link className="btn btn-outline-primary" to={{ pathname: register ? '/login' : '/register', search }} state={state}>
          {register ? 'Log in' : 'Sign up'}
        </Link>
      </aside>
    </div>
  )
}
