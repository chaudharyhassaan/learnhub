import { Link, useSearchParams } from 'react-router-dom'
import PageHeader from '../../components/common/PageHeader'
import FormField from '../../components/common/FormField'
import LoadingState from '../../components/common/LoadingState'
import ErrorState from '../../components/common/ErrorState'
import { getMyCourses } from '../../services/courseService'
import usePageTitle from '../../utils/usePageTitle'
import useHomeData from '../public/useHomeData'

// A selected course scopes the payload and stays in the URL on refresh.
export default function CourseWorkPage({ title, description, children }) {
  usePageTitle(title)
  const courses = useHomeData(getMyCourses)
  const [params, setParams] = useSearchParams()
  const courseId = params.get('course') || courses.data?.courses[0]?._id || ''
  const current = courses.data?.courses.find(course => course._id === courseId)
  return <div className="lh-tool-page">
    <PageHeader title={title} description={description} />
    {courses.loading && <LoadingState />}
    {courses.error && <ErrorState message={courses.error} onRetry={courses.retry} />}
    {courses.data?.courses.length === 0 && <div><p>Create a course to get started.</p>
      <Link className="btn btn-outline-primary" to="/dashboard/instructor/courses/new">Create Course</Link>
    </div>}
    {courses.data?.courses.length > 0 && <FormField label="Course" as="select" value={current?._id || ''} onChange={event =>
      setParams({ course: event.target.value })}>
      {!current && <option value="">Choose an available course</option>}
      {courses.data.courses.map(course => <option key={course._id} value={course._id}>{course.title}</option>)}
    </FormField>}
    {current && children(current)}
  </div>
}
