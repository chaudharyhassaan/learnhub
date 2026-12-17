import { lazy, Suspense, useState } from 'react'
import LoadingState from '../common/LoadingState'
import Navbar from 'react-bootstrap/Navbar'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { calendarParts } from '../../utils/locale'
import BrandLogo from '../common/BrandLogo'
import LogoutButton from '../common/LogoutButton'

const copyrightYear = calendarParts(new Date()).year
const ThemeToggle = lazy(() => import('../common/ThemeToggle'))

// Public navigation follows the active session and closes after a mobile selection.
export default function PublicLayout() {
  const { user, logout } = useAuth()
  const isHome = useLocation().pathname === '/'
  const [expanded, setExpanded] = useState(false)
  const close = () => setExpanded(false)
  return <div className="lh-public">
    <a className="lh-skip-link" href="#main-content">Skip to content</a>
    <header className="lh-nav-shell"><Navbar expand="lg" expanded={expanded} onToggle={setExpanded}
      className="container-narrow" aria-label="Main navigation">
      <BrandLogo onClick={close} />
      <Navbar.Toggle aria-controls="public-menu" />
      <Navbar.Collapse id="public-menu">
        <NavLink className="lh-nav-link" to="/courses" onClick={close}>Courses</NavLink>
        <div className="lh-account-links">
          {user ? <>
            <NavLink className="lh-nav-link" to="/dashboard" onClick={close}>Dashboard</NavLink>
            <LogoutButton className="btn btn-text" onLogout={() => { logout(); close() }}>Log out</LogoutButton>
          </> : <>
            <NavLink className="lh-nav-link" to="/login" onClick={close}>Log in</NavLink>
            <NavLink className="btn btn-primary" to="/register" onClick={close}>Sign up</NavLink>
          </>}
          <Suspense fallback={<span className="lh-theme-toggle" aria-hidden="true" />}><ThemeToggle /></Suspense>
        </div>
      </Navbar.Collapse>
    </Navbar></header>
    <main id="main-content" tabIndex={-1} className={isHome ? 'lh-home-main' : 'container-narrow lh-public-main'}>
      <Suspense fallback={<LoadingState />}><Outlet /></Suspense>
    </main>
    <footer className="lh-footer"><div className="container-narrow">
      <BrandLogo />
      <nav aria-label="Footer"><Link to="/courses">Courses</Link><Link to="/login">Log in</Link>
        <Link to="/register">Sign up</Link><Link to="/information/privacy">Privacy and site information</Link></nav>
      <small>© {copyrightYear} LearnHub. All rights reserved.</small>
    </div></footer>
  </div>
}
