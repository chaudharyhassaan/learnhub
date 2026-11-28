import { useState } from 'react'
import { Link } from 'react-router-dom'
import CourseCard from '../../components/common/CourseCard'
import CourseThumb from '../../components/common/CourseThumb'
import KebabMenu from '../../components/common/KebabMenu'
import ConfirmModal from '../../components/common/ConfirmModal'
import LoadingState from '../../components/common/LoadingState'
import ErrorState from '../../components/common/ErrorState'
import { deleteCourse, getMyCourses } from '../../services/courseService'
import { formatDate } from '../../utils/format'
import usePageTitle from '../../utils/usePageTitle'
import useDashboardAction from '../dashboard/useDashboardAction'
import useHomeData from '../public/useHomeData'

const edit = id => '/dashboard/instructor/courses/' + id + '/edit'

export default function InstructorCourses() {
  usePageTitle('My Courses')
  const result = useHomeData(getMyCourses)
  const action = useDashboardAction()
  const [pending, setPending] = useState(null)
  const drafts = result.data?.courses.filter(course => course.status === 'draft') || []
  const published = result.data?.courses.filter(course => course.status !== 'draft') || []
  const menu = course => <KebabMenu label={'Actions for ' + course.title} editTo={edit(course._id)} onDelete={() => setPending(course)} />
  return <div className="lh-tool-page">
    <section className="card lh-v2-banner">
      <h1 className="page-title">Build Your Own Online Course</h1>
      <p>with our step-by-step program guide, from idea to implementation</p>
      <div><Link className="btn btn-primary" to="/dashboard/instructor/courses/new">Create New Course</Link></div>
    </section>
    {result.loading && <LoadingState variant="cards" />}
    {result.error && <ErrorState message={result.error} onRetry={result.retry} />}
    {result.data && <>
      <section className="lh-v2-section"><h2>Continue Creating</h2>
        {drafts.length ? <div className="lh-v2-cards">{drafts.map(course => <article className="card lh-course-card" key={course._id}>
          <div className="lh-v2-card-thumb"><CourseThumb title={course.title} thumbnail={course.thumbnail} />{menu(course)}</div>
          <div className="lh-course-info">
            <small>Created on {formatDate(course.createdAt)}</small><h3>{course.title}</h3>
            <p>{course.lessonCount} lessons · {course.durationHours} hrs · <span className="lh-level">{course.level}</span></p>
            <p>This course is not published yet</p>
            <Link className="btn btn-outline-primary" to={edit(course._id)}>Edit</Link>
          </div>
        </article>)}</div> : <p>No drafts yet. Create a course to get started.</p>}
      </section>
      <section className="lh-v2-section"><h2>Published</h2><p>{published.length} Courses Published in Total</p>
        <div className="lh-v2-cards">{published.map(course => <CourseCard course={course} dashboard key={course._id} extra={menu(course)} />)}</div>
      </section>
    </>}
    <ConfirmModal show={Boolean(pending)} title="Delete course?" message="This removes the course and its lessons."
      loading={action.busy} onCancel={() => setPending(null)}
      onConfirm={() => action.run(() => deleteCourse(pending._id), 'Course deleted.', () => { setPending(null); result.retry() })} />
  </div>
}
