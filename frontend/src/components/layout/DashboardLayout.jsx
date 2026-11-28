import { Suspense } from 'react'
import { matchPath, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import LoadingState from '../common/LoadingState'
import DashboardFrame from './DashboardFrame'

const titles = [
  ['/dashboard/admin', 'Overview'], ['/dashboard/admin/users', 'Users'], ['/dashboard/admin/courses', 'Courses'],
  ['/dashboard/student/courses', 'My courses'], ['/learn/:courseId', 'Lesson viewer'],
  ['/dashboard/student/groups', 'My Groups'],
  ['/dashboard/student/courses/:view', 'My Courses'],
  ['/dashboard/student/browse', 'Browse Courses', 'Explore Our Wide Range of Courses'],
  ['/dashboard/student/wishlist', 'Wishlist', 'Return to the courses you saved.'],
  ['/dashboard/student/cart', 'Cart', 'Review your courses before checkout.'],
  ['/dashboard/student/cart/success/:id', 'Purchase complete', 'Continue to your enrolled courses.'],
  ['/dashboard/student/assignments', 'Assignments', 'Submit work and take quizzes.'],
  ['/dashboard/student/tracking/:tab?', 'Track Progress', 'Review your learning activity.'],
  ['/dashboard/student/certificates/:id?', 'Certificates', 'See your completed course certificates.'],
  ['/dashboard/instructor/quizzes', 'Quiz', 'Build quizzes and review attempts.'],
  ['/dashboard/instructor/assignments', 'Assignments', 'Manage coursework and grades.'],
  ['/dashboard/instructor/library', 'Files and Folders', 'Organize your teaching materials.'],
  ['/courses/:id', 'Course Details', 'Explore the lessons and learning outcomes.'],
  ['/dashboard/instructor/courses', 'My courses'], ['/dashboard/instructor/courses/new', 'Create course'],
  ['/dashboard/instructor/courses/:id/edit', 'Edit course'],
  ['/dashboard/inbox', 'Inbox'], ['/dashboard/schedule', 'Schedule'],
  ['/dashboard/learning-paths', 'Learning Path'], ['/dashboard/settings', 'Settings'],
  ['/dashboard/help', 'Help & Support'], ['/dashboard/instructor/evaluate', 'Evaluate Students'],
  ['/dashboard/instructor/tracking/:tab', 'Tracking'], ['/dashboard/instructor/groups', 'Groups'],
]

// Use the authenticated user for navigation and the current route for the top bar.
export default function DashboardLayout() {
  const { user, logout } = useAuth()
  const { pathname } = useLocation()

  const [, title = 'Dashboard', description = 'Manage your courses and activity.'] =
    titles.find(([path]) => matchPath(path, pathname)) || []
  const subtitle = pathname === '/dashboard/instructor'
    ? 'Your insights hub: track, manage and elevate your courses' : description
  function signOut() {
    logout()
    window.location.replace('/')
  }
  return <DashboardFrame user={user} title={title} subtitle={subtitle} onLogout={signOut}>
    <Suspense fallback={<LoadingState />}><Outlet /></Suspense>
  </DashboardFrame>
}
