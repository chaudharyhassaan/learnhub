import { Link } from 'react-router-dom'
import '../../styles/auth.css'

// The form comes first on both screens so reading and tab order match the layout.
export default function AuthCard({ register = false, children }) {
  return (
    <div className="card auth-page lh-auth-card">
      <div className="lh-auth-form">
        <h1 className="page-title">{register ? 'Sign up' : 'Log in'}</h1>
        {children}
      </div>
      <aside className="lh-auth-panel">
        <h2>{register ? 'Welcome back' : 'New here?'}</h2>
        <p>{register ? 'Log in to continue your courses.' : 'Create an account to enroll in courses.'}</p>
        <Link className="btn btn-outline-primary" to={register ? '/login' : '/register'}>
          {register ? 'Log in' : 'Sign up'}
        </Link>
      </aside>
    </div>
  )
}
