import usePageTitle from '../../utils/usePageTitle'
import { useCallback } from 'react'
import { useParams } from 'react-router-dom'
import ErrorState from '../../components/common/ErrorState'
import LoadingState from '../../components/common/LoadingState'
import { useAuth } from '../../context/AuthContext'
import { getCourse } from '../../services/courseService'
import Forbidden from '../public/Forbidden'
import useHomeData from '../public/useHomeData'
import CourseEditor from './CourseEditor'
import '../../styles/instructor.css'

// The public course fetch is readable by anyone, so check ownership before showing the editor.
export default function EditCourse() {
  usePageTitle('Edit course')
  const { id } = useParams()
  const { user } = useAuth()
  const load = useCallback(() => getCourse(id), [id])
  const result = useHomeData(load)
  if (result.loading) return <LoadingState />
  if (result.error) return <ErrorState message={result.error} onRetry={result.retry} />
  const { course } = result.data
  if (user.role !== 'admin' && course.instructor?._id !== user.id) return <Forbidden />

  return <CourseEditor initial={course} key={id} />
}
