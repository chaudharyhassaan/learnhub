import { useCallback, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Accordion from 'react-bootstrap/Accordion'
import { ArrowLeft, Award, Book, Check2, Clock } from 'react-bootstrap-icons'
import Avatar from '../../components/common/Avatar'
import CourseThumb from '../../components/common/CourseThumb'
import CourseRating from '../../components/common/CourseRating'
import EmptyState from '../../components/common/EmptyState'
import ErrorState from '../../components/common/ErrorState'
import LoadingState from '../../components/common/LoadingState'
import StartupScreen from '../../components/common/StartupScreen'
import { getCourse } from '../../services/courseService'
import { getContent } from '../../services/courseV2Service'
import usePageTitle from '../../utils/usePageTitle'
import LessonContent from '../student/LessonContent'
import CourseActions from './CourseActions'
import CourseReviews from './CourseReviews'
import useHomeData from './useHomeData'

function LessonList({ lessons, choose }) {
  if (!lessons.length) return <p>No lessons added yet.</p>
  return <ol className="lh-v2-lesson-list">{lessons.map(lesson => <li key={lesson._id}>
    <span>{lesson.title} <small>{lesson.durationMinutes || 0} min</small></span>
    {lesson.isPreview && <button className="btn btn-text" type="button" onClick={() => choose(lesson)}>Preview</button>}
  </li>)}</ol>
}

// Keep long descriptions readable without pushing the course content farther down.
function CourseOverview({ description = '' }) {
  const boundary = description.length > 320 ? description.lastIndexOf(' ', 280) : -1
  const split = boundary > 120 ? boundary : -1
  return <section>
    <h2>Course Overview</h2>
    <p className="lh-course-description">{split === -1 ? description : description.slice(0, split) + '…'}</p>
    {split !== -1 && <details className="lh-overview-more">
      <summary>Continue reading</summary>
      <p className="lh-course-description">{description.slice(split).trimStart()}</p>
    </details>}
  </section>
}

// Keep the content response separate so it can retry without resetting purchase state.
function Content({ result, choose, published }) {
  return <aside className="card lh-v2-content">
    <h2>Course Content</h2>
    {result.loading && <LoadingState />}
    {result.error && <ErrorState message={result.error} onRetry={result.retry} />}
    {result.data && <>
      <Accordion flush>{result.data.sections.map((section, index) => <Accordion.Item key={section._id} eventKey={section._id}>
        <Accordion.Header>{index + 1}. {section.title}</Accordion.Header>
        <Accordion.Body>{section.description && <p>{section.description}</p>}
          <LessonList lessons={section.lessons.map(lesson => ({ ...lesson, isPreview: lesson.isPreview && published }))} choose={choose} /></Accordion.Body>
      </Accordion.Item>)}</Accordion>
      {(result.data.unsectioned.length > 0 || !result.data.sections.length) &&
        <LessonList lessons={result.data.unsectioned.map(lesson => ({ ...lesson, isPreview: lesson.isPreview && published }))} choose={choose} />}
    </>}
  </aside>
}

function CoursePage({ id }) {
  const navigate = useNavigate()
  const [active, setActive] = useState(null)
  const [canReview, setCanReview] = useState(false)
  const [enrollment, setEnrollment] = useState(0)
  const media = useRef(null)
  const load = useCallback(() => getCourse(id), [id])
  const loadContent = useCallback(() => getContent(id), [id])
  const detail = useHomeData(load)
  const content = useHomeData(loadContent)

  if (detail.loading) return <>
    {content.loading && <StartupScreen canBrowse />}
    <LoadingState variant="cards" count={1} />
  </>
  if (detail.status === 404) return <EmptyState title="Course unavailable" message="Browse the catalogue for another course."
    actionLabel="Browse courses" onAction={() => navigate('/courses')} />
  if (detail.error) return <ErrorState message={detail.error} onRetry={detail.retry} />
  const { course } = detail.data
  const lessons = content.data ? [...content.data.sections.flatMap(section => section.lessons), ...content.data.unsectioned] : []
  const preview = course.status === 'draft' ? null : lessons.find(lesson => lesson._id === active) ||
    lessons.find(lesson => lesson.isPreview && lesson.type === 'video') || lessons.find(lesson => lesson.isPreview)
  const fields = [
    ['Audio language', course.language], ['Subtitles', course.subtitles?.join(', ') || 'None'],
    ['Sections', course.sectionCount], ['Assignments and tests', (course.assignmentCount ?? 0) + (course.quizCount ?? 0)],
    ['Access', 'Full lifetime access'],
  ]
  const highlights = [
    [Book, course.lessonCount + (course.lessonCount === 1 ? ' lesson' : ' lessons')],
    [Clock, course.durationHours + (course.durationHours === 1 ? ' hour' : ' hours')],
    [Award, course.hasCertificate ? 'Certificate included' : 'No certificate'],
  ]
  return <div className="lh-tool-page">
    <Link to="/courses" className="btn btn-text lh-fit-button"><ArrowLeft aria-hidden="true" />Courses</Link>
    <div className="lh-v2-detail">
      <div className="lh-v2-section">
        <div><h1 className="page-title">{course.title}</h1>
          <div className="lh-course-meta">
            {course.isBestSeller && <span className="lh-level">Best seller</span>}
            <CourseRating average={course.ratingAverage} count={course.ratingCount} />
            <span>{course.studentCount + enrollment} students</span>
          </div></div>
        <div className="lh-course-meta"><Avatar name={course.instructor?.name} />
          <div><strong>{course.instructor?.name || 'Instructor'}</strong>
            {course.instructor?.headline && <p className="mb-0">{course.instructor.headline}</p>}
          </div></div>
        <CourseActions course={course} onEnrolled={() => setEnrollment(value => value + 1)} setCanReview={setCanReview} />
        <div ref={media} tabIndex={-1} aria-label="Course preview" className="lh-course-media">
          {preview ? <LessonContent key={preview._id} lesson={preview} preview /> : <CourseThumb title={course.title} thumbnail={course.thumbnail} />}
        </div>
        <ul className="lh-course-highlights" aria-label="Course at a glance">
          {highlights.map(([Icon, label]) => <li key={label}><Icon aria-hidden="true" />{label}</li>)}
        </ul>
        <CourseOverview description={course.description} />
        {course.learningOutcomes?.length > 0 && <section><h2>What you'll learn</h2><ul className="lh-v2-checklist">
          {course.learningOutcomes.map((outcome, index) => <li key={index}><Check2 aria-hidden="true" />{outcome}</li>)}
        </ul></section>}
        <Accordion className="lh-course-facts">
          <Accordion.Item eventKey="facts">
            <Accordion.Header>About this course</Accordion.Header>
            <Accordion.Body><dl className="lh-v2-facts mb-0">
              {fields.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
            </dl></Accordion.Body>
          </Accordion.Item>
        </Accordion>
        <CourseReviews course={course} canReview={canReview} refreshCourse={() => { setEnrollment(0); detail.retry() }} />
      </div>
      <Content result={content} choose={lesson => { setActive(lesson._id); media.current?.focus() }} published={course.status !== 'draft'} />
    </div>
  </div>
}

export default function CourseDetail() {
  usePageTitle('Course details')
  const { id } = useParams()
  return <CoursePage id={id} key={id} />
}
