import { useState } from 'react'
import { Heart, HeartFill } from 'react-bootstrap-icons'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { addWish, removeWish } from '../../services/courseV2Service'
import useDashboardAction from '../../pages/dashboard/useDashboardAction'

// Use the API flag until the user changes this course's wishlist state.
export default function HeartButton({ course, onChange }) {
  const { user } = useAuth()
  const location = useLocation()
  const [wished, setWished] = useState(null)
  const action = useDashboardAction()
  const active = wished ?? Boolean(course.wishlisted)
  if (user && user.role !== 'student') return null
  if (!user) return <Link className="btn btn-outline-primary lh-heart" to="/login"
    state={{ from: location.pathname + location.search }} aria-label={'Log in to save ' + course.title}>
    <Heart aria-hidden="true" />
  </Link>
  const Icon = active ? HeartFill : Heart
  return <button type="button" className="btn btn-outline-primary lh-heart" aria-pressed={active}
    disabled={action.busy} aria-busy={action.busy}
    aria-label={(active ? 'Remove from wishlist: ' : 'Save to wishlist: ') + course.title}
    onClick={() => action.run(() => (active ? removeWish : addWish)(course._id),
      active ? 'Removed from wishlist.' : 'Saved to wishlist.', () => {
        setWished(!active)
        onChange?.()
      })}>
    {!action.busy && <span key={String(active)} className={'lh-heart-shape' + (active ? ' is-active' : '')}>
      <Icon aria-hidden="true" />
    </span>}
  </button>
}
