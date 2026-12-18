import { lazy, Suspense, useState } from 'react'
import Offcanvas from 'react-bootstrap/Offcanvas'
import { Cart3, List } from 'react-bootstrap-icons'
import { Link } from 'react-router-dom'
import { useCart } from '../../context/CartContext'
import Sidebar from './Sidebar'
import DashboardNotifications from './DashboardNotifications'
import getInitials from '../../utils/getInitials'
import '../../styles/portal.css'

const DashboardSearch = lazy(() => import('./DashboardSearch'))
const ThemeToggle = lazy(() => import('../common/ThemeToggle'))

// Bootstrap keeps keyboard focus inside the mobile navigation while it is open.
export default function DashboardFrame({ user, title, subtitle, onLogout, children }) {
  const [open, setOpen] = useState(false)
  const cart = useCart()
  const count = cart?.data?.items.length
  return <div className="lh-dashboard">
    <a className="lh-skip-link" href="#main-content">Skip to content</a>
    <Offcanvas responsive="lg" placement="start" show={open} onHide={() => setOpen(false)}
      className="lh-sidebar" id="dashboard-menu" aria-labelledby="drawer-title">
      <Offcanvas.Header closeButton><Offcanvas.Title id="drawer-title">Menu</Offcanvas.Title></Offcanvas.Header>
      <Offcanvas.Body><Sidebar role={user.role} onSelect={() => setOpen(false)} onLogout={onLogout} /></Offcanvas.Body>
    </Offcanvas>
    <div className="lh-workspace">
      <header className="lh-topbar lh-portal-topbar">
        <button type="button" className="btn btn-outline-primary d-lg-none" aria-label="Open dashboard menu"
          aria-controls="dashboard-menu" aria-expanded={open} onClick={() => setOpen(true)}><List size={20} aria-hidden="true" /></button>
        <div className="lh-portal-heading">
          <strong>{title}</strong>
          {subtitle && <p>{subtitle}</p>}
        </div>
        <div className="lh-portal-controls">
          <Suspense fallback={<div className="lh-portal-search" aria-label="Loading search" aria-busy="true" />}>
            <DashboardSearch role={user.role} />
          </Suspense>
          <div className="lh-portal-tools">
            {cart && <Link className="btn btn-outline-primary lh-v2-cart-link" to="/dashboard/student/cart"
              aria-label={count === undefined ? 'Cart' : 'Cart, ' + count + ' items'}>
              <Cart3 size={20} aria-hidden="true" />{count > 0 && <span aria-hidden="true">{count}</span>}
            </Link>}
            <DashboardNotifications />
            <Suspense fallback={<span className="lh-theme-toggle" aria-hidden="true" />}><ThemeToggle /></Suspense>
          </div>
        </div>
        <div className="lh-portal-profile">
          <span className="lh-avatar" aria-hidden="true">{getInitials(user.name)}</span>
          <div><strong title={user.name}>{user.name}</strong>
            {user.headline && <small className="lh-profile-headline">{user.headline}</small>}
            <small>{user.role}</small>
          </div>
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="lh-dashboard-main">{children}</main>
    </div>
  </div>
}
