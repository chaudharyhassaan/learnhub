import { lazy } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import ProtectedRoute from './ProtectedRoute'
import DashboardLayout from '../components/layout/DashboardLayout'
import PublicLayout from '../components/layout/PublicLayout'
import AuthCard from '../components/common/AuthCard'
import Home from '../pages/public/Home'
import Courses from '../pages/public/Courses'
import Login from '../pages/public/Login'
import Register from '../pages/public/Register'
import NotFound from '../pages/public/NotFound'
import MyCourses from '../pages/student/MyCourses'
const StudentDashboard = lazy(() => import('../pages/student/StudentDashboard'))
const LessonViewer = lazy(() => import('../pages/student/LessonViewer'))
const InstructorDashboard = lazy(() => import('../pages/instructor/InstructorDashboard'))
const AdminDashboard = lazy(() => import('../pages/admin/AdminDashboard'))
const AdminUsers = lazy(() => import('../pages/admin/AdminUsers'))
const AdminCourses = lazy(() => import('../pages/admin/AdminCourses'))
const Inbox = lazy(() => import('../pages/dashboard/Inbox'))
const Settings = lazy(() => import('../pages/dashboard/Settings'))
const Help = lazy(() => import('../pages/dashboard/Help'))
const Schedule = lazy(() => import('../pages/dashboard/Schedule'))
const LearningPaths = lazy(() => import('../pages/dashboard/LearningPaths'))
const InstructorCourses = lazy(() => import('../pages/instructor/InstructorCourses'))
const NewCourse = lazy(() => import('../pages/instructor/NewCourse'))
const EditCourse = lazy(() => import('../pages/instructor/EditCourse'))
const EvaluateStudents = lazy(() => import('../pages/instructor/EvaluateStudents'))
const Tracking = lazy(() => import('../pages/instructor/Tracking'))
const Groups = lazy(() => import('../pages/instructor/Groups'))
const StudentGroups = lazy(() => import('../pages/student/StudentGroups'))
const BrowseCourses = lazy(() => import('../pages/public/BrowseCourses'))
const CourseDetail = lazy(() => import('../pages/public/CourseDetail'))
const Cart = lazy(() => import('../pages/student/Cart'))
const CartSuccess = lazy(() => import('../pages/student/Cart').then(module => ({ default: module.CartSuccess })))
const Wishlist = lazy(() => import('../pages/student/Wishlist'))
const StudentAssignments = lazy(() => import('../pages/student/StudentAssignments'))
const StudentTracking = lazy(() => import('../pages/student/StudentTracking'))
const Certificates = lazy(() => import('../pages/student/Certificates'))
const InstructorQuizzes = lazy(() => import('../pages/instructor/InstructorQuizzes'))
const InstructorAssignments = lazy(() => import('../pages/instructor/InstructorAssignments'))
const InstructorLibrary = lazy(() => import('../pages/instructor/InstructorLibrary'))
const SiteInformation = lazy(() => import('../pages/public/SiteInformation'))

function CourseDetailLayout() {
  const { user } = useAuth()
  return user ? <DashboardLayout /> : <PublicLayout />
}

// A direct visit goes to the dashboard. Only resume destinations inside this website.
function GuestRoute() {
  const { user } = useAuth()
  const { pathname, state, search } = useLocation()
  if (!user) return <AuthCard />
  const next = state?.from || new URLSearchParams(search).get('next')
  if (pathname === '/login' && typeof next === 'string' && /^\/(dashboard|learn|courses)([/?#]|$)/.test(next)) {
    return <Navigate to={next} replace />
  }
  return <Navigate to="/dashboard" replace />
}

function DashboardRedirect() {
  const { user } = useAuth()
  return <Navigate to={`/dashboard/${user.role}`} replace />
}

// Group routes by role so every page in a dashboard uses the same access rules.
export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/courses" element={<Courses />} />
        <Route path="/information/:topic?" element={<SiteInformation />} />
        <Route element={<GuestRoute />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
      <Route element={<CourseDetailLayout />}>
        <Route path="/courses/:id" element={<CourseDetail />} />
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<DashboardRedirect />} />
          <Route path="/dashboard/inbox" element={<Inbox />} />
          <Route path="/dashboard/settings" element={<Settings />} />
          <Route path="/dashboard/help" element={<Help />} />
          <Route path="/dashboard/schedule" element={<Schedule />} />
          <Route path="/dashboard/learning-paths" element={<LearningPaths />} />
          <Route element={<ProtectedRoute allowedRoles={['student']} />}>
            <Route path="/dashboard/student" element={<StudentDashboard />} />
            <Route path="/dashboard/student/courses" element={<MyCourses />} />
            <Route path="/dashboard/student/courses/:view" element={<MyCourses />} />
            <Route path="/dashboard/student/browse" element={<BrowseCourses />} />
            <Route path="/dashboard/student/wishlist" element={<Wishlist />} />
            <Route path="/dashboard/student/cart" element={<Cart />} />
            <Route path="/dashboard/student/cart/success/:id" element={<CartSuccess />} />
            <Route path="/dashboard/student/assignments" element={<StudentAssignments />} />
            <Route path="/dashboard/student/tracking/:tab?" element={<StudentTracking />} />
            <Route path="/dashboard/student/certificates/:id?" element={<Certificates />} />
            <Route path="/dashboard/student/groups" element={<StudentGroups />} />
            <Route path="/learn/:courseId" element={<LessonViewer />} />
          </Route>
          <Route element={<ProtectedRoute allowedRoles={['instructor', 'admin']} />}>
            <Route path="/dashboard/instructor" element={<InstructorDashboard />} />
            <Route path="/dashboard/instructor/courses" element={<InstructorCourses />} />
            <Route path="/dashboard/instructor/courses/new" element={<NewCourse />} />
            <Route path="/dashboard/instructor/courses/:id/edit" element={<EditCourse />} />
            <Route path="/dashboard/instructor/quizzes" element={<InstructorQuizzes />} />
            <Route path="/dashboard/instructor/assignments" element={<InstructorAssignments />} />
            <Route path="/dashboard/instructor/library" element={<InstructorLibrary />} />
            <Route path="/dashboard/instructor/evaluate" element={<EvaluateStudents />} />
            <Route path="/dashboard/instructor/tracking/:tab" element={<Tracking />} />
            <Route path="/dashboard/instructor/groups" element={<Groups />} />
          </Route>
          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route path="/dashboard/admin" element={<AdminDashboard />} />
            <Route path="/dashboard/admin/users" element={<AdminUsers />} />
            <Route path="/dashboard/admin/courses" element={<AdminCourses />} />
          </Route>
        </Route>
      </Route>
    </Routes>
  )
}
