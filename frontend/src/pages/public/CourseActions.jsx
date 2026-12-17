import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import ErrorState from '../../components/common/ErrorState'
import LoadingState from '../../components/common/LoadingState'
import HeartButton from '../../components/common/HeartButton'
import ProgressButton from '../../components/common/ProgressButton'
import ConfirmModal from '../../components/common/ConfirmModal'
import { useAuth } from '../../context/AuthContext'
import { useCart } from '../../context/CartContext'
import { enroll, getMyCourses } from '../../services/enrollmentService'
import { addCart } from '../../services/courseV2Service'
import { formatPrice } from '../../utils/format'
import useDashboardAction from '../dashboard/useDashboardAction'
import useHomeData from './useHomeData'

function StudentAction({ course, onEnrolled, setCanReview }) {
  const courses = useHomeData(getMyCourses)
  const cart = useCart()
  const navigate = useNavigate()
  const action = useDashboardAction()
  const [intent, setIntent] = useState('')
  const [confirming, setConfirming] = useState(false)
  const enrolled = Boolean(courses.data?.courses.some(item => item.course?._id === course._id))
  const inCart = cart.data?.items.some(item => item._id === course._id) ?? course.inCart
  useEffect(() => {
    setCanReview(enrolled)
    return () => setCanReview(false)
  }, [enrolled, setCanReview])
  function add(buy) {
    if (inCart && buy) { navigate('/dashboard/student/cart?course=' + course._id); return }
    setIntent(buy ? 'buy' : 'cart')
    action.run(() => addCart(course._id), 'Added to cart.', () => {
      cart.retry()
      if (buy) navigate('/dashboard/student/cart?course=' + course._id)
    })
  }

  if (enrolled) return <Link className="btn btn-primary" to={'/learn/' + course._id}>Continue learning</Link>
  if (courses.loading) return <LoadingState count={1} />
  if (courses.error) return <ErrorState message={courses.error} onRetry={courses.retry} />
  if (!course.price) return <>
    <button className="btn btn-primary" type="button" disabled={action.busy} onClick={() => {
      action.clearError()
      setConfirming(true)
    }}>Enroll</button>
    <ConfirmModal show={confirming} title="Are you sure you want to enroll?"
      message={<>Add <strong>{course.title}</strong> to My Courses for free.</>}
      confirmLabel="Enroll" loadingLabel="Enrolling..." loading={action.busy} error={action.error?.message}
      onCancel={() => setConfirming(false)}
      onConfirm={() => action.run(() => enroll(course._id), 'You are enrolled.', () => {
        setConfirming(false)
        onEnrolled()
        courses.retry()
      })} />
  </>
  return <>
    <ProgressButton className="btn-primary" disabled={action.busy} loading={action.busy && intent === 'buy'}
      loadingLabel="Preparing checkout..." type="button" onClick={() => add(true)}>Buy</ProgressButton>
    {inCart ? <Link className="btn btn-outline-primary" to="/dashboard/student/cart">View Cart</Link> :
      <ProgressButton className="btn-outline-primary" disabled={action.busy} loading={action.busy && intent === 'cart'}
        loadingLabel="Adding..." type="button" onClick={() => add(false)}>Add to Cart</ProgressButton>}
  </>
}

// Course visibility and all purchase decisions are still enforced by the server.
export default function CourseActions({ course, onEnrolled, setCanReview }) {
  const { user } = useAuth()
  const { pathname, search, hash } = useLocation()
  let action
  if (!user) action = <Link className="btn btn-primary" to="/login" state={{ from: pathname + search + hash }}>Log in to {course.price ? 'buy' : 'enroll'}</Link>
  else if (user.role === 'student') action = <StudentAction course={course} onEnrolled={onEnrolled} setCanReview={setCanReview} />
  else if (user.role === 'admin' || course.instructor?._id === user.id) {
    action = <Link className="btn btn-primary" to={'/dashboard/instructor/courses/' + course._id + '/edit'}>Manage course</Link>
  } else action = <p>Instructor accounts cannot enroll.</p>

  return <div className="lh-v2-buy">
    <div className="lh-course-meta"><strong className="lh-course-price">{formatPrice(course.price)}</strong>
      {course.originalPrice > course.price && <del>{formatPrice(course.originalPrice)}</del>}</div>
    <div className="lh-v2-actions">{action}<HeartButton course={course} /></div>
  </div>
}
