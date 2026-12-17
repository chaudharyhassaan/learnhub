import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useState } from 'react'
import { ArrowRight, CheckCircle } from 'react-bootstrap-icons'
import ProgressButton from '../../components/common/ProgressButton'
import ConfirmModal from '../../components/common/ConfirmModal'
import { useCart } from '../../context/CartContext'
import PageHeader from '../../components/common/PageHeader'
import ErrorState from '../../components/common/ErrorState'
import FormField from '../../components/common/FormField'
import LoadingState from '../../components/common/LoadingState'
import { checkout, getOrders, removeCart } from '../../services/courseV2Service'
import { formatMoney, formatPrice } from '../../utils/locale'
import usePageTitle from '../../utils/usePageTitle'
import useDashboardAction from '../dashboard/useDashboardAction'
import useHomeData from '../public/useHomeData'

export default function Cart() {
  usePageTitle('Cart')
  const cart = useCart()
  const action = useDashboardAction()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [confirming, setConfirming] = useState(false)
  const [removing, setRemoving] = useState(null)
  const requested = params.get('course')
  const items = requested ? cart.data?.items.filter(course => course._id === requested) : cart.data?.items
  const chosen = requested && items?.[0]
  return <div className="lh-tool-page">
    <PageHeader title="Cart" description="Review your courses before checkout." />
    {cart.loading && <LoadingState />}
    {cart.error && <ErrorState message={cart.error} onRetry={cart.retry} />}
    {items?.length === 0 && <div>
      <p>{requested ? 'This course is no longer in your cart.' : 'Your cart is empty.'}</p>
      {requested ? <button className="btn btn-outline-primary" type="button" onClick={() => setParams({})}>See all cart items</button>
        : <Link className="btn btn-outline-primary" to="/dashboard/student/browse">Browse Courses</Link>}
    </div>}
    {items?.length > 0 && <>
      {chosen && <button className="btn btn-text lh-fit-button" onClick={() => setParams({})}>See all cart items</button>}
      <ul className="lh-dashboard-list">{items.map(course => <li key={course._id}>
        <div><Link to={'/courses/' + course._id}>{course.title}</Link><p>{formatPrice(course.price)}</p></div>
        <ProgressButton className="btn-outline-primary" disabled={action.busy}
          loading={action.busy && removing === course._id} loadingLabel="Removing..." onClick={() => {
            setRemoving(course._id)
            action.run(() => removeCart(course._id), 'Removed from cart.', () => {
              if (chosen) setParams({})
              cart.retry()
            }).finally(() => setRemoving(null))
          }}>Remove</ProgressButton>
      </li>)}</ul>
      <p><strong>Total {formatMoney(chosen?.price ?? cart.data.total)}</strong></p>
      <div><p>Demo payment, no real money.{' '}
        <Link to="/information/payments">How demo checkout works</Link>
      </p>
        <FormField label="Demo payment option" as="select" hint="For demonstration only. No payment details are collected.">
          <option>Card</option>
          <option>Bank transfer</option>
          <option>Mobile wallet</option>
        </FormField>
        <button className="btn btn-primary" type="button" disabled={action.busy} onClick={() => {
          action.clearError()
          setConfirming(true)
        }}>Complete purchase</button></div>
      <ConfirmModal show={confirming} title={items.length === 1 ? 'Are you sure you want to enroll?' : 'Enroll in these courses?'}
        message={<>
          {items.length === 1 ? <>Add <strong>{items[0].title}</strong> to My Courses.</>
            : <>Add all <strong>{items.length} courses</strong> in your cart to My Courses.</>}
          {' '}Demo total {formatMoney(chosen?.price ?? cart.data.total)}. No real money will be charged.
        </>}
        confirmLabel="Confirm enrollment" loadingLabel="Enrolling..." loading={action.busy} error={action.error?.message}
        onCancel={() => setConfirming(false)}
        onConfirm={() => action.run(() => checkout(chosen ? [chosen._id] : undefined), 'Checkout complete.', data => {
          setConfirming(false)
          cart.retry()
          navigate(data.order ? '/dashboard/student/cart/success/' + data.order._id : '/dashboard/student/courses')
        })} />
    </>}
  </div>
}

export function CartSuccess() {
  usePageTitle('Purchase complete')
  const { id } = useParams()
  const orders = useHomeData(getOrders)
  const order = orders.data?.orders.find(item => item._id === id)
  return <div className="lh-tool-page">
    <PageHeader title={order ? 'Purchase complete' : 'Order details'} description="Demo payment, no real money" />
    {orders.loading && <LoadingState />}
    {orders.error && <ErrorState message={orders.error} onRetry={orders.retry} />}
    {orders.data && !order && <p>This order is unavailable.</p>}
    {order && <section className="card lh-order-summary" aria-labelledby="order-summary">
      <h2 id="order-summary"><CheckCircle aria-hidden="true" /> Courses added</h2>
      <ul className="list-unstyled lh-dashboard-list">{order.items.map(item => <li key={item.course}>
        <span>{item.title}</span><span>{formatMoney(item.price)}</span>
      </li>)}</ul>
      <p><strong>Demo total {formatMoney(order.total)}</strong></p>
    </section>}
    <Link className="btn btn-primary lh-fit-button" to="/dashboard/student/courses">
      My Courses <ArrowRight aria-hidden="true" />
    </Link>
  </div>
}
